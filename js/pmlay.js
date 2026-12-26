/* 잿빛 고리 · pmlay — 움직임(pmcore.js의 G.PM.drive)이 정한 자세 위에 다른 자세를 w만큼 포갠다: 몸짓(emote.js), 줄타기(wild5.js).
   바탕 자세는 움직임이 새로 잡힐 때마다 한 벌 적어 둔다(먼 사람은 드물게 잡히므로, 그 사이 프레임에 같은 몸짓이 두 번 포개지지 않게).
   L.keep(av) 바탕을 적어 둔다 · L.put(av, P, w) 자세 P를 w만큼 포개어 뼈에 적는다 · L.hand(av, i, 모양) 손 모양(''면 움직임이 고른 모양으로) · L.stow(av, w) 든 총을 등으로
   P(L.Pose): 뿌리 틀(발밑이 원점, 앞 +z, 오른쪽 −x)의 pel·pq·cq·hq·no·up(어깨 으쓱, m), ft·fq·toe·kp(무릎이 향하는 쪽), hp·hq2(손목과 손의 방향)·ep(팔꿈치가 향하는 쪽). 0 오른쪽, 1 왼쪽 */
(function () {
  'use strict';
  const G = window.G, RIG = G.RIG, PM = G.PM; if (!RIG || !PM) return;
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), v2 = () => [V(), V()], q2 = () => [Q(), Q()], a = V(), b = V(), q = Q();
  class Pose { constructor() { this.pel = V(); this.pq = Q(); this.cq = Q(); this.hq = Q(); this.no = V(); this.up = 0; this.ft = v2(); this.fq = q2(); this.toe = [0, 0]; this.kp = v2(); this.hp = v2(); this.hq2 = q2(); this.ep = v2(); this.gun = V(); this.gq = Q(); this.sd = v2(); this.t = -1; this.on = false; this.wf = 0; this.pd = 0; this.dt = 0; this.fresh = false; } }
  const J = new RIG.Joints();
  function keep(av) {
    const B = av.lay || (av.lay = new Pose()), T = av.T, m = av.m; if (!m || B.t === m.t) return B; B.t = m.t;
    for (const k of ['pel', 'pq', 'cq', 'hq', 'no']) { B[k].copy(T[k]); J[k].copy(T[k]); } RIG.trunk(J, av.sex);
    for (let i = 0; i < 2; i++) { B.ft[i].copy(T.A[i]); B.fq[i].copy(T.ftq[i]); B.toe[i] = T.toe[i]; B.kp[i].subVectors(T.K[i], T.H[i]).normalize(); B.hp[i].copy(T.W[i]); B.hq2[i].copy(T.hdq[i]); B.ep[i].subVectors(T.E[i], T.S[i]).normalize(); B.sd[i].subVectors(T.S[i], J.S[i]); }
    B.on = !!(av.held && av.held.visible && m.gun.on !== false); if (B.on) { B.gun.copy(av.held.position); B.gq.copy(av.held.quaternion); }
    return B;
  }
  /* 지금 뼈의 자세를 그대로 떠 둔다(몸짓에서 몸짓으로 이을 때) */
  function snap(av) { const X = new Pose(), T = av.T; for (const k of ['pel', 'pq', 'cq', 'hq', 'no']) X[k].copy(T[k]); for (let i = 0; i < 2; i++) { X.hp[i].copy(T.W[i]); X.hq2[i].copy(T.hdq[i]); X.ep[i].subVectors(T.E[i], T.S[i]).normalize(); X.kp[i].subVectors(T.K[i], T.H[i]).normalize(); X.ft[i].copy(T.A[i]); X.fq[i].copy(T.ftq[i]); X.toe[i] = T.toe[i]; } return X; }
  /* 팔꿈치는 한순간에 뒤집히지 않는다: 어깨와 손목을 잇는 줄 둘레로 초당 9라디안까지만 돈다(손이 어깨 앞을 지날 때). a에 바라는 쪽을 받아 고친다 */
  const n_ = V(), e_ = V(), c_ = V();
  function elbow(av, i, P, T) {
    const L = av.layE || (av.layE = [V(), V()]), v = L[i]; n_.subVectors(T.W[i], T.S[i]); if (n_.lengthSq() < 1e-5) return; n_.normalize(); if (P.fresh) v.copy(av.lay.ep[i]);
    e_.copy(v).addScaledVector(n_, -v.dot(n_)); a.addScaledVector(n_, -a.dot(n_)); const le = e_.length(), la = a.length(); if (la < 1e-4) a.copy(e_); else a.multiplyScalar(1 / la); if (le < 1e-4) { v.copy(a); return; } e_.multiplyScalar(1 / le);
    const an = Math.atan2(c_.crossVectors(e_, a).dot(n_), e_.dot(a)), mx = 9 * P.dt; if (Math.abs(an) > mx) a.copy(e_).applyAxisAngle(n_, an < 0 ? -mx : mx); v.copy(a);
  }
  function put(av, P, w) {
    const T = av.T, B = av.lay || keep(av), sx = av.sex, k1 = 1 - w, wf = P.wf || w, f1 = 1 - wf;      // wf: 발만 따로 정한 무게(emote.js의 디딘 발), pd: 골반을 내릴 만큼
    for (const k of ['pel', 'no']) T[k].copy(B[k]).lerp(P[k], w); for (const k of ['pq', 'cq', 'hq']) T[k].copy(B[k]).slerp(P[k], w); T.pel.y -= P.pd; RIG.trunk(T, sx);
    for (let i = 0; i < 2; i++) {
      T.S[i].addScaledVector(B.sd[i], k1); T.S[i].y += P.up * w;
      T.W[i].copy(B.hp[i]).lerp(P.hp[i], w); T.W[i].y -= P.pd; T.hdq[i].copy(B.hq2[i]).slerp(P.hq2[i], w); a.copy(B.ep[i]).multiplyScalar(k1).addScaledVector(b.copy(P.ep[i]).normalize(), w); if (P.dt) elbow(av, i, P, T); RIG.arm(T, i, a, sx);
      T.A[i].copy(B.ft[i]).lerp(P.ft[i], wf); T.ftq[i].copy(B.fq[i]).slerp(P.fq[i], wf); T.toe[i] = B.toe[i] * f1 + P.toe[i] * wf; a.copy(B.kp[i]).multiplyScalar(k1).addScaledVector(b.copy(P.kp[i]).normalize(), w); RIG.leg(T, i, a, sx);
    }
    T.flap[0] = T.flap[1] = T.flap[2] = T.flap[3] = 0; RIG.write(av.rig, T);
  }
  function hand(av, i, k) { if (av.hand) av.hand(i, k || (av.m && av.m.grip[i]) || 'open'); }
  /* 든 총은 오른쪽 어깨 너머로 돌아 등으로 간다. 권총은 허리춤으로 내려가 사라진다 */
  const long = (id) => { const W = G.WEAPONS && G.WEAPONS[id]; return !(id === 'pistol' || (W && (W.slot === 'side' || W.slot === 'melee'))); };
  const q1_ = Q(), UPQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  function stow(av, w) {
    const h = av.held, B = av.lay, T = av.T; if (!h || !B || !B.on || !(w > 0)) return; const g = w * w * (3 - 2 * w), u = 1 - g;
    if (!long(av.heldId) || !G.AV.sling) { h.visible = g < 0.5; h.position.copy(B.gun).lerp(a.set(-0.2, 0.02, 0.02).applyQuaternion(T.pq).add(T.pel), g); h.quaternion.copy(B.gq); return; }
    G.AV.sling(av, h, 1); b.copy(h.position); q.copy(h.quaternion); a.set(-0.5, 0.12, 0.2).applyQuaternion(T.cq).add(T.che); q1_.copy(T.cq).multiply(UPQ);      // 가운데: 총구를 위로 세워 오른쪽 어깨 밖으로(얼굴 앞을 지나지 않게)
    h.position.set(B.gun.x * u * u + a.x * 2 * g * u + b.x * g * g, B.gun.y * u * u + a.y * 2 * g * u + b.y * g * g, B.gun.z * u * u + a.z * 2 * g * u + b.z * g * g); h.quaternion.copy(B.gq).slerp(q1_, g).slerp(q1_.slerp(q, g), g); h.visible = true;
  }
  /* 줄타기: 머리 위 손잡이의 두 끝(월드 자리 r, l)을 쥐고 매달려, 무릎을 조금 굽힌 다리가 흔들린다. w 0~1은 부르는 쪽이 센다 */
  const HP = new Pose(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), eq = (o, x, y, z) => o.setFromEuler(EU.set(x, y, z, 'YXZ'));
  function hang(av, r, l, v, w) {
    const P = HP, m = av.m, t = m.t, s = Math.sin(t * 2.1 + m.rnd(3) * 6), s2 = Math.sin(t * 1.3 + m.rnd(4) * 6), f = Math.min(1, v / 12); keep(av);
    PM.toRoot(av, m, r, a); PM.toRoot(av, m, l, b); const up = Math.max(-0.2, Math.min(0.3, (a.y + b.y) / 2 - 1.85));      // 키가 작으면(몸 전체 크기 av.k) 손잡이가 그만큼 높다: 팔이 닿게 몸을 끌어올린다
    P.pel.set(0.02 * s2, 0.93 + up, -0.03 + 0.02 * s); eq(P.pq, -0.2 - 0.1 * f + 0.05 * s, 0.05 * s2, 0.05 * s2); eq(P.cq, -0.12 - 0.05 * f + 0.02 * s, 0.03 * s2, 0.03 * s2); eq(P.hq, 0.08, 0.1 * s2, 0); P.no.set(0, 0, 0); P.up = 0.035;
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1, d = 0.035 * Math.sin(t * 2.4 + i * 1.7); PM.toRoot(av, m, i ? l : r, a); b.set(-0.12 * sd, 0.97, 0.25).normalize(); RIG.handQ(P.hq2[i], b, q_.set(0, 0.25, -1)); P.hp[i].copy(a).addScaledVector(b, -0.085); P.hp[i].z -= 0.03; P.ep[i].set(0.75 * sd, -0.7, 0.1);
      P.ft[i].set(0.095 * sd, 0.24 + up + (i ? 0.05 : 0) + d * 0.4, 0.3 + (i ? 0.07 : -0.05) + d); eq(P.fq[i], 0.45 + d, 0.08 * sd, 0); P.toe[i] = 0; P.kp[i].set(0.15 * sd, 0.3, 1);
    }
    put(av, P, w); stow(av, w); if (w > 0.4) { hand(av, 0, 'fist'); hand(av, 1, 'fist'); }
  }
  const q_ = V();
  PM.lay = { Pose: Pose, keep: keep, snap: snap, put: put, hand: hand, stow: stow, hang: hang };
})();
