/* 잿빛 고리 · social — 꾸밈과 몸짓을 둘레에 알린다: 내 꾸밈(마감, 장식, 이름표, 칭호)과 몸짓을 다른 사람에게 보내고, 받은 것은 모양을 살핀 뒤에 쓴다.
   봇: 분대원이 인사에 답하고(같은 춤은 박자까지 맞춰 함께 춘다), 내려앉으면 손을 흔들고, 할 일 없는 봇은 가끔 몸을 푼다. 이긴 사람들은 저마다 고른 몸짓으로 기뻐한다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, CO = G.COL, E = G.EMOTE_DEF; if (!CO || !E) return;
  const R = Math.random, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  /* ───── 여럿이 할 때 ───── 새 net.js의 문(G.netOut/netOn/netType)이 있으면 그쪽으로, 없으면 예전 방법으로 */
  const online = () => !!(G.net && G.net.on && G.net.ws);
  const out = (t, m) => { if (!online()) return; if (G.netOut) G.netOut(t, m); else G.net.send(Object.assign({ t: t }, m)); };
  const on = (t, shape, fn) => { if (!G.net) return; if (G.netOn) { if (G.netType) G.netType(t, shape); G.netOn(t, fn); } else if (G.net.handlers) G.net.handlers[t] = fn; };
  const seen = new WeakSet(); let cosT = 0, need = true;
  function drawCos(p) { if (G.skinOwners) G.skinOwners(); G.emit('cos', p); }
  /* 몸짓하는 봇은 그 자리에 멈춰 선다. 적을 보면 곧바로 풀린다 */
  G.on('init', () => { const A = G.BA, f = A && A.go; if (f) A.go = function (b) { if (b.emT > G.now) { if (b.sees || !b.av || !b.av.em || b.av.em.out) b.emT = 0; else { b.speed = 0; return false; } } return f.apply(this, arguments); }; });
  G.on('init', () => {
    on('cos', { k: 's:260?', c: 's:12?', b: 's:40?', v: 's:12?', h: 's:12?', l: 'i:0:99?' }, (d, p) => { if (!p || (p.cosT > G.now && G.now - p.cosT > -2)) return; p.cosT = G.now + 0.5; p.cos = CO.unpack(d); drawCos(p); });
    on('emote', { i: 's:8', y: 'n:-20:20?' }, (d, p) => {
      if (!p || typeof d.i !== 'string' || (d.i && !own(E, d.i)) || (d.i && p.emNext > performance.now())) return;
      if (!d.i) { G.emoteStop(p); p.emY = undefined; return; }
      p.emNext = performance.now() + 250; p.emY = typeof d.y === 'number' && isFinite(d.y) ? d.y : undefined; G.emoteStart(p, d.i, { net: true }); if (p.team === P.team && G.sq && G.sq.on) react(d.i, p);
    });
    on('bemote', { b: 'i:0:255', i: 's:8' }, (d, p) => { if (p && G.net.host && p.id !== G.net.host) return; const b = G.bots[d.b | 0]; if (b && b.av && b.alive && typeof d.i === 'string' && own(E, d.i)) G.emoteStart(b, d.i, { net: true }); });
  });
  G.on('cosmetic', () => { need = true; });
  G.on('emoteme', (id, yaw) => { out('emote', { i: id, y: Math.round((yaw || 0) * 100) / 100 }); if (id) react(id, P); });

  /* ───── 봇의 몸짓 ───── */
  const REPLY = { hi: ['hi'], thanks: ['bow', 'hi'], come: ['ok', 'hi'], stop: ['ok'], ok: ['ok'], salute: ['salute'], sit: ['sit'], clap: ['clap', 'bow'], no: ['shrug', 'think'], far: ['far'], stretch: ['stretch'], shrug: ['shrug', 'laugh'], bow: ['bow'], point: ['far', 'ok'], warm: ['warm'], think: ['think'], jump: ['jump', 'clap'], laugh: ['laugh'], lace: ['lace'], dust: ['dust'] };
  const Q = [];                                              // 곧 할 몸짓: { b, id, t 언제, at 누구를 보고, sync 함께 출 사람 }
  const calm = (b, any) => b.alive && !b.down && b.av && !b.sees && !b.ride && !b.air && !b.fall && !b.drop && (any || !(b.speed > 0.8)) && !(b.healT > 0) && !(b.reloadT > 0) && !b.swim && !(b.ai && (b.ai.st === 'revive' || G.now - (b.ai.seenT === undefined ? -99 : b.ai.seenT) < 5));
  const deckMate = (b) => b.drop && P.ride && b.g && b.g.visible && b.dkp && !b.dkp.go;
  const px = (w) => (w === P || w.isPlayer ? P.hx : w.x), pz = (w) => (w === P || w.isPlayer ? P.hz : w.z);
  const host = () => !(G.puppet && G.puppet());
  function start(b, id, at, sync) {
    if (!G.emoteStart(b, id, {})) return false; b.speed = 0; const L = E[id].loop ? 7 + R() * 5 : E[id].d, em = b.av.em; if (E[id].loop) em.until = L; if (sync && sync.em && sync.em.id === id) em.t = sync.em.t;
    act.push({ b: b, end: G.now + L, at: at, em: em }); b.emT = G.now + Math.min(L, 8); if (b.ai) { b.ai.stay = Math.max(b.ai.stay || 0, G.now + Math.min(L, 6)); b.ai.going = false; }
    if (!G.solo && online()) out('bemote', { b: G.bots.indexOf(b), i: id }); return true;
  }
  const act = [];
  /* 누가 몸짓을 하면 곁의 분대원 봇이 조금 뒤에 답한다 */
  function react(id, who) {
    if (!host() || (G.state !== 'play' && G.state !== 'room')) return; let n = 0;
    for (const b of G.bots) {
      if (n > 1 || b.team !== P.team || !(G.sq && G.sq.on) || !(calm(b, true) || deckMate(b)) || Math.hypot(b.x - px(who), b.z - pz(who)) > 15) continue;
      const dance = E[id].loop && id !== 'sit', L = REPLY[id]; if (!dance && !L) continue; Q.push({ b: b, id: dance ? id : L[(R() * L.length) | 0], t: G.now + 0.55 + R() * 0.5 + n * 0.45, at: who, sync: dance ? (who === P ? G.meAv : who.av) : null }); n++;
    }
  }
  let hello = 0, idleT = 6; G.on('match', () => { Q.length = act.length = 0; hello = 0; idleT = 8; won = null; for (const b of G.bots) if (b.av) b.av.em = null; }); G.on('landed', () => { hello = G.now + 2.5; });
  G.on('title', () => { Q.length = act.length = 0; won = null; for (const p of G.others || []) if (p.av) p.av.em = null; });

  /* ───── 핑과 짧은 말에 딸린 손짓 ───── 총을 든 채 왼손으로만: 가리킨 곳을 가리키고, 부르고, 멈추라 하고, 봇은 알았다고 엄지를 세운다 */
  const WITH = { follow: 'come', hold: 'stop', thanks: 'salute', help: 'wave', ammo: 'wave', med: 'wave' };
  G.on('init', () => {
    const H = G.net && G.net.handlers, f = H && H.ping; if (f) H.ping = function (d, p) { f.apply(this, arguments); if (!p || !p.av || !d || !Array.isArray(d.p) || !G.PING || !own(G.PING, d.k) || !G.gesture) return; const k = WITH[d.k]; if (k) G.gesture(p, k); else if (d.p.length > 2 && d.p.every(isFinite)) G.gesture(p, 'point', { x: d.p[0], y: d.p[1], z: d.p[2] }); };
  });
  function nods() {                                          // 봇이 대답하면(say가 바뀌면) 손짓을 곁들인다. 방장이 아닌 쪽에서도 받은 말로 똑같이 움직인다
    if (!G.gesture || !G.sq || !G.sq.on) return; const L = G.sq.pings, q = L && L[L.length - 1];
    for (const b of G.bots) { if (b.team !== P.team || b.say === b.gsay) continue; b.gsay = b.say; if (!b.say || !b.av || !b.alive || b.down || !(G.now - b.sayT < 1)) continue; const at = q && G.now - q.t < 4 && !WITH[q.kind] ? q : null; G.gesture(b, q && q.kind === 'thanks' ? 'salute' : at && R() < 0.4 ? 'point' : 'ok', at); }
  }

  /* ───── 이긴 뒤 ───── */
  let won = null, wonT = 0; const AVW = new THREE.Vector3();
  function party(dt) {
    const R0 = G.result, D = G.decided; if (G.state !== 'over' || !((R0 && R0.win && !R0.pending) || D)) return;
    if (!won) { won = new Set(); wonT = 0; joy = []; } wonT += dt; next();
    const go = (key, who, id, at, o) => { if (won.has(key) || wonT < at) return; won.add(key); G.emoteStart(who, id, Object.assign({ stay: true }, o)); joy.push({ who: who, id: id, o: o, n: 0, k: joy.length }); };
    const fin = !!(G.finale && G.finale.owns());      // 우승 장면(finale.js)이 우리 편의 몸짓을 맡는다
    if (R0 && R0.win && G.meAv && !fin) { go('me', G.meAv, CO.win() || 'jump', 0.7); if (G.inVR) mirror(dt); }
    let i = 0; for (const b of G.bots) if (b.alive && b.av && (D || b.team === P.team) && !(fin && b.team === P.team)) { const c = CO.of(b); go(b, b, (c && c.wn) || GLAD[i % 4], 0.9 + 0.35 * i++); if (won.has(b) && b.av.em) b.av.em.stay = true; }
    for (const p of G.others || []) if (p.alive && !p.room && p.av && !(fin && p.team === P.team)) { const c = CO.of(p); go(p, p, (c && c.wn) || 'jump', 1.1, { net: true }); }
  }
  /* 한 가지만 되풀이하지 않는다: 고른 몸짓 사이사이에 손을 흔들고, 손뼉을 치고, 웃고, 엄지를 세운다(춤은 이어서 춘다) */
  const GLAD = ['jump', 'clap', 'laugh', 'hi'], MORE = ['hi', 'clap', 'laugh', 'ok', 'jump', 'salute', 'stretch']; let joy = [];
  function next() { for (const j of joy) { const av = j.who === G.meAv ? G.meAv : j.who.av, e = av && av.em, D = e && E[e.id]; if (!e || !e.stay || e.out || D.loop || e.t < D.d - 0.06) continue; j.n++; G.emoteStart(j.who, j.n % 2 ? MORE[(j.k * 2 + (j.n >> 1)) % MORE.length] : j.id, Object.assign({ stay: true }, j.o)); if (av.em) av.em.stay = true; } }
  /* 헤드셋: 이긴 내 모습이 비스듬한 앞에 서서 고른 몸짓을 한다(PC에는 우승 장면이 따로 있다) */
  const VS = { speed: 0, crouch: false, air: false, aim: false, pitch: 0, low: -1, cheer: true, smile: true };
  function mirror(dt) {
    const av = G.meAv; if (!won.pos) { const f = Math.atan2(P.fx, P.fz) - 0.62, x = P.hx + Math.sin(f) * 2.6, z = P.hz + Math.cos(f) * 2.6; won.pos = [x, G.floorAt ? G.floorAt(x, z, P.y + 0.8) : G.heightAt(x, z), z]; }
    av.root.visible = true; av.root.position.set(won.pos[0], won.pos[1], won.pos[2]); av.root.rotation.set(0, Math.atan2(P.hx - won.pos[0], P.hz - won.pos[2]), 0); if (G.lodAvatar) G.lodAvatar(av, false); VS.weapon = P.weapons[P.cur]; if (G.poseAvatar) G.poseAvatar(av, VS, dt);
  }

  G.on('tick', (dt, now, state) => {
    party(dt);
    for (const p of G.others || []) { const e = p.av && p.av.em; if (e && !e.out && p.emY !== undefined && p.g) p.g.rotation.y = p.emY; }      // 몸짓하는 사람이 카메라를 돌려도 몸은 그대로 서 있다
    if ((cosT -= dt) <= 0) {                                 // 새로 온 사람이 있거나 내 꾸밈이 바뀌었으면 알린다
      cosT = 1; if (online()) { for (const p of G.others) if (!seen.has(p)) { seen.add(p); need = true; } if (need) { need = false; out('cos', CO.pack()); } }
    }
    if (state !== 'play' && state !== 'room') return;
    for (let i = Q.length - 1; i >= 0; i--) { const q = Q[i]; if (now < q.t) continue; Q.splice(i, 1); if (calm(q.b, true) || deckMate(q.b)) start(q.b, q.id, q.at, q.sync); }
    for (let i = act.length - 1; i >= 0; i--) {
      const a = act[i], b = a.b, e = b.av && b.av.em;
      if (!e || e !== a.em || e.out || now > a.end || !b.alive || b.sees) { if (e && e === a.em) e.out = true; act.splice(i, 1); continue; }
      if (a.at) { const y = Math.atan2(px(a.at) - b.x, pz(a.at) - b.z); b.yaw += G.angDiff(b.yaw, y) * (1 - Math.exp(-6 * dt)); if (b.g) b.g.rotation.y = b.yaw; }
      if (a.last === e.t && b.g && b.g.visible && G.poseAvatar) G.poseAvatar(b.av, b, dt); a.last = e.t;      // 갑판에 선 분대원처럼 매 프레임 자세를 잡지 않는 봇은 여기서 움직인다
    }
    nods(); if (!host()) return;
    if (hello && now > hello && G.sq && G.sq.on) {           // 내려앉고 나서: 곁에 온 분대원 하나가 손을 흔든다
      if (now > hello + 40) hello = 0;
      else if (P.speed < 3) for (const b of G.bots) if (b.team === P.team && calm(b) && Math.hypot(b.x - P.hx, b.z - P.hz) < 9 && R() < 0.02) { start(b, R() < 0.75 ? 'hi' : 'stretch', P); hello = 0; break; }
    }
    if ((idleT -= dt) > 0 || !G.solo) return; idleT = 5 + R() * 6;      // 멀찍이 숨어 기다리는 봇이 가끔 몸을 푼다: 지켜보면 사람 같다
    for (const b of G.bots) {
      if (b.team === P.team && G.sq && G.sq.on) continue; if (!calm(b) || !b.ai || b.ai.st !== 'hold' || b.crouch || b.prone || !b.g.visible) continue; const d = Math.hypot(b.x - P.hx, b.z - P.hz); if (d < 14 || d > 70 || R() > 0.3) continue;
      start(b, ['stretch', 'far', 'warm', 'think', 'dust', 'lace'][(R() * 6) | 0], null); break;
    }
  });
})();
