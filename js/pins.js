/* 잿빛 고리 · pins — 지도 핀과 위험 표시(분대에 나눈다), 핀까지 가는 길, 내 발자취, 내가 본 차 */
(function () {
  'use strict';
  const G = window.G;
  let P = null, N = null;
  /* G.pins: 한 사람에 하나, 많아야 넷. { x, z, who 이름(나는 '나'), t, n 분대 번호 1~4, mine, id 보낸 사람 } 번호 차례로 늘어선다
     G.dangers: 위험 표시. 한 사람에 둘까지, 2분 뒤 저절로 사라진다 */
  const pins = (G.pins = []), dang = (G.dangers = []), KEEP = 120, r1 = (v) => Math.round(v * 10) / 10;
  G.pinVer = 0;
  const live = () => G.state === 'play' || G.state === 'room';
  const net = () => N && N.inGame && N.inGame() && G.sq.on;

  /* 분대 번호: 분대의 사람들을 접속 번호 차례로 센다(모두의 화면에서 같다). 혼자면 1 */
  function no(id) {
    if (!net()) return 1;
    let n = 1;
    if (id !== N.id && N.id < id) n++;
    for (const o of G.others) if (o.team === P.team && o.id !== id && o.id < id) n++;
    return Math.min(4, n);
  }
  G.myPin = function () { for (let i = 0; i < pins.length; i++) if (pins[i].mine) return pins[i]; return null; };
  function drop(q) { const i = pins.indexOf(q); if (i >= 0) { pins.splice(i, 1); G.pinVer++; } }
  function add(x, z, who, id, mine) {
    for (let i = pins.length - 1; i >= 0; i--) if (pins[i].id === id) pins.splice(i, 1);
    pins.push({ x: x, z: z, who: who, t: G.now, n: no(id), mine: mine, id: id });
    pins.sort((a, b) => a.n - b.n);
    if (pins.length > 4) pins.length = 4;
    G.pinVer++;
  }
  const send = (o) => { if (net()) N.send(o); };
  const inside = (v) => G.clamp(v, -G.cfg.SIZE / 2, G.cfg.SIZE / 2);

  /* 내 핀을 꽂는다. 꽂혀 있는 자리(tol m 안)를 다시 고르면 뺀다. 돌려주는 값: 꽂았으면 true, 뺐으면 false */
  G.setPin = function (x, z, tol) {
    if (!live()) return false;
    const q = G.myPin();
    if (q && Math.hypot(q.x - x, q.z - z) < (tol || 26)) { drop(q); send({ t: 'pin' }); if (G.audio.tick) G.audio.tick(); return false; }
    if (q) drop(q);                                            // 다시 접속해 번호가 바뀌었어도 내 핀은 하나다
    add(inside(x), inside(z), '나', N ? N.id : 0, true);
    send({ t: 'pin', x: r1(inside(x)), z: r1(inside(z)) });
    if (G.audio.tick) G.audio.tick();
    return true;
  };
  G.clearPin = function () { const q = G.myPin(); if (!q) return false; drop(q); send({ t: 'pin' }); return true; };

  function danger(x, z, who, id, mine, tol) {                  // 같은 자리면 거둔다
    let mineN = 0, old = -1;
    for (let i = dang.length - 1; i >= 0; i--) {
      if (dang[i].id !== id) continue;
      if (Math.hypot(dang[i].x - x, dang[i].z - z) < tol) { dang.splice(i, 1); G.pinVer++; return false; }
      mineN++; old = i;
    }
    if (mineN >= 2) dang.splice(old, 1);
    dang.push({ x: x, z: z, who: who, t: G.now, id: id, mine: mine }); G.pinVer++;
    return true;
  }
  G.setDanger = function (x, z, tol) {
    if (!live()) return false;
    const on = danger(inside(x), inside(z), '나', N ? N.id : 0, true, tol || 20);
    send({ t: 'pin', k: 'd', x: r1(inside(x)), z: r1(inside(z)), q: r1(tol || 20) });
    if (G.audio.tick) G.audio.tick();
    return on;
  };
  function got(d, p) {
    if (!p || !N.inMatch || !G.sq.on || p.team !== P.team) return;
    const ok = typeof d.x === 'number' && typeof d.z === 'number' && d.x - d.x === 0 && d.z - d.z === 0;
    if (d.k === 'd') { if (ok) danger(inside(d.x), inside(d.z), p.name, p.id, false, G.clamp(+d.q || 20, 5, 400)); return; }
    if (ok) { add(inside(d.x), inside(d.z), p.name, p.id, false); if (G.audio.tick) G.audio.tick(); }
    else for (let i = pins.length - 1; i >= 0; i--) if (pins[i].id === p.id) drop(pins[i]);
  }

  /* ── 발자취 ── 5 m마다 한 점, 2,048점까지(약 10 km). NaN은 끊긴 자리 */
  const MAX = 2048, T = (G.mapTrail = { p: new Float32Array(MAX * 2), n: 0, at: 0, max: MAX });
  let tx = 0, tz = 0, has = false;
  function mark(x, z) { T.p[T.at * 2] = x; T.p[T.at * 2 + 1] = z; T.at = (T.at + 1) % MAX; if (T.n < MAX) T.n++; }
  function step() {
    const d = has ? Math.hypot(P.hx - tx, P.hz - tz) : 1e9;
    if (d < 5) return;
    if (has && d > 45) mark(NaN, NaN);
    tx = P.hx; tz = P.hz; has = true; mark(tx, tz);
  }

  /* ── 길 찾기 ── 걸어서는 G.navFar(절벽과 물을 돌아가는 큰 줄기), 차로는 큰길·오솔길 그물에서 가장 빠른 길 */
  const R = (G.mapRoute = { n: 0, i: 0, p: new Float32Array(1024), len: 0, car: false, t: 0 });
  let road = null, rT = 0, rx = 1e9, rz = 1e9, rg = null, rv = -1;
  function build() {
    const n = [], e = [];
    const link = (a, b, k) => { const d = Math.hypot(n[a].x - n[b].x, n[a].z - n[b].z) * k; e[a].push(b, d); e[b].push(a, d); };
    G.PATHS.forEach((p, id) => {
      let last = -1;
      const k = p.w > 2 ? 1 : 1.5;
      for (let i = 0; i < p.length; i++) {
        const m = i ? Math.max(1, Math.ceil(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 24)) : 1;
        for (let q = 1; q <= m; q++) {
          const f = i ? q / m : 1, a = p[Math.max(0, i - 1)], b = p[i];
          n.push({ x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, id: id, end: (i === 0 || (i === p.length - 1 && q === m)) }); e.push([]);
          if (last >= 0) link(last, n.length - 1, k);
          last = n.length - 1;
        }
      }
    });
    for (const b of G.BRIDGES || []) { n.push({ x: b.x0, z: b.z, id: -1, end: true }, { x: b.x1, z: b.z, id: -2, end: true }); e.push([], []); link(n.length - 2, n.length - 1, 1); }
    for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) if (n[i].id !== n[j].id) { const d = Math.hypot(n[i].x - n[j].x, n[i].z - n[j].z); if (d < 13 || (n[i].end && n[j].end && d < 45)) link(i, j, 1.2); }
    road = { n: n, e: e, g: new Float32Array(n.length), from: new Int32Array(n.length), done: new Uint8Array(n.length) };
  }
  function byRoad(x, z, gx, gz) {
    if (!road) build();
    const n = road.n, g = road.g, from = road.from, done = road.done, OFF = 2.4;
    let best = Math.hypot(gx - x, gz - z) * OFF, end = -1;
    for (let i = 0; i < n.length; i++) { const d = Math.hypot(n[i].x - x, n[i].z - z); g[i] = d < 320 ? d * OFF : 1e9; from[i] = -1; done[i] = 0; }
    for (;;) {
      let c = -1, m = best;
      for (let i = 0; i < n.length; i++) if (!done[i] && g[i] < m) { m = g[i]; c = i; }
      if (c < 0) break;
      done[c] = 1;
      const t = m + Math.hypot(n[c].x - gx, n[c].z - gz) * OFF;
      if (t < best) { best = t; end = c; }
      const e = road.e[c];
      for (let q = 0; q < e.length; q += 2) if (m + e[q + 1] < g[e[q]]) { g[e[q]] = m + e[q + 1]; from[e[q]] = c; }
    }
    if (end < 0) return null;
    const out = [];
    for (let c = end; c >= 0; c = from[c]) out.push(n[c]);
    return out.reverse();
  }
  function plan(q) {
    const car = !!P.vehicle && P.vehicle.kind !== 'boat', L = car ? byRoad(P.hx, P.hz, q.x, q.z) : G.navFar && !P.air ? G.navFar(P.hx, P.hz, q.x, q.z) : null;
    R.n = 0; R.i = 0; R.car = car;
    if (L) for (let i = 0; i < L.length && R.n < 510; i++) { R.p[R.n * 2] = L[i].x; R.p[R.n * 2 + 1] = L[i].z; R.n++; }
    R.p[R.n * 2] = q.x; R.p[R.n * 2 + 1] = q.z; R.n++;
    rg = q; rx = P.hx; rz = P.hz; rv = P.vehicle ? 1 : 0;
  }
  function follow(q) {
    if (rg !== q || rv !== (P.vehicle ? 1 : 0)) plan(q);
    else {
      let bd = 1e9, bi = R.i;                                  // 지나온 점은 지운다: 앞쪽 몇 점 가운데 가장 가까운 것 다음부터
      for (let i = R.i; i < Math.min(R.n - 1, R.i + 8); i++) { const d = Math.hypot(R.p[i * 2] - P.hx, R.p[i * 2 + 1] - P.hz); if (d < bd) { bd = d; bi = i; } }
      if (bd < 14) R.i = bi + 1;
      else if (R.i > 0 || R.n > 1) {                           // 길에서 벗어나 60 m 넘게 움직였으면 다시 찾는다
        const a = Math.max(0, R.i - 1) * 2, b = R.i * 2, ax = R.i ? R.p[a] : rx, az = R.i ? R.p[a + 1] : rz, vx = R.p[b] - ax, vz = R.p[b + 1] - az, l = vx * vx + vz * vz || 1, t = G.clamp(((P.hx - ax) * vx + (P.hz - az) * vz) / l, 0, 1);
        if (Math.hypot(ax + vx * t - P.hx, az + vz * t - P.hz) > 30 && Math.hypot(P.hx - rx, P.hz - rz) > 40) plan(q);
      }
    }
    let l = 0, x = P.hx, z = P.hz;
    for (let i = R.i; i < R.n; i++) { l += Math.hypot(R.p[i * 2] - x, R.p[i * 2 + 1] - z); x = R.p[i * 2]; z = R.p[i * 2 + 1]; }
    R.len = l; R.t = R.car ? l / 15 : G.runTime ? G.runTime(l) : l / 6;
  }

  /* ── 내가 본 차 ── 눈에 들어온 차만 지도에 남는다(마지막으로 본 자리). 분대원 곁의 차는 분대원이 알려 준 것으로 친다 */
  let vi = 0;
  function spot(v) {
    if (v.dead) { v.mapT = undefined; return; }
    const y = v.y === undefined ? 0 : v.y, dx = v.x - P.hx, dz = v.z - P.hz, d = Math.hypot(dx, dz), far = Math.min(340, G.scene.fog ? G.scene.fog.far * 0.7 : 340);
    let see = v === P.vehicle || d < 12;
    if (!see && d < far && (dx * P.fx + dz * P.fz) / (d || 1) > 0.45) { const dy = y + 1.1 - P.hy, l = Math.hypot(d, dy); see = G.rayWorld(P.hx, P.hy, P.hz, dx / l, dy / l, dz / l, l) > l - 4; }
    if (!see && G.sq.on) for (let i = 0; i < G.bots.length && !see; i++) { const b = G.bots[i]; see = b.team === P.team && b.alive && !b.hide && Math.hypot(b.x - v.x, b.z - v.z) < 40; }
    if (!see) return;
    v.mapX = v.x; v.mapZ = v.z; v.mapA = v.yaw || 0; v.mapT = G.now; v.mapFoe = !!v.driver && v.driver !== P && !G.mate(v.driver, P);
  }

  let t5 = 0, t1 = 0;
  G.on('tick', (dt, now, st) => {
    if (!P) P = G.player;
    if (st !== 'play' && st !== 'room') { if (R.n) R.n = 0; return; }
    if (st === 'play') {
      if (P.alive && !P.ride) step();
      if (G.vehicles.length) { t5 += dt; if (t5 > 0.05) { t5 = 0; vi = (vi + 1) % G.vehicles.length; spot(G.vehicles[vi]); } }
    }
    if ((t1 += dt) < 0.4) return;
    t1 = 0;
    for (let i = dang.length - 1; i >= 0; i--) if (now - dang[i].t > KEEP) { dang.splice(i, 1); G.pinVer++; }
    for (let i = pins.length - 1; i >= 0; i--) if (!pins[i].mine && (!net() || !N.peers[pins[i].id] || N.peers[pins[i].id].team !== P.team)) drop(pins[i]);      // 나간 사람의 핀은 거둔다
    const q = G.myPin();
    if (!q || st !== 'play' || !P.alive) { R.n = 0; rg = null; return; }
    if (!P.air && !P.vehicle && !P.ride && Math.hypot(q.x - P.hx, q.z - P.hz) < 7) { G.clearPin(); G.emit('pinhit', q); return; }      // 닿았으면 거둔다
    follow(q);
  });
  function reset() {
    P = G.player; pins.length = 0; dang.length = 0; G.pinVer++; T.n = T.at = 0; has = false; R.n = 0; rg = null;
    for (const v of G.vehicles || []) v.mapT = undefined;
  }
  G.on('match', () => { reset(); if (!road) build(); });        // 길 그물은 판 준비 때 엮어 두어 핀을 꽂는 순간 끊기지 않게 한다
  G.on('title', reset);
  G.on('init', () => { P = G.player; N = G.net; if (N && N.handlers) N.handlers.pin = got; });
})();
