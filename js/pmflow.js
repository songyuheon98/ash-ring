/* 잿빛 고리 · pmflow — 맨 끝의 켜(G.PM.flow): 켜마다 따로 정한 자세를 한 몸의 움직임으로 잇는다.
   살아 있는 몸은 힘으로 움직이므로 어느 마디도 한순간에 빠르기가 바뀌지 않는다. 마디마다 '지난 프레임까지의 빠르기로 갔을 자리'를 셈해, 새 자리가 거기서 정해진 만큼(가속도의 한계)보다 멀면 한계까지만 가고 남은 차이를 0.1~0.15초에 걸쳐 풀어 준다.
   평소의 걸음·겨눔은 한계 안이라 하나도 바뀌지 않는다. 상태가 갑자기 바뀌거나 한 켜가 튄 때만 듣는다.
   몸통(골반·가슴·머리)은 뿌리 틀, 총과 손·팔꿈치는 가슴 틀, 발은 월드에서 잰다(디딘 발은 월드에서 멈춰 있으므로 건드리지 않는다). 몸통이 바뀌면 팔과 총은 가슴을 따라가고 발은 디딘 자리를 지킨다 */
(function () {
  'use strict';
  const G = window.G, PM = G.PM, RIG = G.RIG, V3 = THREE.Vector3, Q4 = THREE.Quaternion, V = () => new V3(), QI = new Q4();
  const _a = V(), _b = V(), _s = V(), _e = V(), _r = V(), _w = V(), q0 = new Q4(), q1 = new Q4(), qi = new Q4(), qd = new Q4(), che0 = V(), PL = [V(), V()], S0 = [V(), V()];

  /* 자리 하나: p 지난 자리, v 빠르기(m/s), o 아직 풀지 않은 차이 */
  const chP = () => ({ p: V(), v: V(), o: V(), on: false, off: false }), chQ = () => ({ p: new Q4(), v: V(), o: new Q4(), on: false, off: false });
  /* x(새 자리)를 받아 그 자리에서 고친다. lim: 1/60초 동안 빠르기가 바뀌어도 되는 거리(m) → 고쳤으면 true. 처음 두 번은 재기만 한다 */
  function stepP(c, x, lim, kd, dt, fl, big) {      // big보다 멀면 옮겨 놓은 것이다: 잇지 않고 새로 시작한다
    if (c.off) { c.o.multiplyScalar(Math.exp(-kd * dt)); if (c.o.lengthSq() < 1e-7) { c.o.set(0, 0, 0); c.off = false; } else x.add(c.o); }
    let ch = c.off;
    if (c.on) {
      _e.copy(c.p).addScaledVector(c.v, dt); _r.subVectors(x, _e); const d2 = _r.lengthSq();
      if (d2 > lim * lim) { const d = Math.sqrt(d2); if (d > (big || 0.45)) { if (c.off) x.sub(c.o); c.o.set(0, 0, 0); c.off = false; c.v.set(0, 0, 0); c.p.copy(x); return false; } _r.multiplyScalar(1 - lim / d); x.sub(_r); c.o.sub(_r); if (fl !== undefined && x.y < fl) { c.o.y += fl - x.y; x.y = fl; } c.off = ch = true; }
      c.v.subVectors(x, c.p).multiplyScalar(1 / dt);
    } else { c.on = true; c.v.set(0, 0, 0); }
    c.p.copy(x); return ch;
  }
  const rotv = (q, out) => { const s = q.w < 0 ? -2 : 2; return out.set(q.x * s, q.y * s, q.z * s); };      // 작은 돌림 → 돌림 벡터(라디안에 가깝다)
  const vrot = (v, k, out) => { const x = v.x * k * 0.5, y = v.y * k * 0.5, z = v.z * k * 0.5, l = x * x + y * y + z * z, n = 1 / Math.sqrt(1 + l); return out.set(x * n, y * n, z * n, n); };
  function stepQ(c, x, lim, kd, dt) {
    if (c.off) { c.o.slerp(QI, 1 - Math.exp(-kd * dt)); if (1 - Math.abs(c.o.w) < 1e-7) { c.o.identity(); c.off = false; } else x.premultiply(c.o); }
    let ch = c.off;
    if (c.on) {
      vrot(c.v, dt, q0).multiply(c.p); qd.copy(q0).invert().premultiply(x); if (qd.w < 0) qd.set(-qd.x, -qd.y, -qd.z, -qd.w); const l = Math.hypot(qd.x, qd.y, qd.z), a = 2 * Math.atan2(l, qd.w);
      if (a > lim) { qd.copy(QI).slerp(q1.copy(q0).invert().premultiply(x), lim / a); q1.copy(x).invert(); x.copy(q0).premultiply(qd); c.o.premultiply(q1.premultiply(x)); c.off = ch = true; }
      q0.copy(c.p).invert().premultiply(x); rotv(q0, c.v).multiplyScalar(1 / dt);
    } else { c.on = true; c.v.set(0, 0, 0); }
    c.p.copy(x); return ch;
  }
  const clr = (c) => { c.on = c.off = false; if (c.o.isQuaternion) c.o.identity(); else c.o.set(0, 0, 0); };

  function flow(p, m, s, dt) {
    let F = m.fl; if (!F) { F = m.fl = { pel: chP(), pq: chQ(), cq: chQ(), hq: chQ(), gp: chP(), gq: chQ(), W: [chP(), chP()], hd: [chQ(), chQ()], E: [chP(), chP()], S: [chP(), chP()], A: [chP(), chP()], f: [chQ(), chQ()], K: [chP(), chP()], lf: [0, 0] }; F.all = [F.pel, F.pq, F.cq, F.hq, F.gp, F.gq, F.W[0], F.W[1], F.hd[0], F.hd[1], F.E[0], F.E[1], F.S[0], F.S[1], F.A[0], F.A[1], F.f[0], F.f[1], F.K[0], F.K[1]]; }
    if (m.jump || dt > 0.07 || p.want > 70) { for (const c of F.all) clr(c); return; }      // 자리를 옮겨 놓았거나, 멀거나, 아주 드물게 불린다
    const T = p.T, sex = p.sex, g = m.gun, u = dt * 60, k = u * u, on = g.on !== false && !!g.on; let tr = false;
    if (g.on !== F.gun) { clr(F.gp); clr(F.gq); F.gun = g.on; }
    /* ── 몸통 ── */
    che0.copy(T.che); q1.copy(T.cq); const cqx = qi.copy(T.cq); for (let i = 0; i < 2; i++) PL[i].set(0, 0, 1).applyQuaternion(T.tq[i]);
    /* 뿌리는 층계에서 한 단씩 튀고 방향도 한순간에 바뀐다. 걸음 켜가 월드에서 고르게 한 것을 되돌리지 않도록, 골반의 높이와 몸통의 방향은 월드에서 이어 준다 */
    F.pel.p.y -= m.dy / (m.sc || 1); if (m.dyaw > 1e-5 || m.dyaw < -1e-5) { qd.set(0, Math.sin(-m.dyaw / 2), 0, Math.cos(m.dyaw / 2)); F.pq.p.premultiply(qd); F.cq.p.premultiply(qd); F.hq.p.premultiply(qd); }
    /* 서서 걷거나 뛰는 동안에는 남은 높이 차이를 두 배 빨리 푼다: 뛰어서 층계를 오를 때 몸이 디딤판에 잠겨 따라오지 않게 */
    F.gt = m.st === 'ground' && !(m.act > 0.01) && !m.drop ? (F.gt || 0) + dt : 0; if (F.gt > 0.4 && F.pel.off) F.pel.o.y *= Math.exp(-10 * dt);
    if (stepP(F.pel, T.pel, 0.022 * k, 11, dt)) tr = true; if (stepQ(F.pq, T.pq, 0.05 * k, 10, dt)) tr = true; if (stepQ(F.cq, T.cq, 0.05 * k, 10, dt)) tr = true; const hh = stepQ(F.hq, T.hq, 0.06 * k, 9, dt);
    let legs = false;
    if (tr || hh) {
      if (!tr) { S0[0].copy(T.S[0]); S0[1].copy(T.S[1]); } RIG.trunk(T, sex); if (!tr) { T.S[0].copy(S0[0]); T.S[1].copy(S0[1]); }      // 머리만 고쳤으면 으쓱한 어깨는 그대로
      if (tr) {                                                 // 팔과 총은 가슴에 붙어 간다
        legs = true; const J = RIG.BUILD[sex ? 1 : 0]; qd.copy(cqx).invert().premultiply(T.cq); const mv = (v) => v.sub(che0).applyQuaternion(qd).add(T.che);
        for (let i = 0; i < 2; i++) { mv(T.E[i]); mv(T.W[i]); T.uq[i].premultiply(qd); T.fq[i].premultiply(qd); T.hdq[i].premultiply(qd); T.S[i].set(0, J.AL1, 0).applyQuaternion(T.uq[i]).add(T.E[i]); }
        if (on) { mv(g.p); g.q.premultiply(qd); }
      }
    }
    /* ── 총과 두 손 ── 가슴 틀에서 */
    const cq = T.cq, ci = q3.copy(cq).invert(), inC = (v) => v.sub(T.che).applyQuaternion(ci), outC = (v) => v.applyQuaternion(cq).add(T.che);
    if (on) { _a.copy(g.p); inC(_a); q4.copy(ci).multiply(g.q); const a = stepP(F.gp, _a, 0.03 * k, 13, dt, undefined, 0.6), b = stepQ(F.gq, q4, 0.13 * k, 13, dt); if (a || b) { g.p.copy(outC(_a)); g.q.copy(cq).multiply(q4); if (PM.regrip && m.gunAt === 0) PM.regrip(p, m); } }
    for (let i = 0; i < 2; i++) {
      _s.subVectors(T.W[i], T.S[i]); { const l = _s.length(); if (l < 0.13) { T.W[i].addScaledVector(_s, 0.13 / (l || 1) - 1); _b.subVectors(T.E[i], T.S[i]); RIG.arm(T, i, _b, sex); } }      // 손목이 어깨 속으로 들어갈 수는 없다
      _a.copy(T.W[i]); inC(_a); const a = stepP(F.W[i], _a, 0.032 * k, 13, dt, undefined, 0.68); _w.copy(T.E[i]); inC(_w); const e = stepP(F.E[i], _w, 0.036 * k, 13, dt, undefined, 0.6); q4.copy(ci).multiply(T.hdq[i]); if (stepQ(F.hd[i], q4, 0.2 * k, 14, dt)) T.hdq[i].copy(cq).multiply(q4);
      _s.copy(T.S[i]); inC(_s); const h = stepP(F.S[i], _s, 0.014 * k, 12, dt); if (h) T.S[i].copy(outC(_s));      // 으쓱한 어깨
      if (a || e || h) { T.W[i].copy(outC(_a)); outC(_w); _b.subVectors(_w, T.S[i]); RIG.arm(T, i, _b, sex); _a.copy(T.E[i]); inC(_a); F.E[i].p.copy(_a); }
    }
    /* ── 두 발 ── 월드에서. 한계에 걸리지 않은 디딘 발은 그대로다 */
    const w = PM.toWorld, sc = m.sc || 1, ride = !!s.ride || m.st === 'seat';
    /* 땅을 디디지 않는 동작(뜀·추락·활강·미끄러지기·담 넘기·헤엄·구르기)에서는 발도 몸을 따라간다: 뿌리가 옮겨 간 만큼 기억을 옮기고 뿌리에 견준 빠르기로 잰다 */
    const fly = !GROUND[m.st]; if (fly !== F.fly) { const z = fly ? -1 / dt : 1 / dt; F.fly = fly; _b.set(m.dx * z, m.dy * z, m.dz * z); F.A[0].v.add(_b); F.A[1].v.add(_b); } if (fly) for (let i = 0; i < 2; i++) { const q = F.A[i].p; q.x += m.dx; q.y += m.dy; q.z += m.dz; }
    for (let i = 0; i < 2; i++) {
      let ch = legs; const f = m.g && m.g.f && m.g.f[i], pl = m.st === 'ground' && f && !f.sw && f.on !== false;
      if (ride) { clr(F.A[i]); clr(F.f[i]); } else {
        w(p, m, T.A[i], _a);
        /* 일어서거나 무릎을 꿇느라 발을 옮길 때는 땅에 끌지 않고 든다: 빠르게 옮길수록 높이(6 cm까지) */
        if (F.A[i].on && ((m.act > 0.03 && m.st === 'ground') || m.st === 'help')) { const vx = (_a.x - F.A[i].p.x) / dt, vz = (_a.z - F.A[i].p.z) / dt, hv = Math.sqrt(vx * vx + vz * vz); F.lf[i] += ((hv > 0.35 ? Math.min(0.06, (hv - 0.35) * 0.09) : 0) - F.lf[i]) * (1 - Math.exp(-16 * dt)); } else F.lf[i] *= Math.exp(-14 * dt);
        if (F.lf[i] > 0.0008) { _a.y += F.lf[i] * sc; PM.toRoot(p, m, _a, T.A[i]); ch = true; }
        if (stepP(F.A[i], _a, 0.05 * k * sc, pl ? 18 : 13, dt, _a.y, 0.6)) { PM.toRoot(p, m, _a, T.A[i]); ch = true; }
        if (stepQ(F.f[i], T.ftq[i], 0.22 * k, pl ? 22 : 13, dt)) ch = true;
      }
      if (ch) RIG.leg(T, i, PL[i], sex);
      _a.copy(T.K[i]).sub(T.pel); if (stepP(F.K[i], _a, 0.045 * k, 13, dt)) {
        _a.add(T.pel); _b.subVectors(_a, T.H[i]); _s.subVectors(T.A[i], T.H[i]).normalize(); _b.addScaledVector(_s, -_b.dot(_s)); _w.subVectors(T.K[i], T.H[i]); _w.addScaledVector(_s, -_w.dot(_s));      // 엉덩이와 발목을 잇는 줄에서 무릎이 나간 쪽
        if (_b.dot(_w) > 0.35 * _b.length() * _w.length()) { RIG.leg(T, i, _b, sex); F.K[i].p.copy(T.K[i]).sub(T.pel); } else clr(F.K[i]);      // 많이 굽힌 다리에서 무릎이 뒤집히지 않게
      }
    }
  }
  const GROUND = { ground: 1, prone: 1, down: 1, situp: 1, help: 1, cheer: 1, emote: 1 };
  const q3 = new Q4(), q4 = new Q4();
  PM.flow = flow; if (PM.ORDER.indexOf('flow') < 0) PM.ORDER.push('flow');
  /* 움직이는 바닥(비행선)이 사람을 옮긴 만큼 발의 기억도 옮긴다(pmavatar의 PM.carry가 부른다) */
  PM.flowCarry = (m, dx, dy, dz) => { const F = m && m.fl; if (F) for (let i = 0; i < 2; i++) { F.A[i].p.x += dx; F.A[i].p.y += dy; F.A[i].p.z += dz; } };
})();
