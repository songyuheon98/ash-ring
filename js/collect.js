/* 잿빛 고리 · collect — 모음: 총 마감, 장식 고리, 몸짓, 자국, 이름판. 모두 경기에서 얻는다(레벨·훈장·전적). 사고파는 것도, 뽑기도 없다.
   여기에는 목록과 얻는 조건, 무엇을 골랐는지, 새로 얻은 표시만 있다. 그림은 skins.js·charm.js·emote.js·spray.js·banner.js, 화면은 skinui.js.
   저장(PR.col): eq 고른 것, got 이미 알린 것(id를 이어 붙인 글), nw 아직 들여다보지 않은 새것. 가졌는지는 저장하지 않고 전적에서 그때그때 셈한다(예전 기록도 그대로 이어진다) */
(function () {
  'use strict';
  const G = window.G, PR = G.profile, st = PR.st;
  /* 등급: 색이 아니라 이름과 눈금의 수(1~4)로 알아본다 */
  const GR = ['', '손때', '공방', '명장', '섬의 보물'];
  /* 얻는 조건: 'lv:레벨' · 'md:훈장' · 'st:전적 이름:값' · 'gk:총,총:처치' · 'pl:가 본 곳' · 'mc:훈장 수' · ''(처음부터) */
  const it = (kind, id, name, g, how, d) => Object.assign({ kind: kind, id: id, name: name, g: g, how: how }, d || {});

  /* 총 마감 서른여섯. m 무늬, c 세 가지 색(바탕·무늬·끝점), s 1 m에 무늬가 몇 번, w 닳음, sh 윤, pe 자개빛, gl 끝점이 스스로 내는 빛, r 무늬를 눕힌 각, gd 바탕에 구름처럼 번지는 빛깔(양수: 둘째 색, 음수: 셋째 색), em 새김의 깊이(없으면 등급대로) */
  const S = (id, name, g, how, m, c, s, w, sh, x) => it('skin', id, name, g, how, Object.assign({ m: m, c: c, s: s, w: w, sh: sh, pe: 0, gl: 0, r: 0 }, x || {}));
  const SKINS = [
    S('haul', '그물코', 1, '', 'net', [0x6f6a4e, 0xc9bd92, 0x35362a], 7, 0.55, 0.25),
    S('path', '돌담길', 1, '', 'stone', [0x63696b, 0x23282a, 0x8d9a63], 6, 0.5, 0.15),
    S('hull', '뱃전 칠', 1, '', 'hull', [0x2c6288, 0xdfe4df, 0x7a3322], 4.6, 0.75, 0.4),
    S('drift', '떠밀린 나무', 1, 'lv:2', 'grain', [0x8a7458, 0x523f2e, 0xb9a688], 5, 0.45, 0.2),
    S('rain', '빗발', 1, 'lv:4', 'rain', [0x43545c, 0x8fa5ab, 0xd6dfe0], 6, 0.5, 0.35),
    S('eel', '잘피밭', 1, 'lv:6', 'grass', [0x1f4448, 0x5c927e, 0xc3cf92], 5.5, 0.45, 0.35),
    S('twine', '밧줄', 1, 'st:games:5', 'rope', [0xa68c5e, 0x574428, 0xdcc99c], 8, 0.4, 0.15),
    S('paper', '종이 조각보', 1, 'lv:8', 'patch', [0xd8cfba, 0x9fb2b0, 0xc28a5a], 5, 0.5, 0.15),
    S('gull', '물새 발자국', 1, 'pl:8', 'foot', [0xbfb69c, 0x4d4a3d, 0x9b9275], 6, 0.45, 0.2),
    S('peel', '귤껍질', 2, 'lv:10', 'peel', [0xdf7d22, 0xf4b552, 0xf8e8c4], 6, 0.35, 0.6),
    S('buck', '메밀꽃 들', 2, 'st:kills:25', 'blossom', [0x4d5c44, 0xf4f1e8, 0xd9a03c], 6, 0.35, 0.35),
    S('night', '밤 그물', 2, 'gk:rifle,burst:15', 'net', [0x18263a, 0x7fa3b0, 0xeac768], 7, 0.35, 0.5),
    S('chart', '옛 해도', 2, 'pl:20', 'chart', [0xe2d6b6, 0x3d5a66, 0xb5532f], 4.4, 0.4, 0.2),
    S('sulph', '유황 결정', 2, 'st:nadeDmg:500', 'crystal', [0x4d4636, 0xe6cf3c, 0xfaf4bd], 5.5, 0.35, 0.7),
    S('lamp', '폭풍 등', 2, 'st:storm:90', 'lantern', [0x223139, 0xe8b24a, 0x9fb2b4], 5, 0.4, 0.45),
    S('basalt', '주상절리', 2, 'lv:12', 'basalt', [0x4a5156, 0x16191b, 0x8b979d], 6, 0.35, 0.5),
    S('dawn', '새벽 연락선', 2, 'st:sqGames:10', 'hull', [0xe9e5d8, 0x1f4d69, 0xdda42f], 4.6, 0.45, 0.6),
    S('camel', '동백', 2, 'st:revives:10', 'camellia', [0x26352f, 0xb93a3e, 0xf3dc9a], 5, 0.3, 0.5),
    S('quill', '물새 깃', 2, 'st:fly:5000', 'feather', [0x6c7a80, 0xd3dada, 0x27313a], 6, 0.35, 0.4),
    S('rings', '잿빛 고리', 3, 'st:wins:1', 'rings', [0x2b2f32, 0xb1b6b8, 0xe8652f], 5, 0.25, 0.7),
    S('moon', '달빛 물결', 3, 'lv:20', 'wave', [0x12233a, 0x6d97b8, 0xf4f1dc], 5, 0.2, 0.9, { pe: 0.25, gd: 0.3 }),
    S('silk', '비단 조각보', 3, 'st:miss:10', 'patch', [0x2d4368, 0xd9b65c, 0xece4d0], 5, 0.18, 0.85, { pe: 0.15 }),
    S('amber', '호박 결정', 3, 'st:heads:15', 'crystal', [0x38281b, 0xd98a28, 0xffdd92], 5.5, 0.2, 1),
    S('whale', '고래 길', 3, 'st:walk:15000', 'chart', [0x102a38, 0x7fc0c8, 0xf2d88e], 4.4, 0.2, 0.7),
    S('scale', '은비늘', 3, 'gk:sniper,dmr:15', 'scale', [0x54656f, 0xb9c9d0, 0xeef4f2], 7, 0.2, 1, { pe: 0.3 }),
    S('starry', '별마루', 3, 'lv:24', 'star', [0x141a30, 0x8fa0d0, 0xf8ebb8], 5, 0.2, 0.8, { gl: 0.3, gd: 0.5 }),
    S('snowc', '눈 속의 동백', 3, 'st:sqWins:1', 'camellia', [0xe6e8e4, 0xa82c3a, 0xdcab45], 5, 0.18, 0.6),
    S('braid', '금실 밧줄', 3, 'gk:smg,pdw:20', 'rope', [0xc3963a, 0x1c2028, 0xf3e0a6], 8, 0.18, 0.95),
    S('magma', '용암 금', 4, 'lv:35', 'crack', [0x1d1c1d, 0xc7431b, 0xffc45e], 5, 0.12, 0.6, { gl: 0.75 }),
    S('nacre', '자개', 4, 'mc:20', 'scale', [0xe2ddd2, 0xb9d2cd, 0xeed8cf], 6, 0.06, 1.2, { pe: 0.5 }),
    S('eclip', '재의 눈', 4, 'st:wins:10', 'rings', [0x101215, 0x4a5057, 0xf5a642], 5, 0.1, 1, { gl: 0.6, gd: -0.42 }),
    S('gilt', '금박 해도', 4, 'md:map', 'chart', [0x14302f, 0xd3a94a, 0xf8eab8], 4.4, 0.08, 1.2, { em: 1.6 }),
    S('keeper', '등대지기', 4, 'st:sqWins:5', 'lantern', [0xf0ece0, 0x9c3423, 0xffd46a], 5, 0.1, 0.8, { gl: 0.4 }),
    S('aurum', '황금 주상절리', 4, 'lv:50', 'basalt', [0xc99b38, 0x231f18, 0xfbe9ae], 6, 0.08, 1.4),
    S('deep', '물숨', 4, 'st:revives:30', 'grass', [0x0a2230, 0x2d8a8f, 0xc4f2e2], 5.5, 0.08, 0.9, { pe: 0.45, gl: 0.3 }),
    S('comet', '꼬리별', 4, 'st:kills:150', 'comet', [0x120f2a, 0x6b62cf, 0xfff2c8], 4.2, 0.06, 1, { pe: 0.4, gl: 0.8, gd: 0.95 })
  ];
  const C = (id, name, g, how) => it('charm', id, name, g, how);
  const CHARMS = [C('knot', '매듭', 1, ''), C('buoy', '부표', 1, 'lv:3'), C('tang', '감귤', 1, 'st:games:3'), C('conch', '소라', 1, 'lv:7'), C('cairn', '돌탑', 2, 'pl:15'), C('bell', '종', 2, 'lv:14'),
    C('fish', '은빛 물고기', 2, 'st:top5:5'), C('compas', '나침반', 2, 'st:walk:8000'), C('pouch', '씨앗 주머니', 3, 'st:healed:1500'), C('bird', '물새', 3, 'lv:22'), C('light', '작은 등불', 3, 'st:storm:240'), C('ring', '재 고리', 4, 'st:wins:3')];
  const E = (id, name, g, how) => it('emote', id, name, g, how);
  const EMOTES = [E('hi', '손 흔들기', 1, ''), E('thanks', '고마워요', 1, ''), E('come', '이리 와요', 1, ''), E('sit', '앉아 쉬기', 1, ''), E('clap', '박수', 1, ''), E('no', '고개 젓기', 1, ''), E('stop', '멈춰요', 1, ''), E('ok', '좋아요', 1, ''), E('salute', '경례', 1, ''),
    E('far', '멀리 살피기', 1, 'lv:2'), E('stretch', '기지개', 1, 'lv:3'), E('shrug', '어깨 으쓱', 1, 'lv:5'), E('lace', '신발 끈 묶기', 1, 'lv:7'), E('bow', '정중한 인사', 1, 'st:games:4'), E('point', '저쪽이에요', 2, 'lv:9'),
    E('warm', '손 녹이기', 2, 'st:storm:45'), E('dust', '재 털기', 2, 'st:games:12'), E('think', '생각 중', 2, 'lv:13'), E('jump', '승리의 점프', 2, 'st:top5:3'), E('laugh', '배꼽 잡기', 2, 'mc:5'),
    E('step', '돌담 스텝', 2, 'lv:11'), E('tide', '밀물 춤', 3, 'lv:18'), E('whirl', '고리 돌기', 4, 'st:wins:1')];
  const Y = (id, name, g, how) => it('spray', id, name, g, how);
  const SPRAYS = [Y('ring', '고리', 1, ''), Y('here', '여기', 1, ''), Y('warn', '조심', 1, ''), Y('tang', '감귤', 1, ''), Y('arrow', '저쪽', 1, 'lv:2'), Y('light', '등대', 1, 'lv:4'), Y('gull', '물새', 1, 'lv:5'), Y('heart', '마음', 1, 'st:revives:1'),
    Y('anchor', '닻', 1, 'lv:9'), Y('cat', '돌담 고양이', 1, 'st:vaults:25'), Y('boot', '닳은 장화', 1, 'st:walk:4000'), Y('ship', '연락선', 1, 'st:sqGames:3'), Y('peak', '분화구', 2, 'lv:11'), Y('tea', '찻잔', 2, 'st:healed:600'), Y('flag', '깃발', 2, 'lv:15'), Y('flower', '메밀꽃', 2, 'lv:17'),
    Y('storm', '소용돌이', 2, 'st:storm:120'), Y('fish', '물고기', 2, 'pl:12'), Y('stone', '웃는 돌', 2, 'lv:21'), Y('crate', '보급 상자', 2, 'st:crates:4'), Y('moon', '달과 별', 3, 'lv:26'), Y('lamp', '폭풍 등', 3, 'mc:10'), Y('whale', '고래', 3, 'pl:30'), Y('crown', '재의 왕관', 4, 'st:wins:2')];
  /* 이름판: 무늬 + 테두리 + 색 한 쌍([바탕, 무늬, 이름]) */
  const M = (id, name, g, how) => it('motif', id, name, g, how), F = (id, name, g, how) => it('frame', id, name, g, how), K = (id, name, g, how, c) => it('pair', id, name, g, how, { c: c });
  const MOTIFS = [M('contour', '등고선', 1, ''), M('wave', '물결', 1, ''), M('net', '그물', 1, 'lv:3'), M('rain', '빗발', 1, 'lv:5'), M('stone', '돌담', 1, 'pl:5'), M('tang', '감귤', 2, 'lv:10'), M('light', '등대', 2, 'st:storm:60'), M('basalt', '주상절리', 2, 'lv:16'),
    M('gull', '물새 떼', 2, 'st:fly:3000'), M('blossom', '메밀꽃', 2, 'st:miss:5'), M('rings', '고리', 3, 'lv:23'), M('star', '별마루', 3, 'st:longest:120'), M('camel', '동백', 3, 'st:sqWins:2'), M('crater', '재오름', 4, 'lv:40')];
  const FRAMES = [F('plain', '민테', 1, ''), F('line', '홑줄', 1, ''), F('twin', '겹줄', 1, 'lv:6'), F('stitch', '바느질', 2, 'lv:12'), F('rope', '밧줄', 2, 'st:games:20'), F('tooth', '톱니', 3, 'st:kills:60'), F('knot', '매듭 귀', 4, 'mc:15')];
  const PAIRS = [K('slate', '먹빛과 종이', 1, '', [0x1b2a33, 0x5d7682, 0xeef3f1]), K('paper', '종이와 먹', 1, '', [0xdfe6e3, 0x9fb0b2, 0x14222b]), K('ember', '숯과 불씨', 1, 'lv:4', [0x231d1b, 0xc4532e, 0xffe9d6]), K('sea', '깊은 물과 거품', 1, 'lv:8', [0x0f3a4a, 0x4fa0ac, 0xf0f7f4]),
    K('sand', '모래와 밤', 1, 'st:games:8', [0xcdbd96, 0x8f7c52, 0x1d1a14]), K('tang', '귤과 흰 꽃', 2, 'lv:13', [0xc96a14, 0xf5b95a, 0xfff8e6]), K('moss', '이끼와 돌', 2, 'pl:18', [0x3a4632, 0x93a071, 0xf2f3e6]), K('steel', '쇠와 하늘', 2, 'lv:19', [0x36434f, 0x86a9c4, 0xf3f7fa]),
    K('night', '밤과 금박', 3, 'lv:28', [0x10131f, 0xc39a45, 0xfbeec2]), K('ash', '재와 용암', 4, 'st:wins:5', [0x2a2a2c, 0xf08a3c, 0xffffff])];
  const LIST = { skin: SKINS, charm: CHARMS, emote: EMOTES, spray: SPRAYS, motif: MOTIFS, frame: FRAMES, pair: PAIRS }, IX = {}, ALL = [];
  const KN = { skin: '총 마감', charm: '장식 고리', emote: '몸짓', spray: '벽 그림', motif: '이름판 무늬', frame: '이름판 테두리', pair: '이름판 색' };
  for (const k in LIST) for (const x of LIST[k]) { IX[k + '.' + x.id] = x; ALL.push(x); }
  G.SKINS = SKINS; G.CHARMS = CHARMS; G.EMOTES = EMOTES; G.SPRAYS = SPRAYS;

  /* ───── 얻는 조건 ───── */
  const nf = (n) => Math.round(n).toLocaleString('ko-KR'), km = (n) => (n >= 1000 ? (n / 1000).toFixed(n % 1000 && n < 10000 ? 1 : 0) + ' km' : Math.round(n) + ' m');
  const TX = { games: (n) => '경기 ' + n + '판 치르기', kills: (n) => '상대 ' + n + '명 처치', wins: (n) => n + '번 우승', sqWins: (n) => '분대전 ' + n + '번 우승', sqGames: (n) => '분대전 ' + n + '판 치르기', top5: (n) => '5위 안에 ' + n + '번 들기', storm: (n) => '폭풍 속에서 모두 ' + n + '초 버티기',
    heads: (n) => '머리를 맞혀 ' + n + '명 처치', walk: (n) => '두 발로 모두 ' + km(n) + ' 걷기', fly: (n) => '하늘에서 모두 ' + km(n) + ' 날기', revives: (n) => '분대원 ' + n + '번 일으켜 세우기', miss: (n) => '오늘의 임무 ' + n + '번 마치기', nadeDmg: (n) => '수류탄으로 피해 ' + nf(n) + ' 주기',
    crates: (n) => '보급 상자 ' + n + '개 열기', vaults: (n) => '담과 상자 ' + n + '번 넘기', healed: (n) => '회복 물품으로 체력 ' + nf(n) + ' 채우기', longest: (n) => n + ' m 밖의 상대 처치' };
  const medal = (id) => (G.MEDALS || []).find((m) => m.id === id);
  const places = () => { let n = 0; for (const p of G.POI || []) if (PR.seen[p.id]) n++; return n; };
  /* [지금 값, 목표, 0~1, 조건을 적은 글, 값을 적은 글] */
  function prog(x) {
    const h = x.how; if (!h) return [1, 1, 1, '처음부터 가지고 있음', ''];
    const a = h.split(':'); let v = 0, g = +a[a.length - 1] || 1, t = '', f = nf;
    if (a[0] === 'lv') { v = G.levelOf(st.xp).lv; t = '레벨 ' + g + ' 달성'; }
    else if (a[0] === 'st') { v = st[a[1]] || 0; t = TX[a[1]] ? TX[a[1]](g) : a[1]; if (a[1] === 'walk' || a[1] === 'fly') f = km; }
    else if (a[0] === 'gk') { for (const k of a[1].split(',')) v += (PR.guns[k] || [0])[0]; t = a[1].split(',').map((k) => (G.WEAPONS[k] || { name: k }).name).join('·') + '으로 ' + g + '명 처치'; t = t.replace(/([가-힣])으로/, (m, c) => { const j = (c.charCodeAt(0) - 0xac00) % 28; return c + (j === 0 || j === 8 ? '로' : '으로'); }); }
    else if (a[0] === 'pl') { v = places(); t = '이름난 곳 ' + g + '군데 가 보기'; }
    else if (a[0] === 'mc') { v = Object.keys(PR.md).length; t = '훈장 ' + g + '개 받기'; }
    else if (a[0] === 'md') { const m = medal(a[1]), p = m ? G.medalProg(m) : [0, 1]; if (PR.md[a[1]]) { v = g = p[1]; } else { v = p[0]; g = p[1]; } t = m ? '훈장 ‘' + m.name + '’ 받기' : ''; }
    v = Math.min(v, g); return [v, g, g ? v / g : 0, t, f(v) + ' / ' + f(g)];
  }
  const has = (x) => !!x && (CO.all || prog(x)[2] >= 1);      // CO.all: 시험용(모두 열기)
  const CO = (G.COL = { GR: GR, KN: KN, LIST: LIST, ALL: ALL, all: false, prog: prog, has: has, item: (k, id) => IX[k + '.' + id] || null, km: km });

  /* ───── 고른 것 ───── */
  const DEF = { em: ['hi', 'thanks', 'come', 'stop', 'ok', 'sit', 'clap', 'no'], sp: ['ring', 'here', 'warn', 'tang'], bn: ['contour', 'line', 'slate'] };
  const own = (k, id) => { const x = IX[k + '.' + id]; return x && has(x) ? id : ''; };
  (function load() {
    const c = PR.col && typeof PR.col === 'object' ? PR.col : {}, q = c.eq && typeof c.eq === 'object' ? c.eq : {}, sk = {}, s = q.sk && typeof q.sk === 'object' ? q.sk : {}, str = (v) => (typeof v === 'string' ? v : '');
    for (const g of ['*'].concat(Object.keys(G.WEAPONS || {}))) if (IX['skin.' + str(s[g])] || (g !== '*' && s[g] === '-')) sk[g] = s[g];      // '-': 이 총만 민무늬
    const pick = (a, k, n, d) => { const o = []; for (const v of Array.isArray(a) ? a : d) if (typeof v === 'string' && IX[k + '.' + v] && o.indexOf(v) < 0 && o.length < n) o.push(v); return o.length ? o : d.slice(); };
    const b = Array.isArray(q.bn) ? q.bn : [];
    PR.col = { eq: { sk: sk, ch: IX['charm.' + str(q.ch)] ? q.ch : '', em: pick(q.em, 'emote', 8, DEF.em), sp: pick(q.sp, 'spray', 6, DEF.sp), bn: [['motif', 0], ['frame', 1], ['pair', 2]].map((z) => (IX[z[0] + '.' + str(b[z[1]])] ? b[z[1]] : DEF.bn[z[1]])), wn: IX['emote.' + str(q.wn)] ? q.wn : '' },
      got: str(c.got).slice(0, 2400), nw: (Array.isArray(c.nw) ? c.nw : []).filter((v) => typeof v === 'string' && IX[v]).slice(0, 60) };
  })();
  const Q = PR.col.eq;
  let known = null;                                          // 이미 알린 것들
  /* 처음 열 때(예전부터 하던 사람도)에는 지금 가진 것을 조용히 적어 둔다: 옛 기록만으로 얻은 것은 한꺼번에 떠들지 않고 '새것' 표시만 붙인다 */
  function start() {
    const first = !PR.col.got; known = new Set(PR.col.got ? PR.col.got.split(' ') : []);
    for (const x of ALL) if (!known.has(x.kind + '.' + x.id) && has(x)) { known.add(x.kind + '.' + x.id); if (x.how && (first ? st.games > 0 : true)) mark(x); }
    PR.col.got = Array.from(known).join(' ');
  }
  const mark = (x) => { const k = x.kind + '.' + x.id; if (PR.col.nw.indexOf(k) < 0) PR.col.nw.push(k); };
  /* 새로 얻은 것이 있는지 본다. 얻은 것들을 돌려준다(전적이 바뀐 뒤 부른다) */
  CO.check = function () {
    if (!known) start();
    if (CO.all) return [];
    const got = [];
    for (const x of ALL) { const k = x.kind + '.' + x.id; if (known.has(k) || !has(x)) continue; known.add(k); mark(x); got.push(x); }
    if (got.length) { PR.col.got = Array.from(known).join(' '); G.emit('collect', got); }
    return got;
  };
  /* 아직 못 얻은 것 가운데 가장 가까운 것부터(결과 화면의 한마디, 모음의 '얻을 것') */
  CO.near = (L) => (L || ALL).filter((x) => !has(x)).map((x) => [x, prog(x)[2]]).sort((a, b) => b[1] - a[1] || a[0].g - b[0].g).map((q) => q[0]);
  CO.seeAll = function (kinds) { const n = PR.col.nw.length; PR.col.nw = PR.col.nw.filter((k) => kinds.indexOf(k.split('.')[0]) < 0); if (PR.col.nw.length !== n) G.saveProfile(); };
  CO.isNew = (x) => PR.col.nw.indexOf(x.kind + '.' + x.id) >= 0;
  CO.news = (kind) => PR.col.nw.filter((k) => !kind || k.startsWith(kind + '.')).length;
  CO.look = function (x) { const i = PR.col.nw.indexOf(x.kind + '.' + x.id); if (i < 0) return false; PR.col.nw.splice(i, 1); G.saveProfile(); return true; };
  CO.count = (kind) => { let n = 0, a = 0; for (const x of LIST[kind]) { a++; if (has(x)) n++; } return [n, a]; };

  /* 총 gun(없으면 '*' 모든 총)에 마감 id를 쓴다. ''면 벗긴다 */
  CO.setSkin = function (id, gun) {
    gun = gun || '*'; if (id && !own('skin', id)) return false;
    if (gun === '*') { for (const k in Q.sk) delete Q.sk[k]; if (id) Q.sk['*'] = id; }
    else if (id) Q.sk[gun] = id; else if (Q.sk['*']) Q.sk[gun] = '-'; else delete Q.sk[gun];
    if (gun !== '*' && Q.sk[gun] === Q.sk['*']) delete Q.sk[gun];
    done(); return true;
  };
  CO.skinFor = (gun) => { const a = Q.sk[gun], id = a === '-' ? '' : a || Q.sk['*'] || ''; return id && own('skin', id) ? id : ''; };
  CO.setCharm = (id) => { if (id && !own('charm', id)) return false; Q.ch = id || ''; done(); return true; };
  CO.charm = () => own('charm', Q.ch);
  /* 몸짓 바퀴(여덟 칸까지)와 자국 바퀴(여섯 칸까지): 넣고 빼기 */
  CO.fav = function (kind, id) {
    const a = kind === 'emote' ? Q.em : Q.sp, max = kind === 'emote' ? 8 : 6, i = a.indexOf(id);
    if (i >= 0) { if (a.length > 1) a.splice(i, 1); else return false; } else { if (!own(kind, id)) return false; if (a.length >= max) a.shift(); a.push(id); }
    done(); return true;
  };
  CO.isFav = (kind, id) => (kind === 'emote' ? Q.em : Q.sp).indexOf(id) >= 0;
  CO.favs = (kind) => (kind === 'emote' ? Q.em : Q.sp).filter((id) => own(kind, id)).map((id) => IX[kind + '.' + id]);
  CO.setWin = (id) => { if (id && !own('emote', id)) return false; Q.wn = id || ''; done(); return true; };
  CO.win = () => own('emote', Q.wn);
  CO.setBanner = function (kind, id) { if (!own(kind, id)) return false; Q.bn[kind === 'motif' ? 0 : kind === 'frame' ? 1 : 2] = id; done(); return true; };
  CO.banner = () => [own('motif', Q.bn[0]) || 'contour', own('frame', Q.bn[1]) || 'line', own('pair', Q.bn[2]) || 'slate'];
  function done() { CO.ver++; G.saveProfile(); G.emit('cosmetic'); }
  CO.ver = 1;

  /* ───── 다른 사람에게 보낼 꾸러미와 받은 꾸러미 검사 ───── */
  CO.pack = () => { const sk = []; for (const k in Q.sk) { const id = Q.sk[k]; if (id === '-' || own('skin', id)) sk.push(k + ':' + id); } return { k: sk.join(','), c: CO.charm(), b: CO.banner().join(','), v: CO.win(), h: PR.title || '', l: G.levelOf(st.xp).lv }; };
  CO.unpack = function (d) {
    const s = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), o = { sk: {}, ch: '', bn: ['contour', 'line', 'slate'], wn: '', ti: '', lv: 0 };
    if (!d || typeof d !== 'object') return o;
    for (const q of s(d.k, 260).split(',').slice(0, 14)) { const a = q.split(':'); if ((a[0] === '*' || Object.prototype.hasOwnProperty.call(G.WEAPONS, a[0])) && (a[1] === '-' || Object.prototype.hasOwnProperty.call(IX, 'skin.' + a[1]))) o.sk[a[0]] = a[1]; }
    const ok = (k, v) => Object.prototype.hasOwnProperty.call(IX, k + '.' + v);
    if (ok('charm', s(d.c, 12))) o.ch = d.c;
    if (ok('emote', s(d.v, 12))) o.wn = d.v;
    const b = s(d.b, 40).split(','); ['motif', 'frame', 'pair'].forEach((k, i) => { if (ok(k, b[i])) o.bn[i] = b[i]; });
    o.ti = G.titleOf ? G.titleOf(s(d.h, 12)) : ''; o.lv = Math.max(0, Math.min(99, d.l | 0));
    return o;
  };
  /* 봇의 꾸밈: 이름으로 정해지고 판이 바뀌어도 같다. 셋 가운데 하나는 아무것도 바르지 않는다 */
  CO.ofName = function (name) {
    let h = 2166136261; for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619) >>> 0;
    const r = G.mulberry(h || 1), o = { sk: {}, ch: '', bn: [MOTIFS[(r() * MOTIFS.length) | 0].id, FRAMES[(r() * FRAMES.length) | 0].id, PAIRS[(r() * PAIRS.length) | 0].id], wn: ['jump', 'clap', 'step', 'tide', 'laugh', 'whirl', 'hi'][(r() * 7) | 0], ti: '', lv: 1 + ((r() * r() * 48) | 0) };
    const top = o.lv > 34 ? 4 : o.lv > 18 ? 3 : o.lv > 7 ? 2 : 1, L = SKINS.filter((x) => x.g <= top && x.g >= top - 1);
    if (r() < 0.66) o.sk['*'] = L[(r() * L.length) | 0].id;
    if (r() < 0.4) o.ch = CHARMS[(r() * CHARMS.length) | 0].id;
    const T = G.REWARDS.filter((q) => q[1] === 'title' && q[0] <= o.lv); if (T.length && r() < 0.8) o.ti = T[(r() * T.length) | 0][3];
    return o;
  };
  /* 누구의 꾸밈인가: 나, 봇, 다른 사람 */
  const mine = { ver: 0, c: null };
  CO.of = function (who) {
    if (!who || who === G.player) { if (mine.ver !== CO.ver) { mine.ver = CO.ver; mine.c = { sk: Q.sk, ch: CO.charm(), bn: CO.banner(), wn: CO.win(), ti: '', lv: 0 }; } mine.c.ti = G.titleName(); mine.c.lv = G.levelOf(st.xp).lv; return mine.c; }
    if (!who.cos) who.cos = who.isBot ? CO.ofName(who.name || 'bot') : CO.unpack(null);
    return who.cos;
  };

  /* 레벨 보상에 모음의 것도 넣는다(기록 화면과 결과 화면이 이 목록을 읽는다) */
  for (const x of ALL) if (/^lv:/.test(x.how)) G.REWARDS.push([+x.how.slice(3), x.kind, x.id, x.name]);
  G.REWARDS.sort((a, b) => a[0] - b[0]);
  G.on('init', start);
  G.on('recorded', (R, gain) => { const g = CO.check(); if (gain) gain.got = g; if (g.length) G.saveProfile(); });
  G.onProfile(() => { if (known && G.state === 'title') CO.check(); });
})();
