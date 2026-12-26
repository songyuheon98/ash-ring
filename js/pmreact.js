/* 잿빛 고리 · pmreact — 맨 위의 켜(G.PM.react): 두 손과 총의 마지막 자리, 맞은 충격, 휘청임, 다쳐서 절뚝임.
   맞은 충격은 용수철이다: 어느 쪽에서 어디를 맞았는지에 따라 가슴·머리·골반·어깨·무릎이 저마다 밀렸다가 한 번 넘치고 돌아온다. 먼저 맞은 곳이, 조금 늦게 머리와 팔이 따라간다.
   s.flinchT가 커지는 순간 맞은 것으로 친다. 방향은 s.hitBy·alertBy(쏜 사람 {x, z}) 또는 s.hitDir(밀리는 쪽, 월드 각), 곳은 s.hitZ 'head'·'body'·'limb'(·'legR'·'legL'·'armR'·'armL'), 세기는 s.hitK(1)
   m.limp 0~1 다친 정도(체력 45 아래부터), m.limpS 0 오른다리·1 왼다리: 걸음 켜가 박자를 바꾸고 싶으면 쓴다 */
(function () {
  'use strict';
  const G = window.G, PM = G.PM, RIG = G.RIG, K = PM.kit, V3 = THREE.Vector3, Q4 = THREE.Quaternion, clamp = G.clamp, PI = Math.PI, V = (x, y, z) => new V3(x || 0, y || 0, z || 0), { eq, st01, smooth, lerp, shrug } = K, kOf = PM.kOf;
  const _a = V(), _b = V(), q0 = new Q4(), q1 = new Q4(), QI = new Q4(), che0 = V(), cq0 = new Q4(), PL = [V(), V()];

  /* 윗몸을 (골반 dp·dpq, 가슴 dcq, 머리 dhq)만큼 바꾼다: 팔과 총은 가슴에 붙어 따라가고, 다리는 디딘 발을 지킨 채 다시 푼다 */
  function shake(p, m, dp, dpq, dcq, dhq) {
    const T = p.T, sex = p.sex; che0.copy(T.che); cq0.copy(T.cq); const leg = dp || dpq; if (leg) for (let i = 0; i < 2; i++) PL[i].set(0, 0, 1).applyQuaternion(T.tq[i]);
    if (dp) T.pel.add(dp); if (dpq) T.pq.premultiply(dpq); if (dcq) { T.cq.premultiply(dcq); T.hq.premultiply(dcq); } if (dhq) T.hq.premultiply(dhq);
    RIG.trunk(T, sex); q1.copy(cq0).invert().premultiply(T.cq); const mv = (v) => v.sub(che0).applyQuaternion(q1).add(T.che), J = RIG.BUILD[sex ? 1 : 0];
    for (let i = 0; i < 2; i++) { mv(T.E[i]); mv(T.W[i]); T.uq[i].premultiply(q1); T.fq[i].premultiply(q1); T.hdq[i].premultiply(q1); T.S[i].set(0, J.AL1, 0).applyQuaternion(T.uq[i]).add(T.E[i]); if (leg) { _a.copy(T.A[i]); RIG.leg(T, i, PL[i], sex); } }
    if (m.gun.on && m.gunAt !== 2) { mv(m.gun.p); m.gun.q.premultiply(q1); }
  }

  /* 팔 켜가 아직 없을 때만 쓰는 간단한 총 들기(스튜디오에서 이 파일들만 볼 때) */
  function hold(p, m, s, dt) {
    const T = p.T, g = m.gun, aim = (m.x.ak = lerp(m.x.ak || 0, s.aim ? 1 : 0, kOf(10, dt))), pr = m.st === 'prone', w0 = 1 - m.busy[0], w1 = 1 - m.busy[1]; if (w0 < 0.01 && w1 < 0.01) return;
    if (pr) { q0.copy(QI).multiply(eq(q1, -(s.pitch || 0) - 0.02, 0, 0)); if (m.a.x.prone && m.a.x.prone.gq) q0.premultiply(m.a.x.prone.gq); _a.set(-0.1, 0.02, 0.35).applyQuaternion(q0); g.p.copy(T.S[0]).lerp(T.S[1], 0.3).add(_a); g.q.copy(q0); }
    else { q0.copy(T.cq).slerp(QI, 0.8 * aim); g.q.copy(q0).multiply(eq(q1, lerp(0.55, -(s.pitch || 0), aim), lerp(0.75, 0, aim), 0)); g.p.set(lerp(-0.12, -0.1, aim), lerp(-0.02, 0.2, aim), lerp(0.26, 0.42, aim)).applyQuaternion(T.cq).add(T.che); }
    m.grip[0] = 'grip'; m.grip[1] = 'support';
    for (let i = 0; i < 2; i++) { const w = i ? w1 : w0; if (w < 0.01) continue; _a.set(i ? 0.045 : -0.03, i ? -0.03 : -0.02, i ? 0.24 : -0.075).applyQuaternion(g.q).add(g.p); T.W[i].lerp(_a, w); _a.set(i ? -0.25 : 0.05, i ? 0.25 : 0, 1).applyQuaternion(g.q); _b.set(i ? 0.5 : -1, i ? -0.85 : 0.1, 0).applyQuaternion(g.q); RIG.handQ(q1, _a, _b); T.hdq[i].slerp(q1, w); _a.set(i ? 0.5 : -0.75, pr ? -1 : -0.9, i ? 0.1 : -0.2).normalize(); _b.set(0, 0, -1).applyQuaternion(T.uq[i]); _a.lerp(_b, 1 - w); shrug(T, i, T.W[i], p.sex); RIG.arm(T, i, _a, p.sex); }
  }

  function react(p, m, s, dt) {
    const R = m.x.R || (m.x.R = { f: 0, x: new Float32Array(9), v: new Float32Array(9), side: 0, dp: V(), a: new Q4(), b: new Q4(), c: new Q4(), gp: V(), gq: new Q4(), ga: 0, gt: 1, op: V(), oq: new Q4(), lw: 0, ls: 0 }), T = p.T, g = m.gun;
    if (!m.busy) { m.busy = [0, 0]; m.gunAt = 0; } if (!PM.arms) g.on = !!s.weapon;
    /* ── 두 손 ── 온몸 동작이 손을 쓰는 만큼 그 자리로 되돌린다 */
    if (PM.arms && (m.busy[0] > 0.01 || m.busy[1] > 0.01) && m.a.C) { const C = m.a.C; for (let i = 0; i < 2; i++) { const w = m.busy[i]; if (w < 0.01) continue; _b.set(0, 0, -1).applyQuaternion(T.uq[i]).lerp(_a.copy(C.L[2 + i]).normalize(), w); T.W[i].lerp(C.P[2 + i], w); T.hdq[i].slerp(C.Q[2 + i], w); shrug(T, i, T.W[i], p.sex); RIG.arm(T, i, _b, p.sex); } }
    if (!PM.arms && s.weapon) hold(p, m, s, dt);
    /* ── 총 ── 0 팔 켜가 놓은 자리, 1 오른손에, 2 등에. 바뀔 때 0.3초쯤에 걸쳐 옮긴다 */
    if (g.on) {
      if (m.gunAt === 1) K.inHand(T, g.p, g.q, m.w && m.w.id); else if (m.gunAt === 2) { g.p.set(-0.03, 0.02, -0.2).applyQuaternion(T.cq).add(T.che); g.q.copy(T.cq).multiply(eq(q0, -1.0, PI / 2, 0)); }
      if (m.gunAt !== R.ga && !m.jump) { R.gt = 0; R.op.subVectors(R.gp, g.p); R.oq.copy(g.q).invert().premultiply(R.gq); if (R.oq.w < 0) R.oq.set(-R.oq.x, -R.oq.y, -R.oq.z, -R.oq.w); } R.ga = m.gunAt;
      if (R.gt < 1) { R.gt += dt / 0.34; const w = 1 - smooth(clamp(R.gt, 0, 1)); g.p.addScaledVector(R.op, w); q0.identity().slerp(R.oq, w); g.q.premultiply(q0); } R.gp.copy(g.p); R.gq.copy(g.q);
    } else {      // 손에 없는 동안(쓰러짐·일어나 앉음)에는 등에 멘 자리를 기억해 둔다: 다시 쥘 때 예전에 들고 있던 허공이 아니라 등에서 손으로 온다
      if (m.gunAt === 2) { R.gp.set(-0.03, 0.02, -0.2).applyQuaternion(T.cq).add(T.che); R.gq.copy(T.cq).multiply(eq(q0, -1.0, PI / 2, 0)); } R.ga = m.gunAt; R.gt = 1;
    }
    /* ── 맞은 충격 ── x: 0 가슴 끄덕임, 1 가슴 기울임, 2 가슴 비틀림, 3 머리 끄덕임, 4 머리 기울임, 5·6 골반 x·z, 7 무릎이 꺾여 내려앉음, 8 팔이 튕김 */
    const f = s.flinchT || 0, x = R.x, v = R.v; let live = false;
    if (f > R.f + 0.02) {
      const by = s.hitBy || s.alertBy, r = p.root.position, z = s.hitZ || 'body', k = 1.7 * (s.hitK || 1) * (0.85 + 0.3 * Math.random()); let an = (m.rnd(20 + (m.t * 7) | 0) - 0.5) * PI * 2;
      if (s.hitDir !== undefined) an = s.hitDir - p.root.rotation.y; else if (by && (by.x !== undefined || by.hx !== undefined)) an = Math.atan2(r.x - (by.isPlayer ? by.hx : by.x), r.z - (by.isPlayer ? by.hz : by.z)) - p.root.rotation.y;
      const sx = Math.sin(an), cz = Math.cos(an), hd = z === 'head' ? 1 : 0, lg = z === 'legR' || z === 'legL' || (z === 'limb' && Math.random() < 0.55), ar = !lg && (z === 'limb' || z === 'armR' || z === 'armL'); R.side = z === 'legL' || z === 'armL' ? 1 : z === 'legR' || z === 'armR' ? 0 : Math.random() < 0.5 ? 1 : 0; const sd = R.side ? 1 : -1;
      v[0] += cz * (hd ? 1.6 : lg ? -1.5 : 4.2) * k; v[1] += -sx * (hd ? 1.4 : 3.6) * k; v[2] += (ar ? -sd * cz * 5.2 : (Math.random() - 0.5) * 4.5 + sx * 1.2) * k; v[3] += cz * (hd ? 9 : -2.6) * k; v[4] += -sx * (hd ? 7 : -1.6) * k; v[5] += sx * (lg ? 0.35 : 0.75) * k; v[6] += cz * (lg ? 0.35 : 0.75) * k; v[7] += (lg ? 0.95 : 0.2) * k; v[8] += (ar ? 5 : 1.6) * k; R.lg = lg;
    } R.f = f;
    const SK = [135, 135, 120, 190, 190, 100, 100, 95, 130], SC = [13, 13, 12.5, 15, 15, 14, 14, 13, 14], n = Math.ceil(dt / 0.018), h = dt / n; for (let i = 0; i < 9; i++) { if (x[i] === 0 && v[i] === 0) continue; for (let j = 0; j < n; j++) { v[i] += (-SK[i] * x[i] - SC[i] * v[i]) * h; x[i] += v[i] * h; } if (Math.abs(x[i]) < 0.0004 && Math.abs(v[i]) < 0.004) x[i] = v[i] = 0; else live = true; }
    /* ── 절뚝임 ── 다친 다리를 디딜 때 몸이 그쪽으로 기울며 짧게 내려앉고, 성한 다리로 얼른 넘긴다. 서 있을 때는 숙이고 숨을 몰아쉰다 */
    const hurt = s.hurt !== undefined ? s.hurt : s.hp !== undefined && s.hp > 0 ? 1 - st01(s.hp, 12, 46) : 0, stg = m.st === 'ground' || !m.st; R.h = lerp(R.h || 0, hurt, kOf(3, dt)); m.limp = R.h; m.limpS = m.rnd(8) < 0.5 ? 0 : 1; T.hurt = Math.max(T.hurt * 0, R.h); let lp = 0, br = 0, lean = 0;
    if (R.h > 0.02 && stg) { const i = m.limpS, sd = i ? 1 : -1, up = T.A[i].y - Math.min(T.A[0].y, T.A[1].y), wt = m.v > 0.25 ? clamp(1 - up / 0.05, 0, 1) * st01(-(T.A[i].z - T.pel.z) * Math.sign(m.vz || 1), -0.3, 0.1) : 0; R.lw = lerp(R.lw, wt, kOf(12, dt)); const mv = st01(m.v, 0.25, 1) * (1 - 0.6 * st01(m.v, 3.5, 6)); lp = -0.04 * R.lw * R.h * mv - 0.02 * R.h; lean = -sd * (0.13 * R.lw * mv - 0.035 * (1 - mv)) * R.h; br = R.h * (0.1 + 0.035 * Math.sin(m.t * 3.1)) * (s.aim ? 0.3 : 1); live = true; R.px = sd * (0.022 * R.lw * mv - 0.03 * (1 - mv)) * R.h; } else { R.lw = 0; R.px = 0; }
    if (!live) return;
    const pin = stg || m.st === 'help' || m.st === 'cheer' || m.st === 'emote' ? 1 : 0, low = m.st === 'prone' || m.st === 'down' || m.st === 'situp' ? 0.35 : 1, lim = (q, a) => clamp(q, -a, a), dp = R.dp.set((lim(x[5], 0.11) * pin + (R.px || 0)), (-Math.max(0, lim(x[7], 0.13)) * pin + lp), lim(x[6], 0.11) * pin);
    eq(R.a, lim(x[0], 0.5) * 0.25 * low, 0, lim(x[1], 0.5) * 0.3 * low + lean * 0.35); eq(R.b, lim(x[0], 0.5) * low + br, lim(x[2], 0.45) * low, lim(x[1], 0.45) * low + lean); eq(R.c, lim(x[3], 0.6) - br * 0.8, 0, lim(x[4], 0.5) - lean * 0.7);
    shake(p, m, pin && (Math.abs(dp.x) + Math.abs(dp.y) + Math.abs(dp.z) > 0.0005) ? dp : null, pin ? R.a : null, R.b, R.c);
    /* 팔을 맞으면 그 팔이 잠깐 튕겨 나간다(총을 쥔 손이 아니면) */
    const k8 = x[8]; if (k8 > 0.01 && !s.weapon && low === 1) for (let i = 0; i < 2; i++) { const w = (i === R.side ? 1 : 0.4) * Math.min(0.35, k8); T.W[i].x += (i ? 1 : -1) * 0.3 * w; T.W[i].y += 0.35 * w; _b.set(0, 0, -1).applyQuaternion(T.uq[i]); RIG.arm(T, i, _b, p.sex); }
  }
  PM.react = react; PM.shake = shake;
})();
