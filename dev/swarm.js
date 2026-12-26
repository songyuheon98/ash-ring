// 부하 시험: 가짜 접속자 여러 명을 중계 서버에 붙여 갑판에 모이고, 판이 시작되면 뛰고 쏘고 맞고 줍고 끊겼다가 돌아온다.
//   node dev/swarm.js [사람 수=20] [초=120] [주소=ws://127.0.0.1:8777/ws] [host] [spread|near] [drop] [room=코드] [seed=수]
//   host   진짜 게임이 없어도 되게, 첫 사람이 방장이 되어 봇(48명에서 사람을 뺀 만큼)과 폭풍을 굴린다
//   spread 섬 전체로 흩어진다(기본: 진짜 플레이어 둘레. host면 섬 전체에 무리 지어) / near 모두 200 m 안에 모인다
//   god    쓰러지지 않는다(긴 시간 내내 모두가 뛰는 양을 잴 때)
//   drop   8초마다 한 사람의 접속을 끊었다가 1~4초 뒤에 같은 열쇠로 돌아온다
// 10초마다, 그리고 끝날 때 한 사람이 1초에 받는 양(KB)의 평균·최대와 종류별 몫, 어긋난 줄, 명중과 답의 수를 찍는다. Node 22 이상(내장 WebSocket)에서 돈다.
const C = require('../js/netcode.js'), F = C.F;
const A = process.argv.slice(2), COUNT = +A[0] || 20, SECS = +A[1] || 120, URL = A[2] && A[2].startsWith('ws') ? A[2] : 'ws://127.0.0.1:8777/ws', has = (k) => A.includes(k), val = (k) => (A.find((a) => a.startsWith(k + '=')) || '').slice(k.length + 1);
const HOST = has('host'), SPREAD = has('spread') || (HOST && !has('near')), DROP = has('drop'), ROOM = val('room'), VER = 3, TOTAL = 48, R = 900;
const NAMES = ['가람', '나래', '다온', '라온', '마루', '바다', '새벽', '아라', '자람', '차오', '카이', '타래', '파랑', '하늘', '고요', '노을', '도담', '미르', '보람', '소리', '우주', '은결', '이든', '한결'];
const st = { sent: 0, up: 0, got: 0, down: 0, starts: 0, hits: 0, hres: 0, wrong: 0, deaths: 0, closed: 0, resumed: 0, rows: 0, stale: 0, hosts: 0, away: 0, late: 0, shots: 0, by: {} };
const r2 = (v) => Math.round(v * 100) / 100, rnd = (a, b) => a + Math.random() * (b - a), now = () => performance.now() / 1000, T0 = now();
const FAKE = new Set(), all = [];
let real = null, live = false, lagSum = 0, lagN = 0, lagMax = 0;
const sentAt = new Map();                                      // 상태가 한 바퀴 도는 시간: 보낸 사람의 시각 → 받은 때

function peer(i) {
  const me = { i: i, id: 0, ws: null, key: ('swarm' + i + Math.random().toString(36).slice(2) + 'abcdefghijkl').slice(0, 20), room: true, alive: false, hp: 100, x: rnd(-5, 5), y: 75, z: rnd(-6, 9), yaw: 0, tx: 0, tz: 0, t: 0, sp: 0, E: C.encoder(), mem: new Map(), host: 0, isHost: false, in: 0, sec: [], n: 0, eq: '', w: 'rifle', cx: 0, cz: 0, back: 0, last: 0, ready: false };
  const pack3 = (a) => C.e3(C.qp(a[0])) + C.e3(C.qh(a[1])) + C.e3(C.qp(a[2]));
  me.send = (o) => { if (me.ws && me.ws.readyState === 1) { const s = JSON.stringify(o); me.ws.send(s); st.sent++; st.up += s.length; } };
  me.open = () => {
    const ws = (me.ws = new WebSocket(URL));
    ws.onmessage = (ev) => {
      if (me.ws !== ws) return;
      const s = ev.data; let d;
      st.got++; st.down += s.length; me.in += s.length;
      try { d = JSON.parse(s); } catch (e) { return; }
      const by = st.by[d.t] || (st.by[d.t] = [0, 0]); by[0]++; by[1] += s.length;
      on(d);
    };
    ws.onclose = () => { st.closed++; if (me.ws === ws && me.again) setTimeout(me.open, me.again); };
    ws.onerror = () => {};
  };
  function rows(s, bots) {
    for (let k = 0; k < s.length;) {
      const id = bots ? 'b' + C.d1(s, k) : C.d2(s, k), at = bots ? k + 1 : k + 4, o = me.o || (me.o = {});
      let mem = me.mem.get(id); if (!mem) me.mem.set(id, (mem = C.memory()));
      const j = C.read(mem, s, at, o);
      if (j < 0) { st.wrong++; return; }
      st.rows++; if (!o.ok) st.stale++;
      if (!bots) {
        const q = sentAt.get(id * 4096 + C.d2(s, k + 2)); if (q !== undefined) { const l = now() - q; if (l < 5) { lagSum += l; lagN++; if (l > lagMax) lagMax = l; } }
        if (!FAKE.has(id) && o.ok && !(o.f & F.deck) && o.f & F.alive) real = { x: o.x, y: o.y, z: o.z };
      }
      k = j;
    }
  }
  function on(d) {
    if (d.t === 'rv') me.send({ t: 'hi', v: VER, key: me.key, room: ROOM });
    else if (d.t === 'welcome') {
      if (me.id && d.re) st.resumed++;
      me.id = d.id; me.host = d.host; me.isHost = d.host === d.id; FAKE.add(d.id); me.mem.clear(); me.E.has = false;
      me.send({ t: 'name', name: NAMES[i % NAMES.length] + (i >= NAMES.length ? i : ''), look: [i % 10, i % 6, i % 5, i % 4, i % 4], lv: 1 + (i % 30) }); me.eq = '';
    } else if (d.t === 'S') { if (d.a) rows(d.a, false); if (d.b) rows(d.b, true); }
    else if (d.t === 'host') { st.hosts++; me.host = d.id; me.isHost = d.id === me.id; if (me.isHost && me.claim) { me.claim = false; begin(me); } else if (me.isHost && live && HOST) take(me); }
    else if (d.t === 'away') st.away++;
    else if (d.t === 'nohost') { if (me.alive && live && i % 7 === 0) setTimeout(() => me.host === d.id && me.send({ t: 'claim' }), i * 10); }
    else if (d.t === 'start' && !d.late && me.room) enter();
    else if (d.t === 'want' && me.isHost && live && bots) { me.send(world(d.id)); take(me); }       // 진짜 화면 하나가 뛰어들어 볼 수 있게(그리기 부담을 잴 때)
    else if (d.t === 'hit' && d.for === undefined) {
      st.hits++;
      let dealt = 0, k = 0;
      if (me.alive) { dealt = d.dmg; me.hp -= d.dmg; if (me.hp <= 0 && has('god')) me.hp = 100; if (me.hp <= 0) { k = 2; me.alive = false; st.deaths++; me.send({ t: 'dead', by: d.bn || NAMES[0], byId: d.bn ? 0 : d.id, w: d.w || '', as: [] }); me.back = 6; } }
      if (d.n !== undefined && !d.bn) me.send({ t: 'hres', to: d.id, n: d.n, dmg: Math.round(dealt * 10) / 10, z: d.z || 'body', br: '', k: k });
    } else if (d.t === 'bhit' && me.isHost) { me.send({ t: 'hres', to: d.id, n: d.n, dmg: d.dmg, z: d.z || 'body', br: '', k: 0 }); }
    else if (d.t === 'hres') st.hres++;
    else if (d.t === 'end') { live = false; me.alive = false; me.back = 2; }
  }
  function enter() {
    st.starts++; live = true;
    me.room = false; me.alive = true; me.hp = 100; me.drop = 6 + Math.random() * 4; me.E.has = false;
    const g = has('near') ? 0 : (i / 3) | 0, a = g * 2.399, r = has('near') ? 60 : Math.sqrt((g + 0.5) / Math.max(1, COUNT / 3)) * R;      // 세 명씩 무리 지어 섬에 흩어진다
    me.cx = Math.cos(a) * r; me.cz = Math.sin(a) * r;
    if (SPREAD || has('near')) { me.x = me.cx + rnd(-20, 20); me.z = me.cz + rnd(-20, 20); me.t = 0; }
  }
  me.enter = enter;
  me.tick = (dt) => {
    if (!me.ws || me.ws.readyState !== 1 || !me.id) return;
    me.n++;
    if (me.back > 0 && (me.back -= dt) <= 0) { if (live) { me.send({ t: 'vp', x: r2(me.x), z: r2(me.z) }); me.back = 1; } else { me.room = true; me.x = rnd(-5, 5); me.y = 75; me.z = rnd(-6, 9); } }
    if (me.n % 15 === i % 15) me.send({ t: 'rt', to: me.id, c: Math.round(now() * 1000) });
    if (!me.room && !me.alive) return;
    me.t -= dt;
    if (me.room) { if (me.t <= 0) { me.t = rnd(1, 4); me.tx = rnd(-6, 6); me.tz = rnd(-8, 10); } }
    else {
      const c = SPREAD || has('near') || !real ? { x: me.cx, y: real ? real.y : 8, z: me.cz } : real;
      if (me.t <= 0) { me.t = rnd(1.5, 6); me.stop = Math.random() < 0.3; me.tx = c.x + rnd(-45, 45); me.tz = c.z + rnd(-45, 45); me.aim = Math.random() < 0.3; }
      me.y = me.drop > 0 ? Math.max(c.y, me.y - 6.5 * dt) : c.y; if (me.drop > 0) me.drop -= dt;
      if (me.aim && me.n % 2 === 0) { const a = me.yaw; st.shots++; me.send({ t: 'shot', c: pack3([me.x, me.y + 1.4, me.z]) + pack3([me.x + Math.sin(a) * 40, me.y + 1.2, me.z + Math.cos(a) * 40]) + C.e2(C.stamp(now())) + C.e1(1) + C.e1(63) }); }
      if (Math.random() < 0.012) { const o = all[(Math.random() * all.length) | 0]; if (o !== me && o.alive && o.id) me.send({ t: 'hit', to: o.id, dmg: r2(rnd(6, 22)), z: 'body', w: 'rifle', d: 30, n: ++me.hn || (me.hn = 1) }); }
      if (Math.random() < 0.004) me.send({ t: 'drop', k: 'ammo', x: r2(me.x), z: r2(me.z), e: { i: (me.id + 1) * 1e6 + me.n, y: r2(me.y) } });
      if (Math.random() < 0.02) me.send({ t: 'pick', i: (Math.random() * 1200) | 0 });
      if (me.n % 45 === 0) me.send({ t: 'eq', w: 'rifle', vl: 1 + (me.n % 3), va: 40 + (me.n % 50), hl: 1, ha: 30, k: 0 });
    }
    const dx = me.tx - me.x, dz = me.tz - me.z, l = Math.hypot(dx, dz), sp = me.room ? 1.6 : me.stop ? 0 : 5;
    if (l > 0.3 && sp) { me.x += (dx / l) * sp * dt; me.z += (dz / l) * sp * dt; me.yaw = Math.atan2(dx, dz); } else if (me.aim) me.yaw += rnd(-0.1, 0.1);
    const t = now(), f = me.room ? F.deck | F.ready : F.alive | (me.drop > 0 ? F.air : 0) | (me.aim ? F.aim : 0), s = C.write(me.E, { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.aim ? 0.1 : 0, f: f, hp: me.hp, k: 0, v: -1 }, t, false);
    if (me.E.same && t - me.last < 0.45) return;
    me.last = t;
    const h = C.stamp(t); sentAt.set(me.id * 4096 + h, t);
    me.send({ t: 's', p: [Math.round(me.x), Math.round(me.y), Math.round(me.z)], f: f, q: C.e2(h) + s });
  };
  me.open();
  return me;
}

/* ---- 가짜 방장 ---- net2.js sendBots와 같은 규칙으로 봇을 보낸다 */
let bots = null, step = 0, zT = 0;
const world = (to) => Object.assign({ t: 'start', late: to ? 1 : 0, n: COUNT - 1, sky: 0, sq: 0, tm: {}, air: [], items: Array.from({ length: 900 }, (v, k) => ['ammo', r2(rnd(-900, 900)), r2(rnd(-900, 900)), 1, { i: k, y: 5.25 }]), bots: Array.from({ length: 47 }, (v, k) => ['봇' + k, 'smg', k < TOTAL - COUNT ? -1 : -2, 0, 0, 1]), pl: all.map((p) => [p.id, 1, -1, 0, 100]) }, to ? { to: to, mt: 60, z: [0, 0, 1250, 0, 0, 900, 0, 0, 90, 150, 1, 0, 0, 1250, 60] } : null);
function begin(h) {
  const nb = Math.max(0, TOTAL - COUNT);
  bots = []; for (let b = 0; b < nb; b++) { const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * (has('near') ? 200 : R); bots.push({ id: b, x: Math.cos(a) * r, y: 8, z: Math.sin(a) * r, yaw: 0, t: 0, tx: 0, tz: 0, E: C.encoder(), aim: 0 }); }
  h.send(world(0));
  h.enter(); live = true;
}
function take(h) { if (bots) for (const b of bots) b.E.has = false; }
function hostTick(h, dt) {
  if (!bots) return;
  step++;
  let a = '';
  const t = now();
  for (const b of bots) {
    b.t -= dt; if (b.t <= 0) { b.t = rnd(2, 8); b.stop = Math.random() < 0.35; b.tx = b.x + rnd(-40, 40); b.tz = b.z + rnd(-40, 40); b.aim = Math.random() < 0.25; }
    const dx = b.tx - b.x, dz = b.tz - b.z, l = Math.hypot(dx, dz); if (l > 0.5 && !b.stop) { b.x += (dx / l) * 4.4 * dt; b.z += (dz / l) * 4.4 * dt; b.yaw = Math.atan2(dx, dz); } else if (b.aim) b.yaw += rnd(-0.1, 0.1);
    if (b.aim && step % 3 === 0) { const w = b.yaw; h.send({ t: 'bshot', c: C.e1(b.id) + C.e3(C.qp(b.x + Math.sin(w) * 30)) + C.e3(C.qh(9)) + C.e3(C.qp(b.z + Math.cos(w) * 30)) + C.e2(C.stamp(t)) + C.e1(1) }); }
    let d2 = 1e12; for (const p of all) if (!p.room) { const q = (p.x - b.x) ** 2 + (p.z - b.z) ** 2; if (q < d2) d2 = q; }
    const every = d2 < 25600 ? 1 : d2 < 122500 ? 2 : d2 < 640000 ? 4 : 8, E = b.E, f = F.alive | (b.aim ? F.aim : 0);
    if (E.has && E.f === f && (step + b.id) % every && t - E.kt < C.KEYT) continue;
    const s = C.write(E, { x: b.x, y: b.y, z: b.z, yaw: b.yaw, pitch: 0, f: f, hp: 100, k: 0, v: -1 }, t, false);
    if (E.same) continue;
    a += C.e1(b.id) + s;
  }
  h.send({ t: 'B', h: C.e2(C.stamp(t)), a: a });
  if (t - zT > 2) { zT = t; h.send({ t: 'z', a: [0, 0, 900, 10, 10, 500, 0, 0, 60, 90, 0.4, 0, 0, 900, 12] }); }
}

for (let i = 0; i < COUNT; i++) setTimeout(() => all.push(peer(i)), i * 30);
setInterval(() => { for (const p of all) p.tick(1 / 15); }, 1000 / 15);
setInterval(() => { const h = all.find((p) => p.isHost && !p.room && p.ws.readyState === 1); if (HOST && live && h) hostTick(h, 0.1); }, 100);
if (HOST) setTimeout(() => { const l = all.slice().sort((a, b) => a.id - b.id)[0]; if (l.isHost) begin(l); else { l.claim = true; l.send({ t: 'claim' }); } }, COUNT * 30 + 2500);
if (DROP) setInterval(() => { const c = all.filter((p) => p.alive && p.ws.readyState === 1); if (!live || !c.length) return; const p = c[(Math.random() * c.length) | 0]; p.again = rnd(1000, 4000); p.ws.close(); }, 8000);
let lastIn = 0, mark = now();
setInterval(() => { for (const p of all) { p.sec.push(p.in); p.in = 0; } sentAt.size > 60000 && sentAt.clear(); }, 1000);
function line(end) {
  const dt = now() - mark; mark = now();
  const n = end ? SECS : 10, per = all.map((p) => { const s = p.sec.slice(-n); return s.reduce((a, b) => a + b, 0) / Math.max(1, s.length) / 1024; }), peak = Math.max.apply(null, all.map((p) => Math.max.apply(null, p.sec.slice(-n).concat(0)) / 1024));
  const by = Object.entries(st.by).sort((a, b) => b[1][1] - a[1][1]).slice(0, 7).map((e) => e[0] + ' ' + Math.round((e[1][1] / Math.max(1, st.down)) * 100) + '%').join(', ');
  console.log((end ? '끝 ' : '') + Math.round(now() - T0) + '초 · 받음 KB/s 평균 ' + (per.reduce((a, b) => a + b, 0) / Math.max(1, per.length)).toFixed(1) + ' 최대 ' + Math.max.apply(null, per).toFixed(1) + ' (1초 최고 ' + peak.toFixed(1) + ') · 보냄 ' + (st.up / 1024 / (now() - T0) / Math.max(1, all.length)).toFixed(1) + ' · ' + by);
  console.log('   ' + JSON.stringify(Object.assign({ alive: all.filter((p) => p.alive).length, lagMs: Math.round((lagSum / Math.max(1, lagN)) * 1000), lagMax: Math.round(lagMax * 1000) }, st, { by: undefined })));
  lagSum = lagN = lagMax = 0; lastIn = st.down;
}
setInterval(() => line(false), 10000);
setTimeout(() => { line(true); for (const p of all) { p.again = 0; try { p.ws.close(); } catch (e) { /* 이미 닫힘 */ } } setTimeout(() => process.exit(0), 300); }, SECS * 1000);
