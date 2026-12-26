/* 잿빛 고리 · pmacts — 몸 전체가 달라지는 동작의 바탕(G.PM.acts)과 땅에서 하는 동작들: 엎드리기·포복, 기절해 기기, 일으켜 주기.
   물·하늘·차·담은 pmacts2.js, 충격과 절뚝임은 pmreact.js, 쓰러짐은 pmfall.js.
   동작 하나 = G.PM.MOVES[이름] = { dur 섞는 시간(초), fn(p, m, s, dt, N, X) }: 열쇠 자세 N(아래 Key)을 채운다. 한 동작에서 다른 동작으로 갈 때 거치는 몸짓은 G.PM.VIA['앞>뒤'] = { T, k: 길(track) }.
   바뀌는 순간 지금 자세와 새 자세의 차이를 적어 두고 그 차이를 줄여 가므로 어디서 바뀌어도 튀지 않는다.
   이 켜가 끝난 뒤 남기는 것:  m.st 지금 동작('ground'면 이 켜는 쉰다), m.act 0~1 이 켜가 몸을 차지한 만큼,
     m.busy = [오른손, 왼손] 0~1: 이 동작이 그 손을 쓴다(1이면 총을 쥘 수 없다. arms 켜는 (1 - busy)만큼만 손을 옮긴다. 어겨도 react 켜가 끝에서 되돌린다)
     m.gunAt 0 총은 arms 켜가 정한다, 1 오른손에 들려 있다, 2 등에 멨다 */
(function () {
  'use strict';
  const G = window.G, PM = G.PM, RIG = G.RIG, V3 = THREE.Vector3, Q4 = THREE.Quaternion, clamp = G.clamp, PI = Math.PI, TAU = PI * 2, D = PI / 180;
  const V = (x, y, z) => new V3(x || 0, y || 0, z || 0), lerp = (a, b, k) => a + (b - a) * k, smooth = (t) => t * t * (3 - 2 * t), st01 = (x, a, b) => smooth(clamp((x - a) / (b - a), 0, 1)), kOf = PM.kOf, fr = (x) => x - Math.floor(x);
  const EU = new THREE.Euler(), eq = (q, x, y, z) => q.setFromEuler(EU.set(x, y || 0, z || 0, 'YXZ')), ed = (q, a, b, c) => eq(q, a * D, b * D, c * D);      // 끄덕임(+ 앞으로 숙임), 돌림(+ 왼쪽), 기울임
  const _a = V(), _b = V(), _c = V(), _d = V(), q0 = new Q4(), q1 = new Q4(), q2 = new Q4(), QI = new Q4(), FWD = V(0, 0, 1);

  /* ───── 열쇠 자세 ───── 끝마디 넷 [오른발, 왼발, 오른손, 왼손]: P 발목·손목 자리, Q 발·손의 방향, L 무릎·팔꿈치가 향하는 쪽 */
  class Key {
    constructor() {
      const v4 = () => [V(), V(), V(), V()];
      this.pel = V(0, 0.955, 0); this.pq = new Q4(); this.cq = new Q4(); this.hq = new Q4(); this.no = V(); this.P = v4(); this.Q = [new Q4(), new Q4(), new Q4(), new Q4()]; this.L = v4(); this.toe = [0, 0]; this.hw = [0, 0]; this.gun = 0; this.low = false;
    }
    copy(k) { this.pel.copy(k.pel); this.pq.copy(k.pq); this.cq.copy(k.cq); this.hq.copy(k.hq); this.no.copy(k.no); for (let i = 0; i < 4; i++) { this.P[i].copy(k.P[i]); this.Q[i].copy(k.Q[i]); this.L[i].copy(k.L[i]); } this.toe[0] = k.toe[0]; this.toe[1] = k.toe[1]; this.hw[0] = k.hw[0]; this.hw[1] = k.hw[1]; this.gun = k.gun; this.low = k.low; return this; }
  }
  function read(T, N) {                                         // 관절 자세에서 열쇠를 되읽는다(걸음 켜가 만든 자세에서 이어 갈 때)
    N.pel.copy(T.pel); N.pq.copy(T.pq); N.cq.copy(T.cq); N.hq.copy(T.hq); N.no.copy(T.no);
    for (let i = 0; i < 2; i++) { N.P[i].copy(T.A[i]); N.Q[i].copy(T.ftq[i]); N.L[i].set(0, 0, 1).applyQuaternion(T.tq[i]); N.P[2 + i].copy(T.W[i]); N.Q[2 + i].copy(T.hdq[i]); N.L[2 + i].set(0, 0, -1).applyQuaternion(T.uq[i]); N.toe[i] = T.toe[i]; N.hw[i] = 0; }
    N.gun = 0; N.low = false; return N;
  }
  /* 어깨는 팔을 따라 움직인다: 멀리 뻗으면 앞으로 나가고 팔을 들면 으쓱 올라간다 */
  function shrug(T, i, W, sex) {
    const J = RIG.BUILD[sex ? 1 : 0], S = T.S[i], R = J.AL1 + J.AL2; _d.subVectors(W, S); const l = _d.length() || 1e-4; _d.multiplyScalar(1 / l); _c.set(0, 1, 0).applyQuaternion(T.cq);
    const up = Math.max(0, _d.dot(_c) + 0.15) * 0.045, out = clamp(l - R * 0.93, 0, 0.055); S.addScaledVector(_c, up).addScaledVector(_d, out);
  }
  /* 땅에 붙어 움직일 때: 굽은 무릎·팔꿈치가 땅속에 들지 않게, 관절이 나가는 쪽을 그만큼만 옆으로 돌린다. pole을 고쳐 쓴다 */
  const ha = V(), hu = V(), hv = V(), hm = V();
  function above(p, m, at, to, l1, l2, pole, r) {
    ha.subVectors(to, at); const len = Math.min(ha.length(), l1 + l2 - 0.002) || 1e-3; ha.normalize(); const cs = clamp((l1 * l1 + len * len - l2 * l2) / (2 * l1 * len), -1, 1), R = l1 * Math.sqrt(1 - cs * cs); if (R < 0.01) return;
    hu.set(0, 1, 0).addScaledVector(ha, -ha.y); const uy = hu.length(); if (uy < 0.05) return; hu.multiplyScalar(1 / uy); hv.crossVectors(ha, hu); hm.copy(at).addScaledVector(ha, l1 * cs); let c = pole.dot(hu), s = pole.dot(hv); const l = Math.hypot(c, s) || 1; c /= l; s /= l;
    const kx = hm.x + R * (hu.x * c + hv.x * s), kz = hm.z + R * (hu.z * c + hv.z * s), need = (r + PM.floor(p, m, kx, kz) - hm.y) / (R * uy); if (c >= need) return; const c2 = Math.min(need, 1), s2 = Math.sqrt(1 - c2 * c2) * (s < 0 ? -1 : 1); pole.copy(hu).multiplyScalar(c2).addScaledVector(hv, s2);
  }
  /* 무릎·팔꿈치가 도는 빠르기를 눌러 확 뒤집히지 않게 한다. 지난번에 나가 있던 쪽(H: 어미 틀에서 본 것)에서 이번 쪽으로 1초에 15라디안까지만 */
  function ease(H, j, pq, at, to, pole, dt, jump) {
    const h = H[j] || (H[j] = V()); ha.subVectors(to, at).normalize(); pole.addScaledVector(ha, -pole.dot(ha)); if (pole.lengthSq() < 1e-8) pole.copy(h).applyQuaternion(pq).addScaledVector(ha, 0); pole.normalize();
    if (h.lengthSq() > 0 && !jump) { hu.copy(h).applyQuaternion(pq); hu.addScaledVector(ha, -hu.dot(ha)); if (hu.lengthSq() > 0.01) { hu.normalize(); hv.crossVectors(ha, hu); const c = hu.dot(pole), s = hv.dot(pole), an = Math.atan2(s, c), mx = 15 * dt; if (Math.abs(an) > mx) { const b = Math.sign(an) * mx; pole.copy(hu).multiplyScalar(Math.cos(b)).addScaledVector(hv, Math.sin(b)); } } }
    q2.copy(pq).invert(); h.copy(pole).applyQuaternion(q2);
  }
  /* 다리가 다 펴질 즈음에는 끝을 살짝 덜 뻗는다(많아야 2.4 cm): 곧은 다리가 굽기 시작할 때 무릎이 한 번에 튀어나오지 않게 */
  function soft(at, to, L) { ha.subVectors(to, at); const d = ha.length(), e = L - 0.024; if (d > e) to.copy(at).addScaledVector(ha, (L - 0.024 * Math.exp(-(d - e) / 0.024)) / d); }
  function solve(T, N, sex, p, m, H, dt) {
    T.pel.copy(N.pel); T.pq.copy(N.pq); T.cq.copy(N.cq); T.hq.copy(N.hq); T.no.copy(N.no); RIG.trunk(T, sex); const J = RIG.BUILD[sex ? 1 : 0];
    for (let i = 0; i < 2; i++) { T.A[i].copy(N.P[i]); T.ftq[i].copy(N.Q[i]); T.toe[i] = N.toe[i]; soft(T.H[i], T.A[i], J.TH + J.ANK); if (N.low) above(p, m, T.H[i], T.A[i], J.TH, J.ANK, LP.copy(N.L[i]), 0.062); else LP.copy(N.L[i]); ease(H, i, T.pq, T.H[i], T.A[i], LP, dt, m.jump); RIG.leg(T, i, LP, sex); T.W[i].copy(N.P[2 + i]); T.hdq[i].copy(N.Q[2 + i]); shrug(T, i, T.W[i], sex); if (N.low) above(p, m, T.S[i], T.W[i], J.AL1, J.AL2, LP.copy(N.L[2 + i]), 0.045); else LP.copy(N.L[2 + i]); ease(H, 2 + i, T.cq, T.S[i], T.W[i], LP, dt, m.jump); RIG.arm(T, i, LP, sex); }
  }
  const LP = V();

  /* ───── 숫자로 적는 자세와 길 ─────
     적는 법(모두 뿌리 틀, 각은 도): p 골반 [x, y, z], a·c·h 골반·가슴·머리의 [끄덕임, 돌림, 기울임](어미가 아니라 뿌리에 견준 각),
     r·l 오른발·왼발 = F(…) 또는 I(…), rk·lk 무릎이 향하는 쪽, wr·wl 손목 자리, dr·dl 손가락이 뻗는 쪽, br·bl 손등이 보는 쪽, er·el 팔꿈치가 향하는 쪽,
     toe [오, 왼] 발가락 꺾임, hw [오, 왼] 이 손을 이 자세가 쓴다, wd [오, 왼] 배의 상처를 누른다. 안 적은 것은 앞 열쇠에서 이어받는다 */
  const NC = 66, LIMB = [12, 24, 36, 48];
  /* 발: x, z는 발바닥을 다 댔을 때의 발목 자리. 뒤꿈치를 들면(pitch +) 발볼을, 발끝을 들면 뒤꿈치를 축으로 돈다. y는 디딘 면의 높이 */
  function F(x, z, pitch, yaw, y) {
    ed(q0, pitch || 0, yaw || 0, 0); _a.set(0, 0, (pitch || 0) >= 0 ? 0.135 : -0.055); _b.set(Math.sin((yaw || 0) * D) * _a.z, 0.028, Math.cos((yaw || 0) * D) * _a.z).add(_c.set(x, y || 0, z)); _a.y = -0.062; _a.applyQuaternion(q0); _b.sub(_a);
    const o = _b.toArray(); _a.set(0, 0, 1).applyQuaternion(q0); o.push(_a.x, _a.y, _a.z); _a.set(0, 1, 0).applyQuaternion(q0); o.push(_a.x, _a.y, _a.z); return o;
  }
  /* 발등을 땅에 대고 발끝이 뒤를 향한 발(엎드리기, 무릎 꿇기). yaw + 는 발끝이 바깥으로 */
  const I = (x, z, yaw, y) => { const s = x < 0 ? -1 : 1, a = (yaw || 0) * D; return [x, 0.082 + (y || 0), z, s * Math.sin(a), -0.32, -Math.cos(a), s * Math.sin(a) * 0.5, -0.9, 0.1]; };
  const STAND = new Float32Array(NC); { const o = { p: [0, 0.94, 0], a: [2, 0, 0], c: [3, 0, 0], h: [0, 0, 0], r: F(-0.1, -0.02, 0, -7), l: F(0.1, 0.03, 0, 7), rk: [-0.1, 0, 1], lk: [0.1, 0, 1], wr: [-0.25, 0.9, 0.08], dr: [0.1, -1, 0.15], br: [-1, 0, 0.1], er: [-0.5, -0.1, -1], wl: [0.25, 0.9, 0.08], dl: [-0.1, -1, 0.15], bl: [1, 0, 0.1], el: [0.5, -0.1, -1], toe: [0, 0], hw: [0, 0], wd: [0, 0] }; put(STAND, o); }
  function put(C, o) {
    const w = (at, v) => { if (v) for (let i = 0; i < v.length; i++) C[at + i] = v[i]; };
    w(0, o.p); w(3, o.a); w(6, o.c); w(9, o.h); w(12, o.r); w(21, o.rk); w(24, o.l); w(33, o.lk); w(36, o.wr); w(39, o.dr); w(42, o.br); w(45, o.er); w(48, o.wl); w(51, o.dl); w(54, o.bl); w(57, o.el); w(60, o.toe); w(62, o.hw); w(64, o.wd); return C;
  }
  const pose = (o, base) => put(new Float32Array(base || STAND), o);
  /* 길: [[때(0~1), 자세], …] 앞 열쇠에서 이어받고, 열쇠 사이는 매끈한 곡선(단조 에르미트)으로 잇는다 */
  function track(list, base) {
    let c = base || STAND; const t = [], k = []; for (const e of list) { c = e[1] instanceof Float32Array ? e[1] : pose(e[1], c); t.push(e[0]); k.push(c); }
    const n = t.length, g = k.map(() => new Float32Array(NC));
    for (let i = 1; i < n - 1; i++) for (let j = 0; j < NC; j++) { const a = (k[i][j] - k[i - 1][j]) / (t[i] - t[i - 1]), b = (k[i + 1][j] - k[i][j]) / (t[i + 1] - t[i]); g[i][j] = a * b <= 0 ? 0 : (2 * a * b) / (a + b); }
    return { t: t, k: k, g: g };
  }
  const CH = new Float32Array(NC), C2 = new Float32Array(NC);
  function sample(tk, u, C) {
    C = C || CH; const t = tk.t, n = t.length; if (u <= t[0]) { C.set(tk.k[0]); return C; } if (u >= t[n - 1]) { C.set(tk.k[n - 1]); return C; }
    let i = 0; while (u > t[i + 1]) i++; const h = t[i + 1] - t[i], x = (u - t[i]) / h, x2 = x * x, x3 = x2 * x, a = 2 * x3 - 3 * x2 + 1, b = x3 - 2 * x2 + x, c = 3 * x2 - 2 * x3, d = x3 - x2, k0 = tk.k[i], k1 = tk.k[i + 1], g0 = tk.g[i], g1 = tk.g[i + 1];
    for (let j = 0; j < NC; j++) C[j] = a * k0[j] + b * h * g0[j] + c * k1[j] + d * h * g1[j]; return C;
  }
  const mixC = (A, B, w, C) => { C = C || CH; for (let j = 0; j < NC; j++) C[j] = A[j] + (B[j] - A[j]) * w; return C; };
  /* 상처를 누른 손(오른손 기준). 허리 틀에서 */
  const WP = V(-0.055, 0.035, 0.15), WZ = V(0.94, -0.22, 0.02), WY = V(0.12, 0.1, 1);
  const TT = new RIG.Joints();
  function build(C, N, sex) {                                   // 숫자 → 열쇠 자세
    N.pel.set(C[0], C[1], C[2]); ed(N.pq, C[3], C[4], C[5]); ed(N.cq, C[6], C[7], C[8]); ed(N.hq, C[9], C[10], C[11]); N.no.set(0, 0, 0); N.gun = 0; N.low = true;
    for (let i = 0; i < 4; i++) { const o = LIMB[i]; N.P[i].set(C[o], C[o + 1], C[o + 2]); _a.set(C[o + 3], C[o + 4], C[o + 5]); _b.set(C[o + 6], C[o + 7], C[o + 8]); RIG.handQ(N.Q[i], _a, _b); N.L[i].set(C[o + 9], C[o + 10], C[o + 11]); }
    N.toe[0] = C[60] * D; N.toe[1] = C[61] * D; N.hw[0] = C[62]; N.hw[1] = C[63];
    for (let i = 0; i < 2; i++) if (C[64 + i] > 0.001) wound(N, i, C[64 + i], sex);
    return N;
  }
  function wound(N, i, w, sex) {
    const s = i ? -1 : 1; TT.pel.copy(N.pel); TT.pq.copy(N.pq); TT.cq.copy(N.cq); TT.hq.copy(N.hq); RIG.trunk(TT, sex);
    _a.set(WP.x * s, WP.y, WP.z - (sex ? 0 : 0.012)).applyQuaternion(TT.sq).add(TT.spi); N.P[2 + i].lerp(_a, w); _a.set(WZ.x * s, WZ.y, WZ.z).applyQuaternion(TT.sq); _b.set(WY.x * s, WY.y, WY.z).applyQuaternion(TT.sq); RIG.handQ(q1, _a, _b); N.Q[2 + i].slerp(q1, w);
    _a.set(-0.9 * s, -0.25, -0.35).applyQuaternion(TT.sq); N.L[2 + i].lerp(_a, w); N.hw[i] = Math.max(N.hw[i], w);
  }

  /* ───── 디딤 ───── 손·발을 세상에 못 박아 두고, 차례가 되면 들어서 다음 자리로 옮긴다: 어느 쪽으로 움직이거나 돌아도 미끄러지지 않는다 */
  class Pin { constructor() { this.w = V(); this.f = V(); this.o = V(); this.u = 1; this.T = 0.3; this.on = false; this.lift = 0; } }
  /* go: 지금 들 차례인가, home: 쉴 때의 자리, lead: 디딘 채 지나갈 시간의 절반(초), T: 옮기는 데 걸리는 시간, up: 드는 높이 → q.o에 지금 자리(뿌리 틀) */
  function pin(p, m, q, home, go, lead, T, up, far, dt) {
    const wz = m.yr, tx = home.x + clamp((m.vx + wz * home.z) * lead, -0.3, 0.3), tz = home.z + clamp((m.vz - wz * home.x) * lead, -0.3, 0.3);      // 도는 몸에서는 자리마다 땅이 지나가는 빠르기가 다르다
    if (!q.on || m.jump) { q.on = true; q.u = 1; q.o.set(home.x, home.y + PM.floor(p, m, home.x, home.z), home.z); PM.toWorld(p, m, q.o, q.w); q.lift = 0; return q.o; }
    PM.toRoot(p, m, q.w, q.o);
    if (q.u >= 1 && (go || Math.hypot(q.o.x - home.x, q.o.z - home.z) > far)) { q.u = 0; q.T = T; q.f.copy(q.w); }
    if (q.u < 1) {
      q.u = Math.min(1, q.u + dt / q.T); const k = smooth(q.u); PM.toRoot(p, m, q.f, _a); _b.set(tx, home.y + PM.floor(p, m, tx, tz), tz); q.lift = Math.sin(PI * q.u) * up; q.o.copy(_a).lerp(_b, k); q.o.y += q.lift;
      if (q.u >= 1) { q.lift = 0; q.o.copy(_b); PM.toWorld(p, m, q.o, q.w); }
    }
    return q.o;
  }
  /* 몸이 놓인 땅의 기울기(앞뒤·좌우 r m를 이따금 잰다) → X.gq */
  function slope(p, m, X, dt, r) {
    if (!X.gq) { X.gq = new Q4(); X.gt = new Q4(); X.gc = 0; X.gh = 0; }
    if ((X.gc -= dt) <= 0 || m.jump) { X.gc = 0.12; const f = PM.floor(p, m, 0, r), b = PM.floor(p, m, 0, -r * 1.6), l = PM.floor(p, m, r * 0.6, -0.2), g = PM.floor(p, m, -r * 0.6, -0.2); eq(X.gt, clamp(-Math.atan2(f - b, 2.6 * r), -0.75, 0.75), 0, clamp(Math.atan2(l - g, 1.2 * r), -0.6, 0.6)); X.gh = 0; if (m.jump) X.gq.copy(X.gt); }
    X.gq.slerp(X.gt, kOf(9, dt)); return X.gq;
  }
  function tilt(N, q, feet) { N.pel.applyQuaternion(q); N.pq.premultiply(q); N.cq.premultiply(q); N.hq.premultiply(q); for (let i = feet ? 0 : 2; i < 4; i++) { N.P[i].applyQuaternion(q); N.L[i].applyQuaternion(q); } for (let i = 0; i < 4; i++) N.Q[i].premultiply(q); }
  /* 머리가 보는 쪽: 알려 주면 그쪽을, 아니면 이따금 둘레를 살핀다 */
  function gaze(m, s, dt, X, amp) {
    if ((X.lt = (X.lt || 0) - dt) <= 0) { X.lt = 0.9 + Math.random() * 2.6; X.ly = (Math.random() * 2 - 1) * amp; X.lp = (Math.random() - 0.5) * 0.16; }
    const ty = s.headYaw !== undefined ? clamp(s.headYaw, -1.2, 1.2) : s.aim ? 0 : X.ly, tp = s.aim ? -(s.pitch || 0) * 0.8 : s.headPitch || X.lp; X.hy = (X.hy || 0) + (ty - (X.hy || 0)) * kOf(6, dt); X.hp = (X.hp || 0) + (tp - (X.hp || 0)) * kOf(6, dt);
  }
  const headOn = (N, x, y, z) => { N.hq.multiply(eq(q0, x, y, z || 0)); };
  /* 오른손에 든 총의 자리 → m.gun(react 켜가 부른다) */
  function inHand(T, out, q, id) {
    const h = T.hdq[0], z = id && PM.kitOf && PM.kitOf(id).T.r; if (z) { q.copy(z.q).invert().premultiply(h); out.copy(z.p).applyQuaternion(q).negate().add(T.W[0]); return; }      // 총마다 재어 둔 손잡이 자리(pmarms.js)
    out.set(0, -0.03, 0.078).applyQuaternion(h).add(T.W[0]); _a.set(0, -1, 0).applyQuaternion(h); _b.set(1, 0, 0).applyQuaternion(h); _c.set(0, 0, 1).applyQuaternion(h); m4.makeBasis(_a, _b, _c); q.setFromRotationMatrix(m4); }
  const m4 = new THREE.Matrix4();

  /* ───── 엎드리기 ───── 배와 골반을 땅에 붙이고 팔꿈치로 윗몸을 받친다. 다리는 벌리고 발끝은 바깥으로 */
  const PRONE = pose({ p: [0, 0.128, -0.6], a: [88, 0, 0], c: [68, 0, 0], h: [14, 0, 0], r: I(-0.23, -1.425, 38), l: I(0.23, -1.425, 38), rk: [-1, -0.3, 0.1], lk: [1, -0.3, 0.1],
    wr: [-0.12, 0.05, 0.3], dr: [0.62, -0.05, 0.75], br: [0, 1, 0.05], er: [-0.8, -0.85, 0.2], wl: [0.15, 0.05, 0.27], dl: [-0.66, -0.05, 0.7], bl: [0, 1, 0.05], el: [0.8, -0.85, 0.2], hw: [0, 0] });
  const CR = { a: V(-0.24, 0.082, -1.3), b: V(0.24, 0.082, -1.3), c: V(-0.17, 0.05, 0.27), d: V(0.17, 0.05, 0.27) };
  function prone(p, m, s, dt, N, X) {
    const mv = X.mv = lerp(X.mv === undefined ? 0 : X.mv, st01(m.v + Math.abs(m.yr) * 0.5, 0.06, 0.4), kOf(8, dt)), b = m.t * 1.55 + m.rnd(1) * 6, br = Math.sin(b), aim = X.aim = lerp(X.aim || 0, s.aim ? 1 : 0, kOf(9, dt)), v = m.v + Math.abs(m.yr) * 0.55, L = 0.62;
    const z = X.pins || (X.pins = [new Pin(), new Pin(), new Pin(), new Pin()]), T = clamp(L / Math.max(v, 0.2), 0.42, 1.7), c0 = X.cy || 0; X.cy = fr(c0 + (mv > 0.05 ? dt / T : 0));
    build(PRONE, N, p.sex);
    const at = (h) => mv > 0.12 && ((c0 < h && X.cy >= h) || (X.cy < c0 && (h >= c0 || h <= X.cy))), Ts = clamp(T * 0.5, 0.22, 0.6), lead = T * 0.31, ph = X.cy * TAU, sw = Math.sin(ph + 0.5), cw = Math.cos(ph + 0.5);
    /* 왼팔과 오른 무릎이 함께, 그다음 오른팔과 왼 무릎 */
    const q = [pin(p, m, z[0], CR.a, at(0.04), lead, Ts, 0.02, 0.32, dt), pin(p, m, z[1], CR.b, at(0.54), lead, Ts, 0.02, 0.32, dt), pin(p, m, z[2], CR.c, at(0.5), lead, Ts, 0.055, 0.3, dt), pin(p, m, z[3], CR.d, at(0), lead, Ts, 0.055, 0.3, dt)];
    const w = st01(mv, 0.02, 0.5);
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1, ap = clamp((q[i].z + 1.42) / 0.36, 0, 1); N.P[i].x = lerp(N.P[i].x, q[i].x + sd * 0.1 * ap, w); N.P[i].z = lerp(N.P[i].z, q[i].z, w); N.P[i].y = lerp(N.P[i].y, q[i].y, w);
      N.L[i].set(sd * (0.7 + 1.6 * ap * w), -1 + 0.95 * ap * w, 0.1 + 0.5 * ap * w); if (z[i].u < 1) N.toe[i] = 0;
      N.P[2 + i].lerp(q[2 + i], w * (1 - aim)); _a.set(-sd * (0.62 - 0.38 * w), -0.05, 0.8); _b.set(0, 1, 0.1); RIG.handQ(q1, _a, _b); N.Q[2 + i].slerp(q1, w);
    }
    /* 몸통: 당기는 팔 쪽으로 어깨가 나가고 골반은 반대로 굴러 무릎이 나올 틈을 낸다 */
    N.pel.x += 0.022 * sw * w; N.pel.y += 0.012 * Math.abs(cw) * w; N.pq.multiply(eq(q0, 0, 0.13 * sw * w, 0)); N.pq.premultiply(eq(q0, 0, -0.09 * cw * w, 0)); eq(q0, 0.02 * br * (1 - 0.6 * aim) + 0.07 * w, 0.12 * cw * w, 0); N.cq.premultiply(q0); N.cq.multiply(eq(q0, 0, -0.1 * sw * w, 0));
    N.cq.premultiply(eq(q0, -0.16 * aim * (1 - w) - clamp(s.pitch || 0, -0.3, 0.5) * 0.45 * aim, -0.1 * aim, 0));
    gaze(m, s, dt, X, 0.7); headOn(N, X.hp + 0.04 * w + 0.05 * aim, X.hy, 0.06 * sw * w); N.no.set(-0.015 * aim, 0, 0.012 * aim);
    tilt(N, slope(p, m, X, dt, 0.7), w < 0.5);
    N.gun = s.weapon && !(aim > 0.5) ? 1 : 0; N.hw[1] = w * (s.weapon ? 0.85 : 0); if (N.gun) N.hw[0] = 1 - aim;
    m.grip[0] = s.weapon ? 'grip' : 'flat'; m.grip[1] = 'flat';
  }

  /* ───── 기절 ───── 멈추면 두 무릎을 꿇고 주저앉아 한 손으로 땅을 짚고 다른 손으로 배의 상처를 누른다. 움직이면 네 발로 기되 다친 쪽 다리를 끈다 */
  const DOWN = pose({ p: [0.02, 0.315, -0.36], a: [44, 5, 3], c: [70, 12, -6], h: [66, -8, 8], r: I(-0.13, -0.47, 8), l: I(0.12, -0.44, 14), rk: [-0.25, -1, 0.9], lk: [0.28, -1, 0.9],
    wr: [-0.12, 0.3, 0], wl: [0.27, 0.055, 0.17], dl: [0.35, -0.1, 0.95], bl: [0, 1, 0.12], el: [0.75, 0.1, -0.8], hw: [1, 1], wd: [1, 0] });
  const CRAWL = pose({ p: [0, 0.485, -0.32], a: [82, 0, 0], c: [92, 0, 0], h: [58, 0, 0], r: I(-0.11, -0.74, 4), l: I(0.11, -0.74, 4), rk: [-0.12, -1, 0.75], lk: [0.12, -1, 0.75],
    wr: [-0.21, 0.055, 0.26], dr: [-0.12, -0.1, 0.98], br: [0, 1, 0.1], er: [-0.6, 0.1, -0.9], wl: [0.21, 0.055, 0.26], dl: [0.12, -0.1, 0.98], bl: [0, 1, 0.1], el: [0.6, 0.1, -0.9], hw: [1, 1], wd: [0, 0] });
  const KH = [V(-0.11, 0.082, -0.72), V(0.11, 0.082, -0.72), V(-0.2, 0.055, 0.24), V(0.21, 0.055, 0.24)];
  function down(p, m, s, dt, N, X) {
    const v = m.v + Math.abs(m.yr) * 0.4, mv = X.mv = lerp(X.mv || 0, st01(v, 0.05, 0.35), kOf(mvUp(v, X.mv), dt)), L = 0.66, T = clamp(L / Math.max(v, 0.25), 0.6, 1.9), z = X.pins || (X.pins = [new Pin(), new Pin(), new Pin(), new Pin()]), c0 = X.cy || 0, b = m.t * 2.5 + m.rnd(1) * 6, br = Math.sin(b), ache = Math.sin(m.t * 0.83 + m.rnd(2) * 6);
    X.cy = fr(c0 + (mv > 0.04 ? dt / T : 0)); const at = (h) => mv > 0.1 && ((c0 < h && X.cy >= h) || (X.cy < c0 && (h >= c0 || h <= X.cy))), Ts = clamp(T * 0.3, 0.2, 0.42), lead = T * 0.34;
    const w = smooth(mv); mixC(DOWN, CRAWL, w); build(CH, N, p.sex);
    /* 짚는 차례: 왼손 → 오른 무릎 → 오른손 → 왼 무릎(다친 쪽은 늦고 짧게 끌린다) */
    if (w > 0.02 || z[0].on) for (let i = 0; i < 4; i++) { const o = pin(p, m, z[i], KH[i], at([0.16, 0.72, 0.5, 0][i]), i === 1 ? lead * 0.8 : lead, i === 1 ? Ts * 1.25 : Ts, i > 1 ? 0.075 : i ? 0.006 : 0.03, 0.3, dt); N.P[i].lerp(o, i === 2 ? st01(w, 0.3, 1) : w); if (i > 1 && z[i].u < 1) { N.Q[i].multiply(eq(q0, 0.5 * Math.sin(PI * z[i].u) * w, 0, 0)); } }
    if (w < 0.02) for (const k of z) k.on = false;
    const lo = z[2].u >= 1 && z[3].u < 1 ? 1 : z[3].u >= 1 && z[2].u < 1 ? -1 : 0; X.sw = lerp(X.sw || 0, lo, kOf(7, dt));      // 짚은 팔 쪽으로 몸무게가 실린다
    N.pel.x += -0.028 * X.sw * w; N.pel.z += 0.02 * Math.sin(X.cy * TAU * 2) * w; N.pel.y -= 0.018 * Math.max(0, X.sw) * w; N.cq.premultiply(eq(q0, 0.045 * br * (1 - 0.6 * w) + 0.02 * ache, -0.09 * X.sw * w, 0)); N.cq.multiply(eq(q0, 0, 0.08 * X.sw * w, 0)); N.pq.multiply(eq(q0, 0, -0.07 * X.sw * w, 0));
    N.pel.y += 0.008 * br * (1 - w); gaze(m, s, dt, X, 0.35); headOn(N, 0.07 * br * (1 - w) + 0.09 * ache - 0.16 * w, X.hy * 0.6, 0.1 * ache);
    clearKnee(N, p.sex); tilt(N, slope(p, m, X, dt, 0.5), w < 0.5); N.gun = 2; m.grip[0] = w > 0.4 ? 'flat' : 'open'; m.grip[1] = 'flat';
  }
  const mvUp = (v, k) => (v > 0.05 ? 5 : 4);
  /* 무릎이 땅속에 들지 않게 골반을 조금 든다 */
  function clearKnee(N, sex) {
    const J = RIG.BUILD[sex ? 1 : 0]; let lo = 9; for (let i = 0; i < 2; i++) { _a.set(i ? J.HPX : -J.HPX, 0, 0).applyQuaternion(N.pq).add(N.pel); _b.copy(N.P[i]); RIG.ik(HA.copy(_a), _b, J.TH, J.ANK, N.L[i], KA, KB); lo = Math.min(lo, KA.y); }
    if (lo < 0.066) N.pel.y += (0.066 - lo) * 0.9;
  }
  const HA = V(), KA = V(), KB = V();
  /* 동료가 일으키는 동안: 바닥에 앉아 한 손으로 뒤를 짚고, 다른 손은 상처에. 끝나 갈수록 몸을 일으킨다 */
  const SITUP = pose({ p: [0, 0.125, -0.2], a: [-26, 0, 2], c: [6, 8, -4], h: [16, -4, 4], r: F(-0.17, 0.36, 0, -14), l: F(0.15, 0.56, -18, 16), rk: [-0.35, 1, 0.3], lk: [0.4, 1, 0.3], wl: [0.29, 0.055, -0.38], dl: [0.5, -0.1, -0.85], bl: [0, 1, -0.1], el: [0.6, 0, -0.8], wr: [-0.1, 0.25, 0], hw: [1, 1], wd: [1, 0] });
  function situp(p, m, s, dt, N, X) {
    const k = clamp(s.revK || 0, 0, 1), br = Math.sin(m.t * 2.2 + m.rnd(1) * 6), up = st01(k, 0.72, 1); build(SITUP, N, p.sex); eq(q0, 0.02 * br + 0.16 * up, 0, 0); N.cq.premultiply(q0); headOn(N, 0.03 * br - 0.12 * up, 0.12 * Math.sin(m.t * 0.7) - 0.25 * up, 0); wound(N, 0, 1, p.sex);
    tilt(N, slope(p, m, X, dt, 0.4), true); N.gun = 2; m.grip[0] = 'open'; m.grip[1] = 'flat';
  }
  /* 일으켜 주기: 한 무릎을 꿇고 몸을 숙여 두 손으로 상처를 누르고 감는다. 이따금 얼굴을 살핀다 */
  const HELP = pose({ p: [0, 0.47, -0.16], a: [22, -6, 0], c: [48, -4, 0], h: [52, 0, 0], r: F(-0.15, -0.6, 62, 0), l: F(0.17, 0.17, 0, 12), rk: [-0.25, -1, 0.7], lk: [0.35, 0.3, 1], toe: [58, 0], wr: [-0.1, 0.33, 0.45], dr: [0.35, -0.5, 0.75], br: [-0.3, 0.75, 0.6], er: [-0.8, -0.3, -0.35], wl: [0.1, 0.33, 0.47], dl: [-0.35, -0.5, 0.75], bl: [0.3, 0.75, 0.6], el: [0.85, -0.2, -0.3], hw: [1, 1] });
  function help(p, m, s, dt, N, X) {
    const t = m.t * 1.15 + m.rnd(3), u = fr(t / 3), pr = Math.sin(t * TAU), wrap = st01(u, 0.45, 0.52) * (1 - st01(u, 0.92, 1)), look = st01(u, 0.08, 0.16) * (1 - st01(u, 0.34, 0.42)); build(HELP, N, p.sex);
    const a = t * TAU * 1.1;                                    // 누르기 세 번, 손을 번갈아 돌려 감기 두 번
    N.P[2].x += -0.03 * wrap + 0.075 * Math.cos(a) * wrap; N.P[2].y += (0.02 * pr - 0.015) * (1 - wrap) + 0.06 * Math.sin(a) * wrap + 0.03 * wrap; N.P[2].z += 0.02 * Math.sin(a) * wrap;
    N.P[3].x += 0.03 * wrap - 0.02 * Math.cos(a) * wrap; N.P[3].y += (0.02 * pr - 0.015) * (1 - wrap) - 0.02 * Math.sin(a) * wrap; N.cq.premultiply(eq(q0, 0.035 * pr * (1 - wrap) - 0.05 * look, 0.04 * Math.cos(a) * wrap, 0)); headOn(N, -0.42 * look, 0.12 * Math.sin(m.t * 0.6) + 0.2 * look, 0.05 * look);
    clearKnee(N, p.sex); N.gun = 2; m.grip[0] = wrap > 0.5 ? 'grip' : 'flat'; m.grip[1] = 'flat';
  }

  /* ───── 거치는 몸짓 ───── */
  const VIA = {
    /* 서서 → 엎드리기: 한 발 뒤로 빼며 낮추고, 왼손이 먼저 땅을 짚고, 무릎이 닿고, 다리를 뒤로 밀어 눕는다 */
    'ground>prone': { T: 0.82, k: track([[0, { p: [0, 0.8, -0.05], a: [20, 0, 0], c: [32, 6, 0], h: [16, 0, 0], r: F(-0.12, -0.16, 30, -6), l: F(0.13, 0.1, 0, 8), rk: [-0.2, 0, 1], lk: [0.2, 0, 1], wr: [-0.24, 0.82, 0.28], dr: [0.1, -0.3, 0.9], br: [-0.9, 0.3, 0.1], er: [-0.7, -0.5, -0.6], wl: [0.24, 0.62, 0.4], dl: [0, -0.4, 0.9], bl: [0.1, 0.9, 0.4], el: [0.7, 0, -0.7], hw: [0.6, 1] }],
      [0.3, { p: [0.02, 0.56, -0.14], a: [44, 6, 4], c: [70, 10, 6], h: [30, 0, 0], r: F(-0.13, -0.5, 58, -4), l: F(0.14, 0.02, 14, 8), rk: [-0.25, -0.4, 1], lk: [0.45, 0.1, 1], toe: [50, 14], wr: [-0.27, 0.42, 0.3], wl: [0.2, 0.06, 0.4], dl: [0.05, -0.12, 0.95], bl: [0, 1, 0.12], el: [0.8, 0.1, -0.6] }],
      [0.56, { p: [0.02, 0.42, -0.34], a: [70, 4, 4], c: [84, 6, 4], h: [34, 0, 0], r: F(-0.15, -0.88, 66, -8), l: F(0.15, -0.62, 62, 8), rk: [-0.35, -1, 0.7], lk: [0.4, -0.6, 1], toe: [52, 46], wr: [-0.24, 0.16, 0.3], dr: [0.3, -0.12, 0.9], br: [-0.3, 1, 0.1], wl: [0.22, 0.052, 0.36] }],
      [0.8, { p: [0.01, 0.21, -0.54], a: [85, 1, 2], c: [76, 2, 2], h: [24, 0, 0], r: I(-0.2, -1.39, 20), l: I(0.2, -1.34, 20), rk: [-0.6, -0.8, 0.3], lk: [0.6, -0.8, 0.3], toe: [10, 10], wr: [-0.15, 0.06, 0.3], dr: [0.6, -0.06, 0.8], br: [0, 1, 0.05], er: [-0.8, -0.7, 0], wl: [0.19, 0.05, 0.31], dl: [-0.5, -0.05, 0.8], el: [0.8, -0.6, 0], hw: [0.5, 1] }], [1, PRONE]]) },
    /* 엎드려 → 서기: 두 손으로 밀어 가슴을 들고, 무릎을 배 밑으로 당기고, 한 발을 앞에 딛고 일어선다 */
    'prone>ground': { T: 0.98, k: track([[0, PRONE], [0.24, { p: [0, 0.2, -0.56], a: [80, 2, 0], c: [56, 2, 0], h: [6, 0, 0], r: I(-0.17, -1.2, 12), l: I(0.18, -1.3, 14), rk: [-0.5, -1, 0.4], wr: [-0.24, 0.055, 0.08], dr: [0.1, -0.1, 0.95], br: [0, 1, 0.1], er: [-0.6, 0.1, -0.9], wl: [0.24, 0.055, 0.08], dl: [-0.1, -0.1, 0.95], bl: [0, 1, 0.1], el: [0.6, 0.1, -0.9], hw: [0.6, 1] }],
      [0.46, { p: [0, 0.44, -0.42], a: [70, 0, -3], c: [66, 0, 0], h: [12, 0, 0], r: F(-0.14, -0.84, 64, 0), l: F(0.17, -0.62, 40, 8), rk: [-0.3, -1, 0.7], lk: [0.6, -0.2, 1], toe: [54, 20] }],
      [0.66, { p: [0, 0.5, -0.24], a: [42, -4, 0], c: [52, -4, 0], h: [10, 0, 0], r: F(-0.14, -0.66, 60, 0), l: F(0.15, 0.02, 0, 8), rk: [-0.25, -1, 0.8], lk: [0.35, 0.3, 1], toe: [56, 0], wr: [-0.24, 0.45, 0.24], dr: [0.1, -0.3, 0.9], br: [-0.9, 0.4, 0.1], er: [-0.7, -0.4, -0.7], wl: [0.2, 0.42, 0.22], dl: [-0.1, -0.5, 0.8], bl: [0.3, 0.8, 0.4], el: [0.7, 0, -0.8], hw: [0.6, 0.8] }],
      [0.86, { p: [0, 0.74, -0.1], a: [24, 0, 0], c: [32, 0, 0], h: [6, 0, 0], r: F(-0.12, -0.3, 34, -4), l: F(0.13, 0.04, 0, 7), rk: [-0.15, 0, 1], lk: [0.2, 0, 1], toe: [30, 0], wr: [-0.25, 0.72, 0.24], wl: [0.24, 0.66, 0.28], hw: [0.3, 0.3] }], [1, { p: [0, 0.88, -0.02], a: [8, 0, 0], c: [12, 0, 0], h: [2, 0, 0], r: F(-0.11, -0.08, 8, -6), l: F(0.11, 0.03, 0, 7), toe: [4, 0], hw: [0, 0] }]]) },
    /* 맞고 무너짐: 배를 움켜쥐고 무릎이 풀려 꿇고, 앞으로 쏠려 한 손으로 땅을 짚는다 */
    'ground>down': { T: 1.0, k: track([[0, { p: [0, 0.86, -0.04], a: [6, 0, 0], c: [26, 8, -4], h: [30, 0, 0], r: F(-0.11, -0.04, 6, -8), l: F(0.13, 0.08, 0, 10), rk: [-0.15, 0, 1], lk: [0.2, 0, 1], wr: [-0.05, 0.95, 0.2], wl: [0.3, 0.86, 0.22], dl: [0.2, -0.4, 0.8], bl: [0.6, 0.7, 0.2], el: [0.8, -0.2, -0.6], hw: [1, 1], wd: [0.6, 0] }],
      [0.28, { p: [0.02, 0.66, -0.02], a: [2, 2, 3], c: [36, 12, -8], h: [44, -4, 6], r: F(-0.12, -0.24, 40, -8), l: F(0.14, -0.06, 26, 10), rk: [-0.2, -0.1, 1], lk: [0.3, -0.1, 1], toe: [30, 20], wl: [0.34, 0.68, 0.3], wd: [1, 0] }],
      [0.5, { p: [0.02, 0.49, -0.1], a: [8, 3, 3], c: [44, 12, -8], h: [54, -4, 6], r: F(-0.13, -0.56, 66, -4), l: F(0.13, -0.54, 66, 6), rk: [-0.25, -1, 0.75], lk: [0.28, -1, 0.75], toe: [50, 50], wl: [0.33, 0.38, 0.4], dl: [0.25, -0.3, 0.9], bl: [0.1, 0.9, 0.3] }],
      [0.74, { p: [0.02, 0.43, -0.24], a: [44, 5, 4], c: [82, 14, -8], h: [66, -4, 8], r: I(-0.13, -0.6, 8), l: I(0.12, -0.58, 14), toe: [4, 4], wl: [0.28, 0.055, 0.25], dl: [0.35, -0.1, 0.95], bl: [0, 1, 0.12], el: [0.75, 0.1, -0.8] }], [1, DOWN]]) },
    /* 네발 → 앉기: 한쪽 엉덩이로 주저앉으며 다리를 옆으로 돌려 뺀다 */
    'down>situp': { T: 0.95, k: track([[0, DOWN], [0.35, { p: [0.1, 0.23, -0.34], a: [18, -20, -10], c: [40, -6, -8], h: [40, 0, 4], r: I(-0.24, -0.34, 40, 0.02), l: F(0.0, -0.1, 30, -60), rk: [-1, 0.1, 0.6], lk: [0.2, 0.5, 1], toe: [0, 0], wl: [0.36, 0.055, -0.14], dl: [0.8, -0.1, 0.4], el: [0.7, 0.2, -0.6] }],
      [0.68, { p: [0.05, 0.14, -0.24], a: [-10, -8, -6], c: [18, 4, -5], h: [24, 0, 4], r: F(-0.26, 0.12, 0, -30), l: F(0.12, 0.36, -10, 10), rk: [-0.8, 0.8, 0.5], lk: [0.4, 1, 0.4], wl: [0.33, 0.055, -0.32], dl: [0.6, -0.1, -0.6] }], [1, SITUP]]) },
    /* 부축을 받아 일어섬: 한 무릎을 세우고 허벅지를 짚으며 선다 */
    'situp>ground': { T: 1.05, k: track([[0, SITUP], [0.3, { p: [0.02, 0.3, -0.18], a: [8, -8, -4], c: [44, 4, -4], h: [30, 0, 0], r: F(-0.15, 0.1, 0, -10), l: F(0.12, -0.16, 40, 10), rk: [-0.3, 0.6, 1], lk: [0.5, 0, 1], toe: [0, 34], wl: [0.32, 0.06, -0.2], wd: [0.7, 0], wr: [-0.2, 0.5, 0.25] }],
      [0.6, { p: [0, 0.52, -0.14], a: [28, -4, 0], c: [50, 0, 0], h: [22, 0, 0], r: F(-0.13, 0.08, 0, -8), l: F(0.12, -0.38, 54, 6), lk: [0.25, -0.5, 1], toe: [0, 50], wl: [0.2, 0.55, 0.05], dl: [-0.2, -0.7, 0.6], bl: [0.4, 0.5, 0.6], el: [0.8, 0, -0.6], wd: [0.4, 0], wr: [-0.16, 0.55, 0.2], dr: [0.2, -0.6, 0.7], br: [-0.3, 0.6, 0.6], hw: [1, 0.7] }],
      [1, { p: [0, 0.88, -0.02], a: [8, 0, 0], c: [14, 0, 0], h: [6, 0, 0], r: F(-0.11, 0.02, 0, -7), l: F(0.11, -0.06, 6, 7), rk: [-0.1, 0, 1], lk: [0.1, 0, 1], toe: [0, 4], wd: [0, 0], wr: [-0.25, 0.88, 0.12], wl: [0.25, 0.88, 0.12], hw: [0, 0] }]]) },
    /* 무릎 꿇고 돕다가 일어섬은 걸음 켜의 앉은 자세로 바로 잇는다 */
  };
  VIA['down>ground'] = { T: 0.95, k: track([[0, DOWN], [0.4, { p: [0, 0.48, -0.26], a: [40, -4, 0], c: [58, 0, 0], h: [30, 0, 0], r: F(-0.14, -0.66, 62, 0), l: F(0.15, 0.0, 0, 8), rk: [-0.25, -1, 0.8], lk: [0.35, 0.3, 1], toe: [56, 0], wl: [0.24, 0.2, 0.3], wd: [0.5, 0], wr: [-0.2, 0.45, 0.24], hw: [1, 1] }], [1, { p: [0, 0.88, -0.02], a: [8, 0, 0], c: [14, 0, 0], h: [6, 0, 0], r: F(-0.11, -0.08, 8, -7), l: F(0.11, 0.03, 0, 7), rk: [-0.1, 0, 1], lk: [0.1, 0, 1], toe: [4, 0], wd: [0, 0], wr: [-0.25, 0.88, 0.12], dr: [0.1, -1, 0.15], br: [-1, 0, 0.1], wl: [0.25, 0.88, 0.12], dl: [-0.1, -1, 0.15], bl: [1, 0, 0.1], hw: [0, 0] }]]) };

  const MOVES = { prone: { dur: 0.3, fn: prone }, down: { dur: 0.42, fn: down }, situp: { dur: 0.45, fn: situp }, help: { dur: 0.42, fn: help } };

  /* ───── 지금 할 동작 고르기 ───── */
  function pick(p, m, s) {
    const r = p.root.position;
    if (s.down) return s.revK > 0 ? 'situp' : 'down';
    if (s.ride || s.veh >= 0 || (s.sit && !(s.isBot && !s.ride && !(G.puppet && G.puppet())))) return MOVES.seat ? 'seat' : 'ground';
    if (s.vault || s.mantle) return MOVES.vault ? 'vault' : 'ground'; if (s.climb) return MOVES.climb ? 'climb' : 'ground';
    if (s.swim || (s.swim === undefined && !s.air && r.y < -0.82 && G.state === 'play' && G.heightAt(r.x, r.z) < -1.0)) return MOVES.swim ? 'swim' : 'ground';
    if (s.air && m.air > 0.03) { if (!MOVES.air) return 'ground'; const high = r.y - G.floorAt(r.x, r.z, r.y + 0.4); if (s.wk > 0.05 || s.glide === true) return 'hang'; return m.st === 'fall' || m.st === 'hang' || (s.glide === false && high > 14) || (m.air > 0.55 && m.vy < -4 && high > 9) ? 'fall' : 'air'; }
    if (m.x.roll > 0 && !s.prone) return 'roll';
    if (s.prone) return 'prone';
    if ((s.slide > 0 || s.slideT > 0 || s.slide === true) && MOVES.slide) return 'slide';
    if (s.revT > 0 && s.crouch && m.v < 0.4) return 'help';
    if (s.emote && MOVES.emote) return 'emote'; if (s.cheer && MOVES.cheer) return 'cheer';
    return 'ground';
  }
  const N = new Key(), B = new Key(), OFF = 0.35;
  function keep(X) {                                            // 바뀐 순간: 지금까지의 자세 C와 새 자세 N의 차이
    const C = X.C, O = X.O; O.pel.subVectors(C.pel, N.pel); O.no.subVectors(C.no, N.no); dq(O.pq, C.pq, N.pq); dq(O.cq, C.cq, N.cq); dq(O.hq, C.hq, N.hq);
    for (let i = 0; i < 4; i++) { O.P[i].subVectors(C.P[i], N.P[i]); dq(O.Q[i], C.Q[i], N.Q[i]); O.L[i].subVectors(_a.copy(C.L[i]).normalize(), _b.copy(N.L[i]).normalize()); }
    for (let i = 0; i < 2; i++) { O.toe[i] = C.toe[i] - N.toe[i]; O.hw[i] = C.hw[i] - N.hw[i]; }
  }
  const dq = (o, c, n) => { o.copy(n).invert().premultiply(c); if (o.w < 0) o.set(-o.x, -o.y, -o.z, -o.w); };
  const bq = (c, o, n, w) => { q0.identity().slerp(o, w); c.copy(q0).multiply(n); };
  function blend(C, O, w) {
    C.pel.copy(N.pel).addScaledVector(O.pel, w); C.no.copy(N.no).addScaledVector(O.no, w); bq(C.pq, O.pq, N.pq, w); bq(C.cq, O.cq, N.cq, w); bq(C.hq, O.hq, N.hq, w);
    for (let i = 0; i < 4; i++) { C.P[i].copy(N.P[i]).addScaledVector(O.P[i], w); bq(C.Q[i], O.Q[i], N.Q[i], w); C.L[i].copy(N.L[i]).normalize().addScaledVector(O.L[i], w); }
    for (let i = 0; i < 2; i++) { C.toe[i] = N.toe[i] + O.toe[i] * w; C.hw[i] = clamp(N.hw[i] + O.hw[i] * w, 0, 1); } C.gun = N.gun;
  }
  /* 이 켜. m.a: { st, C 지금까지의 자세, O 차이, ot·od 섞는 시계, via 거치는 몸짓과 그 시계, x: 동작마다의 기억 } */
  function acts(p, m, s, dt) {
    const X = m.a; if (!X.C) { X.C = new Key(); X.O = new Key(); X.st = ''; X.ot = 1; X.od = 1; X.via = null; X.vt = 0; X.x = {}; X.H = [V(), V(), V(), V()]; m.busy = [0, 0]; m.gunAt = 0; m.g0 = ['open', 'open']; }
    /* 떨어지던 빠르기: 내려앉을 때 구를지 정한다 */
    if (s.air) { X.fv = Math.min((X.fv || 0) * Math.exp(-6 * dt), m.vy); X.ft = 0; } else if (X.fv) { if (X.fv < -8.2 && !m.jump && !s.swim && MOVES.roll) { m.x.roll = 1; } else if (X.fv < -4.5) m.x.land = clamp((-X.fv - 4) / 6, 0, 1); X.fv = 0; }
    let st = pick(p, m, s); if (X.st === '' && st === 'ground') X.st = 'ground';
    m.vyL = m.vy;
    if (st === 'ground' && X.st === 'ground' && X.ot >= X.od && !X.via) { m.act = 0; m.busy[0] = m.busy[1] = 0; m.gunAt = 0; m.st = 'ground'; for (let i = 0; i < 4; i++) X.H[i].set(0, 0, 0); read(p.T, X.C); return; }
    if (X.H[0].lengthSq() === 0) for (let i = 0; i < 4; i++) X.H[i].copy(X.C.L[i]).applyQuaternion(q2.copy(i < 2 ? X.C.pq : X.C.cq).invert());
    read(p.T, B); B.hw[0] = B.hw[1] = 0;
    const ch = st !== X.st, from = X.st;
    if (ch) { X.st = st; const v = VIA[from + '>' + st], q = X.x[st]; X.via = v && from !== '' && !m.jump ? v : null; X.vt = 0; if (q) { if (q.pins) for (const k of q.pins) k.on = false; q.t = 0; q.k = 0; q.mv = 0; } if (st !== 'ground') { const g = X.x[st] || (X.x[st] = {}); g.t = 0; g.from = from; } }
    m.st = st;
    /* 새 자세 */
    if (st !== 'ground') { const q = X.x[st]; q.t += dt; m.grip[0] = 'open'; m.grip[1] = 'open'; MOVES[st].fn(p, m, s, dt, N, q); } else N.copy(B);
    if (X.via) {
      const sp = 1 + 0.9 * st01(m.v, 0.6, 3) * (st === 'ground' ? 1 : 0.4); X.vt += (dt * sp * (0.94 + 0.12 * m.rnd(4))) / X.via.T;
      if (X.vt >= 1) { X.via = null; if (st === 'ground') { keep2(X); } } else { const u = X.vt, e = st01(u, 0.8, 1), g = N.gun; K2.copy(N); build(sample(X.via.k, u), N, p.sex); N.gun = st === 'ground' ? (s.weapon ? 1 : 0) : g; if (e > 0 && st !== 'ground') toward(N, K2, e); if (N.hw[0] < 0.5 && !s.weapon) N.gun = 0; const sl = X.x[st === 'ground' ? from : st]; if (sl && sl.gq) { if (st === 'ground') sl.gq.slerp(QI, kOf(5, dt)); tilt(N, sl.gq, true); } }
    }
    if (ch) { if (from !== '' && !m.jump) { X.od = X.via ? OFF * 0.7 : (MOVES[st === 'ground' ? from : st] || {}).dur || 0.3; X.ot = 0; keep(X); } else X.ot = X.od = 1; }
    X.ot += dt; const w = X.ot < X.od ? 1 - smooth(clamp(X.ot / X.od, 0, 1)) : 0; blend(X.C, X.O, w);
    m.act = st === 'ground' ? Math.max(w, X.via ? 1 - st01(X.vt, 0.7, 1) : 0) : Math.max(1 - w, X.via ? st01(X.vt, 0, 0.25) : 0, m.act);
    m.busy[0] = X.C.hw[0]; m.busy[1] = X.C.hw[1]; m.gunAt = s.weapon ? X.C.gun : 0;
    X.C.low = N.low || X.C.low && w > 0; solve(p.T, X.C, p.sex, p, m, X.H, dt);
  }
  const K2 = new Key();
  function toward(A, Z, e) { A.pel.lerp(Z.pel, e); A.no.lerp(Z.no, e); A.pq.slerp(Z.pq, e); A.cq.slerp(Z.cq, e); A.hq.slerp(Z.hq, e); for (let i = 0; i < 4; i++) { A.P[i].lerp(Z.P[i], e); A.Q[i].slerp(Z.Q[i], e); A.L[i].normalize().lerp(_a.copy(Z.L[i]).normalize(), e); } for (let i = 0; i < 2; i++) { A.toe[i] = lerp(A.toe[i], Z.toe[i], e); A.hw[i] = lerp(A.hw[i], Z.hw[i], e); } }
  function keep2(X) { N.copy(B); X.od = 0.34; X.ot = 0; keep(X); }      // 거치는 몸짓이 끝나 걸음 켜에게 넘긴다

  PM.acts = acts; PM.MOVES = MOVES; PM.VIA = VIA;
  PM.kit = { Key: Key, read: read, solve: solve, build: build, pose: pose, track: track, sample: sample, mixC: mixC, F: F, I: I, eq: eq, ed: ed, Pin: Pin, pin: pin, slope: slope, tilt: tilt, gaze: gaze, headOn: headOn, wound: wound, clearKnee: clearKnee, inHand: inHand, shrug: shrug, toward: toward, STAND: STAND, st01: st01, smooth: smooth, lerp: lerp, fr: fr, CH: CH, C2: C2 };
})();
