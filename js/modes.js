/* 잿빛 고리 · modes — 경기 방식: 사람 수, 분대 크기, 폭풍의 계획, 물자의 양, 되돌아오는 규칙을 자료로 적고 판에 적용한다. opts.js 바로 다음에 읽는다
   G.MODES 방식의 자료 / G.opt.mode 고른 방식(G.opt.squad는 여기에 맞춰 저절로 따라간다) / G.mode() 지금 판(대기실에서는 고른 방식)의 규칙 / G.REGIONS 번개전이 열리는 지역 */
(function () {
  'use strict';
  const G = window.G, KEY = 'ash-ring-mode';
  /* n 참가자 수, size 한 분대의 사람 수(sizes가 있으면 그 가운데 고른다), storm 폭풍의 계획(없으면 zone.js의 여덟 단계), loot 물자의 양(1 보통),
     back 되돌아오기 { phases 폭풍이 이 단계에 이르기 전까지, wait 기다리는 초, more 쓰러질 때마다 늘어나는 초, max }, fire 봉화로 동료를 한 번 불러올 수 있는가, region 섬의 한 지역에서만 열리는가 */
  const MODES = (G.MODES = {
    solo: { name: '개인전', n: 48, size: 1, loot: 1, desc: '저마다 혼자 싸웁니다. 쓰러지면 거기서 끝입니다.' },
    pairs: { name: '2인조', n: 48, size: 2, loot: 1, fire: true, desc: '둘이 한 조입니다. 서로 일으켜 세우고, 봉화로 한 번 불러옵니다.' },
    squads: { name: '분대전', n: 48, size: 4, loot: 1, fire: true, desc: '넷이 한 분대입니다. 서로 일으켜 세우고, 봉화로 한 번 불러옵니다.' },
    quick: { name: '번개전', n: 24, size: 2, sizes: [1, 2, 4], loot: 1.5, region: true, desc: '섬의 한 지역에서 짧고 굵게 싸웁니다. 물자가 넉넉하고 7분이면 끝납니다.',
      storm: { r0: 420, ph: [{ wait: 70, shrink: 48, r: 230, dps: 1.2 }, { wait: 52, shrink: 38, r: 120, dps: 2.4 }, { wait: 38, shrink: 32, r: 56, dps: 4.5 }, { wait: 28, shrink: 26, r: 20, dps: 7 }, { wait: 18, shrink: 20, r: 1, dps: 11 }] } },
    again: { name: '재기전', n: 48, size: 3, loot: 1.15, back: { phases: 3, wait: 14, more: 5, max: 34 }, desc: '셋이 한 분대입니다. 폭풍이 세 번 좁혀 올 때까지는 동료 하나만 서 있으면 하늘에서 다시 내려옵니다.' },
    practice: { name: '훈련장', n: 1, size: 1, loot: 1, desc: '비행선 갑판에서 과녁을 쏘며 손을 풉니다.', room: true }
  });
  const LIST = (G.MODE_LIST = ['solo', 'pairs', 'squads', 'quick', 'again']);
  for (const k in MODES) MODES[k].key = k;

  /* ── 고른 방식 ── 이 브라우저에만 저장한다. 예전 설정(분대전·개인전)은 그대로 이어받는다 */
  let cur = G.opt.squad ? 'squads' : 'solo', team = 'squads', qsize = 2, book = {};      // book 방식마다의 전적 {방식: [판, 우승, 가장 좋은 순위, 처치]}
  try {
    const s = JSON.parse(window.localStorage.getItem(KEY) || '{}');
    if (LIST.indexOf(s.mode) >= 0) cur = s.mode;
    if (MODES.quick.sizes.indexOf(s.size) >= 0) qsize = s.size;
    for (const k of LIST) if (s.book && Array.isArray(s.book[k])) book[k] = s.book[k].slice(0, 4).map((v) => +v || 0);
  } catch (e) { /* 저장소를 못 쓰면 기본값으로 */ }
  const store = () => { try { if (!G.mute) window.localStorage.setItem(KEY, JSON.stringify({ mode: cur, size: qsize, book: book })); } catch (e) { /* 저장 못 해도 이번에는 적용된다 */ } };
  /* 한 판을 적는다(rally.js가 결과를 낼 때 부른다) */
  G.modeLog = function (k, rank, win, kills) {
    if (LIST.indexOf(k) < 0) return;
    const b = book[k] || (book[k] = [0, 0, 0, 0]);
    b[0]++; if (win) b[1]++; if (!b[2] || rank < b[2]) b[2] = rank; b[3] += kills | 0; store();
  };
  G.modeBook = (k) => { const b = book[k]; return b && b[0] ? b[0] + '판 · 우승 ' + b[1] + ' · 가장 높은 순위 ' + b[2] + '위 · 처치 ' + b[3] : ''; };
  const sizeOf = (k) => (k === 'quick' ? qsize : MODES[k].size);
  if (sizeOf(cur) > 1) team = cur;
  const subs = [], on0 = G.onOpt, set0 = G.setOpt;
  G.onOpt = function (fn) { subs.push(fn); on0(fn); };
  const tell = (k, v) => { for (const fn of subs) fn(k, v); };
  function choose(k, q) {
    if (!MODES[k] || k === 'practice') return;
    if (q && MODES.quick.sizes.indexOf(q) >= 0) qsize = q;
    cur = k; if (sizeOf(k) > 1) team = k;
    store();
    tell('mode', cur); tell('squad', sizeOf(cur) > 1);
  }
  /* 분대전·개인전만 고르던 예전 코드: 켜면 마지막에 고른 분대 방식, 끄면 개인전 */
  const byOld = (v) => { if (!!v !== sizeOf(cur) > 1) choose(v ? (sizeOf(team) > 1 ? team : 'squads') : 'solo'); };
  Object.defineProperty(G.opt, 'mode', { enumerable: true, configurable: true, get: () => cur, set: (v) => choose(v) });
  Object.defineProperty(G.opt, 'quickSize', { enumerable: true, configurable: true, get: () => qsize, set: (v) => choose(cur, v) });
  Object.defineProperty(G.opt, 'squad', { enumerable: true, configurable: true, get: () => sizeOf(cur) > 1, set: byOld });
  G.setOpt = function (k, v) { if (k === 'mode') choose(v); else if (k === 'quickSize') choose(cur, v); else if (k === 'squad') byOld(v); else set0(k, v); };
  /* 다음 방식으로 넘긴다(VR 메뉴와 갑판의 단추) */
  G.modeNext = function (d) {
    const Q = MODES.quick.sizes, i = Q.indexOf(qsize);
    if (cur === 'quick' && !(d < 0) && i < Q.length - 1) { choose(cur, Q[i + 1]); return cur; }      // 번개전은 혼자·둘·넷을 차례로 지난다
    if (cur === 'quick') qsize = Q[0];
    choose(LIST[(LIST.indexOf(cur) + (d || 1) + LIST.length) % LIST.length]); return cur; };

  /* ── 규칙 ── */
  function rules(k, q, ri) {
    const M = MODES[k] || MODES.solo, size = M.sizes && M.sizes.indexOf(q) >= 0 ? q : k === 'quick' && !q ? qsize : M.size;
    return Object.assign({}, M, { size: size, teams: Math.ceil(M.n / size), ri: ri === undefined ? -1 : ri, place: M.region ? G.REGIONS[ri] || null : null });
  }
  let now = null, ready = false, arming = false;             // arming: 새 판을 짜는 중(아직 상태는 대기실이다)
  G.REGIONS = [];
  G.mode = function () {
    if (!now || (!arming && (G.state === 'title' || G.state === 'room'))) return G.state === 'room' && G.solo ? rules('practice') : rules(cur);
    return now;
  };
  /* 이름 뒤에 붙는 이/가: 받침이 있으면 '이' */
  G.iga = (s) => { const c = String(s).charCodeAt(String(s).length - 1); return s + (c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? '이' : '가') : /[013678lmnr]$/i.test(s) ? '이' : '가'); };
  /* 짧은 이름표: '분대전 4인', '번개전 2인', '개인전' */
  G.modeLabel = function (k, q) { const M = rules(k || cur, q); return M.name + (M.key === 'pairs' ? '' : M.size > 1 ? ' ' + M.size + '인' : M.key === 'quick' ? ' 혼자' : ''); };
  G.modeSub = function (k, q) { const M = rules(k || cur, q); return M.n + '명' + (M.size > 1 ? ' · ' + M.teams + (M.size === 2 ? '조' : '분대') : ''); };

  /* ── 번개전이 열리는 지역 ── 큰 장소를 가운데 두고, 걸어 다닐 땅과 물자가 넉넉한 원을 고른다. 난수를 쓰지 않으니 모두에게 같다 */
  function land(x, z, r) {
    let n = 0;
    for (let i = 0; i < 48; i++) {
      const a = i * 2.39996, d = r * Math.sqrt((i + 0.5) / 48), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, h = G.heightAt(px, pz);
      if (h > 0.6 && Math.abs(G.heightAt(px + 4, pz) - h) + Math.abs(G.heightAt(px, pz + 4) - h) < 4.4) n++;
    }
    return n / 48;
  }
  function findRegions() {
    const R = MODES.quick.storm.r0, L = [], S = G.lootSpots || [];
    for (const p of G.POI || []) {
      if (!(p.tier >= 2 || p.big)) continue;
      const l = Math.hypot(p.x, p.z) || 1;
      let b = null;
      for (let s = 0; s <= 300; s += 60) {                       // 바닷가의 장소는 섬 안쪽으로 당긴다
        if (s > l) break;
        const x = p.x - (p.x / l) * s, z = p.z - (p.z / l) * s, k = land(x, z, R);
        let n = 0;
        for (const q of S) if (Math.hypot(q.x - x, q.z - z) < R) n++;
        const v = Math.min(k, 0.82) * 2 + Math.min(1, n / 160) - s / 900;
        if (!b || v > b.v) b = { v: v, x: Math.round(x), z: Math.round(z), k: k, n: n };
      }
      if (b && b.k > 0.55) L.push({ id: p.id, name: p.name, x: b.x, z: b.z, r: R, k: b.k, n: b.n, v: b.v + (p.tier || 1) * 0.12 });
    }
    L.sort((a, b) => b.v - a.v || (a.id < b.id ? -1 : 1));
    G.REGIONS.length = 0;
    for (const sep of [620, 480, 360]) for (const q of L) {
      if (G.REGIONS.length >= 6) break;
      if (G.REGIONS.indexOf(q) < 0 && G.REGIONS.every((o) => Math.hypot(o.x - q.x, o.z - q.z) > sep)) G.REGIONS.push(q);
    }
    G.REGIONS.sort((a, b) => a.z - b.z || a.x - b.x);             // 북쪽부터 번호를 매긴다
  }

  /* ── 판에 적용하기 ── */
  const PH0 = [];
  let R0 = 1250;                                               // 온 섬 경기의 첫 원(zone.js의 값을 그대로 읽어 둔다)
  /* 이번 판의 규칙을 정한다. 방장이 아니면 방장이 보낸 것(tm.m 방식, tm.q 크기, tm.r 지역)을 따른다 */
  function arm() {
    const N = G.net, pup = G.puppet(), tm = pup ? N.tm || {} : null;
    if (pup) now = tm.m ? rules(tm.m, tm.q, tm.r) : Object.assign(rules(N.sq ? 'squads' : 'solo'), N.sq ? { size: 3, teams: 16 } : {});
    else {
      const R = G.REGIONS, v = G.modePlace;
      now = rules(cur, qsize, MODES[cur].region && R.length ? (v >= 0 && v < R.length ? v : (Math.random() * R.length) | 0) : -1);
    }
    G.modePlace = -1;
    G.sq.size = now.size;
  }
  G.modePlace = -1;                                            // 갑판에서 투표로 고른 지역(없으면 -1: 아무 데나)
  G.modeTag = function (tm) { tm.m = now.key; tm.q = now.size; tm.r = now.ri; return tm; };
  function plan() {
    const PH = G.ZONE_PHASES;
    if (!PH0.length) for (const p of PH) PH0.push(p);
    const want = now && now.storm ? now.storm.ph : PH0;
    if (PH[0] !== want[0]) PH.splice.apply(PH, [0, PH.length].concat(want));
  }
  function circle() {                                          // 지역의 첫 원과 그다음 원
    const Z = G.zone, Q = now.place, PH = G.ZONE_PHASES, nr = PH[0].r;
    let best = -1;
    Z.cx = Z.fx = Q.x; Z.cz = Z.fz = Q.z; Z.r = Z.r0 = Z.fr = now.storm.r0; Z.nr = nr; Z.ncx = Q.x; Z.ncz = Q.z;
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * (Z.r - nr) * 0.92, x = Q.x + Math.cos(a) * d, z = Q.z + Math.sin(a) * d;
      if (G.heightAt(x, z) < 1.5) continue;
      const k = land(x, z, nr);
      if (k > best) { best = k; Z.ncx = x; Z.ncz = z; }
      if (k > 0.84) break;
    }
  }
  /* 지역 안의 내려앉을 자리: 물자 곁, 다른 무리와 떨어진 곳 */
  function clearing(cx, cz, r0, r1) {
    if (G.BA && G.BA.clearing) return G.BA.clearing(cx, cz, r0, r1, true) || G.BA.clearing(cx, cz, 2, r1 + 20) || { x: cx, z: cz };
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0 + k * 0.3), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, h = G.heightAt(x, z);
      if (h > 0.8 && !G.pushOut({ x: x, z: z }, h, 0.6) && G.navFree(x, z)) return { x: x, z: z };
    }
    return { x: cx, z: cz };
  }
  G.modeClear = clearing;
  function landings() {
    const Q = now.place, L = G.lootSpots.filter((s) => Math.hypot(s.x - Q.x, s.z - Q.z) < Q.r * 0.88 && G.heightAt(s.x, s.z) > 0.8), pts = [], at = {}, sep = Math.sqrt((Math.PI * Q.r * Q.r) / now.teams) * 0.62;
    for (const b of G.bots) {
      if (b.team === -2 || b.drop) continue;
      const key = b.team >= 0 ? b.team : 'i' + b.id;
      let c = at[key];
      if (!c) {
        let bs = -1;
        for (let k = 0; k < 30; k++) {
          const s = L.length ? L[(Math.random() * L.length) | 0] : { x: Q.x + (Math.random() - 0.5) * Q.r, z: Q.z + (Math.random() - 0.5) * Q.r };
          let d = 1e9;
          for (const p of pts) d = Math.min(d, Math.hypot(p.x - s.x, p.z - s.z));
          if (d > bs) { bs = d; c = { x: s.x, z: s.z, n: 0 }; }
          if (d > sep) break;
        }
        at[key] = c; pts.push(c);
      }
      const p = clearing(c.x, c.z, 2, c.n++ ? 20 : 12);
      b.x = b.lx = b.wx = p.x; b.z = b.lz = b.wz = p.z; b.y = G.floorAt(p.x, p.z);
      if (G.BA && G.BA.fresh) { G.BA.fresh(b); if (b.fall) Object.assign(b.fall, { x: p.x, z: p.z, x0: p.x, z0: p.z }); }
      b.g.position.set(b.x, b.y, b.z);
    }
  }
  /* 비행선(flight.js)이 있으면 지역만 가로지른다. 첫 원 안에서 떠서 안에서 끝난다(폭풍 속을 날면 타고 있는 동안 다친다) */
  function route() {
    const F = G.flight, Q = now.place, a = Math.random() * 6.283, dx = Math.cos(a), dz = Math.sin(a), off = (Math.random() - 0.5) * Q.r * 0.6, h = Math.sqrt(Q.r * Q.r - off * off) - 18, v = Math.max(30, F.speed || 36);
    F.ax = Q.x - dz * off - dx * h; F.az = Q.z + dx * off - dz * h; F.bx = Q.x - dz * off + dx * h; F.bz = Q.z + dx * off + dz * h;
    F.total = (2 * h) / v; F.open = 2.5; F.vx = dx * v; F.vz = dz * v; F.speed = v; F.yaw = Math.atan2(dx, dz); F.x = F.ax; F.z = F.az;
  }
  /* 물자의 양: 지역 밖의 것은 치우고, 넉넉한 방식이면 있던 것 곁에 같은 갈래를 더 놓는다 */
  const WEAR = { vest1: 1, armor: 1, vest3: 1, helm1: 1, helm2: 1, helm3: 1 };
  function* loot() {                                            // 까는 일의 뒤에 붙어 프레임마다 조금씩 돈다(items.js의 G.lootMore)
    const Q = now.place;
    let n = 0;
    if (Q) for (const it of G.items.slice()) if (Math.hypot(it.x - Q.x, it.z - Q.z) > Q.r + 70) { G.hideItem(it.id); if (++n % 40 === 0) yield; }
    const base = G.items.slice(), more = Math.max(Math.round(base.length * ((now.loot || 1) - 1)), Q ? Math.round(now.n * 4.5) - base.length : 0);      // 지역에 원래 깔린 것이 적어도 한 사람에 네댓 개는 돌아가게
    if (!(more > 0)) return;
    for (let i = 0; i < more; i++) {
      const it = base[(Math.random() * base.length) | 0];
      if (++n % 8 === 0) yield;
      if (it.kind === 'bag') continue;
      const kind = G.WEAPONS[it.kind] && Math.random() < 0.5 ? 'bandage' : it.kind;      // 총만 늘어나지 않게
      for (let k = 0; k < 6; k++) {
        const a = Math.random() * 6.283, x = it.x + Math.cos(a) * 0.9, z = it.z + Math.sin(a) * 0.9;
        if (G.pushOut({ x: x, z: z }, it.y, 0.25) || Math.abs(G.standAt(x, z, it.y + 0.3) - it.y) > 0.3) continue;
        G.spawnItem(kind, x, z, WEAR[kind] ? { y: it.y, hp: it.hp } : { y: it.y });
        break;
      }
    }
  }

  const MORE = ['뻐꾸기', '꾀꼬리', '소쩍새', '부엉이', '다람쥐', '살쾡이', '제비', '참매', '기러기', '왜가리', '너울', '여우', '노랑부리', '개똥지빠귀', '꿩', '갈매기', '곰솔', '물범', '능소니', '들쥐'];      // bots.js의 이름이 모자랄 때
  G.on('init', () => {
    findRegions();
    const z0 = G.resetZone, p0 = G.resetPlayer, b0 = G.resetBots, i0 = G.resetItems;
    G.resetZone = function () { plan(); z0(); R0 = G.zone.r0 = G.zone.r; if (now && now.place) circle(); };
    G.resetPlayer = function (at) {
      p0(at);
      if (at || !now || !now.place) return;                      // 번개전: 그 지역의 하늘에서 시작한다
      const Q = now.place, a = Math.random() * 6.283, r = Q.r * (0.25 + Math.random() * 0.3), x = Q.x + Math.cos(a) * r, z = Q.z + Math.sin(a) * r;
      G.padUp(x, z, G.DROP); G.placePlayer(x, z, Math.atan2(Q.x - x, Q.z - z), G.DROP);
    };
    G.resetBots = function () { b0(); for (const b of G.bots) if (!b.name) b.name = MORE[(b.id * 7) % MORE.length]; if (now && now.place) landings(); };
    G.resetItems = function (l) { i0(l); if (!l && now && (now.place || now.loot !== 1)) G.lootMore(loot); };
    if (G.flightBots) { const f0 = G.flightBots; G.flightBots = function () { if (now && now.place) route(); f0(); }; }
  });
  /* main.js가 다 만들어진 뒤에 새 판 시작을 감싼다 */
  function install() {
    if (ready || !G.newMatch) return;
    ready = true;
    const n0 = G.newMatch;
    G.newMatch = function () {
      arm(); arming = true;
      if (G.puppet()) { plan(); G.zone.r0 = now.storm ? now.storm.r0 : R0; }
      n0();
      arming = false;
      if (now.place) G.feed('번개전 · ' + now.place.name + ' 일대에서 싸운다', 'zone');
    };
    picker();
    G.emit('ready');                                            // 시작 코드가 모두 끝났다(main.js의 함수를 감쌀 파일이 기다리는 자리)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  G.on('tick', install);

  /* ── 개인 대기실의 방식 고르기 ── 예전 단추 둘(분대전·개인전) 자리에 다섯 칸을 놓는다 */
  const MAN = (x, y, s) => '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0-9a3.4 3.4 0 1 1 0 6.800a3.400 3.400 0 0 1 0-6.800zM-5.500 9v-6c0-3 2.200-4.800 5.500-4.800s5.500 1.800 5.500 4.800v6z"/>';
  const PIC = {
    solo: MAN(30, 20, 1.25), pairs: MAN(21, 20, 1.15) + MAN(39, 20, 1.15), squads: MAN(12, 21, 0.95) + MAN(24, 19, 0.95) + MAN(36, 19, 0.95) + MAN(48, 21, 0.95),
    quick: '<path d="M34 3 17 23h10l-3 14 19-21H32z"/>', again: MAN(30, 21, 1.1) + '<path fill="none" stroke="currentColor" stroke-width="3" d="M13 12a20 20 0 0 1 34 0"/><path d="M50 5v11H39z"/>'
  };
  G.modePic = (k) => '<svg viewBox="0 0 60 40" aria-hidden="true"><g fill="currentColor">' + (PIC[k] || PIC.solo) + '</g></svg>';
  function css() {
    const s = document.createElement('style');
    s.textContent = '.mdpick{display:grid;grid-template-columns:repeat(auto-fit,minmax(4.2rem,1fr));gap:6px;margin:0 0 6px}' +
      '.mdpick button{display:flex;flex-direction:column;align-items:center;gap:1px;min-width:0;padding:7px 4px 8px;border:2px solid var(--rule);background:transparent;color:var(--ink);cursor:pointer;font-family:var(--body)}' +
      '.mdpick button svg{width:3.1rem;height:2rem;color:var(--ink-soft)}.mdpick button b{font-size:.92rem;font-weight:800;line-height:1.2}.mdpick button span{font-size:.7rem;color:var(--ink-soft);line-height:1.25;text-align:center;word-break:keep-all}' +
      '.mdpick button:hover{border-color:var(--ink-soft)}.mdpick button[aria-pressed="true"]{border-color:var(--ink);background:var(--ink);color:var(--chart)}.mdpick button[aria-pressed="true"] svg{color:var(--ember)}.mdpick button[aria-pressed="true"] span{color:inherit;opacity:.8}' +
      '.mdpick button:focus-visible,.mdsize button:focus-visible{outline:3px solid var(--steel);outline-offset:2px}' +
      '.mddesc b{display:block;font-weight:700;color:var(--ink)}.mddesc{margin:0 0 8px;font-size:.84rem;line-height:1.5;min-height:3em;color:var(--ink-soft)}.mdsize{display:flex;gap:6px;align-items:center;margin:0 0 8px;font-size:.8rem;color:var(--ink-soft)}' +
      '.mdsize button{border:2px solid var(--rule);background:transparent;color:var(--ink);font-weight:800;font-size:.8rem;padding:.28em .8em;cursor:pointer}.mdsize button[aria-pressed="true"]{background:var(--ink);border-color:var(--ink);color:var(--chart)}';
    document.head.appendChild(s);
  }
  function picker() {
    const old = document.getElementById('modeSquad'), host = old && old.parentElement;
    css();
    if (!host || document.querySelector('.mdpick')) return;
    const box = document.createElement('div'), pick = document.createElement('div'), size = document.createElement('div'), desc = document.createElement('p'), B = {}, Q = {}, note = document.getElementById('modeNote');
    pick.className = 'mdpick'; pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', '경기 방식');
    for (const k of LIST) {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.mode = k; b.innerHTML = G.modePic(k) + '<b></b><span></span>'; b.querySelector('b').textContent = MODES[k].name;
      b.addEventListener('click', () => G.setOpt('mode', k));
      pick.appendChild(b); B[k] = b;
    }
    size.className = 'mdsize'; size.setAttribute('role', 'group'); size.setAttribute('aria-label', '번개전 분대 크기');
    size.appendChild(document.createTextNode('몇 명이 한 편'));
    for (const q of MODES.quick.sizes) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = ['', '혼자', '둘', '', '넷'][q]; b.addEventListener('click', () => G.setOpt('quickSize', q)); size.appendChild(b); Q[q] = b;
    }
    desc.className = 'mddesc'; desc.setAttribute('aria-live', 'polite');
    box.appendChild(pick); box.appendChild(size); box.appendChild(desc);
    host.parentElement.insertBefore(box, host); host.style.display = 'none'; if (note) note.style.display = 'none';
    const sync = () => {
      for (const k of LIST) { B[k].setAttribute('aria-pressed', String(k === cur)); B[k].querySelector('span').textContent = G.modeSub(k); }
      for (const q in Q) Q[q].setAttribute('aria-pressed', String(+q === qsize));
      size.hidden = cur !== 'quick'; desc.textContent = MODES[cur].desc; const rec = G.modeBook(cur); if (rec) { const e = document.createElement('b'); e.textContent = '내 전적 · ' + rec; desc.appendChild(e); }
      const ln = document.getElementById('lnMode');
      if (ln) ln.textContent = G.modeLabel(cur);
    };
    const lede = document.querySelector('#paneGo .lede');
    if (lede) lede.textContent = '재오름 섬으로 뛰어내려 물자를 줍고, 좁혀 오는 재 폭풍 속에서 마지막까지 남으면 이깁니다.';
    G.onOpt(sync); G.on('title', sync); sync();
  }
})();
