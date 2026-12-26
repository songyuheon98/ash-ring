/* 잿빛 고리 · pmacts2 — 땅을 떠난 동작들: 뜀·추락·날개 활강·구르기, 미끄러지기, 담 넘기·오르기, 헤엄, 차에 앉기, 환호와 손짓(G.PM.MOVES에 더한다. 바탕과 적는 법은 pmacts.js).
   동작마다 실제 사람의 박자를 따른다: 평영은 '젓기 → 숨 → 차기 → 미끄러짐', 담은 '손 먼저 → 몸무게를 손에 → 다리' 차례다 */
(function () {
  'use strict';
  const G = window.G, PM = G.PM, RIG = G.RIG, K = PM.kit, V3 = THREE.Vector3, Q4 = THREE.Quaternion, clamp = G.clamp, PI = Math.PI, TAU = PI * 2, D = PI / 180;
  const { pose, track, sample, build, mixC, F, I, eq, ed, st01, smooth, lerp, fr, tilt, slope, gaze, headOn, CH } = K, kOf = PM.kOf, MOVES = PM.MOVES, VIA = PM.VIA;
  const V = (x, y, z) => new V3(x || 0, y || 0, z || 0), _a = V(), _b = V(), _c = V(), _d = V(), q0 = new Q4(), q1 = new Q4(), TT = new RIG.Joints();

  /* 몸통에 붙은 자리: 골반 틀(다리)이나 가슴 틀(팔)의 자리·방향을 뿌리 틀로 옮겨 열쇠에 적는다 */
  function frames(N, sex) { TT.pel.copy(N.pel); TT.pq.copy(N.pq); TT.cq.copy(N.cq); TT.hq.copy(N.hq); TT.no.copy(N.no); RIG.trunk(TT, sex); }
  function limb(N, j, x, y, z, dx, dy, dz, ux, uy, uz, lx, ly, lz) {      // j 0·1 발(골반 틀), 2·3 손(가슴 틀). x는 바깥쪽이 +(오른쪽·왼쪽이 저절로 뒤집힌다)
    const s = j & 1 ? 1 : -1, q = j < 2 ? N.pq : N.cq, o = j < 2 ? N.pel : TT.che; N.P[j].set(s * x, y, z).applyQuaternion(q).add(o); _a.set(s * dx, dy, dz).applyQuaternion(q); _b.set(s * ux, uy, uz).applyQuaternion(q); RIG.handQ(N.Q[j], _a, _b); N.L[j].set(s * lx, ly, lz).applyQuaternion(q);
  }
  /* 되풀이하는 길(한 바퀴 0~1) */
  function loop(list, u, out) { let i = 0; const n = list.length; while (i < n - 1 && u >= list[i + 1][0]) i++; const a = list[i], b = list[(i + 1) % n], h = (b[0] <= a[0] ? b[0] + 1 : b[0]) - a[0], x = clamp((u - a[0]) / h, 0, 1), p = list[(i + n - 1) % n], c = list[(i + 2) % n], x2 = x * x, x3 = x2 * x; for (let j = 1; j < a.length; j++) { const m0 = (b[j] - p[j]) * 0.42, m1 = (c[j] - a[j]) * 0.42; out[j - 1] = (2 * x3 - 3 * x2 + 1) * a[j] + (x3 - 2 * x2 + x) * m0 + (3 * x2 - 2 * x3) * b[j] + (x3 - x2) * m1; } return out; }
  const L1 = new Float32Array(16), L2 = new Float32Array(16);

  /* ───── 뜀 ───── 솟을 때 앞무릎을 끌어올리고 뒷다리는 땅을 민 채 펴져 남는다. 꼭대기를 지나면 두 발을 모아 내려디딜 채비를 한다 */
  const UPK = pose({ p: [0, 0.97, 0], a: [8, 0, 0], c: [16, 0, 0], h: [2, 0, 0], r: F(-0.1, -0.3, 58, -4, 0.16), l: F(0.11, 0.16, 18, 4, 0.36), rk: [-0.12, 0, 1], lk: [0.15, 0.1, 1], toe: [10, 0], wr: [-0.38, 1.12, 0.22], dr: [-0.2, 0.3, 0.9], br: [-0.9, 0.3, 0], er: [-0.7, -0.4, -0.8], wl: [0.4, 1.02, -0.12], dl: [0.3, -0.6, 0.6], bl: [0.9, 0.2, 0], el: [0.6, 0.1, -0.9] });
  const DNK = pose({ p: [0, 0.95, -0.02], a: [6, 0, 0], c: [14, 0, 0], h: [16, 0, 0], r: F(-0.12, -0.1, 26, -8, 0.05), l: F(0.12, 0.09, 16, 8, 0.1), rk: [-0.18, 0, 1], lk: [0.18, 0, 1], toe: [0, 0], wr: [-0.47, 1.2, 0.16], dr: [-0.4, 0.1, 0.8], br: [-0.3, 1, 0], er: [-0.5, -0.7, -0.6], wl: [0.48, 1.22, 0.12], dl: [0.4, 0.1, 0.8], bl: [0.3, 1, 0], el: [0.5, -0.7, -0.6] });
  function air(p, m, s, dt, N, X) {
    const up = X.up = lerp(X.up === undefined ? 1 : X.up, st01(m.vy, -1.2, 1.8), kOf(9, dt)), fall = st01(-m.vy, 4, 11), run = st01(m.v, 0.8, 4), al = m.rnd(6) < 0.5, t = m.t * 5 + m.rnd(1) * 6;
    build(mixC(DNK, UPK, up * (0.45 + 0.55 * run)), N, p.sex); if (al) mirror(N);
    N.cq.premultiply(eq(q0, 0.12 * run * up + 0.1 * fall, 0, 0)); for (let i = 0; i < 2; i++) { N.P[i].z += 0.03 * Math.sin(t + i * PI) * (1 - up) + (i === (al ? 1 : 0) ? -0.06 : 0.06) * run * (1 - up); N.P[i].y += 0.05 * fall; N.P[2 + i].y += 0.2 * fall + 0.05 * fall * Math.sin(t * 1.7 + i * 2); N.P[2 + i].x += (i ? 1 : -1) * 0.06 * fall; }
    if (s.crouch) { N.pel.y -= 0.1; N.P[0].y += 0.12; N.P[1].y += 0.12; }
    gaze(m, s, dt, X, 0.2); headOn(N, X.hp + 0.18 * fall, X.hy); const w = s.weapon ? 0 : 1; N.hw[0] = N.hw[1] = w; m.grip[0] = m.grip[1] = 'open';
  }
  function mirror(N) {                                          // 좌우 바꾸기
    const q = (k) => { k.y = -k.y; k.z = -k.z; }, sw = (a, b) => { _a.copy(a); a.copy(b); b.copy(_a); a.x = -a.x; b.x = -b.x; }, sq = (a, b) => { q0.copy(a); a.copy(b); b.copy(q0); q(a); q(b); }; N.pel.x = -N.pel.x; q(N.pq); q(N.cq); q(N.hq);
    for (const i of [0, 2]) { sw(N.P[i], N.P[i + 1]); sq(N.Q[i], N.Q[i + 1]); sw(N.L[i], N.L[i + 1]); } let t = N.toe[0]; N.toe[0] = N.toe[1]; N.toe[1] = t; t = N.hw[0]; N.hw[0] = N.hw[1]; N.hw[1] = t;
  }
  /* ───── 자유 낙하 ───── 배를 땅으로 향하고 허리를 젖힌 활 모양. 팔은 옆으로 벌려 굽히고 정강이는 바람에 들린다. 앞으로 내달리면 팔을 뒤로 접고 다리를 편다. 도는 쪽으로 기운다 */
  function fall(p, m, s, dt, N, X) {
    const tr = X.tr = lerp(X.tr || 0, st01(m.v, 9, 24), kOf(2, dt)), bank = X.bk = lerp(X.bk || 0, clamp(-m.yr * 0.5, -0.6, 0.6), kOf(4, dt)), t = m.t, a = t * 9 + m.rnd(1) * 6, sh = Math.sin(a) * 0.012 + Math.sin(t * 23) * 0.006, sl = Math.sin(t * 1.3 + m.rnd(2) * 6);
    N.pel.set(0, 0.9 + 0.02 * sl, -0.3); eq(N.pq, lerp(1.4, 1.62, tr) + sh, 0, bank); eq(N.cq, lerp(1.1, 1.42, tr) + sh, 0.04 * sl, bank * 1.2); eq(N.hq, lerp(0.45, 0.75, tr), clamp(m.yr * 0.4, -0.5, 0.5) + 0.12 * Math.sin(t * 0.6), bank * 0.7); N.no.set(0, 0, 0); N.toe[0] = N.toe[1] = 0; frames(N, p.sex);
    for (let i = 0; i < 2; i++) {
      const w = 0.03 * Math.sin(t * 4.3 + i * 2 + m.rnd(3) * 6), e = 0.02 * Math.sin(t * 6.1 + i * 3);
      limb(N, i, lerp(0.27, 0.15, tr), lerp(-0.62, -0.83, tr), lerp(-0.42, -0.12, tr) + w, 0.1, lerp(-0.93, -1, tr), -0.2, 0, -0.2, 0.95, 0.35, 0.1, 1);
      limb(N, 2 + i, lerp(0.55, 0.5, tr) + e, lerp(0.5, -0.02, tr) + (i ? -1 : 1) * bank * 0.12, lerp(-0.07, -0.16, tr) - w * 0.5, lerp(0.15, 0.35, tr), lerp(0.95, -0.9, tr), lerp(-0.12, -0.1, tr), 0.05, 0.12, -1, lerp(0.7, 0.8, tr), lerp(-0.7, 0.3, tr), -0.25);
    }
    N.hw[0] = N.hw[1] = 1; N.gun = 2; m.grip[0] = m.grip[1] = 'open';
  }
  /* ───── 날개에 매달림 ───── 멜빵에 앉듯 매달려 두 손으로 머리 옆의 조종 줄을 쥔다. 도는 쪽 줄을 당기고 몸은 시계추처럼 늦게 따라간다. 땅이 가까우면 다리를 뻗고 두 줄을 끌어내린다 */
  function hang(p, m, s, dt, N, X) {
    const r = p.root.position, h = X.h = lerp(X.h === undefined ? 30 : X.h, clamp(r.y - G.floorAt(r.x, r.z, r.y + 0.5), 0, 60), kOf(8, dt)), fl = 1 - st01(h, 1.6, 6), tn = X.tn = lerp(X.tn || 0, clamp(m.yr * 0.9, -1, 1), kOf(5, dt)), open = X.op = Math.min(1, (X.op || 0) + dt / 0.9), t = m.t;
    if (X.t < dt * 1.5) { X.op = 0; X.sp = 0.7; X.sv = 0; X.rp = 0; X.rv = 0; X.h = 30; }
    X.sv += ((-clamp(m.az * 0.03, -0.3, 0.3) - 0.1 * fl - X.sp) * 14 - X.sv * 2.2) * dt; X.sp += X.sv * dt; X.rv += ((clamp(-tn * 0.3, -0.35, 0.35) - X.rp) * 12 - X.rv * 2.4) * dt; X.rp += X.rv * dt;      // 시계추: 앞뒤 X.sp, 좌우 X.rp
    const sw = X.sp + 0.03 * Math.sin(t * 1.4), px = 1.5; N.pel.set(0, 0.92, 0.02); eq(N.pq, -0.12 + sw + 0.06 * fl, 0, X.rp); eq(N.cq, -0.03 + sw * 0.8 + 0.06 * fl, 0.1 * tn, X.rp * 0.9); eq(N.hq, 0.22 + 0.25 * fl + 0.05 * Math.sin(t * 0.7), 0.35 * tn + 0.2 * Math.sin(t * 0.45 + m.rnd(1) * 6) * (1 - fl), X.rp * 0.4); N.no.set(0, 0, 0);
    N.pel.sub(_c.set(0, px, 0)).applyQuaternion(eq(q0, sw * 0.8, 0, X.rp * 0.8)).add(_c); frames(N, p.sex);
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1, d = 0.03 * Math.sin(t * 1.9 + i * 2.4 + m.rnd(3) * 6), g = fl * (i ? 1 : 0.94), pull = clamp(0.1 + sd * tn * 0.34, 0, 0.42) * (1 - fl) + 0.46 * st01(fl, 0.35, 1);
      limb(N, i, lerp(0.12, 0.1, g), lerp(-0.7, -0.82, g) + d * 0.5, lerp(0.26, 0.15, g) + d + (i ? 0.05 : -0.03) * (1 - g), 0.06, lerp(-0.42, -0.1, g), 0.9, 0, 0.9, 0.42, 0.18, 0.1, 1);
      N.P[2 + i].set(sd * lerp(0.375, 0.34, pull), lerp(1.2, 1.64 - pull * 1.0, smooth(open)), -0.02 + 0.1 * pull); _a.set(-sd * 0.25, 0.92, 0.2); _b.set(sd * 0.55, 0.1, -0.8); RIG.handQ(N.Q[2 + i], _a, _b); N.L[2 + i].set(sd * 0.85, -0.6, 0.12); N.toe[i] = 0;
    }
    N.hw[0] = N.hw[1] = 1; N.gun = 2; m.grip[0] = m.grip[1] = 'fist';
  }
  /* ───── 내려앉아 구르기 ───── 발이 닿고 → 웅크리며 두 손이 땅을 짚고 → 어깨부터 등으로 한 바퀴 → 발로 일어선다 */
  const R1 = pose({ p: [0, 0.5, -0.12], a: [42, 0, 0], c: [78, 0, 0], h: [92, 0, 0], r: F(-0.12, 0, 26, -6), l: F(0.13, 0.04, 22, 6), rk: [-0.3, 0.3, 1], lk: [0.3, 0.3, 1], toe: [20, 16], wr: [-0.2, 0.07, 0.42], dr: [0.2, -0.1, 0.95], br: [0, 1, 0.1], er: [-0.9, 0.1, -0.4], wl: [0.22, 0.07, 0.4], dl: [-0.2, -0.1, 0.95], bl: [0, 1, 0.1], el: [0.9, 0.1, -0.4], hw: [1, 1] });
  function roll(p, m, s, dt, N, X) {
    const T = 0.86; if (X.t <= dt * 1.5) X.ax = m.rnd(7) < 0.5 ? 1 : -1; const u = clamp(X.t / T, 0, 1); if (u >= 1 || (X.t > 0.1 && s.air)) m.x.roll = 0;
    build(R1, N, p.sex); const c = st01(u, 0.16, 0.34) * (1 - st01(u, 0.72, 0.9)), an = TAU * (u < 0.14 ? 0 : u > 0.8 ? 1 : smooth((u - 0.14) / 0.66)), up = st01(u, 0.78, 1), dn = 1 - st01(u, 0, 0.16);
    /* 공처럼 말기: 무릎을 가슴에, 턱을 당기고, 두 팔은 정강이 쪽으로 */
    if (c > 0) { eq(q0, 0.35 * c, 0, 0); N.cq.multiply(q0); N.hq.multiply(eq(q0, 0.6 * c, 0, X.ax * 0.25 * c)); N.cq.multiply(eq(q0, 0, X.ax * 0.3 * c, 0)); N.pel.y = lerp(N.pel.y, 0.33, c); N.pel.z = lerp(N.pel.z, -0.17, c); for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1; N.P[i].lerp(_a.set(sd * 0.12, 0.13, 0.12), c); N.P[2 + i].lerp(_a.set(sd * 0.17, 0.3, 0.3), c * 0.85); N.toe[i] *= 1 - c; } }
    const pz = 0.05, py = 0.36; if (an > 0 && an < TAU) { q1.setFromAxisAngle(_d.set(1, 0, X.ax * 0.5 * c).normalize(), an); const f = (v) => v.sub(_c).applyQuaternion(q1).add(_c); _c.set(0, py, pz); f(N.pel); N.pq.premultiply(q1); N.cq.premultiply(q1); N.hq.premultiply(q1); for (let i = 0; i < 4; i++) { f(N.P[i]); N.Q[i].premultiply(q1); N.L[i].applyQuaternion(q1); } }
    const e = Math.max(up, dn * 0.75); if (e > 0) { N.pel.y = lerp(N.pel.y, 0.72, e); N.pel.z = lerp(N.pel.z, -0.04, e); eq(q0, 0.4, 0, 0); N.pq.slerp(q0, e * 0.8); eq(q0, 0.55, 0, 0); N.cq.slerp(q0, e * 0.85); eq(q0, 0.15, 0, 0); N.hq.slerp(q0, e * 0.9); for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1; N.P[2 + i].lerp(_a.set(sd * 0.3, 0.7, 0.36), e); } }
    N.hw[0] = N.hw[1] = 1 - up; N.gun = 1; m.grip[0] = s.weapon ? 'grip' : 'flat'; m.grip[1] = 'flat';
  }

  /* ───── 미끄러지기 ───── 앞발을 뻗고 뒷다리를 접어 엉덩이와 허벅지 바깥으로 미끄러진다. 왼손은 뒤 땅을 스치고 오른손의 총은 앞을 본다 */
  const SLIDE = pose({ p: [-0.02, 0.215, -0.2], a: [-40, -18, 9], c: [-18, -14, 10], h: [10, 0, 2], l: F(0.07, 0.6, -24, 4), r: [-0.02, 0.1, 0.12, 0.72, -0.35, 0.6, -0.55, 0.45, 0.7], lk: [0.15, 1, 0.3], rk: [-1, 0.45, 0.6], wr: [-0.27, 0.5, 0.02], dr: [0.14, 0.12, 1], br: [-1, 0.1, 0.1], er: [-0.6, -0.6, -0.8], wl: [0.42, 0.075, -0.52], dl: [0.55, -0.15, -0.8], bl: [0.1, 1, -0.1], el: [0.6, 0.2, -0.7], hw: [1, 1] });
  function slide(p, m, s, dt, N, X) {
    const aim = X.aim = lerp(X.aim || 0, s.aim ? 1 : 0, kOf(10, dt)), t = m.t * 21, j = 0.006 * Math.sin(t) + 0.004 * Math.sin(t * 1.7), k = Math.min(1, m.v / 5); build(SLIDE, N, p.sex);
    N.pel.y += j * k; N.P[1].y += Math.max(0, 0.012 * Math.sin(t * 0.6)) * k; N.P[3].z += 0.03 * Math.sin(t * 0.37) * k; N.P[3].y += 0.012 * Math.abs(Math.sin(t * 0.5)) * k; eq(q0, 0.2 * aim, -0.1 * aim, -0.07 * aim); N.cq.premultiply(q0); gaze(m, s, dt, X, 0.1); headOn(N, X.hp, X.hy);
    tilt(N, slope(p, m, X, dt, 0.5), true); N.hw[0] = 1 - aim; N.hw[1] = 1 - aim; N.gun = aim > 0.5 ? 0 : 1; m.grip[0] = s.weapon ? 'grip' : 'open'; m.grip[1] = 'flat';
  }

  VIA['slide>ground'] = { T: 0.5, k: track([[0, SLIDE], [0.45, { p: [0, 0.46, -0.1], a: [16, -10, 4], c: [40, -6, 2], h: [10, 0, 0], l: F(0.1, 0.24, 0, 6), r: F(-0.13, -0.34, 52, -8), lk: [0.3, 0.2, 1], rk: [-0.3, -0.6, 1], toe: [40, 0], wr: [-0.26, 0.62, 0.3], dr: [0.2, 0, 1], er: [-0.7, -0.5, -0.6], wl: [0.36, 0.3, 0.1], dl: [0.3, -0.5, 0.7], bl: [0.5, 0.8, 0], el: [0.6, 0, -0.8], hw: [0.7, 0.7] }], [1, { p: [0, 0.86, -0.02], a: [10, 0, 0], c: [20, 0, 0], h: [4, 0, 0], l: F(0.11, 0.06, 0, 7), r: F(-0.11, -0.12, 14, -6), rk: [-0.1, 0, 1], lk: [0.1, 0, 1], toe: [8, 0], wr: [-0.26, 0.9, 0.2], wl: [0.26, 0.86, 0.2], hw: [0, 0] }]]) };

  /* ───── 담 넘기 ───── 달려온 발로 구르고, 왼손이 담 위를 짚고, 몸무게를 그 팔에 싣고, 두 다리를 옆으로 모아 넘긴 뒤 한 발씩 내려디딘다 */
  const VAULT = track([[0, { p: [0, 0.84, -0.02], a: [16, 0, 0], c: [30, 6, 0], h: [14, 0, 0], r: F(-0.1, -0.2, 34, -4), l: F(0.11, 0.2, 0, 5), rk: [-0.1, 0, 1], lk: [0.15, 0, 1], toe: [28, 0], wr: [-0.36, 0.95, 0.1], dr: [-0.1, 0, 1], br: [-1, 0.2, 0], er: [-0.7, -0.4, -0.7], wl: [0.26, 1.0, 0.42], dl: [0.1, -0.1, 1], bl: [0, 1, 0.1], el: [0.8, 0.1, -0.5], hw: [1, 1] }],
    [0.22, { p: [-0.02, 0.72, -0.08], a: [28, 6, -8], c: [44, 10, -6], h: [22, 0, 0], r: F(-0.16, 0.02, 40, 0, 0.18), l: F(0.08, -0.2, 56, 0, 0.03), rk: [-0.2, 0.1, 1], toe: [0, 36], wr: [-0.42, 0.95, 0.12] }],
    [0.48, { p: [-0.15, 0.68, -0.06], a: [26, 14, -56], c: [42, 6, -34], h: [20, 0, -8], r: [-0.82, 0.68, 0.08, -0.5, -0.1, 0.8, -0.45, 0.85, -0.2], l: [-0.6, 0.58, 0.2, -0.45, -0.15, 0.85, -0.5, 0.85, -0.1], rk: [-0.2, 0.9, 1], lk: [0, 0.9, 1], toe: [0, 0], wr: [-0.42, 1.0, 0.22] }],
    [0.78, { p: [-0.05, 0.76, -0.04], a: [18, 4, -12], c: [28, 0, -8], h: [22, 0, 0], r: F(-0.18, 0.2, 14, -4, 0.06), l: F(0.03, 0.02, 30, 2, 0.24), rk: [-0.15, 0.1, 1], lk: [0.15, 0.2, 1], wr: [-0.38, 0.95, 0.2] }],
    [1, { p: [0, 0.8, -0.04], a: [16, 0, 0], c: [26, 0, 0], h: [10, 0, 0], r: F(-0.12, 0.1, 0, -6), l: F(0.11, -0.14, 24, 5), toe: [0, 20], wr: [-0.3, 0.88, 0.22], wl: [0.32, 0.9, 0.2], hw: [0, 0] }]]);
  function vault(p, m, s, dt, N, X) {
    const v = s.vault || s.mantle, k = clamp((v.t || 0) / (v.T || 0.6), 0, 1), r = p.root.position, sc = m.sc || 1; if (s.mantle && v.over === false) { X.k = k; return climbOn(p, m, s, dt, N, X, k, (v.top - r.y) / sc, v); }
    build(sample(VAULT, k), N, p.sex); _a.set((v.x0 + v.x1) / 2, v.top, (v.z0 + v.z1) / 2); PM.toRoot(p, m, _a, _b); const on = st01(k, 0.04, 0.2) * (1 - st01(k, 0.5, 0.78)), side = v.side < 0 ? -1 : 1;
    _c.set(clamp(_b.x + 0.27, 0.12, 0.42), _b.y + 0.045, clamp(_b.z, -0.5, 0.6)); N.P[3].lerp(_c, on); RIG.handQ(q1, _a.set(0.25, -0.1, 0.95), _d.set(0, 1, 0.1)); N.Q[3].slerp(q1, on); m.grip[1] = 'flat';
    for (let i = 0; i < 2; i++) { const y = _b.y + 0.13; if (N.P[i].y < y) N.P[i].y = lerp(N.P[i].y, y, st01(k, 0.16, 0.34) * (1 - st01(k, 0.74, 0.95)) * (1 - st01(Math.abs(N.P[i].z - _b.z), 0.16, 0.46))); }      // 발이 담을 뚫지 않게
    if (side < 0) mirror(N); N.gun = 1; m.grip[0] = s.weapon ? 'grip' : 'open'; if (side < 0) { N.gun = 2; m.grip[0] = 'flat'; m.grip[1] = 'open'; }
  }
  /* ───── 턱 오르기 ───── 두 손을 턱에 걸고 뛰어 → 끌어당겨 가슴을 올리고 → 손바닥으로 눌러 팔을 펴고 → 한 발을 얹고 → 일어선다 */
  const CLIMB = track([[0, { p: [0, 0.9, -0.06], a: [6, 0, 0], c: [6, 0, 0], h: [-22, 0, 0], r: F(-0.12, -0.08, 34, -4), l: F(0.13, 0.02, 24, 4, 0.05), rk: [-0.2, 0, 1], lk: [0.25, 0, 1], toe: [30, 10], wr: [-0.2, 1.35, 0.36], dr: [0, 0.35, 0.93], br: [0, 0.9, -0.4], er: [-0.6, -0.8, -0.1], wl: [0.2, 1.35, 0.36], dl: [0, 0.35, 0.93], bl: [0, 0.9, -0.4], el: [0.6, -0.8, -0.1], hw: [1, 1] }],
    [0.3, { p: [0, 0.86, -0.08], a: [14, 0, 0], c: [22, 0, 0], h: [-10, 0, 0], r: F(-0.13, 0.0, 44, -4, 0.2), l: F(0.15, 0.04, 34, 6, 0.36), rk: [-0.35, 0, 1], lk: [0.4, 0.1, 1] }],
    [0.52, { p: [0, 0.82, -0.12], a: [32, -4, 6], c: [58, -4, 4], h: [22, 0, 0], r: F(-0.12, -0.14, 52, -4, 0.12), l: F(0.17, 0.16, 6, 8, 0.44), lk: [0.6, 0.3, 1], er: [-0.7, 0.2, -0.7], el: [0.7, 0.2, -0.7] }],
    [0.74, { p: [0, 0.7, -0.08], a: [36, 0, 0], c: [56, 0, 0], h: [18, 0, 0], r: F(-0.12, -0.26, 48, -4, 0.04), l: F(0.15, 0.08, 0, 8), lk: [0.3, 0.2, 1] }], [1, { p: [0, 0.86, -0.02], a: [12, 0, 0], c: [18, 0, 0], h: [6, 0, 0], r: F(-0.11, -0.05, 10, -6), l: F(0.12, 0.05, 0, 7), toe: [6, 0], rk: [-0.1, 0, 1], lk: [0.1, 0, 1], wr: [-0.26, 0.86, 0.16], dr: [0, -0.6, 0.8], br: [-0.9, 0.2, 0], wl: [0.26, 0.86, 0.16], dl: [0, -0.6, 0.8], bl: [0.9, 0.2, 0], hw: [0, 0] }]]);
  function climbOn(p, m, s, dt, N, X, k, hY, v) {
    build(sample(CLIMB, k), N, p.sex); let ez = 0.34; if (v) { PM.toRoot(p, m, _a.set(v.x1, v.top, v.z1), _b); ez = clamp(_b.z - 0.34, -0.45, 0.5); } hY = clamp(hY, -0.05, 1.75);
    const on = 1 - st01(k, 0.56, 0.82), st = st01(k, 0.4, 0.56);
    for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1, pr = st01(k, 0.34, 0.5); _a.set(sd * 0.21, hY + 0.035 + 0.01 * pr, ez + 0.03 + 0.05 * pr); N.P[2 + i].lerp(_a, on); }
    _a.set(0.16, hY + 0.09, ez + 0.13); if (hY > 0.02 || k < 0.95) { N.P[1].lerp(_a, st * (1 - st01(k, 0.76, 1))); if (st > 0.3 && k < 0.9) N.Q[1].slerp(eq(q0, 0, 0.14, 0), st); }
    for (let i = 0; i < 2; i++) if (!(i === 1 && st > 0.05) && N.P[i].z > ez - 0.16 && N.P[i].y < hY) N.P[i].z = ez - 0.16;      // 벽 앞에 머문다
    N.gun = 2; m.grip[0] = m.grip[1] = k > 0.76 ? 'open' : 'flat';
  }
  function climb(p, m, s, dt, N, X) { const k = clamp(typeof s.climb === 'number' ? s.climb : 0.4, 0, 1), top = s.climbTop !== undefined ? (s.climbTop - p.root.position.y) / (m.sc || 1) : lerp(1.32, 0, smooth(k)); climbOn(p, m, s, dt, N, X, k, top, null); }

  /* ───── 헤엄 ───── 나아가면 평영(한 번에 1.5~1.9초), 멈추면 서서 물을 젓고, 물속에서는 가는 쪽으로 몸을 눕혀 길게 젓는다
     팔(가슴 틀, 바깥·머리 쪽·배 쪽): 뻗음 → 벌려 잡기 → 팔꿈치를 세워 당기기 → 가슴 밑으로 모으기 → 앞으로 찌르기 */
  const ARMS = [[0, 0.05, 0.84, 0.03, 0.05, 1, 0.05, 0.25, 0.05, -1, 0.4, -0.3, -0.5], [0.2, 0.06, 0.84, 0.03, 0.1, 1, 0.03, 0.4, 0, -0.9, 0.6, -0.2, -0.6], [0.36, 0.37, 0.63, 0.1, 0.45, 0.75, 0.3, 0.3, 0.45, -0.8, 0.9, 0.1, -0.6], [0.48, 0.36, 0.3, 0.27, -0.25, 0.35, 0.9, 0.3, 0.9, -0.25, 1, 0.1, -0.5], [0.58, 0.1, 0.2, 0.27, -0.6, 0.65, 0.35, 0.65, 0.3, 0.65, 0.9, -0.5, 0.1], [0.72, 0.045, 0.42, 0.19, -0.1, 1, -0.1, 0.8, 0, -0.5, 0.7, -0.8, 0.1], [0.86, 0.045, 0.74, 0.08, 0, 1, 0, 0.4, 0, -0.95, 0.5, -0.5, -0.3]];
  /* 다리(골반 틀): 곧게 뻗음 → 뒤꿈치를 엉덩이로 → 발끝을 바깥으로 돌려 벌려 차기 → 모으기 */
  const LEGS = [[0, 0.075, -0.85, -0.05, 0.02, -1, -0.12, 0, -0.12, 1, 0.2, 0.1, 1], [0.4, 0.08, -0.84, -0.07, 0.05, -1, -0.12, 0, -0.12, 1, 0.3, 0.1, 1], [0.6, 0.15, -0.55, -0.3, 0.5, -0.55, -0.5, 0.1, -0.5, 0.8, 0.8, 0.1, 1], [0.72, 0.21, -0.44, -0.27, 0.9, -0.1, 0.1, 0.2, 0.55, 0.8, 1.1, 0, 1], [0.82, 0.42, -0.6, -0.19, 0.7, -0.6, 0.1, 0.5, 0.4, 0.7, 0.9, 0.1, 1], [0.92, 0.13, -0.84, -0.07, 0.1, -1, 0, 0.1, 0, 1, 0.3, 0.1, 1]];
  const WATER = () => (typeof G.waterY === 'number' ? G.waterY : 0);
  function swim(p, m, s, dt, N, X) {
    const r = p.root.position, dep = s.swimTop !== undefined ? s.swimTop : s.swim ? (WATER() - r.y) / (m.sc || 1) : 0.95, top = clamp(dep, 0.25, 1.78), v = Math.hypot(m.v, m.vy), under = X.un = lerp(X.un || 0, st01(dep, 1.85, 2.25), kOf(4, dt)), go = X.go = lerp(X.go || 0, st01(v, 0.3, 0.9), kOf(2.6, dt)), T = 1.85 - 0.28 * clamp(v, 0, 1.6), c0 = X.cy || 0; X.cy = fr(c0 + dt / T);
    const u = X.cy, t = m.t, dive = X.dv = lerp(X.dv || 0, clamp(Math.atan2(-m.vy, Math.max(0.35, m.v)), -1.2, 1.35) * Math.max(under, st01(-m.vy, 0.4, 1.2)), kOf(3.5, dt)), br = Math.exp(-Math.pow((u - 0.56) / 0.13, 2)) * (1 - 0.75 * under), gl = Math.exp(-Math.pow((fr(u + 0.4) - 0.5) / 0.16, 2)), bob = 0.022 * Math.sin(t * 1.9 + m.rnd(1) * 6);
    /* 몸통: 젓는 끝에 윗몸이 물 위로 솟아 숨을 쉬고, 차면서 다시 물에 눕는다 */
    const h = lerp(top + bob - 0.56, top - 0.165 - 0.03 * br + 0.02 * gl, go);      // 서서 떠 있으면 턱까지, 나아가면 숨 쉴 때 어깨까지 물 위로 나온다
    N.pel.set(0.02 * Math.sin(t * 1.1) * (1 - go), h, lerp(0, -0.42, go));
    const pit = lerp(0.2, 1.47 - 0.3 * br, go) + dive * go, che = lerp(0.14, 1.38 - 0.62 * br, go) + dive * go; eq(N.pq, pit, 0.12 * Math.sin(t * 0.9) * (1 - go), 0.05 * Math.sin(t * 1.3) * (1 - go)); eq(N.cq, che, -0.1 * Math.sin(t * 0.9 + 0.6) * (1 - go), 0); N.no.set(0, 0, 0.015 * go);
    gaze(m, s, dt, X, 0.7); eq(N.hq, lerp(-0.06, 0.95 - 0.8 * br - 0.3 * under, go) + dive * go * 0.8, X.hy * (1 - 0.6 * go), 0); N.toe[0] = N.toe[1] = 0; frames(N, p.sex);
    loop(ARMS, u, L1); loop(LEGS, u, L2);
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1, e = t * 4.6 + i * PI + m.rnd(2) * 6, a = t * 2.5 + i * 0.4;
      limb(N, i, L2[0], L2[1], L2[2], L2[3], L2[4], L2[5], L2[6], L2[7], L2[8], L2[9], L2[10], L2[11]); limb(N, 2 + i, L1[0], L1[1], L1[2], L1[3], L1[4], L1[5], L1[6], L1[7], L1[8], L1[9], L1[10], L1[11]);
      if (go < 0.995) {                                         // 서서 떠 있기: 두 다리는 번갈아 안쪽으로 돌리고, 두 손은 물 밑에서 8자로 젓는다
        const w = 1 - go; _a.set(sd * (0.23 + 0.11 * Math.cos(e)), h - 0.6 + 0.09 * Math.sin(e), 0.12 + 0.15 * Math.sin(e)); N.P[i].lerp(_a, w); _a.set(sd * 0.35, -0.55 - 0.25 * Math.cos(e), 0.75); _b.set(0, 0.8, 0.6); RIG.handQ(q1, _a, _b); N.Q[i].slerp(q1, w); N.L[i].lerp(_a.set(sd * 0.55, 0.1, 1), w);
        _a.set(sd * (0.42 + 0.13 * Math.sin(a)), h + 0.37 + 0.02 * Math.cos(a * 2), 0.3 - 0.05 * Math.sin(a)); N.P[2 + i].lerp(_a, w); _a.set(sd * 0.55, -0.12, 0.8); _b.set(sd * 0.45 * Math.cos(a), 1, -0.1); RIG.handQ(q1, _a, _b); N.Q[2 + i].slerp(q1, w); N.L[2 + i].lerp(_a.set(sd * 0.8, -0.35, -0.6), w);
      }
    }
    N.hw[0] = N.hw[1] = 1; N.gun = 2; m.grip[0] = m.grip[1] = 'flat';
  }

  /* ───── 차에 앉기 ───── 뿌리는 자리의 바닥(G.vehPose)에 있고 차체와 함께 기운다. 모는 사람의 두 손은 운전대의 고리를(많이 꺾으면 손을 바꿔 쥔다), 오토바이는 핸들을 쥔다 */
  const SEATY = { fourby: 0.55, truck: 0.55, buggy: 0.47, bike: 0.5 }, AX = V(), UX = V(), WX = V(), PX = V(), SO = { x: 0, y: 0, z: 0 };
  function seatOf(p, v) { const r = p.root.position, L = v.K.seats, dx = r.x - v.x, dz = r.z - v.z, c = Math.cos(v.yaw), n = Math.sin(v.yaw), lx = c * dx - n * dz, lz = n * dx + c * dz; let b = 0, bd = 9; for (let i = 0; i < L.length; i++) { const d = Math.hypot(L[i][0] - lx, L[i][2] - lz); if (d < bd) { bd = d; b = i; } } return b; }
  const DRIVE = pose({ p: [0, 0.55, -0.03], a: [-14, 0, 0], c: [2, 0, 0], h: [4, 0, 0], r: F(-0.13, 0.58, -8, -5, 0.2), l: F(0.15, 0.5, 0, 6, 0.18), rk: [-0.22, 1, 0.4], lk: [0.3, 1, 0.4], hw: [1, 1] });
  const RIDE = pose({ p: [0, 0.55, -0.05], a: [-18, 0, 0], c: [-6, 0, 0], h: [6, 0, 0], r: F(-0.15, 0.46, 0, -10, 0.18), l: F(0.17, 0.52, 0, 12, 0.18), rk: [-0.3, 1, 0.4], lk: [0.4, 1, 0.4], wr: [-0.1, 0.72, 0.18], dr: [0.45, 0.25, 0.85], br: [-0.75, 0.6, 0.2], er: [-0.75, -0.6, -0.4], wl: [0.24, 0.7, 0.3], dl: [-0.25, -0.2, 0.95], bl: [0.2, 0.95, 0.1], el: [0.8, -0.5, -0.4], hw: [1, 1] });
  const BIKE = pose({ p: [0, 0.5, -0.06], a: [24, 0, 0], c: [36, 0, 0], h: [10, 0, 0], r: F(-0.2, 0.02, 4, -8, -0.12), l: F(0.2, 0.02, 4, 8, -0.12), rk: [-0.35, 0.2, 1], lk: [0.35, 0.2, 1], hw: [1, 1] });
  const PILL = pose({ p: [0, 0.46, 0], a: [6, 0, 0], c: [12, 0, 0], h: [4, 0, 0], r: F(-0.23, 0.16, 0, -8, -0.1), l: F(0.23, 0.16, 0, 8, -0.1), rk: [-0.6, 0.35, 1], lk: [0.6, 0.35, 1], wr: [-0.18, 0.62, 0.3], dr: [0.45, 0.1, 0.9], br: [-0.8, 0.5, 0], er: [-0.8, -0.5, -0.4], wl: [0.18, 0.6, 0.32], dl: [-0.5, 0, 0.85], bl: [0.8, 0.5, 0.1], el: [0.8, -0.5, -0.4], hw: [1, 1] });
  function seat(p, m, s, dt, N, X) {
    const v = s.ride || (s.veh >= 0 && G.vehicles ? G.vehicles[s.veh] : null), i = v ? (X.v === v && X.t > 0.1 ? X.i : seatOf(p, v)) : 0, drive = s.drive !== undefined ? !!s.drive : v ? (s.ride ? v.driver === s : true) : true, kind = v ? v.kind : 'fourby', sc = m.sc || 1; X.v = v; X.i = i;
    const sp = v ? Math.min(1, Math.abs(v.speed || 0) / 14) : 0, t = m.t, jig = sp * (0.006 * Math.sin(t * 23) + 0.004 * Math.sin(t * 37 + 1)), rv = v ? clamp(v.rv || 0, -1.5, 1.5) : 0, lat = X.lat = lerp(X.lat || 0, clamp(rv * Math.abs(v ? v.speed || 0 : 0) * 0.012, -0.2, 0.2), kOf(5, dt)), acc = X.acc = lerp(X.acc || 0, clamp(((v ? v.speed || 0 : 0) - (X.sp0 === undefined ? (v ? v.speed || 0 : 0) : X.sp0)) / dt * 0.02, -0.25, 0.18), kOf(5, dt)); X.sp0 = v ? v.speed || 0 : 0;
    const vy = v ? clamp(G.angDiff(p.root.rotation.y, v.yaw), -1.9, 1.9) : 0, aim = X.aim = lerp(X.aim || 0, s.aim && !drive ? 1 : 0, kOf(7, dt)), Y = (SEATY[kind] || 0.55) + ((1 - sc) * 0.35), bk = kind === 'bike'; build(bk ? (drive ? BIKE : PILL) : drive ? DRIVE : RIDE, N, p.sex);
    const dy = Y - (bk ? (drive ? 0.5 : 0.46) : 0.55); N.pel.y += dy + jig; for (let k = 0; k < 2; k++) N.P[2 + k].y += dy; const br = Math.sin(t * 1.6 + m.rnd(1) * 6) * 0.012, tuck = bk && drive ? st01(X.sp0, 12, 26) : 0;
    /* 몸은 굽이의 바깥으로, 고개는 안으로. 밟으면 뒤로, 세우면 앞으로 쏠린다 */
    N.pq.multiply(eq(q0, 0.12 * tuck, 0, lat * 0.3)); eq(q0, br - acc * 0.7 + 0.22 * tuck + jig * 2, 0, bk ? -lat * 0.4 : lat); N.cq.premultiply(q0); if (tuck) N.pel.z -= 0.03 * tuck; gaze(m, s, dt, X, drive ? 0.25 : 0.8); headOn(N, X.hp - acc * 0.4 + 0.02 * tuck, X.hy + (drive ? clamp(rv * 0.25, -0.3, 0.3) : 0), -lat * 0.8);
    if (Math.abs(vy) > 0.001) {                                 // 겨누느라 뿌리가 돌았다: 하체는 차를 보고 윗몸만 겨눈 쪽으로
      eq(q1, 0, vy, 0); N.pel.applyQuaternion(q1); N.pq.premultiply(q1); for (let k = 0; k < 2; k++) { N.P[k].applyQuaternion(q1); N.Q[k].premultiply(q1); N.L[k].applyQuaternion(q1); }
      eq(q0, 0, vy * lerp(1, 0.32, aim), 0); N.cq.premultiply(q0); N.hq.premultiply(eq(q0, 0, vy * (1 - aim), 0));
      if (!drive) for (let k = 2; k < 4; k++) { eq(q1, 0, vy * (1 - aim), 0); N.P[k].applyQuaternion(q1); N.Q[k].premultiply(q1); N.L[k].applyQuaternion(q1); }
    }
    if (drive && v && v.K.axis) wheel(p, m, v, i, N, X, vy, sc, bk, t);
    else if (!drive) {
      if (aim > 0.01) {                                         // 창밖으로 쏜다: 엉덩이를 들고 바깥으로 몸을 내민다
        const sx = v && v.K.seats[i][0] < 0 ? -1 : 1, out = bk ? 0 : aim; _a.set(sx * 0.1 * out, 0.05 * aim, 0.02).applyQuaternion(eq(q0, 0, vy, 0)); N.pel.add(_a); _b.set(0, 0, 1).applyQuaternion(q0); N.cq.premultiply(q1.setFromAxisAngle(_b, -sx * 0.24 * out)); N.cq.premultiply(eq(q0, 0.1 * aim, -0.18 * aim, 0)); N.hw[0] *= 1 - aim; N.hw[1] *= 1 - aim;
      } else if (!bk && !s.weapon) { N.P[2].set(-0.15, Y + 0.12, 0.3); }
      if (!bk) { const g = 0.5 + 0.5 * Math.sin(t * 0.33 + m.rnd(3) * 6); if (!s.weapon || g > 0.5) { const o = st01(g, 0.5, 0.75) * (1 - aim); } }
      N.gun = s.weapon ? (aim > 0.5 ? 0 : 1) : 0;
    }
    if (drive) N.gun = 2; m.grip[0] = drive ? 'fist' : s.weapon ? 'grip' : 'open'; m.grip[1] = drive ? 'fist' : 'open'; if (!drive && s.weapon) m.grip[1] = 'support';
  }
  /* 두 손을 운전대에. 고리는 v.steer × ratio만큼 돈다. 손은 고리를 따라 돌다가 너무 멀리 가면 하나씩 놓아 다시 잡는다 */
  function wheel(p, m, v, i, N, X, vy, sc, bk, t) {
    const A = v.K.axis, S = v.K.seats[i], an = (v.steer || 0) * (v.K.ratio || 1), H = X.hd || (X.hd = [{ o: 0, u: 1, f: 0 }, { o: 0, u: 1, f: 0 }]); AX.set(A[1][0], A[1][1], A[1][2]).normalize(); PX.set(A[0][0] - S[0], A[0][1] - S[3], A[0][2] - S[2]);
    eq(q1, 0, vy, 0); const put = (k) => { N.P[2 + k].multiplyScalar(1 / sc).applyQuaternion(q1); N.Q[2 + k].premultiply(q1); N.L[2 + k].applyQuaternion(q1); };
    for (let k = 0; k < 2; k++) {
      const sd = k ? 1 : -1;
      if (bk) { _a.set(sd * 0.3, 1.112, 0.352).sub(_b.fromArray(A[0])).applyAxisAngle(AX, an).add(PX); N.P[2 + k].copy(_a); _c.set(sd, 0.05, -0.2).applyAxisAngle(AX, an); _a.set(-sd * 0.12, 0.1, 1); _b.set(sd * 0.1, 1, -0.05); N.P[2 + k].addScaledVector(_a.normalize(), -0.085).addScaledVector(_b, 0.03); RIG.handQ(N.Q[2 + k], _a, _b); N.L[2 + k].set(sd * 0.85, -0.45, -0.3); put(k); continue; }
      /* 고리 위의 각: 0 왼쪽(3시), 위가 +. 쉴 때 왼손은 10시, 오른손은 2시 */
      const R = v.K.rim || 0.17, base = k ? 0.42 : PI - 0.42, q = H[k], ot = H[1 - k]; UX.set(1, 0, 0).addScaledVector(AX, -AX.x).normalize(); WX.crossVectors(UX, AX).normalize(); if (WX.y < 0) WX.negate();
      const d = -an; let rel = q.o + d; if (q.u >= 1 && Math.abs(rel) > 1.15 && ot.u >= 1) { q.u = 0; q.f = rel; } if (q.u < 1) { q.u = Math.min(1, q.u + 0.07); rel = lerp(q.f, 0, smooth(q.u)); q.o = rel - d; }
      const th = base + rel, lift = q.u < 1 ? Math.sin(PI * q.u) * 0.05 : 0; _c.copy(PX).addScaledVector(UX, Math.cos(th) * R).addScaledVector(WX, Math.sin(th) * R); _d.copy(UX).multiplyScalar(-Math.sin(th)).addScaledVector(WX, Math.cos(th));      // _d: 고리의 접선
      _b.copy(AX).multiplyScalar(0.55).add(_a.copy(UX).multiplyScalar(Math.cos(th)).addScaledVector(WX, Math.sin(th)).multiplyScalar(0.7)).normalize(); _a.copy(AX).multiplyScalar(-0.75).add(V0.set(-sd * 0.3, 0.35, 0.5)).addScaledVector(_d, -_a.dot(_d)).normalize();
      N.P[2 + k].copy(_c).addScaledVector(_a, -0.085).addScaledVector(_b, 0.028 + lift).addScaledVector(AX, lift); RIG.handQ(N.Q[2 + k], _a, _b); N.L[2 + k].set(sd * 0.75, -0.75, -0.15); put(k);
    }
    N.hw[0] = N.hw[1] = 1;
  }
  const V0 = V();

  /* ───── 환호와 손짓 ───── 다리와 골반은 걸음 켜의 자세를 그대로 쓰고 윗몸만 바꾼다 */
  function cheer(p, m, s, dt, N, X) {
    K.read(p.T, N); N.hw[0] = N.hw[1] = 1; const t = X.t + m.rnd(4) * 3, gun = !!s.weapon, kd = s.cheerKind || (s.low !== undefined && gun ? 'gun' : ['fist', 'arms', 'clap', 'calm'][(m.rnd(5) * 4) | 0]), beat = t * (kd === 'clap' ? 1 : 1.55 + 0.3 * m.rnd(6)), u = fr(beat), hop = kd === 'calm' ? 0 : Math.pow(Math.sin(PI * u), 2);
    if (kd === 'calm') {                                        // 숨을 고르며 두 손을 허리에 얹고 고개를 끄덕인다
      const br = Math.sin(t * 2.1); N.cq.multiply(eq(q0, 0.02 * br - 0.04, 0.08 * Math.sin(t * 0.5), 0)); headOn(N, 0.1 * Math.max(0, Math.sin(t * 1.1)) * Math.sin(t * 6) - 0.05, 0.35 * Math.sin(t * 0.55), 0.04); frames(N, p.sex);
      for (let i = gun ? 1 : 0; i < 2; i++) { const sd = i ? 1 : -1; _a.set(sd * 0.205, 0.165, -0.05).applyQuaternion(N.pq).add(N.pel); N.P[2 + i].copy(_a); _a.set(-sd * 0.28, -0.5, 0.8).applyQuaternion(N.pq); _b.set(sd, 0.3, 0.3).applyQuaternion(N.pq); RIG.handQ(N.Q[2 + i], _a, _b); N.L[2 + i].set(sd, 0.05, -0.55).applyQuaternion(N.pq); }
      if (gun) N.hw[0] = 0; m.grip[0] = m.grip[1] = 'open'; return;
    }
    const dip = kd === 'clap' ? 0.012 : 0.05; N.pel.y -= dip * (1 - hop) + 0.01; N.cq.multiply(eq(q0, lerp(0.1, -0.16, hop), 0.12 * Math.sin(beat * PI) * (kd === 'clap' ? 0.4 : 1), 0.05 * Math.sin(beat * PI))); headOn(N, lerp(0.08, -0.24, hop), 0.1 * Math.sin(t * 0.8), 0.06 * Math.sin(beat * PI)); frames(N, p.sex);
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1; let y = 0, h = 0;
      if (kd === 'clap') { const c = fr(t * 3.1), o = Math.abs(Math.cos(PI * c)); limb(N, 2 + i, 0.03 + 0.085 * o, 0.1 + (i ? 0.02 : 0), 0.36, -0.3, 0.7, 0.65, 0.95, 0.15, 0.1, 0.8, -0.7, -0.2); m.grip[i] = 'flat'; continue; }
      const up = kd === 'arms' || i === 0, k = up ? lerp(0.35, 1, hop) : 0; if (up) { limb(N, 2 + i, 0.27 - 0.03 * hop, lerp(0.5, 0.74, k), lerp(0.2, 0.06, k), -0.05, 1, 0.12, kd === 'gun' ? 1 : 0.6, 0.05, kd === 'gun' ? 0 : -0.7, 0.8, -0.35, 0.35); } else { limb(N, 2 + i, 0.24, lerp(0.02, 0.12, hop), 0.26, -0.35, 0.55, 0.75, 0.75, 0.35, 0.2, 0.7, -0.7, -0.5); }
      m.grip[i] = kd === 'arms' ? 'open' : 'fist';
    }
    if (gun) { N.gun = 1; m.grip[0] = 'grip'; }
  }
  /* s.emote: 'wave' 손 흔들기, 'point' 가리키기(s.emoteYaw·emotePitch), 'come' 손짓해 부르기, 'salute' 경례, 'stop' 멈춰, 'ok' 엄지, 'clap'·'calm'·'arms'·'fist' 환호 */
  function emote(p, m, s, dt, N, X) {
    const e = s.emote; if (e === 'clap' || e === 'calm' || e === 'arms' || e === 'fist') { ES.weapon = s.weapon; ES.cheerKind = e; return cheer(p, m, ES, dt, N, X); }
    K.read(p.T, N); const t = X.t, i = s.weapon ? 1 : 0, sd = i ? 1 : -1; N.hw[i] = 1; N.hw[1 - i] = s.weapon ? 0 : 0;
    if (e === 'point') {
      const y = clamp(s.emoteYaw === undefined ? sd * 0.35 : s.emoteYaw, -1.6, 1.6), pt = clamp(s.emotePitch || 0, -0.9, 0.9), jab = 0.02 * Math.sin(t * 7) * st01(t, 0.35, 0.5) * (1 - st01(t, 0.9, 1.4)); N.cq.premultiply(eq(q0, 0.03, y * 0.35, 0)); N.hq.premultiply(eq(q0, -pt * 0.6, y * 0.75, 0)); frames(N, p.sex);
      _a.set(Math.sin(y) * Math.cos(pt), Math.sin(pt), Math.cos(y) * Math.cos(pt)); N.P[2 + i].copy(TT.S[i]).addScaledVector(_a, 0.525 + jab); N.P[2 + i].y += 0.03; _b.set(sd * 0.75, 0.65, 0); RIG.handQ(N.Q[2 + i], _a, _b); N.L[2 + i].set(sd * 0.6, -1, 0); m.grip[i] = 'point'; return;
    }
    if (e === 'salute') { headOn(N, -0.03, 0, 0); frames(N, p.sex); _a.set(sd * 0.085, 0.075, 0.105).applyQuaternion(N.hq).add(TT.hed); _b.set(-sd * 0.55, 0.78, 0.12); N.P[2 + i].copy(_a).addScaledVector(_b.normalize(), -0.15); _a.set(sd * 0.55, 0.5, 0.65); RIG.handQ(N.Q[2 + i], _b, _a); N.L[2 + i].set(sd, -0.2, 0.15); m.grip[i] = 'flat'; return; }
    if (e === 'come') { const a = Math.sin(t * TAU * 1.15), k = 0.5 + 0.5 * a; N.cq.multiply(eq(q0, -0.03 * k, -sd * 0.12, 0)); headOn(N, 0.06 * k - 0.05, 0); frames(N, p.sex); limb(N, 2 + i, 0.26 - 0.04 * k, lerp(0.2, 0.36, k), lerp(0.44, 0.24, k), -0.1, lerp(0.35, 0.9, k), lerp(0.9, -0.35, k), 0.1, lerp(-0.9, 0.35, k), lerp(0.35, 0.9, k), 0.75, -0.8, -0.1); m.grip[i] = 'flat'; return; }
    if (e === 'stop') { const j = st01(t, 0.3, 0.42) * (1 - st01(t, 0.5, 0.85)); N.cq.multiply(eq(q0, 0.02 * j, -sd * 0.16, 0)); headOn(N, 0.05 + 0.03 * j, sd * 0.05, 0); frames(N, p.sex); limb(N, 2 + i, 0.14, 0.2, 0.41 + 0.035 * j, -0.04, 1, 0.12, 0.05, 0.12, -1, 0.75, -0.75, -0.1); m.grip[i] = 'flat'; return; }
    if (e === 'ok') { const j = st01(t, 0.3, 0.42) * (1 - st01(t, 0.5, 0.85)), nd = Math.sin((t - 0.4) * 9) * st01(t, 0.4, 0.55) * (1 - st01(t, 0.95, 1.2)); N.cq.multiply(eq(q0, 0.02 * j, -sd * 0.1, sd * 0.03)); headOn(N, 0.1 * nd - 0.02, sd * 0.08, -sd * 0.05); frames(N, p.sex); limb(N, 2 + i, 0.18, 0.05 + 0.02 * j, 0.33 + 0.045 * j, -0.2, 0.22, 1, 1, 0.05, 0.15, 0.6, -0.85, -0.3); m.grip[i] = 'thumb'; return; }
    const a = Math.sin(t * TAU * 1.55), b = Math.sin(t * TAU * 1.55 - 0.9); N.cq.multiply(eq(q0, -0.03, 0, sd * 0.05)); headOn(N, -0.04, 0, -sd * 0.05); frames(N, p.sex); limb(N, 2 + i, 0.33 + 0.115 * a, 0.62 - 0.02 * Math.abs(a), 0.13, 0.3 * b, 1, 0.05, 0.06, 0.05, -1, 0.9, -0.8, 0.1); m.grip[i] = 'flat';
  }
  const ES = { weapon: null, cheerKind: '' };

  Object.assign(MOVES, { air: { dur: 0.16, fn: air }, fall: { dur: 0.6, fn: fall }, hang: { dur: 0.55, fn: hang }, roll: { dur: 0.12, fn: roll }, slide: { dur: 0.2, fn: slide }, vault: { dur: 0.14, fn: vault }, climb: { dur: 0.16, fn: climb }, swim: { dur: 0.55, fn: swim }, seat: { dur: 0.3, fn: seat }, cheer: { dur: 0.4, fn: cheer }, emote: { dur: 0.36, fn: emote } });
})();
