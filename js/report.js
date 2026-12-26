/* 잿빛 고리 · report — 한 판의 기록원: 2초마다 내 자리·체력·폭풍을 적고, 쏜 수·맞힌 곳·맞은 곳·처치 자리·회복을 모은다. 보여 주는 일은 reportui.js가 한다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, CAP = 900, KINDS = ['med', 'bandage', 'drink'], HAVE = ['meds', 'bandages', 'drinks'];
  /* 동선 표본: 칸이 다 차면 하나 걸러 하나씩 버리고 적는 간격을 두 배로 늘린다(긴 판에서도 메모리가 늘지 않는다). mode: 0 걷기, 1 하늘, 2 차, 3 기절, 4 헤엄 */
  const F = () => new Float32Array(CAP), who = (b) => b.name || '이름 모를 상대';
  const L = (G.log = { on: false, n: 0, step: 2, x: F(), z: F(), hp: F(), cx: F(), cz: F(), cr: F(), mode: new Uint8Array(CAP),
    mv: [0, 0, 0], shots: {}, hits: {}, kw: {}, out: [0, 0, 0, 0], outD: [0, 0, 0, 0], got: [0, 0, 0, 0], gotD: [0, 0, 0, 0], used: [0, 0, 0], healed: 0, storm: 0, taken: 0, ev: [], zones: [], foes: {}, vs: {}, won: {}, land: null, end: null, last: null, xp0: 0, done: [], medals: [], mates: {}, places: [], crates: 0, vaults: 0, broke: 0 });
  const RING = [];                                            // 마지막으로 맞은 여덟 번
  for (let i = 0; i < 8; i++) RING.push({ t: -99, dmg: 0, name: '', how: '', zone: '', dist: 0, x: 0, z: 0, storm: false, by: null, hp: 0 });
  let ri = 0, acc = 0, lx = 0, lz = 0, hp0 = 100, down0 = false, heal0 = '', c0 = [0, 0, 0], flew = false;
  const ZI = { head: 0, body: 1, limb: 2, blast: 3 };
  const add = (o, k, n) => { o[k] = (o[k] || 0) + n; };
  const note = (k, x, z, o) => { if (L.ev.length < 160) L.ev.push(Object.assign({ k: k, t: G.matchT, x: x, z: z }, o)); };
  const foe = (b) => (b && (b.x !== undefined ? b : null));

  function reset() {
    const Z = G.zone;
    Object.assign(L, { on: true, n: 0, step: 2, mv: [0, 0, 0], shots: {}, hits: {}, kw: {}, out: [0, 0, 0, 0], outD: [0, 0, 0, 0], got: [0, 0, 0, 0], gotD: [0, 0, 0, 0], used: [0, 0, 0], healed: 0, storm: 0, taken: 0, ev: [], zones: [[Z.cx, Z.cz, Z.r, 0]], foes: {}, vs: {}, won: {}, land: null, end: null, last: null,
      xp0: G.profile.st.xp, done: [], medals: [], mates: {}, places: [], crates: 0, vaults: 0, broke: 0, sq: G.sq.on, sky: G.skyIdx, wx: G.weather && G.weather.live ? G.weather.title : '', gain: null });
    for (const r of RING) { r.t = -99; r.by = null; }
    ri = 0; acc = 9; lx = P.hx; lz = P.hz; hp0 = P.hp; down0 = false; heal0 = ''; flew = false;
    for (let i = 0; i < 3; i++) c0[i] = P[HAVE[i]] || 0;
    for (const b of G.bots) b.logD = 0;
  }
  function squeeze() {
    for (let i = 0; i < CAP / 2; i++) for (const k of ['x', 'z', 'hp', 'cx', 'cz', 'cr', 'mode']) L[k][i] = L[k][i * 2];
    L.n = CAP / 2; L.step *= 2;
  }
  const aloft = () => !!(P.ride || P.fall || P.wing) || (P.air && (P.glide || P.deploy || P.jet || P.y - G.heightAt(P.hx, P.hz) > 6));
  function sample() {
    if (L.n >= CAP) squeeze();
    const i = L.n++, Z = G.zone;
    L.x[i] = P.hx; L.z[i] = P.hz; L.hp[i] = P.down ? 0 : P.hp; L.cx[i] = Z.cx; L.cz[i] = Z.cz; L.cr[i] = Z.r;
    L.mode[i] = P.down ? 3 : P.vehicle ? 2 : aloft() ? 1 : P.swim ? 4 : 0;
  }
  G.on('tick', (dt, now, state) => {
    if (!L.on || state !== 'play' || !P.alive) return;
    const dx = P.hx - lx, dz = P.hz - lz, d = Math.sqrt(dx * dx + dz * dz), air = aloft();
    lx = P.hx; lz = P.hz;
    if (d < 90 * dt + 0.3) L.mv[P.vehicle ? 2 : air ? 1 : 0] += d;      // 순간 이동은 거리로 치지 않는다
    if (!P.down && !down0 && P.hp > hp0) L.healed += P.hp - hp0;
    for (let i = 0; i < 3; i++) { const c = P[HAVE[i]] || 0; if (c < c0[i] && heal0 === KINDS[i]) L.used[i]++; c0[i] = c; }
    heal0 = P.healT > 0 ? P.healKind : ''; hp0 = P.hp;
    if (P.down !== down0) { down0 = !!P.down; note(down0 ? 'down' : 'up', P.hx, P.hz, { n: down0 && P.downBy ? who(P.downBy) : '' }); if (!down0) hp0 = P.hp; }
    if (air) flew = true;
    else if (!L.land && flew && !P.air && P.y < G.heightAt(P.hx, P.hz) + 40) { L.land = [P.hx, P.hz, G.matchT]; G.emit('landed', P.hx, P.hz); }
    if (G.outsideZone(P.hx, P.hz)) L.storm += dt;
    if ((acc += dt) >= L.step) { acc = 0; sample(); }
  });

  G.on('match', reset);
  G.on('title', () => { L.on = false; });
  G.on('zone', (phase, st) => {                               // 폭풍이 멈출 때마다 그 원을 적는다
    const Z = G.zone;
    if (L.on && st === 'wait' && phase > 0) L.zones.push([Z.cx, Z.cz, Z.r, G.matchT]);
  });
  G.on('fire', (id) => { if (L.on && G.state === 'play') add(L.shots, id, 1); });
  G.on('hit', (e) => {
    if (!L.on || G.state !== 'play') return;
    const z = ZI[e.zone] === undefined ? 1 : ZI[e.zone], t = e.t || {}, w = e.zone === 'blast' ? 'nade' : t.hitBy === P && t.hitW ? t.hitW : P.weapons[P.cur];
    L.out[z]++; L.outD[z] += e.dmg; add(L.hits, w, 1);
    if (t.x !== undefined) add(L.vs, who(t), Math.max(0, e.dmg + Math.min(0, t.hp || 0)));      // 남은 체력보다 크게 깎인 몫은 뺀다
    if (e.broke) L.broke++;
    if (t.down && t.downBy === P && t.logK !== L.zones) { t.logK = L.zones; note('knock', t.x, t.z, { n: who(t), w: w }); }      // 한 판에 한 번만 적는다(L.zones는 판마다 새로 만든다)
  });
  G.on('hurt', (e) => {
    if (!L.on || G.state !== 'play') return;
    const by = e.by, storm = !by || !!by.isStorm, dmg = Math.max(0, e.dmg + Math.min(0, P.hp));      // 마지막 한 발이 남은 체력보다 크면 남아 있던 만큼만 센다
    L.taken += dmg;
    if (!storm) {
      const z = ZI[e.zone] === undefined ? 1 : ZI[e.zone];
      L.got[z]++; L.gotD[z] += dmg; add(L.foes, who(by), dmg);
    }
    let r = RING[(ri + 7) % 8];
    if (!(storm && r.storm && G.matchT - r.t < 2.5)) {        // 폭풍은 1초마다 깎으니 한 줄로 모은다
      r = RING[ri]; ri = (ri + 1) % 8;
      Object.assign(r, { dmg: 0, name: storm ? (by && by.name) || '재 폭풍' : who(by), how: storm ? '' : P.lastHow || '', zone: storm ? '' : e.zone, dist: storm ? 0 : P.lastDist || 0, storm: storm, by: foe(by) });
      if (!storm && by.x !== undefined) { r.x = by.x; r.z = by.z; }
    }
    r.t = G.matchT; r.dmg += dmg; r.hp = Math.max(0, P.hp);
  });
  G.on('kill', (e) => {
    if (!L.on) return;
    const b = e.b || {}, by = e.by, mate = G.sq.on && b !== P && b.team === P.team;
    if (e.mine) { L.won[who(b)] = 1; add(L.kw, e.weapon || 'etc', 1); note('kill', b.x, b.z, { n: who(b), w: e.weapon, zone: e.zone, d: Math.round(e.dist || 0), mx: P.hx, mz: P.hz }); }
    else if (G.sq.on && by && by.team === P.team && !by.isPlayer) note('mkill', b.x, b.z, { n: who(b), by: who(by), w: e.weapon });
    if (mate) { L.mates[b.name] = G.matchT; note('mdead', b.x, b.z, { n: who(b), by: by ? who(by) : '' }); }
  });
  G.on('count', (id, n) => { if (!L.on) return; if (id === 'crate') { L.crates += n; note('crate', P.hx, P.hz); } else if (id === 'vault') L.vaults += n; });
  G.on('mission', (m) => { if (L.on) L.done.push([m.text, m.xp]); });
  G.on('medal', (m) => { if (L.on) L.medals.push(m); });
  G.on('place', (p) => { if (L.on) L.places.push(p.name); });
  /* 내 판이 끝난 순간을 적는다. 전적에 더하는 일이 'over' 알림보다 먼저라 양쪽에서 부르고, 두 번째부터는 아무 일도 하지 않는다 */
  function finish(R) {
    if (!L.on || L.end) return;
    sample();
    const Z = G.zone;
    L.end = [P.hx, P.hz, G.matchT]; L.next = [Z.ncx, Z.ncz, Z.nr]; L.now = [Z.cx, Z.cz, Z.r]; L.last = null; L.recap = [];
    if (!R.win) {
      note('dead', P.hx, P.hz, { n: R.by });
      const T = RING.filter((r) => r.t > G.matchT - 40 && r.dmg > 0).sort((a, b) => a.t - b.t).map((r) => Object.assign({}, r));      // 마지막으로 맞은 것들(오래된 것부터)
      L.recap = T.slice(-6);
      for (const r of T) if (r.name === R.by) L.last = r;
      if (L.last && L.last.by) L.last.left = L.last.by.alive && L.last.by.hp !== undefined ? Math.round(L.last.by.hp) : null;
    }
  }
  G.on('over', finish);
  /* 되돌아왔다(재기전, 봉화): 판이 아직 이어지므로 끝난 것으로 적어 둔 것을 지운다. 그러지 않으면 결과 창이 첫 번째로 쓰러진 때에서 멈춘다 */
  G.on('back', (x) => {
    if (!L.on || !x) return;
    if (x === P) { L.end = L.last = null; L.recap = []; hp0 = P.hp; down0 = false; lx = P.hx; lz = P.hz; note('back', P.hx, P.hz, {}); }
    else if (G.sq.on && x.team === P.team) { delete L.mates[x.name]; note('mback', x.x, x.z, { n: who(x) }); }
  });
  /* 우리 분대 봇이 준 피해를 센다(내 것은 P.dealt가 센다) */
  G.on('init', () => {
    const f = G.hurtBot;
    G.hurtBot = function (b, dmg, by) {
      const r = f.apply(this, arguments);
      if (L.on && by && by.isBot && G.sq.on && by.team === P.team) by.logD = (by.logD || 0) + (G.hitInfo ? G.hitInfo.dmg : dmg);
      return r;
    };
  });

  /* 총마다 [이름표, 피해, 처치, 쏜 수, 맞힌 수], 피해가 큰 것부터 */
  L.guns = function () {
    const W = P.byW || {}, seen = {}, out = [];
    for (const o of [W, L.shots, L.kw]) for (const k in o) seen[k] = 1;
    for (const k in seen) out.push([k, Math.round(W[k] || 0), L.kw[k] || 0, L.shots[k] || 0, Math.min(L.shots[k] || (k === 'nade' ? 1e9 : 0), L.hits[k] || 0)]);
    return out.filter((g) => g[1] || g[2] || g[3]).sort((a, b) => b[1] - a[1] || b[2] - a[2] || b[3] - a[3]);
  };
  /* 맞붙은 상대 [이름, 내가 준 피해, 받은 피해, 결과 1 처치 -1 나를 쓰러뜨림 0 그 밖]: 주고받은 피해가 큰 것부터 */
  L.duels = function () {
    const R = G.result, seen = Object.assign({}, L.vs, L.foes), last = R && !R.win && L.last && !L.last.storm ? L.last.name : '';
    return Object.keys(seen).map((k) => [k, Math.round(L.vs[k] || 0), Math.round(L.foes[k] || 0), k === last ? -1 : L.won[k] ? 1 : 0]).filter((d) => d[1] + d[2] > 0).sort((a, b) => Math.abs(b[3]) - Math.abs(a[3]) || b[1] + b[2] - a[1] - a[2]);
  };
  /* 분대원들(나부터): 모르는 값은 null */
  L.team = function () {
    if (!G.sq.on) return [];
    const R = G.result, me = { name: G.profile.name || '나', me: true, alive: P.alive, down: P.down, kills: P.kills, dealt: Math.round(P.dealt), knocks: P.knocks || 0, revives: P.revives || 0, t: P.alive ? null : R ? R.time : 0 };
    return [me].concat(G.sqMates().map((m) => ({ name: m.name, bot: !!m.isBot, alive: m.alive, down: m.down, kills: G.puppet() && m.isBot ? null : m.kills || 0, dealt: m.isBot && !G.puppet() ? Math.round(m.logD || 0) : null, knocks: null, revives: null, t: L.mates[m.name] === undefined ? null : L.mates[m.name] })));
  };
  /* 저장할 만큼 줄인 기록(profile.js가 지난 경기 목록에 적는다) */
  G.matchDetail = function (R) {
    if (!L.on && !L.n) return {};
    finish(R);
    const r = Math.round, rt = [], k = Math.max(1, Math.ceil(L.n / 120));
    let md = '';
    for (let i = 0; i < L.n; i += k) { rt.push(r(L.x[i]), r(L.z[i])); md += L.mode[i]; }
    if (L.end) { rt.push(r(L.end[0]), r(L.end[1])); md += md.slice(-1) || '0'; }
    return { h: P.headKills || 0, l: P.longKill || 0, hl: r(L.healed), st: r(L.storm), mv: L.mv.map(r), g: L.guns().slice(0, 6), z: L.out.slice(), zi: L.got.slice(), us: L.used.slice(), sz: G.cfg.SIZE, rt: rt, md: md, ks: L.ev.filter((e) => e.k === 'kill' && e.x !== undefined).map((e) => [r(e.x), r(e.z)]).slice(0, 24),
      ln: L.land ? [r(L.land[0]), r(L.land[1])] : null, zn: L.zones.concat(R.win || !L.next ? [] : [L.next]).map((z) => [r(z[0]), r(z[1]), r(z[2])]), ms: L.team().slice(1).map((m) => [m.name, m.alive ? 1 : 0, m.kills, m.dealt]) };
  };
})();
