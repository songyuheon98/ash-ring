/* 잿빛 고리 · bots — 봇의 모습과 배치(개인전은 저마다, 분대전은 세 명씩). 이름은 섬에 사는 짐승들.
   판단은 botai.js, 움직임 botmove.js, 눈과 귀 botsense.js, 싸움 botfight.js, 물자 botloot.js, 차 botdrive.js. 서로 부르는 함수는 G.BA에 모은다 */
(function () {
  'use strict';
  const G = window.G;
  const NAMES = ['까치', '너구리', '수달', '고라니', '두루미', '올빼미', '삵', '담비', '멧돼지', '족제비', '황조롱이', '물총새', '산양', '청설모', '오소리', '뜸부기', '동박새', '흑염소',
    '직박구리', '노루', '해오라기', '가마우지', '박새', '딱따구리', '두더지', '도요새', '고슴도치', '물수리',
    '다람쥐', '꾀꼬리', '왜가리', '메추리', '기러기', '갈매기', '부엉이', '따오기', '사슴', '두견이', '고니', '참매', '거북', '도롱뇽', '하늘소', '종달새', '저어새', '딱새', '바다제비', '꽃게', '문어', '반달곰', '늑대', '여우', '토끼', '매미'];
  const JACKETS = [0x8a3b2e, 0x2f5d62, 0xb08a2e, 0x4a4f7a, 0x7a4a6b, 0x3f6b3a, 0x9a5a2a, 0x556070];
  const SKIN = 0xd8a47c, DARK = 0x26282c, PACK = 0x8a7a55, HELM = 0x3c4634;

  G.bots = [];
  /* 봇의 판단을 나눠 맡은 파일들이 함께 쓰는 자리. n 몇 번째 판인가, heat 봇끼리의 싸움이 얼마나 뜨거운가(남은 사람 수를 보고 조절한다) */
  const BA = (G.BA = { n: 0, heat: 1, flT: 0, start: 0, zl0: 0, teams: {}, seen: {} });

  /* 모델은 +z를 보고 선다. 뼈대와 자세는 pmavatar.js와 pmcore.js가 맡는다 */
  /* 봇마다 차림을 다르게(번호로 정해서 여럿이 할 때도 모두에게 같게 보인다): 헬멧·조끼·배낭·피부색과 머리(헬멧 절반쯤, 나머지는 챙 넓은 모자·야구모자·비니·짧은 머리) */
  const HATS = [8, 12, 10, 2, 9, 4, 11, 6, 0, 13, 1, 7, 14, 15, 3, 16, 0, 17, 12, 4, 5, 13, 8, 14];
  const CASUAL = [0x3f5a3a, 0x2b2f36, 0x7a6a4a, 0x8a3b2e, 0x2f5d8a, 0x6b6250, 0x4a4f7a], HAIR = [0x2a211b, 0x8a5a34, 0xc9c4d4, 0x4a3426, 0xd9b46a, 0xe08aa0, 0x1a1714, 0x5a8fc0, 0xa8483a, 0x6a4a8a, 0x3a2e22, 0x2a211b + 0x1000000, 0xc9c4d4 + 0x2000000];      // 뒤의 둘은 두 가지 색 머리(검정에 장밋빛 끝, 은발에 하늘색 끝 → profile.js G.HAIR_TIPS). 개수는 7과 서로소로 둔다(봇 번호 × 7로 고른다)
  const SHOES = [[1, 0], [2, 1], [0, 4], [4, 0], [2, 3], [1, 0], [3, 2], [0, 1], [2, 3], [3, 4], [2, 1], [4, 0]];      // 옷마다 어울리는 신발 둘(profile.js LOOKS.shoes). 옷이 열두 명마다 되풀이되므로 앞의 열둘은 첫째 것, 다음 열둘은 둘째 것을 신는다
  function lookOf(i) {
    const LK = G.LOOKS, hat = HATS[i % HATS.length];
    return { hat: hat, helm: hat ? CASUAL[(i * 3 + 1) % CASUAL.length] : LK.helm[(i * 2) % 3], face: (i * 5 + 2) % 11, acc: [0, 1, 9, 16, 3, 6, 11, 4, 13, 5, 17, 7, 10, 2, 14, 12, 8, 15][i % 18], outfit: (i * 7 + 1) % 12, shoes: SHOES[(i * 7 + 1) % 12][((i / 12) | 0) & 1], bottom: (i * 3 + 1) % 7, vest: LK.vest[(i * 2 + 1) % LK.vest.length], pack: LK.pack[(i + 2) % LK.pack.length],
      skin: LK.skin[(i * 5 + 3) % LK.skin.length], hair: HAIR[(i * 7) % HAIR.length] };
  }
  function makeBot(i) {
    const RL = G.randomLook ? G.randomLook(i) : null, av = RL ? G.makeAvatar(RL.jacket, RL) : G.makeAvatar(JACKETS[i % JACKETS.length], lookOf(i));
    av.root.visible = false;
    G.scene.add(av.root);
    return { id: i, isBot: true, name: NAMES[i % NAMES.length], g: av.root, av: av, x: 0, y: 0, z: 0, yaw: 0, alive: false, hp: 0, crouch: false, pitch: 0, aim: false, team: -1, slot: 0, down: false };
  }

  G.initBots = function () {
    for (let i = 0; i < G.cfg.BOTS; i++) G.bots.push(makeBot(i));
  };

  /* 섬의 평균 반지름과 넓이(섬이 커져도 거리들이 따라가게) */
  function island() {
    let r = 0;
    for (let i = 0; i < 24; i++) r += (G.coastR ? G.coastR(i * 0.2618) : G.cfg.SIZE * 0.36) / 24;
    return r;
  }
  const sky = (x, z, h) => !G.rayBoxes || G.rayBoxes(x, h + 70, z, 1e-4, -1, 1e-4, 69) >= 68;      // 머리 위에 지붕이 없는가
  /* (cx, cz) 둘레 r0~r1 m의 빈 땅(물·벽·지붕 밑이 아닌 곳). low: 가장 낮은 땅 높이(보통 0.8). 없으면 null */
  function clearing(cx, cz, r0, r1, open, low) {
    for (let k = 0; k < 26; k++) {
      const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, h = G.floorAt(x, z);
      if (h < (low || 0.8) || G.pushOut({ x: x, z: z }, h, 0.6) || (open && !sky(x, z, h))) continue;
      return { x: x, z: z };
    }
    return null;
  }
  BA.clearing = clearing;
  /* 내려앉을 곳: 물자가 있을 만한 자리(집·창고) 곁을 고른다. 다른 무리와 sep 넘게 떨어지되, 다섯에 한 무리는 남이 고른 곳 가까이로 뛰어든다.
     비행선에서 뛰어내리는 판이 아니면 플레이어가 뜨는 자리에서 60 m 안은 피한다 */
  function landing(pts, sep) {
    const S = G.lootSpots, P = G.player, bold = Math.random() < 0.2;
    let best = null, bs = -1e9;
    for (let k = 0; k < 40; k++) {
      let x, z;
      if (S.length && k < 34) { const s = S[(Math.random() * S.length) | 0]; x = s.x; z = s.z; }
      else { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (G.coastR ? G.coastR(a) : 300) * 0.85; x = Math.cos(a) * r; z = Math.sin(a) * r; }
      if (G.heightAt(x, z) < 0.8) continue;
      let near = 1e9;
      for (const q of pts) near = Math.min(near, Math.hypot(x - q.x, z - q.z));
      const dp = G.flight ? 1e9 : Math.hypot(x - P.x, z - P.z), v = Math.min(near, bold ? sep * 0.45 : sep) - (dp < 60 ? 500 : 0) - (near < 25 ? 200 : 0) + Math.random() * 6;
      if (v > bs) { bs = v; best = { x: x, z: z }; if (near > sep && dp > 60) break; }
    }
    return best || { x: 0, z: 0 };
  }
  /* 이번 판의 성격과 기억. aggr 싸움을 찾아다니는 정도, wit 침착함(조준이 빨리 잡힌다), early 폭풍보다 몇 초 먼저 떠나는가, loot 물자 욕심 */
  BA.fresh = function (b) {
    const r = Math.random;
    b.ai = { n: BA.n, aggr: 0.15 + r() * 0.8, wit: r(), early: 8 + r() * 34, greed: 0.5 + r() * 0.5, acc: 0, tier: 0, pt: r() * 0.4,
      goal: '', gx: b.x, gz: b.z, gT: 0, gSpot: -1, holdT: 0, lookT: 0, look: b.yaw,
      rt: null, ri: 0, rx: 0, rz: 0, lx: b.x, lz: b.z, path: null, pi: 0, clear: false, bad: 0, stT: 0, sx: b.x, sz: b.z, want: 0, side: 1, slow: 0,
      foe: null, kx: 0, ky: 0, kz: 0, seenT: -99, trk: 0, e: 0, plan: '', planT: 0, cov: null, covT: 0, rl: 0, swT: 0, thT: 6 + r() * 6, supT: 0,
      nx: 0, nz: 0, nT: -99, nD: 0, nWho: null, hurtT: -99, inside: 0, up: null, ui: 0, upN: 0, gy: undefined, gyx: NaN, px: b.x, py: b.y, pz: b.z, st: '' };
    b.state = 'move'; b.detour = 0; b.faceTo = null;
    b.carAt = 1e9;                                            // 차는 botdrive.js가 고른다(vehicle3.js의 차 찾기는 이 봇을 건너뛴다)
  };
  /* 이번 판의 기억을 비운다. n0 시작할 때의 봇 수. 남이 굴리는 판에서도 비워 둔다: 도중에 방장을 이어받으면 바로 쓴다 */
  BA.reset = function (n0) { BA.n++; BA.heat = 1; BA.start = n0; BA.zl0 = 0; BA.teams = {}; BA.seen = {}; BA.hunt = null; BA.callT = BA.gaveT = -99; };
  /* 새 판. 모두 권총 한 자루로 시작해서 물자를 찾아 입고 든다. 사람이 있는 분대의 봇은 그 사람 곁에서 함께 뛰어내린다(drop).
     나머지는 저마다 고른 자리로 하늘에서 내려온다(fall). team이 -2인 봇은 이번 판에 쉰다 */
  G.resetBots = function () {
    const names = G.shuffle(NAMES.slice()), SQ = G.sq, anchor = {}, pts = [], used0 = G.bots.filter((b) => b.team !== -2).length, R = island();
    const groups = SQ.on ? Math.max(1, Math.round(used0 / 3)) : Math.max(1, used0), sep = G.clamp(Math.sqrt((Math.PI * R * R) / groups) * 0.5, 45, 170);
    BA.reset(used0);
    G.bots.forEach((b, i) => {
      const used = b.team !== -2, t = b.team, drop = used && G.sqHuman(t);
      let s;
      if (SQ.on && used && anchor[t]) s = clearing(anchor[t].x, anchor[t].z, 6, 22, true) || clearing(anchor[t].x, anchor[t].z, 2, 40) || anchor[t];
      else {
        const c = landing(pts, sep);
        s = clearing(c.x, c.z, 2, 16, true) || clearing(c.x, c.z, 2, 40) || c;
        if (used && !drop) pts.push(c);
        if (SQ.on && used) anchor[t] = c;
      }
      const x = s.x, z = s.z, d = G.clamp(G.opt.diff | 0, 0, 2);
      Object.assign(b, {
        name: names[i] || NAMES[i % NAMES.length] + ' ' + (1 + ((i / NAMES.length) | 0)), x: x, z: z, y: G.floorAt(x, z), yaw: Math.random() * 6.283,
        hp: 100, vestLv: 0, armor: 0, helmLv: 0, helm: 0, alive: used, kills: 0, ride: null, drive: false, carT: 0, path: null, cover: null, coverT: 0, ping: null, down: false, downBy: null, revK: 0, revT: 0, revBy: null, farT: 0, drop: drop, dropSeen: false, hide: true, hi: null, sit: false, reloadT: 0, weapon2: null, healKind: null,
        weapon: 'pistol', guns: ['pistol'], mags: { pistol: G.WEAPONS.pistol.mag }, res: { pistol: 999 }, quiet: 1, sight: 1,
        /* 실력(0.45~1.1): 설정한 세기에 따라 상대 봇은 0.72배·1배·1.22배. 사람과 한 분대인 봇은 늘 보통이다 */
        skill: Math.min(1.1, (0.55 + Math.random() * 0.4) * (drop ? 1.05 : [0.72, 1, 1.2][d])), foe: !drop, diff: drop ? 1 : d,
        nade: 0, smokes: 0, flashes: 0, fires: 0, meds: 0, bandages: 1, drinks: 0, healT: 0, healK: '', flinchT: 0, blindT: 0, burnT: 0,
        mode: 'roam', target: null, sees: false, lost: 0, faceTo: null, wx: x, wz: z,
        thinkT: Math.random() * 0.6, reactT: 0, burst: 3, fireT: 0, pauseT: 0,
        strafe: 1, strafeT: 1, stuckT: 0, detour: 0, lx: x, lz: z, zphase: -1, vault: null, vaultCd: 0, air: false,
        phase: Math.random() * 6, deadT: 0, alertBy: null, alertT: 0, speed: 0, fall: null, jumpAt: undefined
      });
      BA.fresh(b);
      if (used && !drop) b.fall = { x: x, z: z, on: false, t: 0, T: 1, x0: x, y0: 0, z0: z, w: Math.random() * 6.283 };
      b.g.visible = false;
      b.g.rotation.set(0, b.yaw, 0);
      b.g.position.set(x, b.y, z);
      b.crouch = false; b.aim = false; b.pitch = 0;
    });
  };
})();
