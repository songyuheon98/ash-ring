// 멀티플레이 자동 시험: 그림 없는 게임 화면 여럿(headless.js)을 진짜 중계 서버에 붙여 놓고 판을 벌이며, 두 세계가 같은지 견준다.
//   node dev/nettest.js [주소=http://127.0.0.1:8779/index.html] [시험 이름,…] [root=작업 폴더] [lag=80 jit=30 loss=2]
//   시험: join dmg squad host crash cut reload late room twice bad lag smooth veh gear seat hitch route mode again ask home friend crown look pass fly soak end all
const fs = require('fs'), path = require('path'), { open } = require('./headless.js');
const A = process.argv.slice(2), URL0 = (A.find((a) => a.startsWith('http')) || 'http://127.0.0.1:8779/index.html'), val = (k) => (A.find((a) => a.startsWith(k + '=')) || '').slice(k.length + 1), pick = (A.find((a) => !a.startsWith('http') && !a.includes('=')) || 'all').split(',');
const ROOT = val('root') ? path.resolve(val('root')) : path.resolve(__dirname, '..'), LAB = ['lag', 'jit', 'loss'].filter((k) => val(k)).map((k) => '&' + k + '=' + val(k)).join('');
const shim = {}; new Function('window', 'document', fs.readFileSync(path.join(__dirname, '..', 'js', 'nettest.js'), 'utf8'))(shim, {});
const CODE = 'T' + Array.from({ length: 3 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[(Math.random() * 23) | 0]).join('');      // 다른 사람의 시험과 섞이지 않게 따로 방을 쓴다
const digest = shim.netDigest, diff = shim.netDiff, W = [], stores = {}, all = [];
const r1 = (v) => Math.round(v * 10) / 10, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0, tk = 0, tkN = 0;
const turn = () => { const t0 = performance.now(); for (const w of W) if (!w.stopped && !w.closed && w.G.tick) { try { w.G.tick(performance.now()); if (w.each) w.each(w.G); } catch (e) { w.errs.push('tick ' + (e.stack || e).slice(0, 500)); } } tk += performance.now() - t0; tkN++; };
let fast = 0, nextT = 0, lab0 = '';                               // fast: 한 틱 사이(ms). 윈도우의 타이머는 16 ms보다 잘게 재지 못해서, 매끄러움을 잴 때만 스스로 시각을 지킨다
setInterval(() => { if (!fast) turn(); }, 33);
(function spin() { if (fast) { const t = performance.now(); if (t >= nextT) { nextT = Math.max(t, nextT + fast); turn(); } setImmediate(spin); } else setTimeout(spin, 20); })();
const run = (s) => sleep(s * 1000 + (LAB && s < 2 ? 600 : 0));      // 지연을 흉내 낼 때는 오가는 시간만큼 더 기다린다
async function until(fn, s) { const t0 = performance.now(); while (performance.now() - t0 < s * 1000) { if (fn()) return Math.max(0.01, Math.round(performance.now() - t0) / 1000); await sleep(15); } return -1; }
async function add(key, open0) {
  key = key || 'k' + ++n;
  const w = open({ root: ROOT, url: URL0 + '#mute&k=' + key + (lab0 || LAB) + (open0 ? '' : '&r=' + CODE), store: stores[key] || (stores[key] = {}) });
  w.key = key; w.stopped = false; W.push(w); all.push(w); w.G.lockPointer = () => {}; w.G.setOpt('squad', false);
  if ((await until(() => w.G.net.on, 25)) < 0) throw new Error('접속하지 못했다');
  return w;
}
function drop(w) { w.close(); W.splice(W.indexOf(w), 1); }
async function empty() { while (W.length) drop(W[0]); await sleep(400); }
const flat = (() => { let c = null; return (k) => { const G = W[0].G; if (c && !k) return c; let q = k || 0; for (let r = 60; r < 600; r += 14) for (let a = 0; a < 6.28; a += 0.5) { const x = Math.cos(a) * r, z = Math.sin(a) * r, h = G.heightAt(x, z); if (h < 2) continue; let ok = true; for (let i = 0; i < 8 && ok; i++) { const u = i * 0.785; for (const d of [4, 9, 15]) if (Math.abs(G.floorAt(x + Math.cos(u) * d, z + Math.sin(u) * d) - h) > 1.2) ok = false; if (ok && G.rayBoxes(x, h + 1, z, Math.cos(u), 0, Math.sin(u), 16) < 15) ok = false; } if (ok && q-- <= 0) return (c = k ? c : { x: x, z: z }) && { x: x, z: z }; } return { x: 0, z: 0 }; }; })();
function put(w, x, z, yaw) { const G = w.G, P = G.player; if (P.ride && G.jumpShip) G.jumpShip(true); P.air = P.glide = P.deploy = false; P.vx = P.vy = P.vz = 0; G.placePlayer(x, z, yaw || 0); P.air = P.glide = P.deploy = false; }
/* 사람만 남긴다: 봇이 끼어들어 결과를 흐리지 않게 방장의 봇을 멀리 치우고 재운다 */
function calm() { for (const w of W) if (w.G.net.isHost) { w.G.updateBots = () => {}; for (const b of w.G.bots) if (b.alive) { b.x = 700 + b.id * 3; b.z = 700; b.y = 8; b.hide = false; b.drop = false; b.fall = null; } } }
async function deploy(o) {
  o = o || {};
  const L = o.who || W;
  for (const w of L) { w.G.setOpt('squad', !!o.squad); if (o.mode && w.G.MODES) { w.G.setOpt('mode', o.mode); if (o.size) w.G.setOpt('quickSize', o.size); } if (w.G.state !== 'room') w.G.enterRoom(false); }
  await run(0.9); await until(() => L.every((w) => w.G.others.filter((p) => p.room && L.some((x) => x.G.net.id === p.id)).length >= L.length - 1), 15);      // 컴퓨터가 바쁘면 서로가 갑판에 선 것을 늦게 안다
  const lead = L.slice().sort((a, b) => a.G.net.id - b.G.net.id)[0];
  for (const w of L) if (w !== lead) w.G.roomAct();
  await run(0.4); lead.G.roomAct();
  const t = await until(() => L.every((w) => w.G.state === 'play'), 40);      // 이 컴퓨터가 바쁘면 출격 초읽기가 느리게 간다(프레임마다 센다)
  if (!o.bots) calm();
  if (o.fly) return t;                                       // 비행선에서부터 시작하는 시험
  const c = flat(); L.forEach((w, i) => put(w, c.x + i * 3, c.z, 0));
  await run(o.wait === undefined ? 1.2 : o.wait);
  return t;
}
const cmp = (a, b, far) => diff(digest(a), digest(b), far);
/* 막 일어난 일은 전송만큼 늦게 닿는다: 0.7초 뒤에도 남아 있는 다른 점만 잘못으로 친다 */
async function same(a, b, far) { const d = cmp(a, b, far); if (d.ok) return d; await run(0.7); const e = cmp(a, b, far), key = (x) => x.split(' ').slice(0, 2).join(' '), had = d.diffs.map(key); e.diffs = e.diffs.filter((x) => had.indexOf(key(x)) >= 0); e.ok = !e.diffs.length; return e; }
const seen = (w, o) => w.G.others.find((p) => p.id === o.G.net.id), H = () => W.find((w) => w.G.net.isHost && w.G.net.on);
function shoot(w, t, gun, zone, k, dist) { const G = w.G; G.hitW = gun; G.hitDist = dist || 10; let s = 0; for (let i = 0; i < (k || 1); i++) { G.applyHit(t, G.WEAPONS[gun].dmg, zone || 'body'); s += G.hitInfo.dmg; } G.hitW = null; return s; }
const out = []; let bad = 0;
function ok(name, v, more) { out.push((v ? '  통과 ' : '**실패 ') + name + (more !== undefined ? ' · ' + (typeof more === 'string' ? more : JSON.stringify(more)) : '')); if (!v) bad++; console.log(out[out.length - 1].slice(0, 900)); }

const T = {
  async join() {                                               // 모이고 출격하고 같은 세계인가
    const a = await add(), b = await add(), c = await add();
    ok('방장은 하나', a.G.net.host === b.G.net.host && b.G.net.host === c.G.net.host, [a.G.net.rv, a.G.net.host]);
    const t = await deploy({ bots: true }); ok('함께 출격', t > 0, t);
    await run(4);
    const d1 = cmp(a, b, 14), d2 = cmp(b, c, 14); ok('방장과 손님의 세계', d1.ok, d1); ok('손님끼리의 세계', d2.ok, d2);
    ok('모두 48명 이하', a.G.aliveCount() <= 48 && a.G.aliveCount() === c.G.aliveCount(), [a.G.aliveCount(), c.G.aliveCount(), a.G.matchTotal]);
    await run(6); const d3 = cmp(a, c, 14); ok('10초 뒤에도', d3.ok, d3);
    const p = a.G.items.find((i) => i.kind !== 'bag'); a.G.hideItem(p.id); a.G.net.send({ t: 'pick', i: p.id }); a.G.net.send({ t: 'pick', i: 1e9 });
    b.G.dropItem('med', b.G.player.hx + 1, b.G.player.hz, { hold: true, n: 2 }); await run(0.4);
    const d4 = cmp(a, c, 14), d5 = cmp(a, b, 14); ok('줍고 내려놓은 뒤 물자', d4.items[2] === 0 && d5.items[2] === 0, [d4.items, d5.items]);
    const vt = b.G.net.io.by; ok('1초에 받는 양', b.G.net.q.kbIn < 25, [b.G.net.q.kbIn, b.G.net.q.kbOut, a.G.net.q.kbIn, a.G.net.q.kbOut, b.G.net.q.text]);
  },
  async dmg() {                                                // 방탄은 맞은 쪽에서 한 번만, 결과는 쏜 쪽으로
    const a = await add(), b = await add(), c = await add(); await deploy();
    const h = H(), s = W.find((w) => w !== h), v = W.find((w) => w !== h && w !== s), P = v.G.player, res = [], hits = [];
    s.G.on('hitres', (e) => res.push(Object.assign({}, e, { t: 0 }))); s.G.on('hit', (e) => hits.push([r1(e.dmg), e.zone, e.broke]));
    Object.assign(P, { vestLv: 2, armor: v.G.ARMOR.vest[2].hp, helmLv: 1, helm: v.G.ARMOR.helm[1].hp }); await run(0.5);
    const q = seen(s, v); ok('장비가 보인다', q.vestLv === 2 && q.helmLv === 1 && Math.abs(q.armor - P.armor) < 1.01, [q.vestLv, q.armor, q.helmLv, q.helm]);
    const hp0 = P.hp, d0 = s.G.player.dealt; s.G.player.dealt += shoot(s, q, 'rifle', 'body', 1); await run(0.4);
    ok('한 발: 준 피해 = 받은 피해', Math.abs(hp0 - P.hp - (s.G.player.dealt - d0)) < 0.2 && res.length === 1 && Math.abs(res[0].dmg - res[0].pred) < 0.2, [r1(hp0 - P.hp), r1(s.G.player.dealt - d0), res[0]]);
    P.armor = 2; P.hp = 100; await run(0.02); const n0 = res.length; shoot(s, q, 'rifle', 'body', 1); await run(0.4);
    ok('쏜 쪽이 모르던 방탄 상태도 답으로 바로잡는다', res.length === n0 + 1 && res[n0].broke === 'vest' && res[n0].dmg > 0 && Math.abs(res[n0].dmg - (100 - P.hp)) < 0.2, res[n0]);
    P.hp = 100; const n1 = res.length; shoot(s, q, 'shotgun', 'body', 6, 5); await run(0.4); ok('산탄은 한 번에 묶는다', res.length === n1 + 1, [res.length - n1, r1(100 - P.hp)]);
    P.hp = 100; s.G.net.send({ t: 'hit', to: v.G.net.id, dmg: 900, z: 'body', w: 'rifle', d: 5, n: 9999 }); s.G.net.send({ t: 'hit', to: v.G.net.id, dmg: 30, bn: '가짜', bx: 0, bz: 0 }); await run(0.3); ok('말이 안 되는 피해는 버린다', P.hp === 100, [P.hp, v.G.net.bad]);
    const k = s.G.player.kills, b3 = c.G.bots; h.G.applyHit(seen(h, v), 32, 'body'); await run(0.3); for (let i = 0; i < 9 && P.alive; i++) { shoot(s, q, 'rifle', 'head', 1); await run(0.25); }
    await run(0.4); ok('처치', !P.alive && s.G.player.kills === k + 1 && !q.alive && !seen(h, v).alive && v.G.state === 'over', [s.G.player.kills, v.G.player.lastBy, v.G.result && v.G.result.rank, s.G.aliveCount(), h.G.aliveCount(), v.G.aliveCount(), h.G.player.assists]);
    ok('도움', h.G.player.assists === 1, h.G.player.assists);
    const bt = s.G.bots.find((b) => b.alive), hb = h.G.bots[bt.id]; hb.vestLv = 1; hb.armor = 50; hb.x = flat().x + 6; hb.z = flat().z + 20; hb.y = h.G.floorAt(hb.x, hb.z); await run(1.6); const n2 = res.length, hp1 = hb.hp; shoot(s, bt, 'rifle', 'body', 1); await run(0.4);
    ok('손님이 봇을 맞힌다', res.length === n2 + 1 && Math.abs(hp1 - hb.hp - res[n2].dmg) < 0.2 && Math.abs(res[n2].dmg - res[n2].pred) < 0.2, [res[n2], r1(hp1 - hb.hp)]);
    for (let i = 0; i < 12 && hb.alive; i++) { shoot(s, bt, 'rifle', 'head', 1); await run(0.12); } await run(0.5);
    ok('손님이 봇을 쓰러뜨린다', !hb.alive && !bt.alive && s.G.player.kills === k + 2, [s.G.player.kills, h.G.others.map((o) => o.kills)]);
    const bs = h.G.bots.find((b) => b.alive), sp = s.G.player, hp2 = sp.hp; h.G.net.send({ t: 'hit', to: s.G.net.id, dmg: 20, bn: bs.name, bx: bs.x, bz: bs.z }); await run(0.3); ok('봇의 총알', sp.hp < hp2 && sp.lastBy === bs.name, [r1(hp2 - sp.hp), sp.lastBy]);
  },
  async squad() {                                              // 기절, 일으키기, 전멸
    const a = await add(), b = await add(), c = await add(), e = await add(); await deploy({ squad: true, mode: 'pairs' });
    ok('분대 편성이 같다', new Set(W.map((w) => JSON.stringify(W.map((x) => { const p = x === w ? w.G.player : seen(w, x); return p.team; })))).size === 1, W.map((w) => w.G.player.team));
    ok('남은 분대가 같다', new Set(W.map((w) => w.G.squadsAlive())).size === 1, W.map((w) => [w.G.squadsAlive(), w.G.sq.total, w.G.aliveCount()]));
    const foe = W.find((w) => w.G.player.team === 1), v = W.find((w) => w.G.player.team === 0 && !w.G.net.isHost), m = W.find((w) => w.G.player.team === 0 && w !== v), P = v.G.player, res = [];
    foe.G.on('hitres', (x) => res.push([x.down, x.kill])); for (let i = 0; i < 8 && !P.down; i++) { shoot(foe, seen(foe, v), 'rifle', 'head', 1); await run(0.12); } await run(0.4);
    ok('기절', P.down && P.alive && seen(m, v).down && foe.G.player.knocks === 1 && res.some((x) => x[0]), [P.down, seen(m, v).down, foe.G.player.knocks, res.slice(-1)]);
    m.G.net.send({ t: 'rev', to: v.G.net.id }); await run(0.5); ok('일으켜 세움', !P.down && !seen(foe, v).down, [P.hp]);
    for (const w of W.filter((x) => x.G.player.team === 0)) for (let i = 0; i < 14 && w.G.player.alive && !w.G.player.down; i++) { shoot(foe, seen(foe, w), 'rifle', 'head', 1); await run(0.1); }
    await run(1); ok('전멸하면 함께 끝난다', W.filter((x) => x.G.player.team === 0).every((w) => !w.G.player.alive), W.map((w) => [w.G.player.team, w.G.player.alive, w.G.state, w.G.squadsAlive()]));
  },
  async host() {                                               // 방장이 나가거나 화면을 가린다
    const a = await add(), b = await add(), c = await add(); await deploy({ bots: true, wait: 3 });
    const h = H(), L = W.filter((w) => w !== h), it = h.G.items.length, al = L[0].G.aliveCount();
    h.setHidden(true); h.stopped = true;
    const t = await until(() => L.some((w) => w.G.net.isHost) && L.every((w) => w.G.net.host === L[0].G.net.host), 6); ok('가려진 방장을 넘겨받는다', t > 0 && t < 2, t);
    await run(3); const d = await same(L[0], L[1], 26); ok('넘겨받은 뒤 두 세계', d.ok, d); ok('봇이 겹치거나 물자가 사라지지 않는다', Math.abs(L[0].G.aliveCount() - al) <= 3 && Math.abs(L[0].G.items.length - it) < 12, [al, L[0].G.aliveCount(), it, L[0].G.items.length]);
    const h2 = H(), z0 = [h2.G.zone.t, h2.G.matchT]; await run(1.5); ok('폭풍이 이어진다', h2.G.zone.t < z0[0] - 0.8 || (h2.G.flight && z0[0] === 150), [z0[0], h2.G.zone.t]);
    h.stopped = false; h.setHidden(false); await run(3); const d2 = await same(h, L[0], 26); ok('돌아온 옛 방장은 손님이 된다', !h.G.net.isHost && d2.ok, d2);
    const h3 = H(); drop(h3); const L2 = W.slice(), t2 = await until(() => L2.some((w) => w.G.net.isHost), 6); ok('방장이 나가면', t2 > 0 && t2 < 2, t2);
    await run(1.5); const d3 = await same(L2[0], L2[1], 26); ok('나간 뒤 두 세계', d3.ok, d3);
  },
  async crash() {                                              // 방장이 알림 없이 굳는다(접속은 살아 있다)
    const a = await add(), b = await add(), c = await add(); await deploy({ bots: true, wait: 3 });
    const h = H(), L = W.filter((w) => w !== h), g = h.setInterval; h.stopped = true; h.closed = true;      // 타이머까지 멈춘다
    const t = await until(() => L.some((w) => w.G.net.isHost), 8); ok('굳은 방장을 넘겨받는다', t > 0 && t < 2, t); await run(2); const d = cmp(L[0], L[1], 14); ok('두 세계', d.ok, d);
    h.closed = false; h.stopped = false; await run(3); const d2 = cmp(h, L[0], 14); ok('풀린 옛 방장', !h.G.net.isHost && d2.ok, d2);
  },
  async cut() {                                                // 접속이 끊겼다가 30초 안에 돌아온다
    const a = await add(), b = await add(), c = await add(); await deploy({ wait: 1.5 });
    const h = H(), v = W.find((w) => w !== h), o = W.find((w) => w !== h && w !== v), P = v.G.player, id = v.G.net.id; Object.assign(P, { vestLv: 1, armor: 40, meds: 3, kills: 2 }); P.weapons = ['pistol', 'rifle']; P.mags.rifle = 17; P.cur = 1; await run(0.6);
    const c0 = v.G.net.connect; v.G.net.connect = () => {}; v.G.net.ws.close(); await run(1);
    if (!o.G.net.rv) {                                          // 예전 중계 서버: 끊긴 몸은 사라지지만 30초 안이면 새 번호로 같은 몸과 장비로 돌아온다
      const n0 = o.G.aliveCount(); v.G.net.connect = c0; v.G.net.connect(); const t = await until(() => v.G.net.on && !v.G.net.re, 6); await run(3); const d = await same(v, o, 26); ok('예전 서버에서도 돌아온다', t > 0 && P.alive && v.G.state === 'play' && P.kills === 2 && P.meds === 3 && seen(o, v) && seen(o, v).alive && d.ok, [t, id, v.G.net.id, v.G.state, P.kills, P.meds, n0, o.G.aliveCount(), seen(o, v) && seen(o, v).alive, d]); return;
    }
    ok('끊긴 몸이 남아 있다', seen(o, v) && seen(o, v).alive && seen(o, v).away && P.alive && v.G.state === 'play' && v.G.net.re, [seen(o, v) && [seen(o, v).alive, seen(o, v).away], P.alive, v.G.state, !!v.G.net.re, v.G.netStatus()]);
    const p = h.G.items.find((i) => i.kind !== 'bag'); h.G.hideItem(p.id); h.G.net.send({ t: 'pick', i: p.id });
    const q = seen(o, v); shoot(o, q, 'rifle', 'body', 1); await run(0.4); const hp = seen(h, v).hp; ok('끊긴 몸도 맞는다(방장이 셈한다)', hp < 100, hp);
    v.G.net.connect = c0; v.G.net.connect(); const t = await until(() => v.G.net.on && !v.G.net.re, 6); await run(1.5);
    const d = cmp(v, o); ok('같은 자리로 돌아온다', v.G.net.id === id && d.ok && P.kills === 2 && P.meds === 3 && P.mags.rifle === 17 && Math.abs(P.hp - hp) < 1, [t, id, v.G.net.id, P.hp, d]);
    ok('이름표가 되돌아온다', seen(o, v) && !seen(o, v).away && seen(o, v).alive, [seen(o, v).away]);
    /* 방장이 끊긴다 */
    const h1 = H(), c1 = h1.G.net.connect; h1.G.net.connect = () => {}; h1.G.net.ws.close(); const L = W.filter((w) => w !== h1), t2 = await until(() => L.some((w) => w.G.net.isHost), 5); ok('끊긴 방장을 넘겨받는다', t2 > 0 && t2 < 2, t2);
    await run(1); h1.G.net.connect = c1; h1.G.net.connect(); await until(() => h1.G.net.on && !h1.G.net.re, 5); await run(4); const d2 = cmp(h1, L[0], 22); ok('옛 방장이 돌아와 손님이 된다', !h1.G.net.isHost && d2.ok, d2);
    /* 시험이 거들지 않고: 소켓만 끊는다. 화면이 스스로 다시 붙어야 한다 */
    for (const w of [L[0], h1]) { w.G.net.ws.close(); const lost = await until(() => w.G.net.re, 2), t3 = await until(() => w.G.net.on && !w.G.net.re, 5); await run(3); const o3 = W.find((x) => x !== w), d3 = await same(w, o3, 22); ok('스스로 다시 붙는다', lost > 0 && t3 > 0 && w.G.state === 'play' && d3.ok, [lost, t3, w.G.state, d3]); }
    /* 무선망이 말없이 사라진다: 소켓은 열린 채 아무것도 오가지 않는다 */
    { const w = h1, s = w.G.net.ws, real = w.WebSocket.prototype.close; s.onmessage = () => {}; s.send = () => {}; s.close = () => {}; const lost = await until(() => w.G.net.re, 9), t3 = await until(() => w.G.net.on && !w.G.net.re, 5); await run(3); const d3 = await same(w, W.find((x) => x !== w), 22); ok('말없이 끊긴 줄을 알아차린다', lost > 0 && t3 > 0 && w.G.state === 'play' && d3.ok, [lost, t3, w.G.state, d3]); real.call(s); }
  },
  async reload() {                                             // 새로고침하고 하던 판으로
    const a = await add('ra'), b = await add('rb'), c = await add('rc'); await deploy({ wait: 1 });
    const h = H(); let v = W.find((w) => w !== h); const o = W.find((w) => w !== h && w !== v), P = v.G.player, id = v.G.net.id, key = v.key; Object.assign(P, { vestLv: 2, armor: 61, helmLv: 1, helm: 22, meds: 2, bandages: 4, kills: 3, hp: 73, dealt: 210 }); P.weapons = ['pistol', 'sniper']; P.mags.sniper = 3; P.cur = 1; await run(0.5); const at = [P.hx, P.hz];
    drop(v); await run(0.8); ok('자리가 남아 있다', seen(o, { G: { net: { id: id } } }) && seen(o, { G: { net: { id: id } } }).alive, 1);
    v = await add(key); await run(0.4); ok('같은 번호로 돌아온다', v.G.net.id === id && v.G.net.live, [id, v.G.net.id]);
    ok('돌아가기', v.G.netRejoin() === true); const t = await until(() => v.G.state === 'play', 5); await run(1.5); const Q = v.G.player, d = cmp(v, o);
    ok('몸과 장비를 되찾는다', t > 0 && Q.vestLv === 2 && Math.abs(Q.armor - 61) < 1 && Q.meds === 2 && Q.kills === 3 && Q.weapons.join() === 'pistol,sniper' && Q.mags.sniper === 3 && Math.abs(Q.hp - 73) < 1 && Math.hypot(Q.hx - at[0], Q.hz - at[1]) < 1.5, [t, Q.hp, Q.armor, Q.meds, Q.kills, Q.weapons, Q.mags.sniper, r1(Math.hypot(Q.hx - at[0], Q.hz - at[1]))]); ok('두 세계', d.ok, d);
  },
  async late() {                                               // 진행 중인 판에 뛰어든다
    const a = await add(), b = await add(); await deploy({ bots: true, wait: 5 });
    const c = await add(); await run(1);                         // 화면 하나를 켜는 동안 이 시험 전체가 멈춰서 방장이 바뀔 수 있다: 바꾸는 일은 그 뒤에 한다
    const h = H(), g = h.G; if (g.breakPane) { g.breakPane(3); g.breakPane(11); } const cars = g.vehicles.length ? g.vehicles[1] : null; if (cars) for (const w of [a, b]) { const q = w.G.vehicles[1]; q.x += 30; w.G.placeVehicle(q, 1); }
    const kb = h.G.bots.find((q) => q.alive); h.G.killBot(kb, null); await run(0.5); ok('진행 중으로 보인다', c.G.net.live, c.G.netStatus()); c.G.enterRoom(false); await run(0.5); c.G.roomAct();
    const t = await until(() => c.G.state === 'play', 6); ok('뛰어들기', t > 0, t); put(c, flat().x + 9, flat().z); await run(6); const d = cmp(h, c, 22), dd = cmp(b, c, 60); ok('같은 세계', d.ok && dd.ok, [d, dd.diffs]);
    ok('깨진 창과 옮긴 차', (!g.brokenPanes || c.G.brokenPanes().length === g.brokenPanes().length) && (!cars || Math.hypot(c.G.vehicles[1].x - cars.x, c.G.vehicles[1].z - cars.z) < 1), [g.brokenPanes && g.brokenPanes().length, c.G.brokenPanes && c.G.brokenPanes().length, cars && [r1(cars.x), r1(cars.z), r1(b.G.vehicles[1].x), r1(b.G.vehicles[1].z), r1(c.G.vehicles[1].x), r1(c.G.vehicles[1].z)]]);
    ok('판 시간', Math.abs(c.G.matchT - g.matchT) < 1.5, [r1(c.G.matchT), r1(g.matchT)]); ok('먼저 온 사람에게도 보인다', seen(b, c) && seen(b, c).alive, 1);
  },
  async room() {                                               // 코드로 우리끼리
    const a = await add(0, 1), b = await add(0, 1), c = await add(0, 1), code = a.G.netRoom.make(); await run(0.4);
    ok('방을 만든다', /^[A-Z0-9]{4}$/.test(code) && a.G.net.room === code && a.G.others.length === 0 && b.G.others.length === 1, [code, a.G.others.length, b.G.others.length, a.location.hash]);
    ok('들어온다', b.G.netRoom.join(code.toLowerCase())); await run(0.4); ok('둘만 모인다', a.G.others.length === 1 && b.G.others.length === 1 && c.G.others.length === 0, W.map((w) => w.G.others.length));
    const t = await deploy({ who: [a, b] }); ok('방에서 출격해도 밖은 조용하다', t > 0 && !c.G.net.live, [t, c.G.net.live]); ok('틀린 코드', c.G.netRoom.join('!!') === false);
  },
  async twice() {                                              // 끝까지 하고 바로 다음 판
    const a = await add(), b = await add(); await deploy();
    for (let g = 0; g < 2; g++) {
      const h = H(), v = W.find((w) => w !== h); for (const q of h.G.bots) if (q.alive) h.G.killBot(q, h.G.STORM); await run(6);
      const s = g ? h : v, t = g ? v : h; for (let i = 0; i < 10 && t.G.player.alive; i++) { shoot(s, seen(s, t), 'rifle', 'head', 1); await run(0.12); } await until(() => s.G.result, 6); await run(0.8);
      const m0 = s.G.net.mt; await run(1); ok('판의 시계가 간다 ' + (g + 1), s.G.net.mt - m0 > 0.4 && t.G.net.mt > m0, [r1(m0), r1(s.G.net.mt), r1(t.G.net.mt)]);
      ok('이긴 사람 ' + (g + 1), s.G.state === 'over' && s.G.result.win && t.G.result && !t.G.result.win && t.G.result.rank === 2, [s.G.state, s.G.result && s.G.result.rank, t.G.result && t.G.result.rank, t.G.decided && t.G.decided.names]);
      const e = await until(() => !a.G.net.live && !b.G.net.live, 34); ok('판이 닫힌다 ' + (g + 1), e > 0, e > 0 ? e : W.map((w) => [w.G.net.id, w.G.net.host, w.G.net.live, w.G.net.inMatch, w.G.state, w.G.aliveCount(), r1(w.G.net.mt), r1(w.G.net.doneT || 0), w.G.others.map((o) => [o.id, o.alive, o.away])]));
      if (!g) { const t3 = await deploy(); ok('다음 판', t3 > 0, t3); await run(2.5); const d = cmp(a, b); ok('다음 판의 세계', d.ok, d); }
    }
    for (const w of W) w.G.toTitle(); await run(0.5); ok('대기실로', W.every((w) => w.G.state === 'title' && !w.G.net.live));
  },
  async bad() {                                                // 고장 난 화면 하나가 남을 망치지 못한다
    const a = await add(), b = await add(), c = await add(); await deploy(); const s = W.find((w) => !w.G.net.isHost), o = W.filter((w) => w !== s), raw = (x) => s.G.net.ws.send(typeof x === 'string' ? x : JSON.stringify(x)), e0 = o.map((w) => w.errs.length);
    const before = o.map((w) => [w.G.zone.r, w.G.aliveCount(), w.G.items.length].join());
    for (const m of ['{', '[]', '5', '{"t":5}', '{"t":"s","p":[1e999,0,0],"f":4,"q":"AAAA"}', '{"t":"s","p":[0,0,0],"f":4,"q":"!!!!"}', { t: 'z', a: [0, 0, 1, 0, 0, 1, 5, 1, 1, 1, 99, 0, 0, 1, 1] }, { t: 'B', h: 'AA', a: 'AB' }, { t: 'bdead', b: 3, n: 'x' }, { t: 'bg', a: [[1, 'rifle', 3, 9, 3, 9, 1, 1, 1, 1, 1]] }, { t: 'end' }, { t: 'start', bots: [], items: [] }, { t: 'shot', o: [null, 1, 2], h: [1, 2], w: 3 }, { t: 'shot', c: 'AAAA' }, { t: 'drop', k: '__proto__', x: 1, z: 2, e: { i: 5 } }, { t: 'drop', k: 'bag', x: 1e9, z: 2, e: {} }, { t: 'eq', w: 5 }, { t: 'eq', w: 'nope', at: { a: { b: 1 } } }, { t: 'name', name: 5 }, { t: 'dead', for: o[0].G.net.id, by: '나쁜' }, { t: 'pick', i: 'a' }, { t: 'say', k: {} }, { t: 'ping', k: 'go', p: [1, 2] }, { t: 'nade', o: 1, v: 2 }, { t: 'x'.repeat(50) }, { t: 'hit', to: o[0].G.net.id, dmg: 1e9 }, { t: 'bhit', to: o[0].G.net.id, b: 99, dmg: 5 }, { t: 'won', n: 5 }, { t: 'won', n: [{}, 5] },
      { t: 'host' }, { t: 'leave' }, { t: 'welcome', peers: [], host: 1 }, { t: 'away' }, { t: 'rejoin' }, { t: 'S', a: 'AAAA' }, { t: 'claim' }, { t: 'nohost' }, { t: 'vh', d: ['x', 1, 2] }, { t: 'vh', m: [[1, 2]] }, { t: 'vh', s: [[1, null, 'x', 4]] }, { t: 'bst', l: 5 }, { t: 'mst', k: 'a' }, { t: 'rm', m: {}, v: 1e9 }, { t: 'ast', v: 5, w: [5] }, { t: 'lit', i: 'x', w: 5 }, { t: 'part', k: 1, i: -1, n: 3, s: 'x' }]) raw(m);
    for (let i = 0; i < 1500; i++) raw({ t: 'say', k: 'go' }); await run(1.5);
    ok('방장을 빼앗지 못한다', o.every((w) => w.G.net.host === o.find((q) => q.G.net.isHost).G.net.id && w.G.others.length === 2), o.map((w) => [w.G.net.id, w.G.net.host, w.G.others.length])); ok('세계가 그대로다', o.every((w, i) => [w.G.zone.r, w.G.aliveCount(), w.G.items.length].join() === before[i]) && o.every((w) => w.G.net.live && w.G.player.alive), o.map((w) => [w.G.zone.r, w.G.aliveCount(), w.G.player.hp, w.G.net.bad])); ok('오류가 없다', o.every((w, i) => w.errs.length === e0[i]), o.map((w) => w.errs.slice(-2)));
  },
  async smooth() {                                             // 뛰는 사람이 얼마나 매끄럽게 보이는가: 조건마다 새로 붙어서 잰다
    const rec = [];
    for (const lab of [[0, 0, 0], [40, 20, 0], [60, 40, 2]]) {
      await empty(); lab0 = '&lag=' + lab[0] + '&jit=' + lab[1] + '&loss=' + lab[2];
      const a = await add(), b = await add(); await deploy(); const c = flat(), s = W.find((w) => !w.G.net.isHost), o = W.find((w) => w !== s), pos = [], log = [];
      let t0 = performance.now(), last = null, lt = 0, sum = 0, max = 0, nF = 0, stop = 0, turn = 0;
      s.each = (G) => { const t = performance.now(), a1 = ((t - t0) / 1000) * 0.6; G.placePlayer(c.x + Math.sin(a1) * 9, c.z + Math.cos(a1) * 9, a1); G.player.air = false; pos.push([t, a1]); };
      o.each = (G) => {
        const p = seen(o, s), t = performance.now(); if (!p || t - t0 < 7000) { last = null; return; }
        if (last && t - lt > 4) { const v = Math.hypot(p.x - last[0], p.z - last[1]) / ((t - lt) / 1000), j = Math.abs(v - 5.4); sum += j; if (j > max) max = j; if (v < 1.5) stop++; nF++; }
        last = [p.x, p.z]; lt = t;
        let d = Math.atan2(p.x - c.x, p.z - c.z), w = pos[pos.length - 1][1]; let g = (w - d) % 6.28318; if (g > 3.1416) g -= 6.28318; if (g < -3.1416) g += 6.28318; log.push((g / 0.6) * 1000);
      };
      fast = 1000 / 72; await run(15); fast = 0; s.each = o.each = null; const avg = log.reduce((x, y) => x + y, 0) / log.length;
      rec.push({ lab: lab.join('/'), frames: nF, vErr: r1(sum / nF), vMax: r1(max), stall: stop, behindMs: Math.round(avg), dl: Math.round(seen(o, s).A.dl * 1000), jit: Math.round(seen(o, s).S.jit * 1000), int: Math.round(seen(o, s).A.int * 1000), q: o.G.net.q.text });
    }
    lab0 = ''; ok('매끄럽다(5.4 m/s로 도는 사람의 보이는 빠르기)', rec[0].vErr < 1.5 && rec[1].vErr < 1 && rec[2].stall < rec[2].frames * 0.03, rec);
  },
  async hitch() {                                              // 잠깐 멈칫한 것(0.95초)으로는 방장이 바뀌지 않고, 프레임이 정말 서면 넘어간다
    await empty(); const a = await add(), b = await add(); await deploy(); const h = H(), id = h.G.net.id, L = [];
    for (let i = 0; i < 6; i++) { await run(0.7 + i * 0.05); const t = performance.now(); while (performance.now() - t < 950); await run(0.6); L.push(W.map((w) => w.G.net.host).join()); }
    ok('멈칫해도 방장은 그대로', L.every((x) => x === id + ',' + id), [id, L]);
    const v = W.find((w) => w !== h), t0 = performance.now(); h.stopped = true; const e = await until(() => v.G.net.isHost, 4); ok('프레임이 서면 넘어간다', e > 0, e); h.stopped = false;
  },
  async route() {                                              // 판 도중에 길이 느려졌다 빨라지고 시계가 어긋난다: 곧 제자리를 찾는가
    await empty(); lab0 = '&lag=20&jit=6&loss=0';
    const a = await add(), b = await add(); await deploy(); const c = flat(), s = W.find((w) => !w.G.net.isHost), o = W.find((w) => w !== s), rec = []; let t0 = performance.now(), ph = null, last = null, lt = 0, wd = 0;
    s.each = (G) => { const a1 = ((performance.now() - t0) / 1000) * 0.6; wd = a1; G.placePlayer(c.x + Math.sin(a1) * 9, c.z + Math.cos(a1) * 9, a1); G.player.air = false; };
    o.each = () => {
      const p = seen(o, s), t = performance.now(); if (!p || !ph) { last = null; return; }
      if (last && t - lt > 4) { const v = Math.hypot(p.x - last[0], p.z - last[1]) / ((t - lt) / 1000); ph.n++; ph.err += Math.abs(v - 5.4); if (v < 1.5) ph.stall++; }
      last = [p.x, p.z]; lt = t; let g = (wd - Math.atan2(p.x - c.x, p.z - c.z)) % 6.28318; if (g > 3.1416) g -= 6.28318; if (g < -3.1416) g += 6.28318; ph.b.push((g / 0.6) * 1000);
    };
    const phase = async (name, sec) => { ph = { name: name, n: 0, err: 0, stall: 0, b: [] }; await run(sec); const q = ph; ph = null; q.b.sort((x, y) => x - y); rec.push({ name: name, vErr: r1(q.err / q.n), stall: q.stall + '/' + q.n, behind: Math.round(q.b[q.b.length >> 1]), behindMax: Math.round(q.b[q.b.length - 1]) }); };
    fast = 1000 / 72; await run(7); await phase('고름', 5);
    o.G.net.lab.lag = 420; await phase('느려진 직후', 3); await run(6); await phase('느려진 뒤', 5);
    o.G.net.lab.lag = 20; await phase('빨라진 직후', 3); await run(6); await phase('빨라진 뒤', 5);
    for (const q of o.G.others) q.S.o += 5; await phase('시계가 5초 어긋난 직후', 3);
    fast = 0; s.each = o.each = null; lab0 = '';
    ok('길과 시계가 바뀌어도 곧 따라온다', rec[2].vErr < 1.5 && rec[4].behind < 260 && rec[5].behind < 320, rec);
  },
  async veh() {                                                // 차를 몬다
    const a = await add(), b = await add(); await deploy(); const s = W.find((w) => !w.G.net.isHost), o = W.find((w) => w !== s), v = s.G.vehicles[0], P = s.G.player; if (!v) { ok('차가 없다', true); return; }
    const c = flat(); v.x = c.x; v.z = c.z; v.yaw = 0; s.G.placeVehicle(v, 1); put(s, c.x + 1.6, c.z, 0); if (!s.G.tryVehicle()) { ok('차에 타지 못했다', false); return; } let g = 0, max = 0, lx = null, lt = 0, sum = 0, nn = 0; const t0 = performance.now();
    s.G.updateVehicles = () => {}; s.each = () => { const t = (performance.now() - t0) / 1000; v.yaw = t * 0.5; v.x = c.x + Math.sin(t * 0.5) * 20; v.z = c.z + Math.cos(t * 0.5) * 20; v.speed = 10; P.hx = v.x; P.hz = v.z; };
    o.each = () => { const w = o.G.vehicles[0], t = performance.now(); if (t - t0 > 2500) { if (lx) { const q = Math.hypot(w.x - lx[0], w.z - lx[1]) / ((t - lt) / 1000); sum += Math.abs(q - 10); nn++; max = Math.max(max, q); } lx = [w.x, w.z]; lt = t; } }; fast = 1000 / 72; await run(6); fast = 0;
    const w = o.G.vehicles[0], p = seen(o, s); ok('차가 매끄럽게 따라온다', nn > 40 && sum / nn < 1.8 && w.driver === p && p.veh === 0, [nn, r1(sum / nn), r1(max), p.veh, r1(Math.hypot(w.x - v.x, w.z - v.z))]);
    s.each = o.each = null; s.G.tryVehicle(); v.speed = 0; await run(1.4); ok('내리면 빈 차가 된다', !w.driver && !w.remote && Math.hypot(w.x - v.x, w.z - v.z) < 2.5, [!!w.driver, r1(Math.hypot(w.x - v.x, w.z - v.z))]);
  },
  async seat() {                                               // 같은 순간에 같은 차에 타고, 옆자리에 태우고, 몰던 사람이 끊긴다
    const a = await add(), b = await add(), c = await add(); await deploy({ squad: true, mode: 'squads' }); const V = (w) => w.G.vehicles[0]; if (!V(a) || !V(a).seats || !a.G.vehSay) { ok('자리 있는 차가 없다', true); return; }
    const c0 = flat(); for (const w of W) { const v = V(w); v.x = c0.x; v.z = c0.z; v.yaw = 0; v.y = w.G.floorAt(v.x, v.z); w.G.placeVehicle(v, 1); } put(a, c0.x + 1.6, c0.z); put(b, c0.x - 1.6, c0.z); put(c, c0.x, c0.z + 12); await run(0.5);
    const i1 = a.G.tryVehicle(), i2 = b.G.tryVehicle(); await run(1.2); const drv = W.filter((w) => w.G.player.vehicle === V(w) && V(w).driver === w.G.player), d = drv[0];
    ok('모는 사람은 하나', drv.length === 1 && W.every((w) => w === d || (V(w).driver && V(w).driver.id === d.G.net.id)), [i1, i2, W.map((w) => [w.G.net.id, !!w.G.player.vehicle, V(w).driver ? V(w).driver.id || 'me' : 0])]); if (!d) return;
    const m = [a, b].find((w) => w !== d); if (!m.G.player.vehicle) { put(m, V(m).x + 2.2, V(m).z); await run(0.4); m.G.tryVehicle(); } await run(1); const q = seen(c, m); ok('옆자리', m.G.player.vehicle === V(m) && m.G.player.vehSeat > 0 && q.sitV === V(c), [m.G.player.vehSeat, q.sitI, !!q.sitV]);
    const e = await add(); await run(0.5); e.G.enterRoom(false); await run(0.6); e.G.roomAct(); await until(() => e.G.state === 'play', 6); await until(() => seen(e, m) && seen(e, m).sitV && seen(c, m).sitV, 8); ok('늦게 온 사람에게도 앉아 보인다', seen(e, m).sitV === V(e) && V(e).driver === seen(e, d), [!!seen(e, m).sitV, V(e).driver && V(e).driver.id, V(e).seats.map((x) => (x && x.id) || x), H().G.net.id, V(H()).seats.map((x) => (x && (x.isPlayer ? 'me' : x.id)) || x), seen(e, m).alive, seen(e, m).veh]);
    const hp = m.G.player.hp; if (d.G.vehOccupants) { d.G.vehOccupants(V(d), 20, { name: '충돌' }, '충돌', false); await run(0.5); ok('부딪히면 옆자리도 다친다', m.G.player.hp < hp || m.G.net.isHost, [hp, m.G.player.hp, m.G.net.bad]); }
    d.G.net.connect = () => {}; d.G.net.ws.close(); await run(1); ok('몰던 사람이 끊겨도 옆 사람은 내릴 수 있다', (m.G.tryVehicle(), !m.G.player.vehicle), 1); drop(d); await sleep(300);
  },
  async gear() {                                               // 남의 눈에 보여야 하는 것들
    const a = await add(), b = await add(), c = await add(); await deploy(); const s = W.find((w) => !w.G.net.isHost), o = W.find((w) => w !== s && !w.G.net.isHost), P = s.G.player, U = s.G.updatePlayer, p = () => seen(o, s), send0 = s.G.net.sendState, hold = async (set, t) => { s.G.net.sendState = function (f) { set(P); return send0(f); }; await run(t || 0.8); };
    P.weapons = ['pistol', 'rifle']; P.cur = 1; P.att = { rifle: { sight: 'dot', muzzle: 'supp' } }; P.fmode = { rifle: 'burst' }; Object.assign(P, { vestLv: 3, armor: 140, helmLv: 2, helm: 60 }); await run(0.7);
    ok('총·부착물·연사 방식·방탄', p().weapon === 'rifle' && p().att && p().att.rifle && p().att.rifle.sight === 'dot' && p().fmode === 'burst' && p().vestLv === 3 && p().helmLv === 2, [p().weapon, p().att, p().fmode, p().vestLv, p().helmLv]);
    s.G.updatePlayer = () => {};                                // 자세를 손으로 정한다
    for (const [name, set, see] of [['앉기', (q) => { q.crouch = true; }, (q) => q.crouch], ['엎드리기', (q) => { q.crouch = false; q.prone = true; }, (q) => q.prone], ['기울이기', (q) => { q.prone = false; q.lean = 1; }, (q) => q.lean > 0.3], ['헤엄', (q) => { q.lean = 0; q.swim = true; }, (q) => q.swim], ['활공', (q) => { q.swim = false; q.air = q.glide = true; q.y = 60; }, (q) => q.glide && q.air], ['재장전', (q) => { q.air = q.glide = false; q.y = s.G.floorAt(q.hx, q.hz); q.reloadT = 1; }, (q) => q.A.cur.f & 2048], ['치료', (q) => { q.reloadT = 0; q.healT = 2; q.healKind = 'med'; }, (q) => (q.A.cur.f & 4096) && q.healKind === 'med'], ['조준', (q) => { q.healT = 0; q.ads = 1; }, (q) => q.A.cur.f & 1024]]) { await hold(set, 0.9); ok(name, !!see(p()), p().A.cur.f); }
    s.G.net.sendState = send0; P.ads = 0; s.G.updatePlayer = U; await run(0.5);
    const t0 = p().shotT, snd = []; o.G.on('netshot', (e) => snd.push(1)); s.G.net.send({ t: 'shot', o: [P.hx, P.y + 1.5, P.hz], h: [P.hx, P.y + 1.4, P.hz + 40], w: 'rifle', q: 0.3 }); await run(0.7); ok('총성', p().shotT > t0, [r1(t0), r1(p().shotT), p().quiet]);
    const bx = o.G.items.length, g1 = o.G.breakPane && o.G.brokenPanes ? o.G.brokenPanes().length : 0; if (s.G.breakPane) s.G.breakPane(7); await run(0.4); ok('깨진 창', !s.G.breakPane || o.G.brokenPanes().length === g1 + 1, 1);
    let boom = 0; for (const n of ['boom', 'explode']) if (o.G[n]) { const f = o.G[n]; o.G[n] = function () { boom++; return f.apply(this, arguments); }; } s.G.throwNade(P.hx + 12, P.y + 1.5, P.hz + 12, 2, 1, 2, P); await run(5); ok('던진 것', boom > 0 || !o.G.boom, boom);
    s.G.netEmote('wave'); await run(0.3); ok('몸짓', p().emo === 'wave', p().emo);
    const it = W.map((w) => w.G.items.length), v = o.G.net.id; P.nades = 2; P.meds = 1; await run(4.6); P.hp = 0; s.G.hurtPlayer(999, { name: '시험' }, '', 'body', true); await run(1); ok('쓰러진 자리의 짐', W.every((w) => w.G.items.length === it[0] + (o.G.dropMine ? 1 : 0)), [it, W.map((w) => w.G.items.length), W.map((w) => { const l = w.G.items[w.G.items.length - 1]; return l && l.loot && l.loot.map((q) => q[0] + q[1]).join('+'); })]);
    const d = cmp(W.find((w) => w.G.net.isHost), o, 14); ok('두 세계', d.ok, d);
  },
  async mode() {                                               // 경기 방식이 모두에게 같은가(늦게 온 사람까지)
    const a = await add(), b = await add(); if (!a.G.MODES) { ok('경기 방식 묶음이 없다', true); return; }
    await deploy({ mode: 'quick', size: 2, bots: true, wait: 3 }); const M = (w) => { const m = w.G.mode(); return [m.key, m.size, m.ri, m.place && m.place.id, Math.round(w.G.zone.r), w.G.sq.on, w.G.squadsAlive(), w.G.sq.total, w.G.aliveCount()].join(); };
    ok('같은 방식·지역·분대', M(a) === M(b) && a.G.mode().key === 'quick', [M(a), M(b)]); const c = await add(); await run(1); c.G.enterRoom(false); await run(0.6); c.G.roomAct(); const t = await until(() => c.G.state === 'play', 6); await run(1.5);
    ok('늦게 온 사람도 같은 방식', t > 0 && M(c).split(',').slice(0, 6).join() === M(a).split(',').slice(0, 6).join() && c.G.aliveCount() === a.G.aliveCount(), [t, M(c), M(a)]);
  },
  async again() {                                              // 재기전: 쓰러진 사람이 하늘에서 돌아온다
    const a = await add(), b = await add(), c = await add(); if (!a.G.MODES) { ok('경기 방식 묶음이 없다', true); return; }
    await deploy({ mode: 'again', wait: 1 }); const v = W.find((w) => !w.G.net.isHost), P = v.G.player, o = W.find((w) => w !== v), h = H(); ok('한 분대', new Set(W.map((w) => w.G.player.team)).size === 1, W.map((w) => w.G.player.team));
    P.down = true; P.hp = 5; v.G.hurtPlayer(500, { name: '시험' }, '', 'body', true); await run(1); ok('쓰러졌다', !P.alive && !seen(o, v).alive, [v.G.state, P.alive, seen(o, v).alive, h.G.aliveCount(), o.G.aliveCount()]);
    const t = await until(() => P.alive && v.G.state === 'play', 90); await run(1.5); ok('돌아온 사람이 모두에게 살아 있다', t > 0 && W.every((w) => w === v || (seen(w, v).alive && !seen(w, v).out)), [t, W.map((w) => w === v ? 'me' : [seen(w, v).alive, seen(w, v).out])]); ok('남은 수', new Set(W.map((w) => w.G.aliveCount())).size === 1, W.map((w) => w.G.aliveCount()));
    const w0 = h, q = seen(h, v); P.hp = 100; const hp = P.hp; shoot(h, q, 'rifle', 'body', 1); await run(0.4); ok('같은 편은 맞지 않는다', P.hp === hp, P.hp);
  },
  async ask() {                                                // 뛰어들겠다고 한 순간 방장이 사라진다
    const a = await add(), b = await add(), c = await add(); await deploy({ who: [a, b], bots: true, wait: 2 }); const h = H(), o = W.find((w) => w !== h && w !== c); c.G.enterRoom(false); await run(0.6);
    h.G.net.handlers.want = () => {}; c.G.roomAct(); await run(0.3); ok('기다리는 중', c.G.net.wantJoin && c.G.state === 'room'); drop(h); const t = await until(() => c.G.state === 'play', 9); await run(1.5); const d = cmp(o, c, 22); ok('새 방장이 들여보낸다', t > 0 && d.items[2] < 3, [t, d]);
  },
  async fly() {                                                // 비행선 갑판, 뛰어내림, 활공, 내려앉기가 남의 눈에도 그대로인가
    const a = await add(), b = await add(), c = await add(); await deploy({ fly: true, wait: 0 }); const s = W.find((w) => !w.G.net.isHost), o = W.find((w) => w !== s && !w.G.net.isHost), P = s.G.player, q = () => seen(o, s); await until(() => P.ride, 5); if (!P.ride || !s.G.jumpShip) { ok('비행선이 없다', true, W.map((w) => [w.G.state, w.G.player.ride, w.G.player.air, r1(w.G.matchT), w.G.flight && [w.G.flight.on, w.G.flight.vis, r1(w.G.flight.t || 0)], !!w.G.coastR])); return; }
    await run(5); const F = o.G.flight || {}, at = q(); ok('갑판에 함께 서 있다', at.alive && at.aboard && Math.hypot(at.x - P.hx, at.z - P.hz) < 6 && Math.abs(at.y - P.y) < 1.5, [at.alive, at.aboard, r1(at.x - P.hx), r1(at.z - P.hz), r1(at.y - P.y)]);
    const ft = W.map((w) => w.G.flight ? w.G.flight.t : 0); ok('비행 시계가 같다', Math.max(...ft) - Math.min(...ft) < 0.4, ft.map(r1));
    let n = 0, bad = 0, max = 0, air = 0, wing = 0, my = 0, jump = 0, ly = null, lt = 0; s.G.jumpShip(true); let deep = false;
    s.each = () => { if (P.air || P.fall) my++; }; o.each = () => { const p = q(), t = performance.now(); if (![p.x, p.y, p.z, p.yaw, p.g.position.y].every((v) => v - v === 0)) bad++; n++; const d = Math.hypot(p.x - P.hx, p.z - P.hz, p.y - P.y); if (n > 20) max = Math.max(max, d); if (p.air) air++; if (p.glide) wing++; if (ly !== null && t - lt > 5) { const v = Math.abs(p.y - ly) / ((t - lt) / 1000); if (v > 130) jump++; } ly = p.y; lt = t; };
    const t = await until(() => !P.air && !P.fall && !P.wing && !P.ride, 75); await run(1.2); s.each = o.each = null; const e = q(); ok('떨어지고 활공하는 동안', !bad && jump < 4 && max < 45 && air > 10 && wing > 5, { n: n, bad: bad, jump: jump, max: r1(max), air: air, wing: wing });
    ok('내려앉은 자리', t > 0 && !e.air && !e.glide && !e.aboard && Math.hypot(e.x - P.hx, e.z - P.hz) < 1.5 && Math.abs(e.y - P.y) < 0.6 && P.alive === e.alive, [t, e.air, e.glide, r1(Math.hypot(e.x - P.hx, e.z - P.hz)), r1(e.y - P.y), P.alive, e.alive]);
  },
  async home() {                                               // 방장(지휘자)이 갑판이나 개인 대기실로 나갔다가 다시 뛰어든다: 같은 섬이어야 하고, 넘겨받은 화면의 봇도 살아 움직여야 한다
    const a = await add(), b = await add(), c = await add(); await deploy({ bots: true, wait: 3 }); const ways = val('way') ? val('way').split(',') : ['갑판', '대기실', '바로'];
    { const g = H().G; let k = 0; for (const q of g.bots) if (q.alive) { const r = 60 + (k % 6) * 40, u = k++ * 0.7; q.x = flat().x + Math.cos(u) * r; q.z = flat().z + Math.sin(u) * r; q.y = g.floorAt(q.x, q.z); q.hide = q.drop = q.air = q.glide = false; q.fall = null; } } await run(1.5);      // 하늘에 있는 봇을 땅에 내려놓는다
    const log = []; for (const w of W) { for (const t of ['host', 'want', 'nohost', 'start', 'claim', 'end']) { const f = w.G.net.handlers[t]; if (f) w.G.net.handlers[t] = (d, p) => { log.push(w.key + ' ' + t + ':' + d.id + '@' + r1(performance.now() / 1000)); f(d, p); }; } const s0 = w.G.net.send; w.G.net.send = function (m) { if (/^(want|nohost|claim|end|start|idle)$/.test(m.t)) log.push(w.key + '! ' + m.t + '@' + r1(performance.now() / 1000)); return s0.apply(this, arguments); }; }
    for (const way of ways) {
      const h = H(), L = W.filter((w) => w !== h), tot = L[0].G.matchTotal, id0 = L[0].G.items.length, feeds = []; const f0 = L[0].G.feed; L[0].G.feed = function (s) { feeds.push(String(s)); return f0.apply(this, arguments); };
      if (way === '대기실') { h.G.toTitle(); await run(1.2); } h.G.enterRoom(false); if (way !== '바로') await run(1);
      if (way !== '바로') { ok(way + ': 넘겨받는다', L.some((w) => w.G.net.isHost) && !h.G.net.isHost && h.G.net.live, [L.map((w) => w.G.net.isHost), h.G.net.host]); ok(way + ': 나간 사람은 나감으로 알린다', feeds.some((s) => /나감/.test(s)) && !feeds.some((s) => /\?/.test(s)), feeds.slice(-6)); await run(4); }
      const h2 = H(), B = h2.G.bots.filter((q) => q.alive && !q.hide && !q.air), p0 = B.map((q) => [q.x, q.z]); await run(way === '바로' ? 0.1 : 5); if (way !== '바로') ok(way + ': 넘겨받은 봇이 움직인다', h2.G.BA && h2.G.BA.start > 0 && h2.G.BA.seen && B.filter((q, i) => q.alive && Math.hypot(q.x - p0[i][0], q.z - p0[i][1]) > 1.5).length > B.length * 0.15, [h2.G.BA && h2.G.BA.start, B.length, B.filter((q, i) => Math.hypot(q.x - p0[i][0], q.z - p0[i][1]) > 1.5).length]);
      h.G.roomAct(); const t = await until(() => h.G.state === 'play', 9); await run(4); const nh = H(), d = await same(nh && nh !== h ? nh : L[0], h, 40);
      ok(way + ': 같은 섬으로 돌아온다', t > 0 && nh && d.items[2] < 4 && Math.abs(d.items[0] - d.items[1]) < 4 && d.ok, [t, nh && nh.G.net.id, h.G.net.id, id0, log.splice(0), d]);
      ok(way + ': 돌아온 사람이 모두에게 살아 있다', L.every((w) => seen(w, h) && seen(w, h).alive && !seen(w, h).left && !seen(w, h).out), L.map((w) => [seen(w, h).alive, seen(w, h).left, seen(w, h).out]));
      ok(way + ': 참가자 수가 늘지 않는다', W.every((w) => w.G.matchTotal === tot), [tot, W.map((w) => w.G.matchTotal)]); L[0].G.feed = f0; put(h, flat().x + 4, flat().z);
    }
    const errs = [].concat(...W.map((w) => w.errs)); ok('오류 없음', !errs.length, errs.slice(0, 2));
  },
  async friend() {                                             // 동료가 나가면 봉화로 부를 수 없고, 돌아오면 다시 산다
    const a = await add(), b = await add(), c = await add(); await deploy({ squad: true, mode: 'squads', wait: 1.5 }); if (!a.G.canCall) { ok('봉화 묶음이 없다', true); return; }
    ok('한 분대', new Set(W.map((w) => w.G.player.team)).size === 1, W.map((w) => w.G.player.team)); const h = H(), v = W.find((w) => w !== h), o = W.find((w) => w !== h && w !== v), feeds = [], f0 = o.G.feed; o.G.feed = function (s) { feeds.push(String(s)); return f0.apply(this, arguments); };
    const can = (w) => w.G.canCall(w.G.player.team, seen(w, v)), kills = () => W.map((w) => w.G.player.kills);
    v.G.toTitle(); await run(1); ok('나간 사람은 부를 수 없다', !can(o) && !can(h) && seen(o, v).left && !seen(o, v).alive, [can(o), can(h), seen(o, v).left, seen(o, v).alive]);
    ok('처치가 아니라 나감', feeds.some((s) => s.indexOf('나감') >= 0) && !feeds.some((s) => /\?|▸/.test(s)) && kills().every((k) => !k), [feeds, kills()]);
    v.G.enterRoom(false); await run(0.6); v.G.roomAct(); const t = await until(() => v.G.state === 'play', 9); await run(3); ok('돌아온 동료', t > 0 && W.every((w) => w === v || (seen(w, v).alive && !seen(w, v).left && !seen(w, v).out)) && new Set(W.map((w) => w.G.aliveCount())).size === 1, [t, W.map((w) => w === v ? 'me' : [seen(w, v).alive, seen(w, v).left]), W.map((w) => w.G.aliveCount())]);
    put(v, flat().x + 5, flat().z + 4); await run(0.8); const e = W.find((w) => w !== v && w !== h); v.G.player.down = true; v.G.player.hp = 5; v.G.hurtPlayer(500, { name: '시험' }, '', 'body', true); await run(1); ok('쓰러진 동료는 부를 수 있다', !seen(e, v).alive && !seen(e, v).left && can(e), [seen(e, v).alive, seen(e, v).left, can(e), v.G.state]);
  },
  async crown() {                                              // 사람이 이겼다: 먼저 쓰러져 지켜보던 사람들에게도 우승자가 보이고 화면이 멈춰 있지 않는다
    const a = await add(), b = await add(), c = await add(); await deploy(); const h = H(), [v, s] = W.filter((w) => w !== h), x2 = () => [v, h], kill = async (x, y) => { for (let i = 0; i < 40 && y.G.player.alive; i++) { shoot(x, seen(x, y), 'rifle', 'head', 1); await run(0.15); } };
    await kill(h, v); await run(1); ok('지켜본다', v.G.state === 'over' && !v.G.decided, [v.G.state, v.G.specList().length]); await until(() => !(v.G.recap && v.G.recap.busy), 12); if (!v.G.spec) v.G.startSpec(); await until(() => v.G.spec, 6); ok('볼 사람', !!v.G.spec, [v.G.spec && v.G.spec.name, v.G.recap && v.G.recap.busy, v.G.state, v.G.inVR, v.G.specList().length]);
    for (const q of h.G.bots) if (q.alive) h.G.killBot(q, h.G.STORM); await run(5); const w = s, l = h; w.G.net.name = w.G.net.name || '이긴이'; await kill(w, l); await until(() => w.G.result && x2().every((q) => q.G.decided), 9); await run(0.6);      // 손님이 방장을 이긴다
    ok('이긴 사람', w.G.state === 'over' && w.G.result.win, [w.G.state, w.G.result && w.G.result.rank]);
    ok('지켜보던 사람에게 우승자', [v, l].every((x) => x.G.decided && x.G.decided.names.length === 1 && x.G.decided.names[0] === (seen(x, w) || {}).name), [v, l].map((x) => x.G.decided && x.G.decided.names));
    const T0 = v.G.decided ? v.G.decided.t : 0; await run(1.5); ok('화면이 멈춰 있지 않다', v.G.decided && v.G.decided.t > T0 + 0.8, [T0, v.G.decided && v.G.decided.t]); const e = await until(() => !v.G.spec, 9); ok('7초 뒤 결과로', e > 0, e);
  },
  async look() {                                               // 차림 번호 스물네 개까지, 0~255
    const a = await add(), b = await add(), L = [3, 1, 2, 0, 5, 6, 7, 1, 0, 2, 200, 255, 131, 77, 4, 9]; b.G.profile.look.length = 0; for (const v of L) b.G.profile.look.push(v); b.G.saveProfile(); await run(1.2); const c = await add(); await run(1);
    const sig = (w) => seen(w, b) && seen(w, b).lookSig; ok('긴 차림이 그대로 간다', sig(a) === L.join() && sig(c) === L.join(), [sig(a), sig(c), a.G.net.bad]);
    b.G.net.send({ t: 'name', name: '가', look: new Array(40).fill(1), lv: 3 }); b.G.net.send({ t: 'name', name: '가', look: [1, 999, 'x'], lv: 3 }); await run(0.6); ok('잘못된 차림은 버리고 앞의 것을 지닌다', sig(a) === L.join() && b.G.net.on, [sig(a), seen(a, b).name]);
  },
  async pass() {                                               // 새 묶음들의 말이 중계 서버를 지나고, 끊긴 사이의 것도 닿는다
    const a = await add(), b = await add(), c = await add(); await deploy({ wait: 0.8 }); const h = H(), s = W.find((w) => w !== h), o = W.find((w) => w !== h && w !== s), got = {}, M = [['bk', { a: [3, 77, 1200] }], ['vault', { i: 2, s: 1 }], ['flare', { a: [10.5, 9, -20.25], s: 12345 }], ['fuel', { i: 7, k: 0.5 }], ['decoy', { a: [1, 2, 3, 4, 5, 6], s: 99 }], ['lamp', { i: 5 }], ['ast', { v: 'p3', w: ['p1'] }], ['left', {}], ['back', {}]];
    for (const w of [h, o]) for (const [t] of M) { const f = w.G.net.handlers[t]; w.G.net.handlers[t] = (d, p) => { (got[w.key + t] = got[w.key + t] || []).push(d); if (f && (t === 'left' || t === 'back')) f(d, p); }; }
    for (const [t, m] of M) s.G.net.send(Object.assign({ t: t }, JSON.parse(JSON.stringify(m)))); await run(0.6); const miss = []; for (const w of [h, o]) for (const [t, m] of M) { const g = got[w.key + t]; if (!g || g.length !== 1 || Object.keys(m).some((k) => JSON.stringify(g[0][k]) !== JSON.stringify(m[k]))) miss.push(w.key + ' ' + t + ' ' + JSON.stringify(g)); } ok('모두에게 그대로 간다', !miss.length, miss);
    const g = [], q = []; h.G.net.handlers.grab = (d) => { g.push(d); h.G.net.send({ t: 'gave', to: d.id, i: d.i, k: d.k, n: 1 }); }; s.G.net.handlers.gave = (d) => q.push(d); let leak = 0; o.G.net.handlers.grab = o.G.net.handlers.gave = () => leak++; s.G.net.send({ t: 'grab', to: h.G.net.id, i: 12, k: -1, n: 1 }); await run(0.5); ok('물어보고 받기', g.length === 1 && g[0].id === s.G.net.id && q.length === 1 && q[0].i === 12 && q[0].k === -1 && !leak, [g, q, leak]);
    const c0 = s.G.net.connect; for (const k in got) delete got[k]; s.G.net.connect = () => {}; s.G.net.ws.close(); await run(0.6); s.G.net.send({ t: 'bk', a: [55] }); s.G.net.send({ t: 'lamp', i: 9 }); s.G.net.connect = c0; s.G.net.connect(); await until(() => s.G.net.on && !s.G.net.re, 6); await run(1.2); ok('끊긴 사이의 것도 닿는다', (got[o.key + 'bk'] || []).length === 1 && (got[o.key + 'lamp'] || []).length === 1, got);
    ok('버린 메시지', W.every((w) => !Object.keys(w.G.net.bad).length), W.map((w) => w.G.net.bad));
  },
  async soak() {                                               // 봇이 내려와 싸우는 동안 오래 돌린다: 사이사이 견주고, 싸움 한가운데서 방장을 바꾼다
    const a = await add(), b = await add(), c = await add(); await deploy({ bots: true, wait: 1 }); const c0 = flat(), kb = [], bad0 = () => W.map((w) => Object.keys(w.G.net.bad).join());
    W.forEach((w, i) => { w.G.player.hp = 100; w.each = (G) => { G.player.hp = 100; if (G.player.down) G.player.down = false; }; });      // 사람은 쓰러지지 않는다
    for (let k = 0; k < 4; k++) { await run(22); const h = H(), g = W.find((w) => w !== h), d = await same(h, g, 26); kb.push(g.G.net.q.kbIn); ok('견주기 ' + (k + 1), d.ok, Object.assign(d, { n: d.n })); }
    const h = H(), L = W.filter((w) => w !== h), al = L[0].G.aliveCount(), it = L[0].G.items.length; drop(h); const t = await until(() => L.some((w) => w.G.net.isHost), 5); await run(6); const d = await same(L[0], L[1], 26);
    ok('싸움 중에 넘겨받기', t > 0 && t < 2 && d.ok, [t, al, L[0].G.aliveCount(), it, L[0].G.items.length, d]); await run(20); const d2 = await same(H(), L.find((w) => w !== H()), 26); ok('20초 뒤', d2.ok, d2); ok('버린 메시지·받는 양', bad0().every((x) => !x), [bad0(), kb]);
  },
  async end() {                                                // 모두 떠난다
    const a = await add(), b = await add(); await deploy(); a.G.toTitle(); b.G.toTitle(); const t = await until(() => !a.G.net.live && !b.G.net.live, 8); ok('모두 나가면 판이 닫힌다', t > 0, t);
    await deploy(); await empty(); const c = await add(); await run(0.3); ok('모두 끊긴 뒤 새로 온 사람에게는 빈 방', !c.G.net.live && c.G.others.length === 0 && c.G.net.isHost, [c.G.net.live, c.G.others.length]);
  }
};
(async () => {
  const names = pick[0] === 'all' ? Object.keys(T).filter((k) => k !== 'soak') : pick;
  for (const k of names) {
    if (!T[k]) { console.log('없는 시험 ' + k); continue; }
    console.log('── ' + k); all.length = 0;
    try { await T[k](); } catch (e) { ok(k + ' 멈춤', false, String(e.stack || e).slice(0, 700)); }
    const errs = [].concat(...all.map((w) => w.errs)); if (errs.length) ok(k + ' 오류', false, errs.slice(0, 3));
    await empty(); await sleep(300);
  }
  console.log('끝 · 실패 ' + bad + ' / ' + out.length + ' · 프레임 ' + r1(tk / Math.max(1, tkN)) + ' ms');
  process.exit(bad ? 1 : 0);
})();
