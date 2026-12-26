/* 잿빛 고리 · items — 무기 제원, 바닥에 놓인 물자, 줍기(가까이 가면 자동) */
(function () {
  'use strict';
  const G = window.G;

  /* 무기 제원.
     slot: 차는 자리(long 긴 총 두 자루 · side 보조 총 하나 · melee 근접 하나), ammo: 쓰는 탄약, modes: 발사 방식(맨 앞이 처음 방식)
     pref: 봇이 그 무기로 싸울 때 유지하려는 거리, far: 봇의 명중률이 떨어지는 거리, adsK·steadyK: 조준(PC)·양손 견착(VR) 때 퍼짐에 곱하는 값(없으면 0.45·0.5)
     draw: 꺼내 드는 시간, aim: 조준이 붙는 빠르기, move: 들고 걷는 빠르기, brace: 앉거나 엎드려 가만히 있을 때 퍼짐·반동에 곱하는 값(양각대)
     semi: 단발로 돌렸을 때의 분당 발 수, burst·gap: 점사 발 수와 점사 사이 쉬는 시간, shellT: 한 발씩 채우는 시간(쏘면 멈춘다)
     세기의 기준: 2단계 조끼(40%)를 입은 몸통을 다 맞혔을 때 쓰러지는 시간이 알맞은 거리에서 자동 총 0.55~0.72초, 산탄총 0.6~0.75초, 지정사수·리볼버 0.6~0.8초.
     빠른 총은 가까이에서만 세고(피해가 일찍 줄고 많이 튄다), 느린 총은 멀리까지 간다 */
  G.WEAPONS = {
    pistol:   { name: '권총',         slot: 'side', ammo: 'small', modes: ['single'],         dmg: 25,  rpm: 340, auto: false, mag: 12, reload: 1.2, spread: 0.012,  range: 100, pellets: 1, kick: 0.5,  pref: 14, draw: 0.28, aim: 21, move: 1 },
    smg:      { name: '기관단총',     slot: 'long', ammo: 'small', modes: ['auto', 'single'], dmg: 17,  rpm: 760, auto: true,  mag: 30, reload: 1.7, spread: 0.022,  range: 95,  pellets: 1, kick: 0.3,  pref: 16, draw: 0.38, aim: 18, move: 0.99, semi: 460 },
    rifle:    { name: '돌격소총',     slot: 'long', ammo: 'mid',   modes: ['auto', 'single'], dmg: 27,  rpm: 560, auto: true,  mag: 30, reload: 2.0, spread: 0.009,  range: 260, pellets: 1, kick: 0.45, pref: 32, draw: 0.48, aim: 15, move: 0.96, semi: 420 },
    shotgun:  { name: '산탄총',       slot: 'long', ammo: 'shell', modes: ['single'],         dmg: 14,  rpm: 80,  auto: false, mag: 5,  reload: 2.5, spread: 0.058,  range: 48,  pellets: 8, kick: 1.0,  pref: 9,  draw: 0.5,  aim: 14, move: 0.96, shellT: 0.42 },
    sniper:   { name: '저격총',       slot: 'long', ammo: 'big',   modes: ['single'],         dmg: 88,  rpm: 46,  auto: false, mag: 5,  reload: 2.9, spread: 0.05,   range: 560, pellets: 1, kick: 1.7,  pref: 62, draw: 0.7,  aim: 11, move: 0.93, adsK: 0.02, steadyK: 0.04, far: 260, scope: true, sway: 0.0021 },
    dmr:      { name: '지정사수소총', slot: 'long', ammo: 'big',   modes: ['single'],         dmg: 56,  rpm: 205, auto: false, mag: 10, reload: 2.5, spread: 0.032,  range: 460, pellets: 1, kick: 0.95, pref: 50, draw: 0.58, aim: 12, move: 0.94, adsK: 0.035, steadyK: 0.06, far: 190, scope: true, sway: 0.0016 },
    burst:    { name: '점사소총',     slot: 'long', ammo: 'mid',   modes: ['burst', 'single'], dmg: 29, rpm: 880, auto: false, mag: 30, reload: 2.2, spread: 0.0075, range: 300, pellets: 1, kick: 0.42, pref: 40, draw: 0.46, aim: 15, move: 0.97, semi: 400, burst: 3, gap: 0.27, far: 120 },
    lmg:      { name: '경기관총',     slot: 'long', ammo: 'mid',   modes: ['auto'],           dmg: 25,  rpm: 640, auto: true,  mag: 75, reload: 4.7, spread: 0.0135, range: 280, pellets: 1, kick: 0.44, pref: 30, draw: 0.9,  aim: 8.5, move: 0.86, brace: 0.55, far: 110 },
    revolver: { name: '리볼버',       slot: 'side', ammo: 'big',   modes: ['single'],         dmg: 60,  rpm: 150, auto: false, mag: 6,  reload: 2.3, spread: 0.0095, range: 140, pellets: 1, kick: 1.15, pref: 18, draw: 0.36, aim: 17, move: 1 },
    pdw:      { name: '개인방어화기', slot: 'long', ammo: 'small', modes: ['auto', 'single'], dmg: 15.3, rpm: 960, auto: true,  mag: 36, reload: 1.5, spread: 0.027,  range: 80,  pellets: 1, kick: 0.25, pref: 10, draw: 0.28, aim: 21, move: 1.02, semi: 520 },
    autoshot: { name: '연발 산탄총',  slot: 'long', ammo: 'shell', modes: ['auto', 'single'], dmg: 8.6, rpm: 205, auto: true,  mag: 8,  reload: 2.9, spread: 0.068,  range: 40,  pellets: 8, kick: 0.78, pref: 8,  draw: 0.6,  aim: 12, move: 0.94, semi: 205 },
    axe:      { name: '손도끼',       slot: 'melee', ammo: null,   modes: ['single'],         dmg: 55,  rpm: 80,  auto: false, mag: 0,  reload: 0,   spread: 0,      range: 2.2, pellets: 1, kick: 0,    pref: 1.6, draw: 0.24, aim: 16, move: 1.05 }
  };
  /* 탄약 네 종류. max: 예비로 지닐 수 있는 발 수, pack: 바닥에 놓인 한 묶음의 발 수, kind: 바닥 물자의 이름 */
  G.AMMO = {
    small: { name: '소구경 탄약', short: '소구경', max: 240, pack: 40, kind: 'amS' },
    mid:   { name: '중구경 탄약', short: '중구경', max: 210, pack: 30, kind: 'amM' },
    big:   { name: '대구경 탄약', short: '대구경', max: 60,  pack: 12, kind: 'amB' },
    shell: { name: '산탄 탄약',   short: '산탄',   max: 40,  pack: 10, kind: 'amH' }
  };
  const AMK = {};                                                // 바닥 물자 이름 → 탄약 종류
  for (const t in G.AMMO) AMK[G.AMMO[t].kind] = t;
  /* 새 총에 달 수 있는 부착물 */
  const FITS = { dot: ['pdw', 'burst', 'autoshot', 'lmg'], x2: ['burst', 'lmg', 'dmr'], x4: ['burst', 'dmr'], comp: ['pdw', 'burst', 'lmg', 'dmr'], sup: ['pdw', 'burst', 'dmr'], grip: ['burst', 'lmg', 'autoshot'], mag: ['pdw', 'burst', 'dmr', 'autoshot'] };
  for (const k in FITS) if (G.ATT && G.ATT[k]) for (const w of FITS[k]) if (G.ATT[k].fits.indexOf(w) < 0) G.ATT[k].fits.push(w);

  /* 바닥에 놓인 물자의 모양. 총은 손에 드는 1인칭 총 모델(G.GUN_MODELS와 잔부품·펌프)을 그대로 쓰고,
     나머지는 실제 물건처럼 만든다: 탄약통, 수류탄, 구급상자, 방탄조끼. color는 빛기둥 색(색 구분 보정을 끄면) */
  const KINDS = { smg: { color: 0xf2a33a }, rifle: { color: 0xf2542d }, shotgun: { color: 0xd98a5a }, sniper: { color: 0xb48cff },
    dmr: { color: 0xb48cff }, burst: { color: 0xf2542d }, lmg: { color: 0xb48cff }, autoshot: { color: 0xd98a5a }, pdw: { color: 0xf2a33a }, revolver: { color: 0xe0c878 }, pistol: { color: 0xe0c878 }, axe: { color: 0xe0c878 },
    ammo: { color: 0x8fb04a, name: '탄약통' }, amS: { color: 0x8fb04a, name: G.AMMO.small.name }, amM: { color: 0x8fb04a, name: G.AMMO.mid.name }, amB: { color: 0x8fb04a, name: G.AMMO.big.name }, amH: { color: 0x8fb04a, name: G.AMMO.shell.name },
    fire: { color: 0xf08a3a, name: '화염병' }, nade: { color: 0x9ad06a, name: '수류탄' }, smoke: { color: 0xb9c4c8, name: '연막탄' }, flash: { color: 0xe6e2c0, name: '섬광탄' },
    med: { color: 0xf0f0ea, name: '구급상자' }, bandage: { color: 0xe6dcc2, name: '붕대' }, drink: { color: 0x9fd0e8, name: '회복 물약' },
    vest1: { color: 0x5c9bd6, name: '1단계 방탄조끼' }, armor: { color: 0x5c9bd6, name: '2단계 방탄조끼' }, vest3: { color: 0x5c9bd6, name: '3단계 방탄조끼' },
    helm1: { color: 0x5c9bd6, name: '1단계 방탄모' }, helm2: { color: 0x5c9bd6, name: '2단계 방탄모' }, helm3: { color: 0x5c9bd6, name: '3단계 방탄모' }, bag: { color: 0xe9e2cf, name: '쓰러진 이의 가방' } };
  for (const k in G.ATT || {}) KINDS[k] = { color: 0xd6cfc0, name: G.ATT[k].name };
  /* 지닐 수 있는 수(탄약은 G.AMMO의 max). spare는 달지 않고 가방에 넣어 둔 부착물 */
  G.CAP = { med: 5, bandage: 10, drink: 5, nade: 4, smoke: 3, flash: 3, fire: 2, spare: 6 };
  const OD = 0x606b46, ODK = 0x4e5739, ST = 0x6c6f6e, YEL = 0xc9b25a, K = 0x1a1b1c, WH = 0xe9e7e0, CROSS = 0x2f6fb0;
  const AV = 0x5a7090, AVK = 0x4a5d78, WEB = 0x34445a, BK = 0x1c1d1f;
  const both = (l) => l.concat(l.map((p) => { const q = p.slice(); q[4] = -q[4]; if (p[0] === 'bone') q[7] = -q[7]; else { q[8] = -(q[8] || 0); q[9] = -(q[9] || 0); } return q; }));      // 앞면(z+)에 붙인 것을 뒷면에도
  const mx = (l) => l.concat(l.map((p) => { const q = p.slice(); q[2] = -q[2]; if (p[0] === 'bone') q[5] = -q[5]; else { q[9] = -(q[9] || 0); q[10] = -(q[10] || 0); } return q; }));        // 오른쪽(x+)에 붙인 것을 왼쪽에도
  const ring = (cx, cy, r, n, c, w) => {                                                            // x-y 면에 놓인 고리(수류탄 안전핀)
    const out = [];
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 6.2832, a1 = ((i + 1) / n) * 6.2832;
      out.push(['bone', c, cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, 0, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, 0, w]);
    }
    return out;
  };
  const corners = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) corners.push(['box', 0x3a3b3d, sx * 0.146, sy * 0.096, sz * 0.051, 0.024, 0.024, 0.024]);
  const SHAPE = {
    /* 탄약통: 국방색 쇠 상자, 경첩 달린 뚜껑과 잠금 손잡이, 위 손잡이, 옆면 보강 띠와 노란 글씨 */
    ammo: [].concat([
      ['box', OD, 0, -0.008, 0, 0.28, 0.152, 0.12], ['box', ODK, 0, 0.078, 0, 0.29, 0.024, 0.13], ['box', ODK, 0, -0.088, 0, 0.286, 0.012, 0.126],
      ['box', ST, 0.148, 0.05, 0, 0.01, 0.062, 0.05], ['box', ST, 0.153, 0.016, 0, 0.008, 0.016, 0.03], ['bone', ST, -0.147, 0.074, -0.05, -0.147, 0.074, 0.05, 0.007],
      ['box', ST, -0.06, 0.096, 0, 0.012, 0.014, 0.018], ['box', ST, 0.06, 0.096, 0, 0.012, 0.014, 0.018], ['bone', K, -0.066, 0.108, 0, 0.066, 0.108, 0, 0.009]
    ], both([
      ['box', ODK, -0.105, -0.012, 0.0615, 0.014, 0.12, 0.004], ['box', ODK, 0.105, -0.012, 0.0615, 0.014, 0.12, 0.004],
      ['box', YEL, 0, 0.025, 0.0615, 0.15, 0.012, 0.003], ['box', YEL, -0.025, 0, 0.0615, 0.1, 0.008, 0.003], ['box', YEL, 0.045, 0, 0.0615, 0.04, 0.008, 0.003], ['box', YEL, 0, -0.025, 0.0615, 0.13, 0.008, 0.003]
    ])),
    /* 수류탄: 둥근 몸통과 노란 띠, 신관, 몸통을 따라 내려간 안전 손잡이, 안전핀 고리 */
    nade: [].concat([
      ['sph', 0x4d5a3a, 0, -0.012, 0, 0.056, 0.064, 0.056], ['cyl', YEL, 0, 0.004, 0, 0.0575, 0.01, 0.0575],
      ['cyl', 0x2c2e2a, 0, 0.056, 0, 0.022, 0.032, 0.022], ['cyl', ST, 0, 0.076, 0, 0.017, 0.012, 0.017],
      ['box', ST, 0.034, 0.03, 0, 0.008, 0.074, 0.022, 0, 0, -0.32], ['box', ST, 0.018, 0.078, 0, 0.032, 0.007, 0.022],
      ['bone', ST, -0.019, 0.066, 0, -0.008, 0.066, 0, 0.0025]
    ], ring(-0.036, 0.066, 0.017, 8, ST, 0.0028)),
    /* 구급상자: 흰 단단한 상자, 앞뒤 뚜껑이 맞물리는 테, 모서리 고무, 잠금쇠, 손잡이, 앞뒤의 파란 십자(빨간 십자는 적십자 표장이라 쓰지 않는다) */
    med: [].concat([
      ['box', WH, 0, 0, 0, 0.3, 0.2, 0.11], ['box', 0xc9c6bd, 0, 0, 0, 0.304, 0.204, 0.012],
      ['box', ST, -0.065, 0.108, 0, 0.014, 0.016, 0.022], ['box', ST, 0.065, 0.108, 0, 0.014, 0.016, 0.022], ['bone', 0x2a2a2c, -0.068, 0.122, 0, 0.068, 0.122, 0, 0.011]
    ], corners, both([
      ['box', CROSS, 0, -0.005, 0.0565, 0.13, 0.042, 0.004], ['box', CROSS, 0, -0.005, 0.0565, 0.042, 0.13, 0.004],
      ['box', ST, -0.105, 0.078, 0.057, 0.034, 0.026, 0.008], ['box', ST, 0.105, 0.078, 0.057, 0.034, 0.026, 0.008]
    ])),
    /* 방탄조끼: 앞판·뒤판(가운데 위는 목이 들어가게 비었다), 어깨끈, 옆구리 띠와 버클, 탄창 주머니 셋과 덮개, 작은 주머니, 끌기 손잡이 */
    armor: [].concat([
      ['box', AV, 0, -0.05, 0, 0.36, 0.3, 0.07], ['box', AV, 0, -0.04, -0.13, 0.36, 0.32, 0.06],
      ['box', AVK, -0.11, -0.115, 0.052, 0.09, 0.13, 0.036], ['box', AVK, 0, -0.115, 0.052, 0.09, 0.13, 0.036], ['box', AVK, 0.11, -0.115, 0.052, 0.09, 0.13, 0.036],
      ['box', WEB, -0.11, -0.046, 0.056, 0.094, 0.026, 0.044], ['box', WEB, 0, -0.046, 0.056, 0.094, 0.026, 0.044], ['box', WEB, 0.11, -0.046, 0.056, 0.094, 0.026, 0.044],
      ['box', AVK, 0, 0.05, 0.045, 0.17, 0.07, 0.022], ['box', WEB, 0, 0.05, 0.0565, 0.08, 0.03, 0.002], ['bone', BK, -0.045, 0.165, -0.165, 0.045, 0.165, -0.165, 0.01]
    ], mx([
      ['box', AV, 0.125, 0.15, 0, 0.11, 0.1, 0.07], ['box', AV, 0.125, 0.16, -0.13, 0.11, 0.1, 0.06], ['box', AVK, 0.125, 0.212, -0.065, 0.1, 0.026, 0.2],
      ['box', AVK, 0.177, -0.1, -0.065, 0.024, 0.16, 0.16], ['box', BK, 0.17, -0.06, 0.03, 0.03, 0.046, 0.014],
      ['box', WEB, 0.125, 0.13, 0.0362, 0.1, 0.01, 0.003], ['box', WEB, 0.125, 0.165, 0.0362, 0.1, 0.01, 0.003]
    ]))
  };
  /* 아래부터는 단계·종류를 색이 아니라 윤곽으로 알아보게 만든다: 조끼 1 홀쭉하고 옆이 트임 / 2 주머니 / 3 목깃·어깨 보호대·아랫단,
     헬멧 1 바가지와 턱끈 / 2 귀마개와 옆 레일 / 3 얼굴 가리개와 목 보호대 */
  const SF = 0x66748a, SFK = 0x4b586b, HV = 0x46566c, HVK = 0x36445a, PL = 0x5d6f88, HS = 0x59636a, HSK = 0x434c53, CLOTH = 0xddd3ba, CLK = 0xb9ad90, DUF = 0x6d6248, DUK = 0x4a4232, ROPE = 0xc4b184, GL = 0x18222a, GLS = 0x3c5262;
  /* y축 둘레로 구부러진 판: 각도 a0~a1을 n조각으로(목깃, 얼굴 가리개, 목 보호대) */
  const curve = (c, r, y, h, t, a0, a1, n, zk) => {
    const out = [], w = (2.12 * r * Math.sin((a1 - a0) / n / 2)) * 1.04;
    for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / n; out.push(['box', c, Math.sin(a) * r, y, Math.cos(a) * r * (zk || 1), w, h, t, 0, a, 0]); }
    return out;
  };
  /* 여섯모 기둥(섬광탄 마개) */
  const hex = (c, y, r, h) => [0, 1, 2].map((i) => ['box', c, 0, y, 0, r * 2, h, r * 1.155, 0, i * 1.0472, 0]);
  /* 총열과 나란한 통(z축): 부착물 */
  const tube = (c, y, z0, z1, r, r1) => ['bone', c, 0, y, z0, 0, y, z1, r, r1 === undefined ? r : r1];
  Object.assign(SHAPE, {
    /* 1단계 조끼: 얇은 천 두 장, 깊은 브이 목, 가는 어깨끈, 옆구리는 끈 두 줄뿐이라 속이 들여다보인다 */
    vest1: [].concat([
      ['by', SF, 0, -0.12, 0, 0.25, 0.17, 0.034], ['by', SF, 0, 0, 0, 0.29, 0.13, 0.034], ['by', SF, 0, -0.03, -0.12, 0.27, 0.33, 0.03], ['box', BK, 0, -0.075, 0.0185, 0.008, 0.25, 0.004], ['box', SFK, 0, -0.185, 0.0185, 0.24, 0.03, 0.006]
    ], mx([
      ['box', SF, 0.098, 0.1, 0, 0.066, 0.13, 0.03, 0, 0, -0.16], ['bone', SFK, 0.092, 0.155, 0.002, 0.088, 0.2, -0.06, 0.017], ['bone', SFK, 0.088, 0.2, -0.06, 0.092, 0.13, -0.12, 0.017],
      ['bone', WEB, 0.142, -0.03, 0, 0.142, -0.02, -0.12, 0.009], ['bone', WEB, 0.142, -0.15, 0, 0.142, -0.14, -0.12, 0.009], ['box', BK, 0.146, -0.03, -0.045, 0.012, 0.026, 0.03]
    ])),
    /* 3단계 조끼: 두꺼운 앞뒤 판, 목을 두른 높은 깃, 양쪽으로 튀어나온 어깨 보호대, 옆구리 판, 아래로 늘어진 아랫단 */
    vest3: [].concat([
      ['by', HV, 0, -0.04, 0, 0.42, 0.33, 0.1], ['by', HV, 0, -0.03, -0.17, 0.42, 0.35, 0.09], ['by', PL, 0, 0, 0.062, 0.29, 0.22, 0.045], ['box', HVK, 0, 0, 0.087, 0.012, 0.2, 0.004], ['box', HVK, 0, 0.045, 0.087, 0.27, 0.01, 0.004],
      ['by', HVK, 0, -0.27, 0.03, 0.2, 0.17, 0.05, 0.12], ['by', PL, 0, -0.285, 0.056, 0.13, 0.1, 0.02, 0.12], ['bone', BK, -0.05, 0.2, -0.225, 0.05, 0.2, -0.225, 0.011]
    ], curve(HV, 0.125, 0.225, 0.12, 0.034, 0.75, 5.53, 9).map((p) => { p[4] -= 0.08; return p; }), mx([
      ['box', HV, 0.15, 0.135, 0, 0.11, 0.08, 0.09], ['box', HVK, 0.15, 0.175, -0.085, 0.11, 0.035, 0.25], ['by', HVK, 0.12, -0.15, 0.08, 0.13, 0.13, 0.06], ['box', WEB, 0.12, -0.082, 0.086, 0.136, 0.03, 0.064],
      ['sph', PL, 0.262, 0.115, -0.085, 0.085, 0.09, 0.12, 0, 0, -0.35], ['by', HVK, 0.305, 0.03, -0.085, 0.035, 0.15, 0.19, 0, 0, 0.2], ['by', PL, 0.324, 0.052, -0.085, 0.016, 0.05, 0.15, 0, 0, 0.2],
      ['by', PL, 0.222, -0.1, -0.085, 0.045, 0.2, 0.17]
    ])),
    /* 1단계 헬멧: 귀가 드러나는 얕은 바가지, 위의 바람구멍 골, 늘어진 턱끈 */
    helm1: [].concat([
      ['dome', HS, 0, 0, 0, 0.122, 0.112, 0.145], ['cyl', K, 0, -0.018, 0, 0.114, 0.006, 0.136], ['cyl', HSK, 0, -0.012, 0, 0.1235, 0.016, 0.1465], ['box', HSK, 0, -0.004, 0.152, 0.13, 0.01, 0.045, 0.2]
    ], [-0.052, 0, 0.052].map((x) => ['box', K, x, 0.104 - Math.abs(x) * 0.26, -0.005, 0.016, 0.012, 0.12, 0, 0, -x * 4.4]),
    mx([['bone', WEB, 0.112, -0.022, 0.05, 0.062, -0.15, 0.062, 0.0065], ['bone', WEB, 0.112, -0.022, -0.05, 0.062, -0.15, 0.062, 0.0065], ['bone', WEB, 0.062, -0.15, 0.062, 0, -0.17, 0.072, 0.0075]]), [['box', BK, 0.03, -0.162, 0.068, 0.034, 0.018, 0.014]]),
    /* 2단계 헬멧: 옆을 덮은 귀마개, 그 위의 레일, 이마 앞의 거치대, 뒤통수의 추 */
    helm2: [].concat([
      ['dome', HS, 0, 0, 0, 0.13, 0.13, 0.152], ['cyl', K, 0, -0.022, 0, 0.121, 0.006, 0.142], ['by', HSK, 0, 0.05, 0.142, 0.06, 0.07, 0.03, -0.35], ['box', ST, 0, 0.064, 0.162, 0.03, 0.03, 0.014, -0.35],
      ['by', HSK, 0, 0.022, -0.156, 0.085, 0.065, 0.035], ['box', HSK, 0, 0.128, -0.01, 0.07, 0.012, 0.13], ['box', HS, 0, -0.05, -0.128, 0.15, 0.065, 0.03, 0.15]
    ], mx([
      ['box', K, 0.133, 0.012, 0.005, 0.02, 0.026, 0.17], ['box', HSK, 0.142, 0.022, 0.05, 0.012, 0.012, 0.03], ['box', HSK, 0.142, 0.022, -0.03, 0.012, 0.012, 0.03],
      ['cyl', HSK, 0.128, -0.066, -0.005, 0.056, 0.04, 0.048, 0, 0, 1.5708], ['cyl', BK, 0.15, -0.066, -0.005, 0.04, 0.02, 0.033, 0, 0, 1.5708],
      ['bone', WEB, 0.115, -0.11, 0.005, 0, -0.165, 0.075, 0.008]
    ]), [['bone', K, 0.152, -0.05, 0.02, 0.095, -0.125, 0.105, 0.0045], ['sph', K, 0.09, -0.128, 0.11, 0.012, 0.01, 0.014]]),
    /* 3단계 헬멧: 두꺼운 껍데기, 이마 턱, 턱까지 내려오는 둥근 가리개, 목덜미와 볼을 감싼 보호대 */
    helm3: [].concat([
      ['dome', HSK, 0, -0.012, 0, 0.168, 0.172, 0.19], ['cyl', K, 0, -0.045, 0, 0.15, 0.006, 0.168], ['box', HS, 0, 0.15, 0.015, 0.05, 0.026, 0.17, 0.08], ['box', HS, 0, 0.128, -0.1, 0.05, 0.026, 0.11, -0.66],
      ['box', GLS, 0.06, -0.075, 0.1835, 0.016, 0.09, 0.003, 0, 0.29, -0.35], ['box', GLS, 0.085, -0.075, 0.1755, 0.007, 0.09, 0.003, 0, 0.44, -0.35], ['by', HS, 0, -0.185, 0.166, 0.11, 0.045, 0.05, 0.2]
    ], curve(GL, 0.17, -0.085, 0.16, 0.014, -1.05, 1.05, 7, 1.06), curve(HS, 0.176, -0.012, 0.026, 0.028, -1.25, 1.25, 8, 1.07), curve(HS, 0.166, -0.17, 0.02, 0.022, -1.05, 1.05, 7, 1.06),
    curve(HSK, 0.148, -0.095, 0.12, 0.034, 1.12, 5.16, 9, 1.08), curve(HS, 0.166, -0.14, 0.04, 0.018, 2.1, 4.18, 6, 1.1).map((p) => { p[8] = 0; return p; }), mx([['cyl', ST, 0.17, -0.02, 0.055, 0.03, 0.03, 0.03, 0, 0, 1.5708], ['by', HS, 0.148, -0.135, 0.062, 0.04, 0.09, 0.1, 0, 0.1, 0.12]])),
    /* 붕대: 도톰하게 감은 두루마리(옆면에 감긴 결), 풀려 나온 끝자락, 뒤에 세운 작은 두루마리, 고정 집게 */
    bandage: [].concat([
      ['cyl', CLOTH, 0, 0, 0, 0.074, 0.088, 0.074, 1.5708], ['cyl', CLK, 0, 0, 0, 0.06, 0.092, 0.06, 1.5708], ['cyl', CLOTH, 0, 0, 0, 0.048, 0.095, 0.048, 1.5708], ['cyl', CLK, 0, 0, 0, 0.033, 0.098, 0.033, 1.5708], ['cyl', CLOTH, 0, 0, 0, 0.021, 0.101, 0.021, 1.5708], ['cyl', K, 0, 0, 0, 0.008, 0.103, 0.008, 1.5708],
      ['box', CLOTH, 0.05, -0.071, 0, 0.12, 0.007, 0.086], ['box', CLOTH, 0.132, -0.066, 0, 0.055, 0.007, 0.086, 0, 0, 0.22], ['box', CLK, 0.157, -0.06, 0, 0.004, 0.008, 0.086, 0, 0, 0.22],
      ['cyl', CLOTH, -0.108, -0.03, 0, 0.04, 0.088, 0.04], ['cyl', CLK, -0.108, -0.03, 0, 0.026, 0.092, 0.026], ['cyl', K, -0.108, -0.03, 0, 0.008, 0.095, 0.008], ['box', ST, 0.025, 0.072, 0, 0.034, 0.008, 0.03, 0, 0, -0.33]
    ]),
    /* 회복 물약: 허리가 잘록한 짜 먹는 병, 돌려 여는 뚜껑과 꼭지, 옆에 매단 고리 */
    drink: [].concat([
      ['bone', 0x3f86a8, 0, -0.13, 0, 0, -0.04, 0, 0.05, 0.043], ['bone', 0x3f86a8, 0, -0.04, 0, 0, 0.05, 0, 0.043, 0.05], ['sph', 0x3f86a8, 0, 0.05, 0, 0.05, 0.034, 0.05], ['cyl', 0x2b5f7a, 0, -0.13, 0, 0.052, 0.014, 0.052],
      ['cyl', WH, 0, 0.09, 0, 0.032, 0.026, 0.032], ['cyl', K, 0, 0.108, 0, 0.026, 0.012, 0.026], ['bone', WH, 0, 0.11, 0, 0, 0.142, 0, 0.014, 0.009], ['cyl', K, 0, 0.144, 0, 0.012, 0.01, 0.012]
    ], [-0.062, -0.042, -0.022].map((y) => ['cyl', 0x2b5f7a, 0, y, 0, 0.0455, 0.007, 0.0455]), both([['box', WH, 0, 0.016, 0.0455, 0.05, 0.036, 0.006], ['box', K, 0, 0.016, 0.049, 0.03, 0.007, 0.003]]),
    ring(0.062, 0.082, 0.026, 8, K, 0.0045)),
    /* 쓰러진 이의 가방: 바닥에 놓인 통통한 원통 자루, 감아 맨 띠 둘과 손잡이, 한쪽 끝을 졸라맨 끈의 매듭, 매달린 작은 이름표 */
    bag: [].concat([
      ['cyl', DUF, 0, 0, 0, 0.145, 0.5, 0.165, 0, 0, 1.5708], ['by', DUK, 0, -0.115, 0, 0.44, 0.06, 0.22], ['box', DUK, 0, 0.135, 0.06, 0.4, 0.01, 0.014, 0.4],
      ['cyl', DUK, -0.246, 0, 0, 0.15, 0.022, 0.17, 0, 0, 1.5708], ['cyl', DUF, -0.254, 0, 0, 0.12, 0.022, 0.138, 0, 0, 1.5708], ['cyl', DUK, -0.1, 0, 0, 0.151, 0.034, 0.172, 0, 0, 1.5708], ['cyl', DUK, 0.1, 0, 0, 0.151, 0.034, 0.172, 0, 0, 1.5708],
      ['bone', DUF, 0.245, 0, 0, 0.3, 0.01, 0, 0.14, 0.07], ['cyl', ROPE, 0.302, 0.01, 0, 0.068, 0.022, 0.068, 0, 0, 1.5708], ['bone', DUF, 0.31, 0.01, 0, 0.345, 0.012, 0, 0.055, 0.085], ['sph', DUF, 0.34, 0.012, 0, 0.02, 0.078, 0.078], ['box', DUK, 0.355, 0.012, 0, 0.012, 0.012, 0.11, 0.6], ['box', DUK, 0.355, 0.012, 0, 0.012, 0.012, 0.11, 2.1],
      ['by', ROPE, 0.302, 0.085, 0, 0.03, 0.026, 0.034], ['bone', ROPE, 0.302, 0.085, 0.01, 0.29, 0.125, 0.06, 0.008], ['bone', ROPE, 0.302, 0.085, -0.01, 0.29, 0.125, -0.06, 0.008], ['bone', ROPE, 0.29, 0.125, 0.06, 0.302, 0.08, 0.06, 0.008], ['bone', ROPE, 0.29, 0.125, -0.06, 0.302, 0.08, -0.06, 0.008],
      ['bone', ROPE, 0.302, 0.03, 0.062, 0.27, -0.03, 0.16, 0.0055], ['box', WH, 0.262, -0.075, 0.176, 0.066, 0.1, 0.006, -0.14, 0, 0.12], ['box', K, 0.262, -0.062, 0.18, 0.042, 0.009, 0.004, -0.14, 0, 0.12], ['box', K, 0.264, -0.085, 0.183, 0.03, 0.009, 0.004, -0.14, 0, 0.12]
    ], both([['bone', DUK, -0.1, 0.13, 0.07, -0.07, 0.215, 0.035, 0.012], ['bone', DUK, 0.1, 0.13, 0.07, 0.07, 0.215, 0.035, 0.012], ['bone', K, -0.073, 0.215, 0.035, 0.073, 0.215, 0.035, 0.015]])),
    /* 연막탄: 굵은 깡통, 흰 띠 하나, 윗면의 분출 구멍, 안전 손잡이와 고리 */
    smoke: [].concat([
      ['cyl', 0x59666b, 0, -0.02, 0, 0.046, 0.14, 0.046], ['cyl', 0x3c464a, 0, 0.052, 0, 0.049, 0.01, 0.049], ['cyl', 0x3c464a, 0, -0.092, 0, 0.049, 0.01, 0.049], ['cyl', WH, 0, -0.03, 0, 0.0468, 0.05, 0.0468],
      ['cyl', 0x2c2e2a, 0, 0.068, 0, 0.02, 0.026, 0.02], ['cyl', ST, 0, 0.086, 0, 0.016, 0.012, 0.016], ['box', ST, 0.02, 0.09, 0, 0.036, 0.007, 0.02], ['box', ST, 0.054, 0.03, 0, 0.007, 0.12, 0.02, 0, 0, -0.14]
    ], [0.8, 2.3, 3.9, 5.5].map((a) => ['cyl', K, Math.cos(a) * 0.034, 0.056, Math.sin(a) * 0.034, 0.008, 0.006, 0.008]), both([-0.017, 0, 0.017].map((x) => ['cyl', 0x3c464a, x, -0.032 + (x ? 0 : 0.008), 0.045, 0.012, 0.006, 0.011, 1.5708])), ring(-0.034, 0.078, 0.018, 8, ST, 0.0028)),
    /* 섬광탄: 여섯모 마개 둘 사이에 기둥을 세운 창살 몸통(가운데 심지가 들여다보인다) */
    flash: [].concat([['cyl', 0xd8d2b4, 0, -0.012, 0, 0.019, 0.12, 0.019]], hex(0x3a3d40, 0.05, 0.041, 0.022), hex(0x3a3d40, -0.076, 0.041, 0.022), hex(0x4d5154, -0.012, 0.038, 0.012),
      [0, 1, 2, 3, 4, 5].map((i) => ['box', 0x4d5154, Math.cos(i * 1.0472) * 0.036, -0.012, Math.sin(i * 1.0472) * 0.036, 0.009, 0.11, 0.013, 0, -i * 1.0472, 0]),
      [['cyl', 0x2c2e2a, 0, 0.072, 0, 0.018, 0.026, 0.018], ['cyl', ST, 0, 0.09, 0, 0.014, 0.012, 0.014], ['box', ST, 0.018, 0.094, 0, 0.034, 0.006, 0.018], ['box', ST, 0.051, 0.035, 0, 0.006, 0.12, 0.018, 0, 0, -0.16]], ring(-0.031, 0.082, 0.017, 8, ST, 0.0026)),
    /* 점 조준경: 받침 위의 네모난 테와 유리 한 장 */
    dot: [].concat([['by', K, 0, -0.03, 0, 0.034, 0.018, 0.075], ['box', HSK, 0, -0.043, 0, 0.04, 0.01, 0.06], ['box', GLS, 0, 0.012, -0.02, 0.04, 0.05, 0.003], ['box', K, 0, 0.04, -0.014, 0.05, 0.007, 0.03], ['box', K, 0, -0.018, 0.02, 0.03, 0.012, 0.022], ['sph', 0xffd23f, 0, 0.012, -0.0178, 0.003, 0.003, 0.002], ['cyl', ST, 0.022, -0.03, 0.01, 0.009, 0.01, 0.009, 0, 0, 1.5708]], mx([['box', K, 0.0225, 0.01, -0.014, 0.006, 0.062, 0.028]])),
    /* 2배: 짧고 통통한 통, 4배: 앞이 벌어진 긴 통 */
    x2: [].concat([tube(K, 0.012, -0.05, 0.05, 0.026), tube(HSK, 0.012, -0.062, -0.036, 0.031), tube(HSK, 0.012, 0.036, 0.058, 0.03), tube(GLS, 0.012, -0.0635, 0.0595, 0.023), ['cyl', HSK, 0, 0.044, 0, 0.012, 0.02, 0.012], ['box', HSK, 0, -0.022, 0, 0.026, 0.024, 0.05], ['box', K, 0, -0.037, 0, 0.038, 0.01, 0.07], ['cyl', ST, 0.024, -0.036, 0, 0.008, 0.012, 0.008, 0, 0, 1.5708]]),
    x4: [].concat([tube(K, 0.016, -0.11, 0.1, 0.017), tube(HSK, 0.016, -0.08, -0.108, 0.018, 0.033), tube(HSK, 0.016, -0.108, -0.148, 0.033), tube(HSK, 0.016, 0.085, 0.13, 0.026), tube(GLS, 0.016, -0.1495, -0.14, 0.028), tube(GLS, 0.016, 0.125, 0.1315, 0.021), ['cyl', HSK, 0, 0.044, -0.005, 0.013, 0.026, 0.013], ['cyl', HSK, 0.032, 0.016, -0.005, 0.013, 0.026, 0.013, 0, 0, 1.5708], ['box', K, 0, -0.04, -0.002, 0.034, 0.01, 0.13]], [-0.045, 0.045].map((z) => ['box', K, 0, -0.012, z, 0.026, 0.05, 0.022])),
    /* 반동 제어기: 옆이 깊게 파인 짧은 마개, 소음기: 길고 매끈한 통 */
    comp: [].concat([tube(HSK, 0, -0.045, 0.03, 0.013), tube(ST, 0, 0.03, 0.05, 0.016), tube(K, 0, -0.0465, -0.03, 0.007)], [-0.042, -0.02, 0.002, 0.024].map((z) => ['by', HSK, 0, 0, z, 0.048, 0.042, 0.01]), [['box', HSK, 0, 0.018, -0.01, 0.018, 0.012, 0.07]]),
    sup: [].concat([tube(HSK, 0, -0.13, 0.1, 0.025), tube(K, 0, -0.136, -0.128, 0.022), tube(ST, 0, 0.1, 0.128, 0.014), tube(K, 0, -0.1375, -0.135, 0.008)], [-0.1, -0.075, 0.06, 0.08].map((z) => tube(K, 0, z - 0.003, z + 0.003, 0.0258))),
    /* 앞손잡이: 레일에 무는 받침과 손가락 홈이 있는 자루 */
    grip: [].concat([['box', HSK, 0, 0.066, 0, 0.034, 0.018, 0.075], ['box', K, 0.02, 0.066, 0, 0.008, 0.024, 0.06], ['box', K, -0.02, 0.066, 0, 0.008, 0.024, 0.06], ['bone', HSK, 0, 0.06, 0, 0, -0.065, 0.008, 0.02, 0.017], ['cyl', K, 0, -0.07, 0.008, 0.022, 0.014, 0.022]], [0.03, 0.008, -0.014, -0.036].map((y) => ['cyl', K, 0, y, 0.004, 0.0205, 0.007, 0.0205])),
    /* 대용량 탄창: 앞으로 휜 긴 탄창, 위로 보이는 탄, 두툼한 밑판 */
    mag: [].concat([['by', HSK, 0, 0.066, 0, 0.03, 0.085, 0.066], ['by', HSK, 0, -0.005, -0.008, 0.03, 0.08, 0.066, 0.2], ['by', HSK, 0, -0.07, -0.031, 0.03, 0.08, 0.066, 0.42], ['by', K, 0, -0.111, -0.052, 0.038, 0.022, 0.08, 0.5], ['bone', 0xb08d3c, 0, 0.113, 0.026, 0, 0.115, -0.012, 0.0085], ['bone', 0xa86a3a, 0, 0.115, -0.012, 0, 0.117, -0.034, 0.0075, 0.003]],
      mx([['box', K, 0.0158, 0.05, 0, 0.002, 0.08, 0.008], ['box', K, 0.0158, -0.01, -0.01, 0.002, 0.075, 0.008, 0.2], ['box', K, 0.0158, -0.068, -0.031, 0.002, 0.07, 0.008, 0.42]]))
  });
  /* 탄약 네 종류는 색이 아니라 탄의 생김새로 알아본다: 소구경 낮은 갑에 촘촘히 꽂힌 짧고 둥근 탄 / 중구경 한 줄로 꽂은 뾰족한 탄 / 대구경 키 큰 탄 셋 / 산탄 끝이 평평한 굵은 탄 */
  const BR = 0xb08d3c, CU = 0xa86a3a, SHR = 0xa83a2c, CARD = 0x8a7a58, CARDK = 0x6b5e42;
  const cart = (x, z, y, len, r, tip, blunt) => [['bone', BR, x, y, z, x, y + len * 0.62, z, r], ['bone', CU, x, y + len * 0.6, z, x, y + len * (blunt ? 0.94 : 0.99), z, r * 0.84, r * tip]];
  const grid = (nx, nz, dx, dz, fn) => { const out = []; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) out.push(...fn((i - (nx - 1) / 2) * dx, (k - (nz - 1) / 2) * dz)); return out; };
  Object.assign(SHAPE, {
    amS: [].concat([['box', CARD, 0, -0.03, 0, 0.27, 0.06, 0.16], ['box', CARDK, 0, 0.004, 0.078, 0.274, 0.014, 0.008], ['box', CARDK, 0, 0.004, -0.078, 0.274, 0.014, 0.008], ['box', CARDK, 0.133, 0.004, 0, 0.008, 0.014, 0.16], ['box', CARDK, -0.133, 0.004, 0, 0.008, 0.014, 0.16],
      ['box', K, 0, 0.0005, 0, 0.255, 0.004, 0.145], ['box', WH, 0, -0.032, 0.0815, 0.16, 0.03, 0.003], ['box', K, -0.03, -0.032, 0.0835, 0.05, 0.012, 0.002]], grid(5, 3, 0.05, 0.046, (x, z) => cart(x, z, -0.01, 0.075, 0.0165, 0.55, true))),
    amM: [].concat([['by', OD, 0, -0.075, 0, 0.29, 0.045, 0.06], ['box', ODK, 0, -0.05, 0, 0.296, 0.012, 0.05], ['box', ST, 0, -0.02, 0.0165, 0.27, 0.014, 0.004], ['box', ST, 0, -0.02, -0.0165, 0.27, 0.014, 0.004], ['box', YEL, 0, -0.077, 0.0315, 0.12, 0.012, 0.003]],
      grid(6, 1, 0.045, 0, (x, z) => cart(x, z, -0.055, 0.17, 0.0145, 0.16))),
    amB: [].concat([['by', 0x5a4a34, 0, -0.105, 0, 0.21, 0.05, 0.085], ['box', 0x3f3424, 0, -0.078, 0, 0.214, 0.01, 0.089], ['box', K, 0, -0.012, 0.0265, 0.18, 0.02, 0.004], ['box', K, 0, -0.012, -0.0265, 0.18, 0.02, 0.004]],
      grid(3, 1, 0.062, 0, (x, z) => cart(x, z, -0.085, 0.27, 0.0245, 0.12))),
    amH: [].concat([['box', CARD, 0, -0.045, 0, 0.25, 0.075, 0.15], ['box', CARDK, 0, -0.005, 0.073, 0.254, 0.012, 0.008], ['box', CARDK, 0, -0.005, -0.073, 0.254, 0.012, 0.008], ['box', WH, 0, -0.047, 0.0765, 0.1, 0.044, 0.003], ['cyl', K, -0.022, -0.047, 0.0785, 0.012, 0.002, 0.012, 1.5708], ['cyl', K, 0.022, -0.047, 0.0785, 0.012, 0.002, 0.012, 1.5708]],
      grid(4, 2, 0.058, 0.062, (x, z) => [['cyl', SHR, x, 0.03, z, 0.0245, 0.1, 0.0245], ['cyl', 0x7d2a20, x, 0.081, z, 0.021, 0.004, 0.021], ['cyl', BR, x, -0.002, z, 0.0262, 0.024, 0.0262]])),
    /* 화염병: 어깨가 좁아지는 유리병과 반쯤 찬 기름, 목에 물린 헝겊 심지, 허리에 감은 끈 */
    fire: [].concat([['bone', 0x4a3a1c, 0, -0.13, 0, 0, -0.01, 0, 0.05], ['bone', 0x6d5f35, 0, -0.012, 0, 0, 0.03, 0, 0.0498], ['bone', 0x6d5f35, 0, 0.03, 0, 0, 0.085, 0, 0.05, 0.019], ['bone', 0x6d5f35, 0, 0.083, 0, 0, 0.14, 0, 0.019, 0.017], ['cyl', 0x4d4427, 0, 0.138, 0, 0.0215, 0.014, 0.0215], ['cyl', 0x2b2412, 0, -0.131, 0, 0.047, 0.008, 0.047],
      ['bone', CLOTH, 0, 0.135, 0, 0.012, 0.18, 0.004, 0.016, 0.02], ['bone', CLOTH, 0.012, 0.176, 0.004, 0.046, 0.158, 0.012, 0.018, 0.013], ['bone', CLK, 0.044, 0.16, 0.012, 0.058, 0.118, 0.014, 0.012, 0.007], ['bone', CLK, -0.004, 0.15, 0.004, -0.03, 0.166, -0.012, 0.011, 0.006]],
      [-0.052, -0.04, -0.028].map((y) => ['cyl', ROPE, 0, y, 0, 0.0525, 0.009, 0.0525]), both([['box', WH, 0, -0.088, 0.049, 0.04, 0.034, 0.005], ['box', K, 0, -0.088, 0.052, 0.012, 0.022, 0.003]]))
  });
  /* 모양을 따로 만들지 않은 새 부착물은 다는 자리가 같은 것의 모양을 쓴다 */
  const SLOTSHAPE = { sight: 'x2', muzzle: 'comp', grip: 'grip', mag: 'mag' };
  for (const k in G.ATT || {}) if (!SHAPE[k]) SHAPE[k] = SHAPE[SLOTSHAPE[G.ATT[k].slot]] || SHAPE.dot;
  /* 놓인 모습(그리는 일은 lootlod.js가 한다). SCALE: 실제보다 조금 크게 해서 서서 내려다봐도 알아보게 한다. LIE: 놓인 자세(side 옆으로 눕힘, back 뒤로 눕혀 앞면이 위로, 없으면 세워 둠) */
  const SCALE = { smg: 1.2, rifle: 1.14, shotgun: 1.14, sniper: 1.1, dmr: 1.1, burst: 1.16, lmg: 1.1, autoshot: 1.14, pdw: 1.28, revolver: 1.42, pistol: 1.45, axe: 1.25, amS: 1.15, amM: 1.2, amB: 1.15, amH: 1.15, fire: 1.3, ammo: 1.25, nade: 1.35, med: 1.3, vest1: 1.15, armor: 1.15, vest3: 1.12, helm1: 1.25, helm2: 1.25, helm3: 1.2, bandage: 1.4, drink: 1.35, bag: 1.1, smoke: 1.4, flash: 1.45,
    dot: 1.9, x2: 1.8, x4: 1.5, comp: 2.1, sup: 1.55, grip: 1.75, mag: 1.5 };
  const LIE = { nade: 'side', med: 'back', vest1: 'back', armor: 'back', vest3: 'back', amM: 'back', amB: 'back', grip: 'side', mag: 'side' };
  const FLAT = { vest1: 0.5, armor: 0.6, vest3: 0.62 };           // 벗어 둔 조끼는 앞뒤가 눌려 납작하다
  for (const k of ['helm1', 'helm2']) SHAPE[k] = SHAPE[k].filter((t) => (t[0] === 'bone' ? Math.min(t[3], t[6]) : t[3]) > -0.1);      // 바닥에 놓인 방탄모는 턱끈이 안으로 접혀 보이지 않는다
  const FARSEE = { bag: 1, vest1: 1, armor: 1, vest3: 1, helm3: 1, med: 1 };      // 총이 아니어도 멀리까지 그리는 것
  const EXTRA = {};                                            // 다른 파일이 더한 물자(G.addLoot)
  G.lootKinds = () => Object.keys(KINDS);
  G.lootInfo = function (k) {
    const M = G.GUN_MODELS && G.GUN_MODELS[k], gun = !!(M && G.WEAPONS[k]), X = EXTRA[k];
    return { parts: X ? X.parts : gun ? M.parts.concat((G.GUN_DETAIL && G.GUN_DETAIL[k]) || [], (G.GUN_PUMP && G.GUN_PUMP[k]) || [], (G.GUN_MOVE && G.GUN_MOVE[k]) || []) : SHAPE[k] || SHAPE.ammo, lite: X ? X.lite : null,
      k: X ? X.k || 1.3 : SCALE[k] || 1.3, lie: X ? X.lie : G.WEAPONS[k] ? 'side' : LIE[k], flat: X ? X.flat : FLAT[k], big: X ? X.big : !!(G.WEAPONS[k] && G.WEAPONS[k].slot === 'long') || !!FARSEE[k] };
  };
  /* 탄약이 두 묶음 넘게 있으면 나란히 쌓인 모양 */
  G.lootLook = (it) => (AMK[it.kind] && it.n >= G.AMMO[AMK[it.kind]].pack * 1.5 ? it.kind + '+' : it.kind);
  /* 다른 파일이 물자를 더한다(cans.js·flare.js·vault.js). d: { name, color, cvd, parts, k 크기, lie, flat, big, beam [굵기, 높이, 거리, 값진 것], stock [지닌 수를 적는 G.player의 이름, 한 번에 얻는 수], cap 지닐 수 있는 수,
     per 한 판에 깔리는 수, v 값어치, side 곁들이는 것, table 가구 위에 놓일 확률 }. 줍기·떨구기·가방·주고받기는 붕대와 똑같이 된다 */
  G.addLoot = function (kind, d) {
    EXTRA[kind] = d; KINDS[kind] = { color: d.color, name: d.name }; CVDC[kind] = d.cvd || d.color; BEAM[kind] = d.beam || [2, 0.5, 60];
    if (d.stock) { STOCK[kind] = d.stock; G.CAP[kind] = d.cap || 1; G.player[d.stock[0]] = 0; }
    if (d.table !== undefined) TOP[kind] = d.table;
  };
  G.lootExtra = EXTRA;
  /* 빛기둥 [굵기 배율, 높이 배율, 보이는 거리(m), 값진 것]: 무기는 가늘고 높게, 탄약·투척물·부착물은 낮게, 회복은 굵게, 방탄은 가장 굵고 단계가 높을수록 높게, 쓰러진 이의 가방은 넓고 납작하게.
     값진 것만 지붕을 뚫고 멀리서 보인다. 나머지는 지붕 밑에서는 방 안 높이까지만 솟아(lootlod.js) 창과 문으로 새어 나온 빛으로 알아본다.
     색 구분 보정을 켜면 색도 무기 노랑, 탄약·투척물 어두운 황토, 회복 흰색, 방탄 파랑으로 줄여서 색만으로 헷갈리지 않게 한다 */
  const BEAM = { ammo: [1, 0.5, 45], nade: [2, 0.5, 50], smoke: [2, 0.5, 45], flash: [2, 0.5, 45], fire: [2, 0.5, 45], med: [2.6, 0.9, 95], bandage: [2.6, 0.45, 50], drink: [2, 0.65, 50],
    vest1: [3.6, 0.45, 60], armor: [3.6, 0.8, 110], vest3: [3.6, 1.5, 300, 1], helm1: [3.6, 0.3, 50], helm2: [3.6, 0.6, 90], helm3: [3.6, 1.2, 300, 1], bag: [9, 0.26, 170] };
  const CVDC = { med: 0xffffff, bandage: 0xffffff, drink: 0xffffff, vest1: 0x4d9cff, armor: 0x4d9cff, vest3: 0x4d9cff, helm1: 0x4d9cff, helm2: 0x4d9cff, helm3: 0x4d9cff, bag: 0xfff4c2 };
  for (const k in G.ATT || {}) { BEAM[k] = [1.4, 0.3, 45]; CVDC[k] = 0xffd23f; }
  for (const k in G.WEAPONS) { const W = G.WEAPONS[k], top = k === 'dmr' || k === 'lmg' || k === 'sniper'; BEAM[k] = [1, W.slot !== 'long' ? 0.9 : top ? 2 : 1.5, W.slot !== 'long' ? 70 : top ? 300 : 130, top ? 1 : 0]; CVDC[k] = top ? 0xfff4c2 : 0xffd23f; }
  for (const k in AMK) BEAM[k] = [1, 0.5, 45];
  const BM = {};                                                // 셈해 둔 것 { w, h, far, top, c [r, g, b] }
  G.lootBeam = function (k) {
    let b = BM[k];
    if (!b) { const q = BEAM[k] || [1, 0.6, 60], c = new THREE.Color(G.opt.cvd ? CVDC[k] || 0xb8922a : KINDS[k].color); b = BM[k] = { w: q[0], h: q[1], far: q[2], top: !!q[3], c: c.toArray() }; }
    return b;
  };
  let MAXALL = 240, seq = 0;
  G.items = [];                                                  // 놓여 있는 물자만 담는다 {id, kind, x, y, z, alive, n, hp, rounds, att, hold, loot}
  G.nearLoot = [];

  G.initItems = function () {
    MAXALL = Math.max(240, Math.round(G.lootSpots.length * 2.7) + (G.cfg.BOTS + 1) * 3 + 90);
    if (G.lootDraw) { G.lootDraw.init(); G.on('tick', G.lootDraw.tick); }
    G.on('tick', () => { if (topI < G.lootSpots.length && G.state !== 'play') readyTops(); });      // 가구 윗면은 대기실에 있는 동안 조금씩 살펴 둔다
    G.on('match', () => { for (const k in EXTRA) if (EXTRA[k].stock) G.player[EXTRA[k].stock[0]] = 0; });
    G.onOpt((k) => { if (k === 'cvd') { for (const q in BM) delete BM[q]; touch(); } });      // 색 구분 보정을 바꾸면 놓여 있는 물자의 빛기둥 색도 바꾼다
    const clear = () => { G.nearLoot.length = 0; G.swapOffer = null; G.lootFocus = null; };
    G.on('title', clear); G.on('over', clear); G.on('over', (R) => { if (!(R && R.win) && !G.player.alive) G.dropMine(); });
  };
  const touch = () => { if (G.lootDraw) G.lootDraw.touch(); };   // 놓인 물자가 달라졌다: 다음 프레임에 다시 그린다

  const STOCK = { med: ['meds', 1], bandage: ['bandages', 2], drink: ['drinks', 1], nade: ['nades', 1], smoke: ['smokes', 1], flash: ['flashes', 1], fire: ['fires', 1] };      // 플레이어의 칸 이름, 바닥에 놓인 한 꾸러미의 개수
  const hasAtt = (a) => { if (a) for (const k in a) if (a[k]) return true; return false; };
  const find = (id) => { for (let i = 0; i < G.items.length; i++) if (G.items[i].id === id) return i; return -1; };
  /* 물자 하나를 놓는다. extra: { hp 남은 내구도, n 개수(내려놓은 회복·투척물은 없으면 1), rounds 총에 남은 탄, att 총에 달린 부착물 { 자리: 부착물 }, hold 내가 멀어졌다 올 때까지 저절로 줍지 않기,
     loot 가방 속 [[종류, 개수, 내구도, 남은 탄, 부착물]], y 바닥 높이, id }.
     id는 여럿이 할 때 모두에게 같은 번호다: 판을 시작할 때 깔린 것은 0부터, 그 뒤에 떨군 것은 떨군 사람의 번호를 섞어 겹치지 않는다 */
  let cells = null, topId = -1;                                  // topId: 지금까지 놓은 가장 큰 번호(그보다 크면 같은 번호가 있을 수 없다)
  G.spawnItem = function (kind, x, z, extra) {
    const e = extra || {};
    if (job && !laying) G.lootReady();                          // 아직 까는 중에 누가 무엇을 내려놓았다: 마저 다 깔고 나서 놓는다
    if (!KINDS[kind] || G.items.length >= MAXALL) return null;
    const id = e.id !== undefined ? e.id : (((G.net && G.net.id) || 0) + 1) * 1e6 + seq++;
    if (e.id !== undefined && id <= topId && find(id) >= 0) return null;
    if (id > topId) topId = id;
    const it = { id: id, kind: kind, x: x, z: z, y: e.y !== undefined ? e.y : G.floorAt(x, z), slot: 0, alive: true, key: undefined, pose: null, roof: undefined, d2: 0, w: 3, wd: 0, bn: 0, bc: 0, bf: 0, n: e.n !== undefined ? e.n : e.hold && STOCK[kind] ? 1 : undefined, hp: e.hp, rounds: e.rounds, att: hasAtt(e.att) ? Object.assign({}, e.att) : undefined, hold: !!e.hold, wait: kind === 'bag' ? 0.2 : 0,
      loot: kind === 'bag' ? (e.loot || []).map((l) => l.slice()) : null };
    G.items.push(it); touch();
    if (cells) { const k = cellK(x, z), L = cells.get(k); if (L) L.push(it); else cells.set(k, [it]); }
    return it;
  };
  /* 물자 하나를 치운다(내가 주웠거나 남이 주웠다는 알림을 받았을 때). id: 물자 번호 */
  G.hideItem = function (id) {
    if (job && !laying) G.lootReady();
    const i = find(id);
    if (i < 0) return;
    G.items[i].alive = false; G.items.splice(i, 1);
    touch();
  };
  /* 가방에서 k번째 것을 n개 꺼냈다. 다 비면 가방이 사라진다 */
  G.bagTake = function (id, k, n) {
    if (job && !laying) G.lootReady();
    const i = find(id), it = i >= 0 ? G.items[i] : null;
    if (!it || !it.loot || !it.loot[k]) return;
    it.loot[k][1] = Math.max(0, it.loot[k][1] - n);
    if (!it.loot.some((l) => l[1] > 0)) G.hideItem(id);
  };
  /* 멀티에서 주고받는 꼴: [종류, x, z, 남아 있음, 덧붙임]. 덧붙임 { i 번호, y, hp, n, rounds, a 부착물, loot }은 있을 때만 */
  const r2 = (v) => Math.round(v * 100) / 100;
  G.packItem = function (it) {
    const e = { i: it.id, y: r2(it.y) };
    if (it.hp !== undefined) e.hp = Math.ceil(it.hp);
    if (it.n !== undefined) e.n = it.n;
    if (it.rounds !== undefined) e.rounds = it.rounds;
    if (it.att) e.a = it.att;
    if (it.loot) e.loot = it.loot;
    return e;
  };
  G.unpackItem = (e) => (e ? { id: e.i, y: e.y, hp: e.hp, n: e.n, rounds: e.rounds, att: e.a, loot: e.loot } : undefined);
  /* 판 전체의 목록(시작할 때와 늦게 온 사람에게 보낸다). 물자가 천 개를 넘을 수 있어 숫자만 줄줄이 적는다: k 종류 이름, d [종류, x, z, y(5 cm 단위), 앞 물자와의 번호 차이]…, e 덧붙임이 있는 것만 { 차례: 덧붙임 } */
  G.itemList = () => {
    G.lootReady();
    const K = [], D = [], E = {};
    let last = 0;
    G.items.forEach((it, i) => {
      let k = K.indexOf(it.kind);
      if (k < 0) k = K.push(it.kind) - 1;
      D.push(k, Math.round(it.x * 20), Math.round(it.z * 20), Math.round(it.y * 20), it.id - last); last = it.id;
      const e = G.packItem(it);
      delete e.i; delete e.y;
      for (const q in e) { E[i] = e; break; }
    });
    return { k: K, d: D, e: E };
  };
  /* 자리가 다 찼으면 오래된 것부터 하나 치운다(탄약·붕대 같은 흔한 것 먼저). 치운 번호를 돌려준다 */
  G.itemRoom = function () {
    if (G.items.length < MAXALL) return -1;
    const P = G.player;
    let i = G.items.findIndex((it) => (it.kind === 'ammo' || AMK[it.kind] || it.kind === 'bandage' || it.kind === 'helm1' || it.kind === 'vest1') && Math.hypot(it.x - P.x, it.z - P.z) > 40);
    if (i < 0) i = 0;
    const id = G.items[i].id;
    G.hideItem(id);
    return id;
  };

  /* ── 물자 깔기 ── */
  const at = { x: 0, y: 0, z: 0 }, tq = { x: 0, z: 0 };
  /* 둘레 r m 안의 같은 높이에 다른 물자가 있는가 */
  /* 판을 깔 때만 쓰는 3 m 칸: 천오백 개를 놓는 동안 겹침을 빨리 본다 */
  const cellK = (x, z) => ((x / 3 + 1000) | 0) * 4096 + ((z / 3 + 1000) | 0);
  function crowd(x, y, z, r) {
    if (cells) {
      for (let a = ((x - r) / 3 + 1000) | 0; a <= (((x + r) / 3 + 1000) | 0); a++) for (let b = ((z - r) / 3 + 1000) | 0; b <= (((z + r) / 3 + 1000) | 0); b++) {
        const L = cells.get(a * 4096 + b);
        if (L) for (const it of L) { const dx = it.x - x, dz = it.z - z; if (dx * dx + dz * dz < r * r && it.y - y < 0.4 && y - it.y < 0.4) return true; }
      }
      return false;
    }
    const L = G.items, q = r * r;
    for (let i = L.length - 1; i >= 0; i--) { const it = L[i], dx = it.x - x; if (dx > r || dx < -r) continue; const dz = it.z - z; if (dx * dx + dz * dz < q && it.y - y < 0.4 && y - it.y < 0.4) return true; }
    return false;
  }
  /* (x, y, z) 둘레 r0~r1 m에서 같은 바닥(높이 차 0.6 m 안)이고, 벽이나 물건 속이 아니며, 다른 물자와 겹치지 않고, 사이가 막히지 않은 자리를 찾아 at에 적는다. top이면 상자·지붕 위도 바닥으로 친다 */
  function beside(x, y, z, r0, r1, tries, top) {
    for (let k = 0; k < tries; k++) {
      const a = Math.random() * 6.2832, r = r0 + Math.random() * (r1 - r0);
      tq.x = at.x = x + Math.cos(a) * r; tq.z = at.z = z + Math.sin(a) * r;
      at.y = top ? G.standAt(at.x, at.z, y) : G.floorAt(at.x, at.z);
      if (Math.abs(at.y - y) > 0.6 || (!top && at.y < 0.35) || G.pushOut(tq, at.y, 0.24) || crowd(at.x, at.y, at.z, k < tries / 2 ? 0.42 : 0.3)) continue;
      if (G.los(x, y + 0.7, z, at.x, at.y + 0.7, at.z)) return true;
    }
    return false;
  }
  G.lootBeside = (x, y, z, r0, r1) => (beside(x, y, z, r0 || 0.7, r1 || 1.2, 16, true) ? at : null);
  /* 자리 곁 2.7 m의 책상·침대·궤짝·계산대처럼 물건을 올려 둘 만한 것(높이 0.34~0.87 m)을 찾아 s.tops에 적는다: 위에서 비어 있는 점들 [x, z, y].
     가구는 판마다 같으므로 한 번만 찾는다(대기실에 있는 동안 조금씩: initItems). 상자가 막는 높이와 눈에 보이는 윗면이 같을 때만 쓴다 */
  const NB = [], N2 = [];
  function tops(s) {
    const T = (s.tops = []), y0 = s.y !== undefined ? s.y : G.floorAt(s.x, s.z);
    if (!G.lootDraw) return T;
    const L = G.nearBoxes(s.x - 2.7, s.x + 2.7, s.z - 2.7, s.z + 2.7, NB, true).slice();
    for (const b of L) {
      const h = b.y1 - y0, w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      if (h < 0.34 || h > 0.87 || w < 0.44 || d < 0.44 || w > 3.4 || d > 3.4 || Math.min(w, d) > 2 || T.length >= 9) continue;
      if (Math.abs(G.floorAt(cx, cz) - y0) > 0.6 && s.y === undefined) continue;
      const long = w >= d, m = Math.max(w, d), P = m > 1.5 ? [0, -0.52, 0.52] : m > 0.9 ? [-0.26, 0.26] : [0];
      for (const k of P) {
        const x = cx + (long ? k * (m > 2.4 ? 1.5 : 1) : 0), z = cz + (long ? 0 : k * (m > 2.4 ? 1.5 : 1));
        if (Math.hypot(x - s.x, z - s.z) > 2.9 || T.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.42)) continue;
        let ok = true;
        for (const q of G.nearBoxes(x - 0.2, x + 0.2, z - 0.2, z + 0.2, N2, true)) if (q !== b && q.y1 > b.y1 + 0.03 && q.y0 < b.y1 + 0.75) { ok = false; break; }
        if (!ok || !G.los(s.x, y0 + 1.25, s.z, x, b.y1 + 0.22, z)) continue;
        for (const o of [[0, 0], [0.13, 0.1], [-0.13, -0.1]]) if (Math.abs(G.lootDraw.meshTop(x + o[0], z + o[1], b.y1 - 0.12, b.y1 + 0.5) - b.y1) > 0.045) { ok = false; break; }
        if (ok) T.push([x, z, b.y1]);
      }
    }
    return T;
  }
  let topI = 0;
  const readyTops = () => { const S = G.lootSpots, t = performance.now(); while (topI < S.length && performance.now() - t < 1.5) { if (!S[topI].tops) tops(S[topI]); topI++; } };
  G.lootTops = tops;
  /* 가구 위에 놓일 확률 */
  const TOP = { med: 0.75, bandage: 0.75, drink: 0.8, ammo: 0.5, helm1: 0.5, helm2: 0.5, helm3: 0.6, vest1: 0.4, armor: 0.4, vest3: 0.4, nade: 0.5, smoke: 0.5, flash: 0.5, fire: 0.5, pistol: 0.7, revolver: 0.7, axe: 0.3 };
  for (const k in G.ATT || {}) TOP[k] = 0.85;
  for (const k in AMK) TOP[k] = 0.6;
  for (const k in G.WEAPONS) if (TOP[k] === undefined) TOP[k] = 0.45;
  /* 물자 무리(으뜸 하나와 딸린 것 0~2개)의 표: [값어치, 비중, 품목…]. 비중은 무리 백 개 가운데 몇 개쯤인가. 'amM*2'는 두 묶음이 한데 놓인 것. 총 옆에는 늘 그 총의 탄약이 있고, 흔한 총에는 가벼운 방탄이나 치료가 딸려 첫 집에서 싸울 채비가 된다.
     값어치가 큰 무리일수록 값진 자리(비행선 길에서 먼 곳, 붐비거나 높아서 위험한 곳: worth)에 놓인다 */
  const DECK = [
    [0.6, 4.6, 'smg', 'amS*2', 'bandage'], [0.6, 3.6, 'smg', 'amS*2', 'helm1'], [0.8, 3, 'pdw', 'amS*2', 'vest1'], [0.8, 2.4, 'pdw', 'amS*2', 'drink'], [1.1, 3.4, 'rifle', 'amM*2', 'bandage'], [1.1, 3, 'rifle', 'amM*2', 'helm1'],
    [1.1, 2.8, 'burst', 'amM*2', 'vest1'], [1.1, 2, 'burst', 'amM*2', 'bandage'], [0.6, 3, 'shotgun', 'amH*2', 'helm1'], [0.6, 3, 'shotgun', 'amH*2', 'vest1'], [1.9, 2.1, 'autoshot', 'amH*2', 'drink'],
    [2, 2, 'dmr', 'amB*2'], [2.3, 1.4, 'lmg', 'amM*3'], [2.4, 1.3, 'sniper', 'amB*2'], [0.7, 2.4, 'revolver', 'amB', 'bandage'],
    [0.9, 9, 'med', 'bandage'], [0.4, 6.5, 'bandage', 'drink'], [0.4, 2, 'drink', 'med'],
    [1.4, 4.6, 'armor', 'helm1'], [1.2, 4.6, 'helm2', 'vest1'], [1.5, 3, 'armor', 'bandage'], [1.2, 3, 'helm2'], [0.5, 3.6, 'vest1', 'helm1'], [0.4, 2.2, 'helm1', 'bandage'], [0.4, 2.2, 'vest1', 'ammo'],
    [0.3, 2, 'amS*2', 'amM'], [0.3, 1.4, 'amM*2', 'amH'], [0.9, 1.4, 'amB*2'], [0.5, 2.2, 'ammo']
  ];
  /* 귀한 것: 한 판에 몇 개라고 정해 둔다(자리가 적은 섬이면 그만큼 적게) [값어치, 개수, 품목…] */
  const RARE = [[2.7, 3.4, 'vest3', 'nade'], [2.7, 3.4, 'helm3', 'drink']];
  const isLong = (k) => !!G.WEAPONS[k] && G.WEAPONS[k].slot === 'long';
  const HAS = [isLong, (k) => !!GEAR[k], (k) => k === 'med' || k === 'bandage' || k === 'drink'], SHARE = [0.27, 0.26, 0.26];      // 싸울 채비 셋: 긴 총, 방탄, 치료
  const holds = (c, h) => { for (const k of c.l) if (HAS[h](k)) return true; return false; };
  function clusters(room, n) {
    const out = [], both2 = G.THROW_ON && G.ATT_ON, K = n / 82, KR = Math.min(1, n / 500);
    for (const R of RARE) for (let i = Math.floor(R[1] * KR + Math.random()); i > 0; i--) out.push({ v: R[0] + Math.random() * 0.9, l: R.slice(2) });
    for (const k in EXTRA) { const X = EXTRA[k]; if (X.per) for (let i = Math.floor(X.per * (X.per > 1 ? KR : 1) + Math.random()); i > 0 && out.length < n; i--) out.push({ v: (X.v || 0.5) + Math.random() * 0.9, l: X.side ? [k, X.side] : [k] }); }
    const sum = DECK.reduce((a, b) => a + b[1], 0), m = Math.max(0, n - out.length);
    let acc = 0;
    for (const D of DECK) {                                      // 비중대로 나누되 남는 끝수를 다음 줄로 넘겨 모두 합쳐 n무리가 되게 한다
      const w = (D[1] / sum) * m + acc, c = Math.round(w);
      acc = w - c;
      for (let i = 0; i < c; i++) out.push({ v: D[0] + Math.random() * 0.9, l: D.slice(2) });
    }
    const guns = out.filter((c) => G.WEAPONS[c.l[0]]), more = [], push = (k, m) => { for (let i = 0; i < Math.round(m * K); i++) more.push(k); };
    push('nade', both2 ? 5 : 8);
    if (G.THROW_ON) { push('smoke', both2 ? 5 : 7); push('flash', both2 ? 4 : 6); push('fire', both2 ? 3 : 5); }
    if (G.ATT_ON) {                                              // 부착물은 달 수 있는 총 곁에. 흔한 총에 맞는 것일수록 자주
      const ids = Object.keys(G.ATT), pool = [];
      for (let i = 0; i < Math.round((both2 ? 17 : 21) * K); i++) pool.push(ids[i % ids.length]);
      G.shuffle(guns);
      let at = 0;
      for (const k of G.shuffle(pool)) {
        let c = null;
        for (let q = 0; q < guns.length && !c; q++) { const g = guns[(at + q) % guns.length]; if (g.l.length < 4 && !G.ATT[g.l[g.l.length - 1]] && G.ATT[k].fits.indexOf(g.l[0]) >= 0) { c = g; at += q + 1; } }
        if (c) c.l.push(k); else more.push(k);
      }
    }
    G.shuffle(more);
    while (more.length && out.length < room) out.push({ v: 0.2 + Math.random() * 0.9, l: more.length > 1 && Math.random() < 0.6 ? [more.pop(), more.pop()] : [more.pop()] });      // 남는 자리에는 투척물만 따로
    for (const c of G.shuffle(out.slice())) { if (!more.length) break; if (c.l.length < 3) c.l.push(more.pop()); }
    return out;
  }
  /* 이번 판의 비행선 길(flight.js가 정해 두었으면): 지나는 두 점 [ax, az, bx, bz] */
  function line() { const F = G.flight; return F && isFinite(F.ax) && isFinite(F.bx) && (F.ax !== F.bx || F.az !== F.bz) ? [F.ax, F.az, F.bx, F.bz] : null; }
  let lineSig = '';
  const sigOf = (L) => (L ? L.map(Math.round).join() : '');
  /* 자리마다 값어치: 비행선 길에서 멀수록(길을 모르면 섬 가장자리일수록), 둘레에 자리가 몰려 사람이 많이 내리는 곳일수록, 높은 곳일수록 크다. 장소에 risk(0~1)가 적혀 있으면 그것도 더한다 */
  function* worth(S) {
    let cx = 0, cz = 0, R = 1;
    for (const s of S) { cx += s.x / S.length; cz += s.z / S.length; }
    for (const s of S) R = Math.max(R, Math.hypot(s.x - cx, s.z - cz));
    const L = line(), lx = L ? L[2] - L[0] : 0, lz = L ? L[3] - L[1] : 0, ll = Math.hypot(lx, lz) || 1;
    for (let i = 0; i < S.length; i++) {
      const s = S[i];
      if (i % 40 === 39) yield;
      if (s.nn !== S.length) {                                   // 둘레의 자리 수와 장소의 위험은 섬이 같으면 그대로다: 한 번만 센다
        let near = 0, risk = 0;
        for (const q of S) { const dx = q.x - s.x, dz = q.z - s.z; if (dx * dx + dz * dz < 4900) near++; }
        for (const p of G.POI) if (p.risk && Math.hypot(p.x - s.x, p.z - s.z) < (p.r || 30) + 25) risk = Math.max(risk, p.risk);
        s.nn = S.length; s.nr = near; s.rk = risk;
      }
      const near = s.nr, risk = s.rk;
      const edge = Math.hypot(s.x - cx, s.z - cz) / R, away = L ? Math.min(1, Math.abs((s.x - L[0]) * lz - (s.z - L[1]) * lx) / ll / (R * 0.75)) : edge;
      s.lv = 1.25 * away + 0.45 * Math.min(1, (near - 1) / 9) + 0.35 * G.clamp((G.heightAt(s.x, s.z) - 14) / 30, 0, 1) + 0.9 * risk + (s.t ? (s.t - 1.6) * 0.45 : 0);
    }
  }
  /* 까는 일은 조금씩 쉬어 가며 한다(yield): 비행선이 섬을 건너는 동안에는 물자가 보이지 않으니, 판이 시작되는 순간에 천 무리를 한꺼번에 놓느라 화면이 멈추지 않게 프레임마다 나눠 깐다 */
  let job = null, laying = false, held = null, rush = 0, then = null, done = [];
  function lay(ms) {                                            // ms 동안 깐다. 없으면 끝까지
    if (!job) return;
    const t = performance.now(), was = cells;
    laying = true; cells = held; rush = ms === undefined ? t : 0;
    try { while (job && !(performance.now() - t > ms)) if (job.next().done) job = held = null; } catch (e) { job = held = null; throw e; } finally { laying = false; cells = was; }
    touch();
    if (!job) { const L = done; done = []; for (const f of L) f(); }
  }
  function begin(g) { job = g; held = new Map(); }
  function* all() { yield* scatter(); if (then) { const g = then; then = null; yield* g(); } }
  /* 물자가 다 놓여 있어야 하는 쪽이 부른다(남에게 목록을 보낼 때, 땅에 가까워졌을 때) */
  G.lootReady = function () { if (job && !laying) lay(); };
  /* 깔고 난 뒤에 이어서 할 일: G.lootMore(생성 함수)는 까는 일의 뒤에 붙여 함께 나눠 하고(modes.js), G.lootDone(함수)은 다 놓인 뒤에 한 번 부른다(이미 다 놓였으면 곧바로) */
  G.lootMore = function (g) { if (job && !laying) then = g; else { begin(g()); lay(); } };
  G.lootDone = function (f) { if (job) done.push(f); else f(); };
  G.lootBusy = () => !!job;
  G.on('tick', () => { if (!job) return; const P = G.player; if (G.state === 'play' && P.alive && !P.ride && P.y < 130) lay(); else lay(G.isQuest ? 2 : 2.5); });
  let bn0 = -1;
  function* scatter() {
    const S = G.lootSpots, room = S.length;
    let id = 0, step = 0;
    if (!room) return;
    if (G.bldAt && bn0 !== room) { for (const s of S) { const b = G.bldAt(s.x, s.z); s.b = b ? b.id : -1; if (++step % 60 === 0) yield; } bn0 = room; }
    /* 무리의 수: 자리 열에 여덟쯤을 채운다. 자리가 적으면 참가자 한 사람에 총이 두 자루쯤 돌아가게 더 채운다(총은 무리의 절반쯤) */
    const n = Math.min(room, Math.round(Math.max(room * 0.78, (G.cfg.BOTS + 1) * 4)));
    const C = clusters(room, Math.min(n, Math.round(room * 0.9))).sort((a, b) => b.v - a.v), use = [], spare = [], seen = new Set();
    yield; yield* worth(S); yield;
    /* 집마다 하나는 반드시, 그다음은 11 m 넘게 떨어진 자리부터: 한 집에 두 무리가 몰리기 전에 고루 돌아간다 */
    const R = G.shuffle(S.slice()), home = [];
    for (const s of R) if (s.b >= 0 && !seen.has(s.b)) { seen.add(s.b); s.first = true; home.push(s); } else s.first = false;
    for (const s of home) use.push(s);
    for (const s of R) if (!s.first) { if (++step % 60 === 0) yield; (use.some((u) => Math.abs(u.x - s.x) < 11 && Math.hypot(u.x - s.x, u.z - s.z) < 11) ? spare : use).push(s); }
    yield;
    const spots = use.concat(spare).slice(0, C.length).map((s) => ({ s: s, k: s.lv + Math.random() * 0.75, c: null })).sort((a, b) => b.k - a.k);
    spots.forEach((q, i) => { q.c = C[i]; });
    yield; fit(spots); yield; yield* arm(spots); yield; homes(spots);
    for (const q of spots) {
      if (++step % 4 === 0) yield;
      const s = q.s, up = s.y !== undefined && s.y - G.floorAt(s.x, s.z) > 0.5, y0 = up ? s.y : G.floorAt(s.x, s.z), l = q.c.l;      // 이층·옥상·지하 자리는 적힌 높이에 놓는다
      let x = s.x, z = s.z, y = y0, T = s.tops || (!rush || performance.now() - rush < 24 ? tops(s) : null), on = false, tk = 0;
      const put = (e, px, pz, py) => { const w = e.split('*'), a = AMK[w[0]]; return G.spawnItem(w[0], px, pz, { id: id++, y: py, n: w[1] && a ? G.AMMO[a].pack * w[1] : undefined }); };
      const k0 = l[0].split('*')[0];
      if (T && T.length && Math.random() < (TOP[k0] === undefined ? 0.5 : TOP[k0])) { tk = (Math.random() * T.length) | 0; const p = T[tk]; if (!crowd(p[0], p[2], p[1], 0.36)) { x = p[0]; z = p[1]; y = p[2]; on = true; } }
      if (!on) {
        tq.x = x; tq.z = z;
        if (G.pushOut(tq, y0, 0.3)) { x = tq.x; z = tq.z; }      // 벽이나 물건에 걸친 자리는 그 밖으로 민다
        y = up ? G.standAt(x, z, y0 + 0.3) : G.floorAt(x, z);
        if (up && Math.abs(y - y0) > 0.6) { x = s.x; z = s.z; y = y0; }
        if (crowd(x, y, z, 0.4) && beside(x, y, z, 0.5, 1.2, 12, up)) { x = at.x; z = at.z; y = at.y; }
      }
      put(l[0], x, z, y);
      const fx = on ? s.x : x, fz = on ? s.z : z, fy = on ? y0 : y;
      for (let j = 1; j < l.length; j++) {
        const kj = l[j].split('*')[0];
        let done = false;
        if (T && (on || Math.random() < (TOP[kj] || 0.5) * 0.8)) for (let i = 1; i <= T.length && !done; i++) { const p = T[(tk + i) % T.length]; if (!crowd(p[0], p[2], p[1], 0.36)) { done = true; put(l[j], p[0], p[1], p[2]); } }
        if (!done && ((!on && AMK[kj] && beside(fx, fy, fz, 0.42, 0.78, 12, up)) || beside(fx, fy, fz, on ? 0.2 : 0.75, 1.25, 16, up) || beside(fx, fy, fz, 0.35, 1.7, 14, up))) put(l[j], at.x, at.z, at.y);
      }
    }
  }
  /* 어디에 내려도 싸울 수 있게: 이름난 곳(과 그 밖은 120 m 칸)마다 긴 총·방탄·치료가 든 무리가 넷에 하나꼴로 있도록, 남는 곳의 무리와 모자란 곳의 무리를 맞바꾼다 */
  function* arm(spots) {
    const Q = {};
    for (const q of spots) {
      let key = '', bd = 1e9;
      for (const p of G.POI) { const e = Math.hypot(p.x - q.s.x, p.z - q.s.z) - (p.r || 20) - 25; if (e < 0 && e < bd) { bd = e; key = p.id; } }
      key = key || Math.floor(q.s.x / 120) + '/' + Math.floor(q.s.z / 120);
      (Q[key] = Q[key] || []).push(q);
    }
    const G2 = Object.keys(Q).map((k) => Q[k]), want = (l, h) => Math.max(1, Math.round(l.length * SHARE[h])), count = (l, h) => l.reduce((a, q) => a + (holds(q.c, h) ? 1 : 0), 0);
    for (let h = 0; h < 3; h++) {
      const rich = [];
      for (const l of G2) { const L = l.filter((q) => holds(q.c, h) && !(EXTRA[q.c.l[0]] && EXTRA[q.c.l[0]].keep)), over = L.length - want(l, h) - 1; if (over > 0) rich.push(...L.sort((a, b) => a.c.v - b.c.v).slice(0, over)); }      // 내줄 것은 흔한 것부터
      G.shuffle(rich);
      for (const l of G2) {
        if (l.length < 2) continue;
        yield;
        for (let m = want(l, h) - count(l, h); m > 0 && rich.length; m--) {
          /* 내보낼 무리: 셋 가운데 아무것도 없는 것부터, 없으면 이미 넉넉한 것만 든 것 */
          const L = l.filter((q) => !holds(q.c, h) && !(EXTRA[q.c.l[0]] && EXTRA[q.c.l[0]].keep)).sort((a, b) => a.c.v - b.c.v);
          const poor = L.find((q) => !holds(q.c, 0) && !holds(q.c, 1) && !holds(q.c, 2)) || L.find((q) => { for (let o = 0; o < 3; o++) if (o !== h && holds(q.c, o) && count(l, o) <= want(l, o)) return false; return true; }) || L[0];
          const r = rich.pop();
          if (!poor) break;
          const t = poor.c; poor.c = r.c; r.c = t;
        }
      }
    }
  }
  /* 놓일 곳을 가리는 물자(EXTRA의 where): 금고 열쇠는 제 금고에서 걸어갈 만한 거리에 놓인다 */
  function fit(spots) {
    for (const q of spots) {
      const X = EXTRA[q.c.l[0]];
      if (!X || !X.where || X.where(q.s)) continue;
      const L = spots.filter((p) => !(EXTRA[p.c.l[0]] && EXTRA[p.c.l[0]].keep) && X.where(p.s)), p = L[(Math.random() * L.length) | 0];
      if (p) { const t = p.c; p.c = q.c; q.c = t; }
    }
  }
  /* 집집마다 들를 값어치: 집에 있는 것이 투척물이나 탄약뿐이면 바깥 자리의 총·방탄·구급상자와 맞바꾼다 */
  function homes(spots) {
    const B = new Map(), good = (c) => holds(c, 0) || holds(c, 1) || c.l[0] === 'med' || !!(EXTRA[c.l[0]] && EXTRA[c.l[0]].keep);
    for (const q of spots) if (q.s.b >= 0) { if (!B.has(q.s.b)) B.set(q.s.b, []); B.get(q.s.b).push(q); }
    const out = G.shuffle(spots.filter((q) => good(q.c) && !(EXTRA[q.c.l[0]] && EXTRA[q.c.l[0]].keep) && (!(q.s.b >= 0) || B.get(q.s.b).filter((p) => good(p.c)).length > 2)));
    for (const L of B.values()) { if (L.some((q) => good(q.c)) || !out.length) continue; const r = out.pop(), t = L[0].c; L[0].c = r.c; r.c = t; }
  }
  /* 물자를 깐 뒤에 비행선 길이 정해졌으면(판이 막 시작한 때에만) 그 길에 맞춰 다시 깐다. 다른 파일이 'match'에 길을 정하므로 맨 나중에 듣는다 */
  G.on('init', () => {
    const again = () => { const N = G.net; if (G.matchT < 0.5 && !G.puppet() && line() && sigOf(line()) !== lineSig && !(N && N.on && N.live && !G.solo && G.state === 'play')) G.resetItems(); };
    G.on('match', () => { if (!G.puppet() && line() && sigOf(line()) !== lineSig) G.resetItems(); }); G.on('flight', again);
  });
  /* l이 있으면(멀티에서 방장이 보낸 목록: itemList의 꼴, 또는 [종류, x, z, 남아 있음, 덧붙임]의 줄) 그대로 놓는다 */
  G.resetItems = function (l) {
    G.items.length = G.nearLoot.length = 0; G.swapOffer = null; G.lootFocus = null; if (G.lootDraw) G.lootDraw.clear();
    topId = -1; job = held = then = null; done.length = 0;
    if (!l) {
      const N = G.net;
      lineSig = sigOf(line()); begin(all());
      if (!(G.flightBegin && G.flightPlan) || (N && N.on && N.live && !G.solo)) lay();      // 곧바로 다 있어야 하는 때: 비행 없이 시작하거나 목록을 보낸다
      return;
    }
    if (l.d) {
      const D = l.d;
      let id = 0;
      for (let i = 0, k = 0; k < D.length; i++, k += 5) { id += D[k + 4]; const e = G.unpackItem((l.e && l.e[i]) || {}); e.id = id; e.y = D[k + 3] / 20; G.spawnItem(l.k[D[k]], D[k + 1] / 20, D[k + 2] / 20, e); }
      return;
    }
    for (let i = 0; i < l.length; i++) { const it = l[i]; if (it[3]) G.spawnItem(it[0], it[1], it[2], it[4] ? G.unpackItem(it[4]) : { id: i }); }
  };

  /* 봇이 들고 싸우는 총: 흔한 총일수록 자주. r은 0~1(없으면 새로 뽑는다). 권총은 아직 총을 못 구한 봇 */
  const BOTGUN = [['pistol', 13], ['revolver', 4], ['smg', 16], ['pdw', 11], ['rifle', 17], ['burst', 10], ['shotgun', 10], ['autoshot', 4], ['lmg', 5], ['dmr', 5], ['sniper', 5]];
  G.botGun = function (r) { let k = (r === undefined ? Math.random() : r) * 100; for (const b of BOTGUN) if ((k -= b[1]) < 0) return b[0]; return 'smg'; };

  /* ── 줍기 ── */
  const GEAR = { vest1: ['vest', 1], armor: ['vest', 2], vest3: ['vest', 3], helm1: ['helm', 1], helm2: ['helm', 2], helm3: ['helm', 3] };
  const PIECE = { vest: { lv: 'vestLv', hp: 'armor', name: '조끼', full: '방탄조끼', kinds: [null, 'vest1', 'armor', 'vest3'] }, helm: { lv: 'helmLv', hp: 'helm', name: '방탄모', full: '방탄모', kinds: [null, 'helm1', 'helm2', 'helm3'] } };
  G.lootName = (k) => (G.WEAPONS[k] && G.WEAPONS[k].name) || (KINDS[k] && KINDS[k].name) || '물자';
  /* 줍지 않는 까닭(쓸모가 있으면 빈 문자열). 방탄구는 단계가 높거나, 같은 단계인데 더 멀쩡하거나, 입은 것이 35% 밑으로 닳았을 때만 바꾼다(두 벌을 번갈아 줍는 일이 없게 짰다) */
  function why(kind, hp, rounds, att, force) {
    const P = G.player, g = GEAR[kind], s = STOCK[kind], W = G.WEAPONS[kind];
    if (W) {
      if (P.weapons.indexOf(kind) < 0) return G.slotFree(W.slot) ? '' : W.slot === 'side' ? '보조 총 칸이 찼다' : '긴 총 칸이 찼다';
      if (hasAtt(att)) return '';                                // 이미 가진 총이면 남은 탄과 달린 부착물만 챙긴다
      return !W.ammo || (rounds === undefined ? W.mag : rounds) <= 0 ? '이미 가진 총' : G.ammoRoom(W.ammo) <= 0 ? W.name + ' 탄약 가득 참' : '';
    }
    if (AMK[kind]) return G.ammoRoom(AMK[kind]) <= 0 ? '가득 참' : G.usesAmmo(AMK[kind]) || G.slotFree('long') ? '' : '맞는 총 없음';
    if (kind === 'ammo') { let use = false; for (const t in G.AMMO) if (G.usesAmmo(t)) { use = true; if (G.ammoRoom(t) > 0) return ''; } return use ? '가득 참' : '맞는 총 없음'; }
    if (g) {
      const Q = PIECE[g[0]], A = G.ARMOR[g[0]], lv = g[1], max = A[lv].hp, h = hp === undefined ? max : Math.min(hp, max), cl = P[Q.lv] || 0, ch = P[Q.hp];
      if (!cl || ch <= 0) return '';
      if (lv > cl) return h >= max * 0.35 || h > ch ? '' : '너무 닳았다';
      if (lv === cl) return h > ch + max * 0.03 ? '' : h > ch - max * 0.03 ? '입은 것과 같다' : '더 닳았다';
      return ch < A[cl].hp * 0.35 && h > ch ? '' : '단계가 낮다';
    }
    if (s) return P[s[0]] >= G.CAP[kind] ? '가득 참' : '';
    if (G.ATT && G.ATT[kind]) {
      if (!G.attAuto) return '달 수 없음';
      if (attSpot(kind)) return '';
      if (P.spare.length >= G.CAP.spare) return '가득 참';
      return force ? '' : P.spare.indexOf(kind) >= 0 ? '배낭에 있음' : fitsAny(kind) ? '더 낫거나 같은 것을 달았음' : P.spare.length >= 3 ? '맞는 총 없음' : '';
    }
    return '';
  }
  /* ── 부착물 고르기 ── 총마다 어느 것이 나은가(클수록 낫다). 총구와 나머지는 나은 것이 따로 없다 */
  const FAR = { sniper: 1, dmr: 1 }, SHORT = { smg: 1, pdw: 1, shotgun: 1, autoshot: 1, pistol: 1, revolver: 1 };
  const rank = (id, w) => (G.ATT[id].slot !== 'sight' ? 1 : FAR[w] ? { dot: 1, x2: 2, x4: 3 }[id] : SHORT[w] ? { dot: 3, x2: 2, x4: 1 }[id] : { dot: 1, x2: 3, x4: 2 }[id]) || 1;
  const LOCK = {};                                               // 배낭에서 손수 고른 자리: 저절로 바꾸지 않는다
  let auto = false;
  G.on('att', (w, slot) => { if (!auto) LOCK[w + slot] = 1; }); G.on('match', () => { for (const k in LOCK) delete LOCK[k]; });
  const SP = { w: '', old: '' };
  /* 이 부착물을 달 총: 빈자리가 있는 총(든 총 먼저), 없으면 지금 달린 것보다 나은 총. 없으면 null */
  function attSpot(id) {
    const P = G.player, A = G.ATT[id], cur = P.weapons[P.cur];
    for (let pass = 0; pass < 2; pass++) for (let i = -1; i < P.weapons.length; i++) {
      const w = i < 0 ? cur : P.weapons[i], have = P.att && P.att[w] && P.att[w][A.slot];
      if (A.fits.indexOf(w) < 0 || (pass ? !have || LOCK[w + A.slot] || rank(id, w) <= rank(have, w) : have)) continue;
      SP.w = w; SP.old = have || '';
      return SP;
    }
    return null;
  }
  const fitsAny = (id) => G.player.weapons.some((w) => G.ATT[id].fits.indexOf(w) >= 0);
  /* 부착물을 얻는다: 달 자리가 있으면 달고(떼어 낸 못한 것은 다른 총에 달거나 곁에 내려놓는다), 없으면 배낭에 */
  function takeAtt(id) {
    const P = G.player, S = attSpot(id);
    if (!S || !G.attFit) return !!G.attAuto && G.attAuto(id);
    const w = S.w, old = S.old;
    P.spare.push(id);
    auto = true;
    const ok = G.attFit(id, w);
    auto = false;
    if (!ok) { P.spare.pop(); return false; }
    if (old) {
      const i = P.spare.indexOf(old);
      if (i >= 0) { P.spare.splice(i, 1); if (!attSpot(old) || !takeAtt(old)) dropBy(old, { hold: true }); }
      G.feed(G.ATT[old].name + ' ▸ ' + G.ATT[id].name, 'info');
    }
    return true;
  }
  /* 하나를 챙긴다. 챙긴 개수를 돌려준다(못 챙기면 0). n: 개수(없으면 바닥 꾸러미의 기본값). 다 못 담고 남은 개수·탄은 rest에 적는다(부른 쪽이 그 자리에 다시 놓는다) */
  let rest = 0;
  function take(kind, n, hp, rounds, att, force) {
    rest = 0;
    if (why(kind, hp, rounds, att, force)) return 0;
    const P = G.player, W = G.WEAPONS[kind], g = GEAR[kind], s = STOCK[kind];
    let got = 1;
    if (W) {
      const r = rounds === undefined ? W.mag : rounds;
      if (P.weapons.indexOf(kind) < 0) {
        const held = G.WEAPONS[P.weapons[P.cur]];
        P.weapons.push(kind); wear(kind, r, att);
        if (W.slot === 'long' ? !held || held.slot !== 'long' : held && held.slot === 'melee') G.setWeapon(P.weapons.length - 1);      // 보조 총이나 도끼를 들고 있었으면 새 총을 바로 든다
        G.feed(W.name + ' 획득', 'pick');
      } else {
        const a = W.ammo ? G.addAmmo(W.ammo, r) : 0;
        rest = r - a;
        if (att) for (const k in att) if (att[k] && !(attSpot(att[k]) && takeAtt(att[k])) && !(G.attAuto && P.spare.indexOf(att[k]) < 0 && G.attAuto(att[k]))) dropBy(att[k], { hold: true });
        G.feed(a ? G.AMMO[W.ammo].name + ' +' + a : W.name + ' 부착물 획득', 'pick');
      }
    } else if (AMK[kind]) { const t = AMK[kind], m = n || G.AMMO[t].pack; got = G.addAmmo(t, m); rest = m - got; G.feed(G.AMMO[t].name + ' +' + got, 'pick'); }
    else if (kind === 'ammo') {                                  // 탄약통: 지금 가진 총들에 맞는 탄이 골고루 들어 있다(탄 종류가 둘이면 저마다 조금 적게)
      const L = [], out = [];
      for (const t in G.AMMO) if (G.usesAmmo(t)) L.push(t);
      for (const t of L) { const a = G.addAmmo(t, Math.max(1, Math.round(((G.AMMO[t].pack * (n || 40)) / 40) * (L.length > 1 ? 0.7 : 1)))); if (a) out.push(G.AMMO[t].short + ' +' + a); }
      got = n || 40; G.feed('탄약 ' + out.join(' · '), 'pick');
    } else if (s) { const m = n || s[1]; got = Math.min(m, G.CAP[kind] - (P[s[0]] || 0)); P[s[0]] = (P[s[0]] || 0) + got; rest = m - got; G.feed(G.lootName(kind) + ' +' + got, 'pick'); const X = EXTRA[kind]; if (got && X && X.tip && !TIPS[kind]) { TIPS[kind] = 1; G.feed(X.tip, 'info'); } }      // 처음 집은 드문 물건은 쓰는 법을 한 줄로 알려 준다
    else if (g) {
      const Q = PIECE[g[0]], A = G.ARMOR[g[0]], cl = P[Q.lv] || 0, ch = P[Q.hp];
      P[Q.lv] = g[1]; P[Q.hp] = hp === undefined ? A[g[1]].hp : Math.min(hp, A[g[1]].hp);
      G.feed(g[1] + '단계 ' + Q.full + ' 착용', 'pick');
      if (cl && ch > A[cl].hp * 0.3) dropBy(Q.kinds[cl], { hp: ch, hold: true });      // 벗은 것은 곁에 내려놓는다
    } else if (G.ATT && G.ATT[kind]) { if (!takeAtt(kind)) return 0; G.feed(G.lootName(kind) + ' 획득', 'pick'); }
    else return 0;
    G.audio.pickup(kind);
    if (G.haptic) G.haptic('left', 0.5, 60);
    return got;
  }
  const TIPS = {}; G.on('match', () => { for (const k in TIPS) delete TIPS[k]; });
  /* 총을 몸에 지닌다: 탄창의 탄과 달린 부착물까지 그대로 */
  function wear(kind, rounds, att) {
    const P = G.player;
    P.mags[kind] = rounds === undefined ? G.WEAPONS[kind].mag : rounds;
    P.att = P.att || {};
    if (hasAtt(att)) P.att[kind] = Object.assign({}, att); else delete P.att[kind];
  }
  /* 내 곁의 빈자리에 내려놓는다 */
  function dropBy(kind, e) {
    const P = G.player, ok = beside(P.x, P.y, P.z, 0.7, 1.1, 10, true);
    return G.dropItem(kind, ok ? at.x : P.x, ok ? at.z : P.z, Object.assign({ y: ok ? at.y : G.standAt(P.x, P.z, P.y) }, e));
  }
  const tell = (m) => { if (G.net && G.net.inGame()) G.net.send(m); };
  /* ── 견주어 보기 ── 지금 가진 것보다 나은지를 화살표와 말로. { a: ▲ 낫다 / ▼ 못하다 / = 같다 / + 더 가진다 / × 쓸 데가 없다, t: 설명 } */
  const CMP = { a: '', t: '' };
  G.lootCmp = function (it) {
    const P = G.player, k = it.kind, g = GEAR[k], s = STOCK[k], W = G.WEAPONS[k];
    let a = '', t = '';
    if (it.loot) { let n = 0, m = 0; for (const l of it.loot) if (l[1] > 0) { m++; if (!why(l[0], l[2], l[3], l[4])) n++; } a = n ? '▲' : '×'; t = n ? '필요한 것 ' + n + '가지 · 모두 ' + m + '가지' : '쓸 것이 없다'; }
    else if (g) {
      const Q = PIECE[g[0]], A = G.ARMOR[g[0]], cl = P[Q.lv] || 0, ch = P[Q.hp], h = it.hp === undefined ? A[g[1]].hp : it.hp, pc = Math.round(h) + '';      // 남은 방탄량을 그대로 견준다
      if (!cl || ch <= 0) { a = '▲'; t = '지금 맨몸 · ' + pc; if (g[0] === 'helm') t = '지금 맨머리 · ' + pc; }
      else { a = !why(k, it.hp) ? '▲' : g[1] === cl && Math.abs(h - ch) < 4 ? '=' : '▼'; t = '지금 ' + cl + '단계 ' + Math.round(ch) + ' ▸ ' + g[1] + '단계 ' + pc; }
    } else if (W) {
      if (P.weapons.indexOf(k) >= 0) { a = '='; t = '이미 가진 총'; } else if (W.slot === 'melee') { a = ''; t = '근접 무기'; }
      else if (G.slotFree(W.slot)) { a = '▲'; t = '빈 칸에 넣는다'; } else { a = '='; t = '맞바꾸기: ' + G.WEAPONS[outFor(W.slot)].name + ' ▸ ' + W.name; }
      if (it.att) for (const q in it.att) if (it.att[q]) t += ' · ' + G.ATT[it.att[q]].name;
    } else if (AMK[k]) { const T = AMK[k], u = G.usesAmmo(T); a = !u ? '×' : G.ammoRoom(T) > 0 ? '+' : '='; t = (it.n || G.AMMO[T].pack) + '발 · ' + (u ? '지금 ' + P.pool[T] + '발' : '맞는 총이 없다'); }
    else if (k === 'ammo') { a = '+'; t = '가진 총에 맞는 탄'; }
    else if (s) { const n = P[s[0]] || 0, c = G.CAP[k]; a = n >= c ? '=' : '+'; t = '지금 ' + n + ' / ' + c; }
    else if (G.ATT && G.ATT[k]) {
      const S = attSpot(k);
      if (S) { a = '▲'; t = G.WEAPONS[S.w].name + (S.old ? ': ' + G.ATT[S.old].name + ' ▸ ' + G.ATT[k].name : '에 단다'); }
      else { a = fitsAny(k) ? '=' : '×'; t = a === '=' ? '더 낫거나 같은 것을 달았다' : '지금 맞는 총이 없다'; }
    }
    CMP.a = a; CMP.t = t;
    return CMP;
  };

  /* ── 같은 물자에 두 사람이 손을 댔을 때 ── 방장이 정한다. 판을 굴리지 않는 쪽은 물자를 화면에서 먼저 치우고 방장에게 묻는다(grab). 방장은 남아 있으면 모두에게 치우라 하고(pick) 물은 사람에게 내준다(gave).
     1.2초 안에 답이 없으면(방장이 막 바뀌었다) 가진 것으로 친다. 혼자 하거나 내가 방장이면 그 자리에서 끝난다 */
  const ASK = new Map(), num = (v) => typeof v === 'number' && v - v === 0;
  function claim(it, k, n, f) {
    const key = k < 0 ? it.id + '' : it.id + ':' + k;
    if (!(G.net && G.net.on && G.puppet())) { tell(k < 0 ? { t: 'pick', i: it.id } : { t: 'pick', i: it.id, k: k, n: n }); if (k < 0) G.hideItem(it.id); else G.bagTake(it.id, k, n); f(n); return true; }
    if (ASK.has(key)) return false;
    ASK.set(key, { f: f, t: 1.2, n: n, it: it, k: k });
    if (k < 0) G.hideItem(it.id);
    G.net.send({ t: 'grab', to: G.net.host, i: it.id, k: k, n: n });
    return true;
  }
  G.lootAsk = ASK;
  function askTick(dt) {
    for (const [key, q] of ASK) if ((q.t -= dt) <= 0) { ASK.delete(key); tell(q.k < 0 ? { t: 'pick', i: q.it.id } : { t: 'pick', i: q.it.id, k: q.k, n: q.n }); if (q.k >= 0) G.bagTake(q.it.id, q.k, q.n); q.f(q.n); }
  }
  G.on('init', () => {
    const N = G.net;
    if (!N || !N.handlers) return;
    N.handlers.grab = (d) => {                                   // 방장: 먼저 온 물음에 내준다
      if (!N.isHost || !N.live || !num(d.i) || !num(d.k) || !num(d.n)) return;
      const i = find(d.i), it = i >= 0 ? G.items[i] : null;
      let n = 0;
      if (it && d.k < 0) { n = 1; N.send({ t: 'pick', i: d.i }); G.hideItem(d.i); }
      else if (it && it.loot && it.loot[d.k | 0]) { n = Math.max(0, Math.min(d.n, it.loot[d.k | 0][1])); if (n > 0) { N.send({ t: 'pick', i: d.i, k: d.k | 0, n: n }); G.bagTake(d.i, d.k | 0, n); } }
      N.send({ t: 'gave', to: d.id, i: d.i, k: d.k, n: n });
    };
    N.handlers.gave = (d) => {
      if (d.id !== undefined && d.id !== N.host) return;
      const key = d.k < 0 ? d.i + '' : d.i + ':' + d.k, q = ASK.get(key);
      if (!q) return;
      ASK.delete(key);
      if (d.n > 0) q.f(q.k < 0 ? q.n : Math.min(q.n, d.n)); else G.feed('다른 사람이 먼저 집었다', 'info');
    };
    if (G.netType) { G.netType('grab', { i: 'n', k: 'i:-1:40', n: 'n:0:999' }); G.netType('gave', { i: 'n', k: 'i:-1:40', n: 'n:0:999' }, { host: true }); }
    G.on('match', () => ASK.clear());
  });
  /* 바닥에 놓인 것 하나를 내 것으로 한다(손이 닿는지는 부른 쪽이 본다). 다 못 담았으면 남은 만큼을 그 자리에 다시 놓는다. force: 저절로는 줍지 않는 부착물도 배낭에 넣는다 */
  function grab(it, force) {
    if (why(it.kind, it.hp, it.rounds, it.att, force)) return false;
    return claim(it, -1, 1, () => {
      const got = take(it.kind, it.n, it.hp, it.rounds, it.att, force), r = rest;
      rest = 0;
      if (!got) { G.dropItem(it.kind, it.x, it.z, { y: it.y, n: it.n, hp: it.hp, rounds: it.rounds, att: it.att, hold: true }); return; }      // 기다리는 사이에 자리가 찼다
      if (r > 0) G.dropItem(it.kind, it.x, it.z, G.WEAPONS[it.kind] ? { y: it.y, rounds: r, hold: true } : { y: it.y, n: r, hold: true });
    });
  }
  /* 지금 담을 수 있는 개수 */
  function room(kind, n) {
    const s = STOCK[kind], t = AMK[kind];
    return s ? Math.min(n, G.CAP[kind] - (G.player[s[0]] || 0)) : t ? Math.min(n, G.ammoRoom(t)) : n;
  }
  /* 가방에서 먼저 꺼낼 차례: 방탄 → 치료 → 탄약 → 총 → 부착물 → 나머지 */
  const turn = (k) => (GEAR[k] ? 0 : k === 'med' || k === 'bandage' || k === 'drink' ? 1 : AMK[k] || k === 'ammo' ? 2 : G.WEAPONS[k] ? 3 : G.ATT[k] ? 5 : 4);
  /* 가방에서 쓸모 있는 것 하나를 꺼낸다. 꺼냈으면 true */
  function rummage(it) {
    const L = it.loot;
    let b = -1, bt = 9;
    for (let k = 0; k < L.length; k++) { const l = L[k], t = turn(l[0]); if (l[1] > 0 && t < bt && !ASK.has(it.id + ':' + k) && !why(l[0], l[2], l[3], l[4])) { b = k; bt = t; } }
    if (b < 0) return false;
    const l = L[b], kind = l[0], gun = !!G.WEAPONS[kind], one = gun || !!GEAR[kind], n = one ? l[1] : room(kind, l[1]), hp = l[2], rounds = l[3], att = l[4];
    if (!(n > 0)) return false;
    return claim(it, b, n, (m) => {
      const got = take(kind, one ? 1 : m, hp, rounds, att), r = rest;
      rest = 0;
      if (!got) G.dropItem(kind, it.x, it.z, { y: it.y, n: one ? undefined : m, hp: hp === null ? undefined : hp, rounds: gun ? rounds : undefined, att: att || undefined, hold: true });
      else if (r > 0) dropBy(kind, gun ? { rounds: r, hold: true } : { n: r, hold: true });
    });
  }
  /* '필요한 것만': 가방에서 쓸모 있는 것을 한꺼번에 챙긴다. 챙긴 가짓수를 돌려준다 */
  G.lootAll = function (id) {
    const P = G.player, i = find(id), it = i >= 0 ? G.items[i] : null;
    if (!it || !it.loot || G.state !== 'play' || !P.alive || P.down || Math.hypot(P.x - it.x, P.z - it.z) > 3.6) return 0;
    let n = 0;
    while (n < 30 && it.alive && rummage(it)) n++;
    return n;
  };

  /* ── 총 맞바꾸기 ── 칸이 다 찼을 때 손 닿는 데(2.3 m) 놓인 총. 보고 있는 쪽의 것을 먼저 고른다. 누르면(G.takeSwap) 지금 총을 그 자리에 내려놓고 바꿔 든다 */
  const OF = { item: null, k: -1, kind: '', name: '', out: '', outName: '', dist: 0 };
  /* 새 총을 들 때 내줄 총: 같은 칸의 것을 들고 있으면 그것, 아니면 마지막으로 들었던 긴 총 */
  function outFor(slot) {
    const P = G.player, id = P.weapons[P.cur];
    if (G.WEAPONS[id].slot === slot) return id;
    if (slot === 'long' && P.lastLong && P.weapons.indexOf(P.lastLong) >= 0) return P.lastLong;
    return P.weapons.find((w) => G.WEAPONS[w].slot === slot) || '';
  }
  function offer(P) {
    let bs = 1e9, bi = null, bk = -1, kind = '', dist = 0;
    for (let i = 0; i < G.items.length; i++) {
      const it = G.items[i], dx = it.x - P.x, dz = it.z - P.z, d2 = dx * dx + dz * dz;
      if (d2 > 5.29 || Math.abs(P.y - it.y) > 2) continue;
      const m = Math.sqrt(d2), sc = m - 0.9 * (m > 0.3 ? (dx * P.fx + dz * P.fz) / m : 1);
      if (sc >= bs) continue;
      for (let k = it.loot ? it.loot.length - 1 : -1; ; k--) {
        const w = k >= 0 ? it.loot[k][0] : it.loot ? '' : it.kind, W = G.WEAPONS[w];
        if (W && W.slot !== 'melee' && (k < 0 || it.loot[k][1] > 0) && P.weapons.indexOf(w) < 0 && !G.slotFree(W.slot)) { bs = sc; bi = it; bk = k; kind = w; dist = m; }
        if (k <= 0) break;
      }
    }
    if (!bi) { G.swapOffer = null; OF.item = null; return; }
    OF.item = bi; OF.k = bk; OF.kind = kind; OF.name = G.WEAPONS[kind].name; OF.out = outFor(G.WEAPONS[kind].slot); OF.outName = G.WEAPONS[OF.out].name; OF.dist = dist;
    G.swapOffer = OF;
  }
  G.takeSwap = function () {
    const P = G.player, it = G.swapOffer && OF.item;
    if (!it || !it.alive || G.state !== 'play' || !P.alive || P.down || P.vehicle || find(it.id) < 0 || Math.hypot(P.x - it.x, P.z - it.z) > 3) return false;
    const kb = OF.k, l = kb >= 0 ? it.loot[kb] : null, kind = OF.kind, out = OF.out;
    if (P.weapons.indexOf(out) < 0 || (l && !(l[1] > 0))) return false;
    const rounds = l ? l[3] : it.rounds, att = l ? l[4] : it.att, x0 = it.x, y0 = it.y, z0 = it.z;
    G.swapOffer = null; nearT = 0;
    return claim(it, kb, l ? l[1] : 1, () => {
      const i = P.weapons.indexOf(out);
      let x = x0, z = z0, y = y0;
      if (i < 0 || P.weapons.indexOf(kind) >= 0) { G.dropItem(kind, x, z, { y: y, rounds: rounds, att: att || undefined, hold: true }); return; }
      const old = { rounds: P.mags[out] || 0, att: P.att && P.att[out], hold: true };
      if (l && beside(x, y, z, 0.7, 1.1, 10, true)) { x = at.x; z = at.z; y = at.y; }      // 가방에서 꺼낸 것이면 내 총은 가방 곁에
      delete P.mags[out]; if (P.att) delete P.att[out];
      P.weapons[i] = kind; wear(kind, rounds, att);
      old.y = y; G.dropItem(out, x, z, old);
      G.setWeapon(i); G.swapOffer = null; nearT = 0;
      G.feed(G.WEAPONS[out].name + ' ▸ ' + G.WEAPONS[kind].name, 'pick'); G.audio.pickup();
      if (G.haptic) G.haptic('left', 0.6, 70);
    });
  };
  /* 가진 총을 내려놓는다(탄창의 탄과 부착물을 단 채로). 도끼는 내려놓지 못하고, 마지막 총도 내려놓을 수 있다 */
  G.dropGun = function (id) {
    const P = G.player, i = P.weapons.indexOf(id), W = G.WEAPONS[id];
    if (i < 0 || !W || W.slot === 'melee' || G.state !== 'play' || !P.alive || P.down || P.vehicle) return false;
    if (!dropBy(id, { rounds: P.mags[id] || 0, att: P.att && P.att[id], hold: true })) return false;
    const hand = P.weapons[P.cur];
    P.weapons.splice(i, 1); delete P.mags[id]; if (P.att) delete P.att[id];
    if (hand === id) G.setWeapon(Math.max(0, P.weapons.indexOf(G.slotWeapon(1) || G.slotWeapon(3) || G.slotWeapon(4)))); else P.cur = P.weapons.indexOf(hand);
    return true;
  };

  /* 둘레 3.2 m의 물자를 가까운 것부터 다섯까지 알려 준다(HUD·가방 화면). 항목 객체는 돌려쓴다.
     { kind, name, note 줍지 않는 까닭, dist, take 저절로 주울 것인가, swap 지금 총과 맞바꿀 수 있는가(G.takeSwap), held 내가 내려놓아 저절로 줍지 않는 것(G.pickItem(id)로 줍는다), id, hp 남은 내구도 비율(방탄구), loot 가방 속 } */
  const NL = [0, 1, 2, 3, 4].map(() => ({ kind: '', name: '', note: '', cmp: '', arrow: '', dist: 0, take: false, swap: false, held: false, id: 0, hp: 1, loot: null }));
  let nearT = 0;
  function lookAround(P) {
    const out = G.nearLoot;
    out.length = 0;
    for (let i = 0; i < G.items.length; i++) {
      const it = G.items[i], dx = P.x - it.x, dz = P.z - it.z, d2 = dx * dx + dz * dz;
      if (d2 > 10.24 || Math.abs(P.y - it.y) > 2.5) continue;
      const dist = Math.sqrt(d2);
      let j = out.length < 5 ? out.length : 5;
      while (j > 0 && out[j - 1].dist > dist) j--;
      if (j >= 5) continue;
      const e = out.length < 5 ? NL.find((q) => out.indexOf(q) < 0) : out.pop();
      e.kind = it.kind; e.name = G.lootName(it.kind); e.dist = dist; e.id = it.id; e.loot = it.loot; e.hp = 1; e.held = false; e.swap = false;
      if (it.loot) {
        const ok = it.loot.some((l) => l[1] > 0 && !why(l[0], l[2], l[3], l[4]));
        e.note = ok ? '' : '쓸 것 없음: ' + it.loot.filter((l) => l[1] > 0).slice(0, 3).map((l) => G.lootName(l[0])).join(', '); e.take = ok;
      } else {
        const g = GEAR[it.kind], w = why(it.kind, it.hp, it.rounds, it.att), W = G.WEAPONS[it.kind];
        if (g && it.hp !== undefined) e.hp = Math.min(1, it.hp / G.ARMOR[g[0]][g[1]].hp);
        e.note = w || (it.hold ? '방금 내려놓은 것' : ''); e.take = !w && !it.hold; e.held = !w && it.hold;
        if (w && W && W.slot !== 'melee' && G.player.weapons.indexOf(it.kind) < 0) { e.swap = true; e.note = '맞바꾸기'; }
        if (w && G.ATT[it.kind] && w !== '가득 참') e.held = true;      // 저절로는 줍지 않지만 손수 배낭에 넣을 수 있다
      }
      const c = G.lootCmp(it); e.arrow = c.a; e.cmp = c.t;
      out.splice(j, 0, e);
    }
  }

  /* 내려놓은 것을 골라서 다시 줍는다(배낭 화면의 '줍기'). 주웠으면 true */
  G.pickItem = function (id) {
    const P = G.player, i = find(id), it = i >= 0 ? G.items[i] : null;
    if (!it || it.loot || G.state !== 'play' || !P.alive || P.down || Math.hypot(P.x - it.x, P.z - it.z) > 3.6 || Math.abs(P.y - it.y) > 2.5) return false;
    if (G.WEAPONS[it.kind] && P.weapons.indexOf(it.kind) < 0 && !G.slotFree(G.WEAPONS[it.kind].slot)) {      // 칸이 찬 총은 맞바꾼다
      OF.item = it; OF.k = -1; OF.kind = it.kind; OF.name = G.WEAPONS[it.kind].name; OF.out = outFor(G.WEAPONS[it.kind].slot); OF.outName = G.WEAPONS[OF.out].name; G.swapOffer = OF;
      return G.takeSwap();
    }
    return grab(it, true);
  };

  G.updateItems = function (dt, now) {
    const P = G.player, can = P.alive && !P.down;
    if (ASK.size) askTick(dt);
    for (let i = G.items.length - 1; i >= 0; i--) {
      const it = G.items[i];
      if (!it) continue;                                         // 줍는 사이에 목록이 줄었다
      const dx = P.x - it.x, dz = P.z - it.z, d2 = dx * dx + dz * dz;
      if (it.hold && d2 > 12.25) it.hold = false;
      if (d2 >= 2.2 || !can || it.hold || Math.abs(P.y - it.y) >= 2.5) continue;
      if (it.wait > 0) { it.wait -= dt; continue; }
      if (it.loot) { it.wait = rummage(it) ? 0.12 : 0.3; continue; }      // 가방 곁에 서 있으면 쓸모 있는 것을 0.12초에 하나씩
      if (!grab(it)) it.wait = 0.2;                              // 지금은 쓸모가 없다: 잠시 뒤에 다시 본다
    }
    if ((nearT -= dt) <= 0) { nearT = 0.2; if (can) { lookAround(P); if (P.vehicle) { G.swapOffer = null; OF.item = null; } else offer(P); } else { G.nearLoot.length = 0; G.swapOffer = null; } }
  };

  /* 쓰러진 봇의 짐을 가방 하나로 떨군다: 들고 있던 총(권총은 빼고), 탄약, 입고 있던 조끼와 헬멧(남은 내구도 그대로), 가지고 있던 회복 물품과 수류탄 */
  G.dropLoot = function (b) {
    if (G.puppet()) return null;
    const l = [], gear = (slot, lv, hp) => { const q = PIECE[slot].kinds[lv | 0]; if (q && hp > 1) l.push([q, 1, Math.ceil(hp)]); };
    const W = G.WEAPONS[b.weapon] || G.WEAPONS.pistol, A = G.AMMO[W.ammo] || G.AMMO.small;
    if (b.weapon && b.weapon !== 'pistol' && W.slot !== 'melee' && KINDS[b.weapon]) l.push([b.weapon, 1, null, Math.max(1, Math.round(W.mag * (0.3 + Math.random() * 0.6))), hasAtt(b.att) ? b.att : null]);
    l.push([A.kind, Math.max(2, Math.round(A.pack * (0.5 + Math.random() * 0.9)))]);
    gear('vest', b.vestLv || 0, b.armor || 0); gear('helm', b.helmLv || 0, b.helm || 0);
    const bd = b.bandages > 0 ? b.bandages : Math.random() < 0.3 ? 2 : 0;
    if (bd) l.push(['bandage', Math.min(5, bd)]);
    if (b.meds > 0 || Math.random() < 0.15) l.push(['med', 1]);
    if (Math.random() < 0.28) l.push(['drink', 1]);
    if (b.nade > 0 || Math.random() < 0.12) l.push(['nade', 1]);
    if (b.extra) { for (const k in b.extra) if (b.extra[k] > 0 && EXTRA[k]) l.push([k, b.extra[k]]); b.extra = null; }      // 열쇠·신호총 따위(vault.js·flare.js)
    if (G.THROW_ON && Math.random() < 0.22) l.push([['smoke', 'flash', 'fire'][(Math.random() * 3) | 0], 1]);
    const y = G.standAt(b.x, b.z, b.y);
    tq.x = b.x; tq.z = b.z; G.pushOut(tq, y, 0.35);
    if (G.botBag) G.botBag(b, l);  // 봇이 실제로 지니고 있던 것을 가방에 넣는다(botloot.js)
    return G.dropItem('bag', tq.x, tq.z, { y: G.standAt(tq.x, tq.z, y), loot: l });
  };
  /* 내가 쓰러지면 지닌 것을 모두 가방 하나에 담아 그 자리에 남긴다: 나를 쓰러뜨린 사람이나 뒤따르던 분대원이 챙긴다(혼자 하는 개인전은 판이 끝나므로 만들지 않는다) */
  G.dropMine = function () {
    const P = G.player, l = [], N = G.net;
    if (!(N && N.inGame && N.inGame()) && !(G.sq.on && G.sqAlive(P.team))) return null;
    for (const w of P.weapons) if (G.WEAPONS[w].slot !== 'melee' && (w !== 'pistol' || P.mags[w] > 0 || hasAtt(P.att && P.att[w]))) l.push([w, 1, null, P.mags[w] || 0, hasAtt(P.att && P.att[w]) ? P.att[w] : null]);
    for (const t in G.AMMO) if (P.pool[t] > 0) l.push([G.AMMO[t].kind, P.pool[t]]);
    for (const s of ['vest', 'helm']) { const Q = PIECE[s], k = Q.kinds[P[Q.lv] | 0]; if (k && P[Q.hp] > 1) l.push([k, 1, Math.ceil(P[Q.hp])]); }
    for (const k in STOCK) if (P[STOCK[k][0]] > 0) l.push([k, P[STOCK[k][0]]]);
    for (const a of P.spare || []) l.push([a, 1]);
    return l.length ? G.dropItem('bag', P.x, P.z, { y: G.standAt(P.x, P.z, P.y), loot: l, hold: true }) : null;      // hold: 판을 굴리지 않는 쪽도 자기 것은 내려놓을 수 있다(net3.js)
  };
})();
