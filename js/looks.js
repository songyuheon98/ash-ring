/* 잿빛 고리 · looks — 차림표의 새 항목과 어울리는 차림 뽑기. 번호는 뒤에만 덧붙인다(저장한 차림이 그대로 살아 있다).
   G.moreLooks()   profile.js가 표를 만든 바로 뒤, 저장한 차림을 읽기 전에 부른다
   G.randomLook(n) 어울리는 색 묶음·나이·옷·머리·신발로 뽑은 차림 { jacket, helm, … }. n을 주면 그 번호의 사람은 언제나 같다(여럿이 해도 모두에게 같게 보인다)
   G.teamTone(분대) [강조색, 배낭 색]   G.squadTones(판이 도는가) 분대마다 같은 강조색을 입힌다
   G.rollLook(keys) 내 차림을 어울리게 다시 뽑는다(keys: 이 부위들만)
   core.js 다음, profile.js 앞에 싣는다(여기서는 표만 만든다) */
(function () {
  'use strict';
  const G = window.G;
  /* ───── 새 항목: 부위 → [값, 이름]… ───── */
  const MORE = {
    jacket: [[0x6b7350, '이끼색'], [0xc2ab84, '모래색'], [0x33435c, '남색'], [0x3a3c40, '먹색'], [0xe0d6c0, '크림색'], [0xd98a3d, '귤색'], [0x3f7180, '바다색'], [0x7c4148, '팥색'], [0x3e5a49, '솔잎색'], [0x9489a6, '연보라'], [0xc08a7c, '살구 분홍'], [0x8db0c4, '하늘색'], [0x545640, '짙은 올리브색'], [0x8a7150, '흙빛 갈색'], [0x5e4a3c, '나무껍질색'], [0x46525c, '강철색'], [0x8b887c, '돌색']],
    helm: [[0xd28a3c, '귤색'], [0x2f3f58, '남색'], [0x74393f, '팥색'], [0xdccfae, '크림색'], [0x66704c, '이끼색'], [0x3d7480, '바다색'], [0xc2a13f, '겨자색'], [0x5a3d2c, '밤색'], [0xd9a9a0, '연분홍'], [0xb5652f, '녹슨 쇠색']],
    vest: [[0xa8946c, '모래색'], [0x34425a, '남색'], [0xcfc4a8, '크림색'], [0x6e3e42, '팥색'], [0x3c5546, '솔잎색']],
    pack: [[0x36445a, '남색'], [0x6e3e42, '팥색'], [0xc9bb98, '크림색'], [0x44707a, '바다색']],
    skin: [[0xe6bb94, '모래빛'], [0xc08a5e, '호박빛'], [0x8a5a3c, '밤빛'], [0x4e3628, '흑갈색']],
    hair: [[0x6e3b26, '적갈색'], [0x7d6a58, '잿빛 갈색'], [0x8e8b86, '희끗한 회색'], [0xd9d6cf, '백발'], [0x1c2030, '검푸른색'], [0xb59468, '모래 금발'], [0xa8763c, '꿀색'], [0x5c5a58, '잿빛'], [0x4a3426 + 0x5000000, '갈색에 꿀색 끝'], [0x2a211b + 0x6000000, '검정에 잿빛 끝'], [0x33211a, '짙은 밤색'], [0x1c1512, '먹빛 검정'], [0x7a3e24, '구릿빛'], [0x5a4530, '흙갈색'], [0x7d5a3a, '연한 밤색']],
    hat: '가르마 짧은 머리,쓸어 넘긴 머리,반삭,투블럭,곱슬 짧은 머리,아프로,촘촘히 땋은 머리,굵게 꼰 머리,울프컷,픽시컷,보글보글 파마,쪽 찐 머리,어깨 단발,옆으로 땋은 머리,반묶음,성긴 머리,더벅머리',
    outfit: '잠수 재킷,감귤 따는 차림,연락선 승무원 외투,지질 조사원 조끼,밤 제빵사 옷,등대지기 겉옷,산악 구조대 재킷,어부 방수복,플리스 집업,체크 셔츠,패딩 조끼,정비공 작업복,바람막이,카디건,줄무늬 티,누비 조끼,섬 우체부 재킷,정원사 셔츠',
    bottom: '조거 바지,건빵 바지,통 넓은 바지,걷어 올린 청바지,무릎 덧댄 작업 바지,무릎길이 반바지,방수 바지',
    shoes: '등산화,고무장화,천 슬립온,도톰한 러닝화',
    acc: '둥근 안경,선글라스,귀걸이,땀받이 띠,두건,볼캡,벙거지,방울 비니,목도리,밀짚모자,완장,머리에 얹은 선글라스',
    face: '굵은 눈썹, 넓은 턱|처진 눈, 보조개|중년, 까칠한 수염|노년, 짧은 턱수염|갈색 눈, 서른 남짓|노년, 웃는 눈매|외꺼풀, 올라간 눈매|초록 눈, 주근깨와 웃음|청록 눈, 입가의 점|졸린 눈, 다문 입|넓은 코, 도톰한 입술|활짝 웃는 입, 보조개|푸른 눈, 눈썹의 흉터|갈색 눈, 담담한 표정|중년, 콧수염|중년, 눈 밑 점과 미소|턱 끝 수염, 잿빛 눈'
  };
  const BODYN = ['보통', '마른', '탄탄한', '어깨 넓은', '통통한', '골반 넓은', '듬직한', '아담한'], PANTS = [[0, '옷에 맞춤'], [0x37475c, '짙은 청바지색'], [0x6d8296, '물 빠진 청색'], [0xb09b78, '모래색'], [0x5c6146, '국방색'], [0x3a3c40, '먹색'], [0x5e4636, '밤색'], [0x7b7d7e, '회색'], [0x2f3b52, '남색'], [0xd0c5aa, '크림색'], [0x3c5546, '솔잎색'], [0x6f6247, '흙빛'], [0x4a4a42, '짙은 올리브색'], [0x8c7b5c, '카키색']];
  G.moreLooks = function () {
    const L = G.LOOKS, C = G.LOOK_COLORS; if (L.body) return;
    for (const k in MORE) {
      const m = MORE[k]; if (Array.isArray(m)) for (const q of m) { L[k].push(q[0]); C[k].push(q[1]); } else for (const n of m.split(k === 'face' ? '|' : ',')) { L[k].push(L[k].length); C[k].push(n); }
    }
    G.HAIR_TIPS.push(0xb58a52, 0xa8a39b);
    L.body = BODYN.map((q, i) => i); C.body = BODYN; L.pants = PANTS.map((q) => q[0]); C.pants = PANTS.map((q) => q[1]);
    G.LOOK_KEYS.push('body', 'pants'); G.LOOK_NAMES.body = '몸집'; G.LOOK_NAMES.pants = '바지 색'; G.LOOK_SHAPE.body = true; G.LOOK_NAMES.vest = '조끼·치마 색';
    const PR = G.profile; while (PR.look.length < G.LOOK_KEYS.length) PR.look.push(0);
  };

  /* ───── 어울리는 차림 ─────
     사람(얼굴)은 pfcast.js의 대표 모습(머리·머리 색·살빛)을 그대로 쓰거나, 그 사람에게 어울리는 다른 머리(ALT)를 한다. 살빛과 얼굴은 늘 짝이 맞는다.
     옷은 한 벌씩(KIT): 웃옷마다 어울리는 바지와 신발만. 색은 웃옷 색마다 맞춰 둔 바지·조끼 색(TONE)에서 고른다: 넓은 면은 흙과 들의 가라앉은 색, 튀는 색은 하나(TEAM, 분대가 함께 쓴다) */
  const DENIM = 0x37475c, OLIVE = 0x5c6146, INK = 0x3a3c40, BROWN = 0x5e4636, KHAKI = 0x8c7b5c, NAVY = 0x2f3b52, EARTH = 0x6f6247, DEEP = 0x4a4a42;
  const TONE = [                                              // [웃옷, [바지…], [조끼…], 자주 나오는 정도]
    [0x6b7350, [BROWN, INK, EARTH, DENIM], [0x6b5a3e, 0x2e3238], 3], [0x545640, [EARTH, DENIM, INK, KHAKI], [0x6b5a3e, 0x4d5340], 3], [0x33435c, [EARTH, KHAKI, OLIVE, INK], [0x34425a, 0x6b5a3e], 3],
    [0x3a3c40, [OLIVE, DENIM, EARTH, DEEP], [0x4d5340, 0x2e3238], 3], [0x3e5a49, [INK, BROWN, EARTH], [0x3c5546, 0x2e3238], 2], [0x556070, [NAVY, INK, BROWN], [0x3a4a5a, 0x2e3238], 2], [0x46525c, [OLIVE, INK, EARTH], [0x3a4a5a, 0x4d5340], 3],
    [0x8a7150, [INK, OLIVE, DENIM], [0x6b5a3e, 0x4d5340], 3], [0x5e4a3c, [DENIM, DEEP, KHAKI], [0x6b5a3e, 0x2e3238], 2], [0x7c4148, [INK, DENIM, DEEP], [0x2e3238, 0x34425a], 1], [0x2f5d62, [INK, EARTH, BROWN], [0x3a4a5a, 0x2e3238], 1], [0x8a3b2e, [DENIM, INK, DEEP], [0x2e3238, 0x4d5340], 1], [0x8b887c, [DENIM, OLIVE, INK], [0x4d5340, 0x34425a], 2]
  ];
  /* [옷, [하의…], [신발…], 쌀쌀한 날 옷인가, 몇 벌] 앞의 것은 봇도 입고, CIVIL은 내 차림을 뽑을 때만 나온다 */
  const KIT = [[2, [0, 8, 10], [5, 4], 1, 2], [3, [8, 11], [4], 0, 2], [20, [8, 0], [5, 4], 1, 2], [18, [8, 13], [5, 4], 1, 2], [21, [0, 11, 10], [4, 5, 0], 0, 2], [11, [8], [4, 5], 0, 2], [22, [0, 8], [5, 4], 1, 2], [23, [0], [4, 5], 0, 2], [0, [8, 0, 7], [5, 0], 1, 2], [15, [8, 11], [5, 4], 0, 2], [24, [8, 13], [5, 4], 0, 2],
    [27, [0, 11], [5, 4], 1, 2], [12, [8, 13], [5, 4], 0, 1], [28, [0, 11], [4, 5], 1, 1], [19, [0], [6, 5], 0, 1], [29, [11, 0], [5, 4], 0, 1], [17, [0, 11], [4, 5], 1, 1], [9, [0], [4], 1, 1], [7, [0], [4, 5], 0, 1], [26, [8, 0], [5, 4], 0, 1], [14, [0], [4], 1, 1]];
  const CIVIL = [[25, [0, 10], [0, 2, 7], 1, 2], [13, [11, 0], [5, 6], 0, 1], [16, [0], [7, 0], 0, 1], [1, [0], [2, 7], 1, 1], [5, [10, 0], [0, 7], 0, 1], [6, [3, 0], [3, 5], 0, 1], [10, [0, 3], [2, 5], 0, 1]];
  const BAG = [], BAGW = []; for (let r = 0; r < 2; r++) for (const k of KIT) if (k[4] > r) BAG.push(k); for (const k of KIT.concat(CIVIL)) for (let i = 0; i < k[4]; i++) BAGW.push(k); const TB = []; for (let r = 0; r < 3; r++) for (const t of TONE) if (t[3] > r) TB.push(t);
  /* 분대가 함께 쓰는 색: [강조색(모자·목도리·완장·헬멧), 배낭]. 0번 무리(내 분대)는 내가 고른 색을 따른다(tones) */
  const TEAM = [[0xc2a13f, 0x3e4a3a], [0x74393f, 0x30343a], [0x3d7480, 0x8a7a55], [0xb5652f, 0x36445a], [0xa08c5f, 0x7a4a2e], [0x2f5d8a, 0x30343a], [0x8a3b2e, 0x3e4a3a], [0x66704c, 0x8a7a55], [0xd28a3c, 0x30343a], [0x2f3f58, 0x7a4a2e], [0xc2a13f, 0x36445a], [0x74393f, 0x8a7a55]];
  G.teamTone = (t) => TEAM[((t % TEAM.length) + TEAM.length) % TEAM.length];
  /* 얼굴마다 대표 모습 말고도 어울리는 머리 모양 */
  const ALT = { 0: [7, 11, 30], 2: [7, 12, 11], 4: [30, 7, 13], 6: [16, 11, 27], 7: [7, 9, 30], 8: [7, 16, 31], 10: [5, 7, 27], 15: [11, 7, 5], 16: [5, 11, 29], 17: [16, 7, 11], 18: [7, 31, 13], 19: [7, 11, 12], 22: [7, 9, 11], 24: [11, 25, 24], 26: [7, 11, 30],
    1: [21, 4, 18], 3: [18, 4, 26], 5: [19, 4, 18], 9: [18, 21, 4], 11: [4, 18, 20], 12: [18, 21, 34], 13: [19, 18, 34], 14: [18, 4, 19], 20: [18, 34, 21], 21: [22, 24, 20], 23: [4, 21, 34], 25: [19, 4, 22], 27: [18, 4, 21] };
  /* 봇의 차례: 여자와 남자가 번갈아, 스물여덟 얼굴이 다 나온 뒤에 되풀이된다(두 번째부터는 다른 머리·다른 옷이라 같은 사람으로 보이지 않는다) */
  const ORDER = [7, 1, 18, 23, 4, 11, 24, 9, 17, 5, 0, 12, 22, 25, 8, 3, 15, 21, 2, 27, 26, 13, 6, 20, 19, 14, 10, 16];
  const TALL = { 8: 1, 11: 1, 15: 1, 17: 1, 23: 1, 25: 1, 29: 1 }, COLD = [25, 26, 23, 26], WARM = [23, 24, 22, 21, 28, 29, 28], PLAIN = [0, 0, 20, 3, 18, 28], HATS = { 9: 1, 22: 1, 23: 1, 24: 1, 25: 1, 27: 1 };
  /* R 주사위, n 몇 번째 사람인가(없으면 내 차림을 뽑는 것: 고르는 폭이 넓다) */
  function roll(R, n) {
    const pick = (l) => l[(R() * l.length) | 0], bot = typeof n === 'number', C = (G.PF && G.PF.CAST) || {}, m = ORDER.length, turn = bot ? (n / m) | 0 : 0;
    const face = bot ? ORDER[(((n + turn * 5) % m) + m) % m] : pick(ORDER), c = C[face] || { hat: 18, hair: 0x2a211b, skin: 0xe6bb94, acc: 0 }, man = !!G.sexOf({ face: face });
    /* 봇의 옷은 자루에서 차례로 꺼낸다: 곁에 선 사람끼리 같은 옷이 걸리지 않는다 */
    const K = bot ? BAG[(n * 5 + turn * 3) % BAG.length] : pick(BAGW), T = bot ? TB[(n * 11 + 2 + turn) % TB.length] : pick(TB), team = G.teamTone(bot ? (n < 3 ? 0 : 1 + (((n - 3) / 4) | 0)) : (R() * 12) | 0);
    const real = !!(G.PFR && G.PFR.real && G.PFR.photoHair && !(G.PF && G.PF.real === false)); let hat = (turn || R() < 0.25) && !real ? pick(ALT[face] || [c.hat]) : c.hat, hair = c.hair;      // 그림에서 온 머리카락은 그 얼굴의 대표 머리에만 있다
    let acc = R() < 0.62 ? pick(K[3] ? COLD : WARM) : c.acc || pick(PLAIN); if (man && acc === 20) acc = 0; if (acc === 22 && K[0] === 11) acc = 28; if (HATS[acc] && TALL[hat] && !real) hat = man ? 4 : 7; if (K[0] === 29 && acc === 26) acc = 24;
    return { jacket: T[0], helm: team[0], vest: pick(T[2]), pack: team[1], pants: pick(T[1]), skin: c.skin, hat: hat, hair: hair, acc: acc, outfit: K[0], bottom: pick(K[1]), shoes: pick(K[2]), face: face, body: pick(man ? [0, 2, 3, 0, 2, 6] : [0, 1, 0, 7, 0, 2]) };
  }
  const seeded = (n) => { let s = (Math.imul((n | 0) + 1, 0x9e3779b1) ^ 0x5bd1e995) >>> 0; const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f(); f(); return f; };
  G.randomLook = (n) => (typeof n === 'number' ? roll(seeded(n), Math.abs(n | 0)) : roll(typeof n === 'function' ? n : Math.random));
  /* 차림 묶음 → 차림 번호들. 표에 없는 색이면 가장 가까운 색으로 */
  G.lookIds = (o) => G.LOOK_KEYS.map((k) => {
    const L = G.LOOKS[k], v = o[k], i = L.indexOf(v); if (i >= 0 || G.LOOK_SHAPE[k] || typeof v !== 'number') return Math.max(0, i);
    let b = 0, bd = 1e9; L.forEach((c, j) => { if (c > 0xffffff || (k === 'pants' && !c)) return; const d = Math.abs((c >> 16) - (v >> 16)) + 1.4 * Math.abs(((c >> 8) & 255) - ((v >> 8) & 255)) + Math.abs((c & 255) - (v & 255)); if (d < bd) { bd = d; b = j; } }); return b;
  });
  /* VR에서 내려다보는 몸(vrbody.js)은 차림을 바꾸면 G.freeAvatar로 옛 몸을 지우는데 그 함수가 어디에도 없어 꾸미기 화면이 멈췄다: G.dropAvatar로 잇는다 */
  if (!G.freeAvatar) G.freeAvatar = (av) => { if (G.dropAvatar) G.dropAvatar(av); };
  G.rollLook = function (keys) { const v = G.lookIds(G.randomLook()); G.LOOK_KEYS.forEach((k, i) => { if (!keys || keys.indexOf(k) >= 0) G.profile.look[i] = v[i]; }); G.saveProfile(); };
  /* 처음 온 사람의 차림: 남녀 고루, 대표 모습 그대로의 얼굴에 들판에 어울리는 한 벌. 바꾸기 전까지 이 모습이다 */
  G.starterLook = function () { const PR = G.profile, v = G.lookIds(G.randomLook((3 + Math.random() * 25) | 0)); if (!PR.fresh) return; G.LOOK_KEYS.forEach((k, i) => { PR.look[i] = v[i]; }); delete PR.fresh; };
  /* 분대는 같은 강조색과 배낭 색을 쓴다: 내 분대는 내가 고른 색, 나머지는 분대마다. 차림이 만들어질 때의 짝(넷씩)과 다르게 짜인 판에서만 다시 칠한다 */
  G.squadTones = function (live) {
    const P = G.player, me = G.lookOf(G.profile.look), mine = [me.helm, me.pack], A = G.AV; if (!A || !A.recolor) return;
    /* 내 분대원은 나와 다른 사람이어야 한다: 얼굴이 겹치면 같은 성별의 다른 사람으로 */
    if (!live && G.PF && G.PF.CAST) for (let i = 0; i < 3; i++) {
      const L = G.bots[i] && G.bots[i].av.look; if (!L || L.face !== me.face) continue;
      const f = (G.sexOf(L) ? [20, 27] : [19, 2]).find((x) => x !== me.face), c = G.PF.CAST[f]; A.recolor(G.bots[i].av, { face: f, hat: c.hat, hair: c.hair, skin: c.skin });
    }
    G.bots.forEach((b, i) => { const t = live ? (G.sq && G.sq.on && b.team >= 0 ? (b.team === P.team ? mine : G.teamTone(b.team)) : null) : i < 3 ? mine : null, L = b.av && b.av.look; if (t && L && (L.helm !== t[0] || L.pack !== t[1])) A.recolor(b.av, { helm: t[0], pack: t[1] }); });
  };
  G.on('match', () => G.squadTones(true));
  /* 얼굴의 이름은 배역표(pfcast.js)를 따른다. 옛 이름 가운데 뜻이 바뀐 것도 여기서 고친다(꾸미기 화면과 헤드셋 메뉴가 함께 쓴다) */
  /* 얼굴을 고른다: 머리·머리 색·살빛이 앞 얼굴의 대표 모습 그대로였으면 새 얼굴의 것으로 함께 바꾼다(따로 고른 것은 그대로 둔다) */
  G.pickFace = (j) => {
    const PR = G.profile, C = (G.PF && G.PF.CAST) || {}, KS = G.LOOK_KEYS, at = (k) => KS.indexOf(k), was = C[G.LOOKS.face[PR.look[at('face')]]], now = C[G.LOOKS.face[j]], sx = (G.FACE_SEX || {})[G.LOOKS.face[PR.look[at('face')]]]; PR.look[at('face')] = j; if (!was || !now) return;
    const l = G.lookOf(PR.look), of = (c) => G.lookIds(Object.assign({}, l, { hat: c.hat, hair: c.hair, skin: c.skin })), a = of(was), n = of(now), h = at('hat');
    if (PR.look[h] === a[h] || (G.LOOKS.hat[PR.look[h]] > 3 && G.FACE_SEX[G.LOOKS.face[PR.look[at('face')]]] !== sx)) PR.look[h] = n[h];      // 여자 얼굴에서 남자 얼굴로(또는 거꾸로) 넘어갈 때도 새 얼굴의 머리로
    for (const k of ['hair', 'skin']) if (PR.look[at(k)] === a[at(k)]) PR.look[at(k)] = n[at(k)];
  };
  G.lookNames = () => {
    const C = G.LOOK_COLORS, K = (G.PF && G.PF.CAST) || {}; if (!C.face || !G.FACE_SEX) return;
    G.LOOKS.face.forEach((f) => { if (K[f]) C.face[f] = (G.FACE_SEX[f] ? '남 · ' : '여 · ') + K[f].ko; });
    Object.assign(C.hat, { 0: '방탄모', 8: '낮은 양 갈래 묶음', 10: '일자 앞머리 긴 머리', 14: '늘어뜨린 양 갈래', 15: '양옆 반묶음', 17: '양옆 올림머리', 24: '촘촘히 땋은 머리', 26: '층 낸 머리', 27: '아주 짧은 층머리', 33: '숱 적은 짧은 머리' });
    Object.assign(C.acc, { 1: '펠트 머리띠', 6: '가죽 머리띠와 허리 장식', 7: '꼰 머리띠와 허리 장식', 8: '넓은 머리띠와 허리 장식', 10: '펠트 모자', 11: '이마등', 12: '집게 머리핀' });
  };
  G.on('init', G.lookNames);
})();
