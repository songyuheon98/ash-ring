/* 잿빛 고리 · pprig — 새 사람의 뼈대. 몸(ppbody…)·얼굴(pf…)·움직임(pm…)이 모두 이 치수와 뼈 번호를 기준으로 삼는다.
   치수는 신장 1.78 m 성인(신발 밑창 2.5 cm 포함 1.805 m)의 실제 관절 자리다. 키는 root.scale로만 달라지고(여성 0.92~0.97, 남성 0.97~1.04), 어깨·골반 너비만 성별로 다르다.
   뿌리 틀: 발밑이 원점, 앞 +z, 위 +y, 그 사람의 왼쪽 +x. 짝을 이루는 뼈는 [오른쪽(-x), 왼쪽(+x)] 차례다.
   그물(mesh)은 모두 '바탕 자세'의 뿌리 틀 좌표로 만들고, 정점마다 뼈 네 개까지 매끈하게 물린다(관절을 넘어 이어진 한 장의 살갗) */
(function () {
  'use strict';
  const G = window.G, V3 = THREE.Vector3, Q4 = THREE.Quaternion, V = (x, y, z) => new V3(x, y, z), clamp = G.clamp;

  /* ───── 관절 치수(m) ───── 몸통의 높이는 엉덩이 관절(HIP)에서 잰다 */
  const BASE = {
    HIP: 0.955, HPX: 0.088, TH: 0.435, ANK: 0.43, SOLE: 0.09,      // 엉덩이 관절 높이·가운데에서 옆으로, 허벅지, 정강이, 발목 관절에서 신발 바닥까지
    TOE: [0, -0.062, 0.135],                                   // 발목 틀에서 발볼(발가락이 꺾이는 자리)
    SPY: 0.105, CHY: 0.27,                                     // 허리·가슴 관절
    CLA: [0.024, 0.478, 0.048],                                // 빗장뼈가 시작되는 자리(목 아래 앞쪽)
    SHO: 0.485, SHX: 0.178, SHZ: -0.005,                       // 어깨 관절
    NECK: 0.55, NKZ: -0.014, HEAD: 0.685, HDZ: 0.006,          // 목 아래(C7), 머리가 끄덕이는 관절(귀 아래)
    EYE: 0.735, EYEX: 0.032, EYEZ: 0.092, TOP: 0.85, CHIN: 0.62,  // 눈·정수리(머리카락 빼고)·턱 끝의 높이
    NKD: 0.022,                                                // 선 자세의 목은 바탕 자세의 그물보다 이만큼 짧다(턱에서 어깨까지 8~9 cm인 어른의 비례): 목 살갗이 그만큼 눌린다
    AL1: 0.298, AL2: 0.262, HAND: 0.19                         // 위팔, 아래팔, 손목에서 가운뎃손가락 끝
  };
  const BUILD = [Object.assign({}, BASE, { HPX: 0.092, SHX: 0.158, sex: 0 }), Object.assign({}, BASE, { sex: 1 })];      // 0 여성, 1 남성

  /* ───── 뼈 번호 ───── ua·th는 비틀림이 없는 뼈(어깨·엉덩이 쪽 살), uaT·thT는 다 비틀린 뼈(팔꿈치·무릎 쪽 살), el·kn은 관절에서 반만 굽은 뼈, faT는 손목 쪽으로 비틀린 아래팔.
     fl 옷자락 넷[앞, 뒤, 오른쪽, 왼쪽], pk 배낭, INFO는 뼈가 아니라 셰이더에 넘기는 숫자(아래 flex) */
  const B = { pel: 0, spi: 1, che: 2, nek: 3, hed: 4, cla: [5, 6], ua: [7, 8], uaT: [9, 10], el: [11, 12], fa: [13, 14], faT: [15, 16], hd: [17, 18], th: [19, 20], thT: [21, 22], kn: [23, 24], sh: [25, 26], ft: [27, 28], to: [29, 30], fl: [31, 32, 33, 34], pk: 35, x: [36, 37, 38], INFO: 39, FACE: 40 }, N = 40, NM = 41 /* 그림판에 올리는 행렬의 수: 뼈 마흔 + 얼굴 값 한 칸 */;
  const ARM = 0.663, ELB = 0.14;                               // 바탕 자세: 팔은 옆으로 38°, 팔꿈치는 8° 굽음. 다리와 등은 곧고 발끝은 앞

  const _x = V(), _y = V(), _z = V(), m4 = new THREE.Matrix4(), UP = V(0, 1, 0);
  /* 팔다리 마디의 방향: -y가 뼈가 뻗는 쪽, +z가 굽는 안쪽(팔은 앞, 다리는 무릎 앞). front는 +z가 향할 쪽 */
  function limbQ(q, dir, front) {
    _y.copy(dir).negate().normalize(); _z.copy(front).addScaledVector(_y, -front.dot(_y)); if (_z.lengthSq() < 1e-9) _z.set(0, 0, 1).addScaledVector(_y, -_y.z); _z.normalize(); _x.crossVectors(_y, _z);
    return q.setFromRotationMatrix(m4.makeBasis(_x, _y, _z));
  }
  /* 손의 방향: +z가 손가락이 뻗는 쪽, +y가 손등이 보는 쪽 */
  function handQ(q, dir, back) { _z.copy(dir).normalize(); _y.copy(back).addScaledVector(_z, -back.dot(_z)).normalize(); _x.crossVectors(_y, _z); return q.setFromRotationMatrix(m4.makeBasis(_x, _y, _z)); }

  /* ───── 바탕 자세 ───── REST[build] = { p: [V3…], q: [Q4…], ip·iq: 계산용 표, armD: [위팔 방향…], handR: [아래팔 틀에서 본 손의 방향…] } */
  const REST = BUILD.map((J) => {
    const p = [], q = [], set = (i, x, y, z, k) => { p[i] = V(x, y, z); q[i] = (k || new Q4()).clone(); }, Q = () => new Q4(), h = J.HIP, armD = [], foreD = [], handR = [];
    set(B.pel, 0, h, 0); set(B.spi, 0, h + J.SPY, 0); set(B.che, 0, h + J.CHY, 0); set(B.nek, 0, h + J.NECK, J.NKZ); set(B.hed, 0, h + J.HEAD, J.HDZ);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, d1 = V(s * Math.sin(ARM), -Math.cos(ARM), 0), d2 = d1.clone().multiplyScalar(Math.cos(ELB)).addScaledVector(V(0, 0, 1), Math.sin(ELB)), F = V(0, 0, 1);
      const S = V(s * J.SHX, h + J.SHO, J.SHZ), E = S.clone().addScaledVector(d1, J.AL1), W = E.clone().addScaledVector(d2, J.AL2), qa = limbQ(Q(), d1, F), qf = limbQ(Q(), d2, F), qh = handQ(Q(), d2, V(s, 0, 0));
      set(B.cla[i], s * J.CLA[0], h + J.CLA[1], J.CLA[2]);
      set(B.ua[i], S.x, S.y, S.z, qa); set(B.uaT[i], S.x, S.y, S.z, qa); set(B.el[i], E.x, E.y, E.z, qa.clone().slerp(qf, 0.5)); set(B.fa[i], E.x, E.y, E.z, qf); set(B.faT[i], E.x, E.y, E.z, qf); set(B.hd[i], W.x, W.y, W.z, qh);
      set(B.th[i], s * J.HPX, h, 0); set(B.thT[i], s * J.HPX, h, 0); set(B.kn[i], s * J.HPX, h - J.TH, 0); set(B.sh[i], s * J.HPX, h - J.TH, 0); set(B.ft[i], s * J.HPX, J.SOLE, 0); set(B.to[i], s * J.HPX, J.SOLE + J.TOE[1], J.TOE[2]);
      armD.push(d1); foreD.push(d2); handR.push(qf.clone().invert().multiply(qh));
    }
    set(B.fl[0], 0, h + 0.07, 0.09); set(B.fl[1], 0, h + 0.07, -0.1); set(B.fl[2], -0.14, h + 0.07, 0); set(B.fl[3], 0.14, h + 0.07, 0); set(B.pk, 0, h + 0.4, -0.14);
    for (const i of B.x.concat(B.INFO)) set(i, 0, 0, 0);
    const T = new Float64Array(N * 7); for (let i = 0; i < N; i++) { T[i * 7] = p[i].x; T[i * 7 + 1] = p[i].y; T[i * 7 + 2] = p[i].z; T[i * 7 + 3] = -q[i].x; T[i * 7 + 4] = -q[i].y; T[i * 7 + 5] = -q[i].z; T[i * 7 + 6] = q[i].w; }
    return { p: p, q: q, T: T, armD: armD, foreD: foreD, handR: handR, J: J };
  });

  /* ───── 뼈 그림 ───── SkinnedMesh.bind(rig, new Matrix4()) + bindMode 'detached'. 한 사람의 그물은 모두 rig 하나를 같이 쓴다 */
  const DUM = new THREE.Bone(), IDM = new THREE.Matrix4();
  class Rig extends THREE.Skeleton {
    constructor(build) { super(new Array(NM).fill(DUM), new Array(NM).fill(IDM)); this.build = build ? 1 : 0; this.dirty = true; for (let i = 0; i < NM; i++) IDM.toArray(this.boneMatrices, i * 16); this.boneMatrices.fill(0, B.INFO * 16, B.INFO * 16 + 16); }
    update() { if (this.dirty && this.boneTexture) { this.boneTexture.needsUpdate = true; this.dirty = false; } }
  }
  /* 뼈 i가 지금 (p, q)에 있다: 바탕 자세의 정점을 거기로 옮기는 행렬을 적는다. s: 관절 둘레로 부풀리는 배율(없으면 1) */
  function put(R, i, p, q, s) {
    const T = REST[R.build].T, k = i * 7, m = R.boneMatrices, o = i * 16, a = T[k + 3], b = T[k + 4], c = T[k + 5], d = T[k + 6];
    const x = q.w * a + q.x * d + q.y * c - q.z * b, y = q.w * b - q.x * c + q.y * d + q.z * a, z = q.w * c + q.x * b - q.y * a + q.z * d, w = q.w * d - q.x * a - q.y * b - q.z * c, e = s || 1;
    const x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
    const m0 = (1 - yy - zz) * e, m1 = (xy + wz) * e, m2 = (xz - wy) * e, m4_ = (xy - wz) * e, m5 = (1 - xx - zz) * e, m6 = (yz + wx) * e, m8 = (xz + wy) * e, m9 = (yz - wx) * e, m10 = (1 - xx - yy) * e, u = T[k], v = T[k + 1], t = T[k + 2];
    m[o] = m0; m[o + 1] = m1; m[o + 2] = m2; m[o + 3] = 0; m[o + 4] = m4_; m[o + 5] = m5; m[o + 6] = m6; m[o + 7] = 0; m[o + 8] = m8; m[o + 9] = m9; m[o + 10] = m10; m[o + 11] = 0;
    m[o + 12] = p.x - (m0 * u + m4_ * v + m8 * t); m[o + 13] = p.y - (m1 * u + m5 * v + m9 * t); m[o + 14] = p.z - (m2 * u + m6 * v + m10 * t); m[o + 15] = 1;
  }

  /* ───── 자세 → 모든 뼈 ─────
     Joints: 움직임이 정해 주는 큰 관절만 담는다(모두 뿌리 틀). 나머지 도움 뼈(빗장뼈·비틀림·반굽힘·목·옷자락)는 write가 셈한다 */
  class Joints {
    constructor() {
      const v2 = () => [V(), V()], q2 = () => [new Q4(), new Q4()];
      this.pel = V(); this.pq = new Q4(); this.sq = new Q4(); this.cq = new Q4(); this.hq = new Q4(); this.no = V();      // 골반 자리, 골반·허리·가슴·머리의 방향, 머리가 밀린 만큼
      this.spi = V(); this.che = V(); this.nek = V(); this.hed = V(); this.nq = new Q4();                                 // trunk()가 채운다
      this.S = v2(); this.E = v2(); this.W = v2(); this.uq = q2(); this.fq = q2(); this.hdq = q2();                       // 어깨(으쓱한 만큼 옮긴 자리), 팔꿈치, 손목 / 위팔(다 비틀린), 아래팔, 손의 방향
      this.H = v2(); this.K = v2(); this.A = v2(); this.tq = q2(); this.kq = q2(); this.ftq = q2(); this.toe = [0, 0];     // 엉덩이, 무릎, 발목 / 허벅지, 정강이, 발의 방향 / 발가락이 꺾인 각(+가 위)
      this.flap = [0, 0, 0, 0]; this.pack = [0, 0]; this.breath = 0; this.speed = 0; this.wet = 0; this.hurt = 0; this.mark = [0, 0, 0, 0];          // 옷자락이 벌어진 각[앞, 뒤, 오른쪽, 왼쪽](라디안, 0이면 write가 허벅지에서 셈한다), 배낭이 흔들린 각[앞뒤, 옆]
    }
  }
  const a = V(), b = V(), c = V(), q0 = new Q4(), q1 = new Q4(), q2 = new Q4(), qc = new Q4(), qt = new Q4();
  /* 몸통: pel·pq·cq·hq에서 허리·가슴·목·머리와 어깨·엉덩이 관절의 자리를 채운다(어깨를 옮기려면 그 뒤에 S에 더한다) */
  function trunk(T, build) {
    const J = BUILD[build ? 1 : 0];
    T.sq.copy(T.pq).slerp(T.cq, 0.5); T.spi.set(0, J.SPY, 0).applyQuaternion(T.pq).add(T.pel); T.che.set(0, J.CHY - J.SPY, 0).applyQuaternion(T.sq).add(T.spi);
    T.nek.set(0, J.NECK - J.CHY, J.NKZ).applyQuaternion(T.cq).add(T.che); T.nq.copy(T.cq).slerp(T.hq, 0.5); T.hed.set(0, J.HEAD - J.NECK - J.NKD, J.HDZ - J.NKZ).applyQuaternion(T.nq).add(T.nek).add(T.no);
    for (let i = 0; i < 2; i++) { T.S[i].set(i ? J.SHX : -J.SHX, J.SHO - J.CHY, J.SHZ).applyQuaternion(T.cq).add(T.che); T.H[i].set(i ? J.HPX : -J.HPX, 0, 0).applyQuaternion(T.pq).add(T.pel); }
  }
  /* 두 뼈 IK. at에서 to까지, 마디 길이 l1·l2, pole 쪽으로 관절이 나간다 → mid에 관절 자리, end에 실제로 닿은 끝, 굽은 각(0이면 곧다) */
  function ik(at, to, l1, l2, pole, mid, end) {
    a.subVectors(to, at); let len = a.length() || 1e-4; a.multiplyScalar(1 / len);
    const max = l1 + l2 - 0.0015; end.copy(to); if (len > max) { len = max; end.copy(at).addScaledVector(a, len); } len = Math.max(len, Math.abs(l1 - l2) + 0.06);
    const cs = clamp((l1 * l1 + len * len - l2 * l2) / (2 * l1 * len), -1, 1), sn = Math.sqrt(1 - cs * cs);
    b.copy(pole).addScaledVector(a, -pole.dot(a)); if (b.lengthSq() < 1e-8) b.set(0, 0, 1).addScaledVector(a, -a.z); b.normalize();
    mid.copy(at).addScaledVector(a, l1 * cs).addScaledVector(b, l1 * sn);
    return Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - len * len) / (2 * l1 * l2), -1, 1));
  }
  /* 팔: 어깨 S·손목 W·손의 방향 hdq가 정해졌을 때 팔꿈치와 마디 방향을 채운다. pole은 팔꿈치가 향하는 쪽(아래·뒤·바깥) */
  function arm(T, i, pole, build) {
    const J = BUILD[build ? 1 : 0]; c.copy(T.W[i]); ik(T.S[i], c, J.AL1, J.AL2, pole, T.E[i], T.W[i]);
    b.negate(); limbQ(T.uq[i], a.subVectors(T.E[i], T.S[i]), b); limbQ(T.fq[i], a.subVectors(T.W[i], T.E[i]), b);
  }
  /* 다리: 발목 A·발의 방향 ftq에서 무릎과 마디 방향을 채운다. pole은 무릎이 향하는 쪽 */
  function leg(T, i, pole, build) {
    const J = BUILD[build ? 1 : 0]; c.copy(T.A[i]); ik(T.H[i], c, J.TH, J.ANK, pole, T.K[i], T.A[i]);
    limbQ(T.tq[i], a.subVectors(T.K[i], T.H[i]), b); limbQ(T.kq[i], a.subVectors(T.A[i], T.K[i]), b);
  }
  /* 위 관절에서 처음 방향 d0(어미 틀)를 지금 방향으로 돌리기만 한(비틀림 없는) 마디 방향: 어미 q · 돌리기 · 바탕 */
  function swing(out, parent, d0, now, rest) { qt.copy(parent).invert(); a.copy(now).applyQuaternion(qt).normalize(); q0.setFromUnitVectors(d0, a); return out.copy(parent).multiply(q0).multiply(rest); }
  const DN = V(0, -1, 0);
  function write(R, T) {
    const Z = REST[R.build], J = Z.J, m = R.boneMatrices, I = B.INFO * 16;
    put(R, B.pel, T.pel, T.pq); put(R, B.spi, T.spi, T.sq); put(R, B.che, T.che, T.cq); put(R, B.nek, T.nek, T.nq); put(R, B.hed, T.hed, T.hq);
    let lift = 0, sideL = 0, sideR = 0, fr = -9, bk = 9;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      /* 빗장뼈: 어깨가 옮겨 간 만큼 돈다 */
      c.set(s * J.CLA[0], J.CLA[1] - J.CHY, J.CLA[2]).applyQuaternion(T.cq).add(T.che); b.set(s * (J.SHX - J.CLA[0]), J.SHO - J.CLA[1], J.SHZ - J.CLA[2]).normalize(); _z.subVectors(T.S[i], c);
      swing(qc, T.cq, b, _z, Z.q[B.cla[i]]); put(R, B.cla[i], c, qc);
      _z.subVectors(T.E[i], T.S[i]); swing(q1, T.cq, Z.armD[i], _z, Z.q[B.ua[i]]); put(R, B.ua[i], T.S[i], q1); put(R, B.uaT[i], T.S[i], T.uq[i]);
      put(R, B.fa[i], T.E[i], T.fq[i]); q2.copy(T.uq[i]).slerp(T.fq[i], 0.5); put(R, B.el[i], T.E[i], q2);
      /* 손이 아래팔에 견줘 비틀린 만큼 아래팔 끝도 비틀린다(y축 둘레의 몫만) */
      q2.copy(T.fq[i]).invert().multiply(T.hdq[i]).multiply(q0.copy(Z.handR[i]).invert()); if (q2.w < 0) q2.set(-q2.x, -q2.y, -q2.z, -q2.w); const l = Math.hypot(q2.y, q2.w) || 1; q2.set(0, q2.y / l, 0, q2.w / l); q0.set(0, 0, 0, 1).slerp(q2, 0.9); q2.copy(T.fq[i]).multiply(q0);
      put(R, B.faT[i], T.E[i], q2); put(R, B.hd[i], T.W[i], T.hdq[i]);
      _z.subVectors(T.K[i], T.H[i]); swing(q1, T.pq, DN, _z, Z.q[B.th[i]]); put(R, B.th[i], T.H[i], q1); put(R, B.thT[i], T.H[i], T.tq[i]); const lx = a.x * s, lz = Math.atan2(a.z, -a.y);
      put(R, B.sh[i], T.K[i], T.kq[i]); q2.copy(T.tq[i]).slerp(T.kq[i], 0.5); put(R, B.kn[i], T.K[i], q2); put(R, B.ft[i], T.A[i], T.ftq[i]);
      b.fromArray(J.TOE).applyQuaternion(T.ftq[i]).add(T.A[i]); q2.copy(T.ftq[i]).multiply(q0.set(Math.sin(-T.toe[i] / 2), 0, 0, Math.cos(T.toe[i] / 2))); put(R, B.to[i], b, q2);
      /* 셰이더에 넘기는 숫자: 굽은 각(라디안)으로 옷 주름과 살의 눌림을 바꾼다 */
      a.subVectors(T.E[i], T.S[i]).normalize(); b.subVectors(T.W[i], T.E[i]).normalize(); m[I + i] = Math.acos(clamp(a.dot(b), -1, 1)); b.set(0, -1, 0).applyQuaternion(T.cq); m[I + 4 + i] = Math.acos(clamp(a.dot(b), -1, 1));
      a.subVectors(T.K[i], T.H[i]).normalize(); b.subVectors(T.A[i], T.K[i]).normalize(); m[I + 2 + i] = Math.acos(clamp(a.dot(b), -1, 1)); m[I + 6 + i] = lz;
      fr = Math.max(fr, lz); bk = Math.min(bk, lz); if (i) sideL = Math.asin(clamp(lx, -1, 1)); else sideR = Math.asin(clamp(lx, -1, 1));
    }
    /* 옷자락: 앞은 더 앞으로 나온 허벅지를, 뒤는 더 뒤로 간 허벅지를 따라 벌어진다 */
    const F = T.flap, f0 = F[0] || Math.max(0, fr) * 0.85, f1 = F[1] || Math.max(0, -bk) * 0.7 + Math.max(0, Math.min(fr, 1.2)) * 0.12, f2 = F[2] || Math.max(0, sideR), f3 = F[3] || Math.max(0, sideL);
    flap(R, B.fl[0], T, Z, -f0, 0); flap(R, B.fl[1], T, Z, f1, 0); flap(R, B.fl[2], T, Z, 0, -f2); flap(R, B.fl[3], T, Z, 0, f3);
    b.subVectors(Z.p[B.pk], Z.p[B.che]).applyQuaternion(T.cq).add(T.che); q2.copy(T.cq).multiply(q0.setFromEuler(EU.set(T.pack[0], 0, T.pack[1]))); put(R, B.pk, b, q2);
    m[I + 8] = T.breath; m[I + 9] = T.speed; m[I + 10] = T.wet; m[I + 11] = T.hurt; m[I + 12] = T.mark[0]; m[I + 13] = T.mark[1]; m[I + 14] = T.mark[2]; m[I + 15] = T.mark[3];
    R.dirty = true;
  }
  const EU = new THREE.Euler();
  function flap(R, i, T, Z, rx, rz) { b.subVectors(Z.p[i], Z.p[B.pel]).applyQuaternion(T.pq).add(T.pel); q2.copy(T.pq).multiply(q0.setFromEuler(EU.set(rx, 0, rz))); put(R, i, b, q2); }

  /* ───── 각으로 적는 자세(시험·전신 사진·감정 표현용) ─────
     o: { y 골반 높이 보탬, pel·spine·head: [x, y, z] 각(spine은 골반에 견준 가슴, head는 가슴에 견준 머리), sh: [[앞으로, 옆으로, 안으로 비틀기]…], el: [굽힘…], hd: [[꺾기, 옆, 비틀기]…], hip: [[앞으로, 옆으로, 비틀기]…], kn: […], an: [발등 쪽으로 꺾기…], toe: […], up: [어깨 으쓱…] } 오른쪽이 먼저. 각은 도 */
  const D = Math.PI / 180, E3 = (x, y, z, k) => q0.setFromEuler(EU2.set((x || 0) * D, (y || 0) * D, (z || 0) * D, k || 'YXZ')), EU2 = new THREE.Euler();
  function fk(T, o, build) {
    const J = BUILD[build ? 1 : 0], Z = REST[build ? 1 : 0], O = [0, 0, 0], g = (k, i) => (o[k] && o[k][i]) || O, n = (k, i) => (o[k] && o[k][i]) || 0;
    T.pel.set(0, J.HIP + (o.y || 0), 0); T.pq.copy(E3(...(o.pel || O))); T.cq.copy(T.pq).multiply(E3(...(o.spine || O))); T.hq.copy(T.cq).multiply(E3(...(o.head || O))); T.no.set(0, 0, 0); trunk(T, build);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, h = g('sh', i), t = g('hip', i), w = g('hd', i), u = n('up', i); b.set(0, u * 0.035, 0).applyQuaternion(T.cq); T.S[i].add(b);
      T.uq[i].copy(T.cq).multiply(E3(0, 0, s * h[1])).multiply(E3(-h[0], 0, 0)).multiply(E3(0, -s * (h[2] || 0), 0)); T.E[i].set(0, -J.AL1, 0).applyQuaternion(T.uq[i]).add(T.S[i]);
      T.fq[i].copy(T.uq[i]).multiply(E3(-n('el', i), 0, 0)); T.W[i].set(0, -J.AL2, 0).applyQuaternion(T.fq[i]).add(T.E[i]); T.hdq[i].copy(T.fq[i]).multiply(E3(0, -s * (w[2] || 0), 0)).multiply(Z.handR[i]).multiply(E3(w[0], w[1], 0));
      T.tq[i].copy(T.pq).multiply(E3(0, 0, s * t[1])).multiply(E3(-t[0], 0, 0)).multiply(E3(0, s * (t[2] || 0), 0)); T.K[i].set(0, -J.TH, 0).applyQuaternion(T.tq[i]).add(T.H[i]);
      T.kq[i].copy(T.tq[i]).multiply(E3(n('kn', i), 0, 0)); T.A[i].set(0, -J.ANK, 0).applyQuaternion(T.kq[i]).add(T.K[i]); T.ftq[i].copy(T.kq[i]).multiply(E3(-n('an', i), 0, 0)); T.toe[i] = n('toe', i) * D;
    }
    return T;
  }
  /* 몸의 변형을 살피는 표준 자세들(ST.bench가 쓴다). 바탕(rest)은 정점이 놓인 그대로다 */
  const POSES = {
    rest: { sh: [[0, 38], [0, 38]], el: [8, 8] }, stand: { sh: [[4, 9, 12], [4, 9, 12]], el: [16, 16], spine: [1, 0, 0], hip: [[2, 3], [-2, 3]], kn: [3, 3], an: [1, -5] }, tpose: { sh: [[0, 90], [0, 90]], el: [4, 4] },
    armsup: { sh: [[172, 12], [172, 12]], el: [10, 10], up: [1, 1] }, forward: { sh: [[88, 4], [88, 4]], el: [6, 6] }, elbow90: { sh: [[25, 12], [25, 12]], el: [90, 90] }, elbow140: { sh: [[50, 14], [50, 14]], el: [142, 142] },
    aim: { pel: [0, -32, 0], spine: [6, 6, 0], head: [6, 24, 6], sh: [[62, 32, 18], [78, -14, 22]], el: [112, 58], hd: [[0, 0, 60], [-10, 0, -70]], hip: [[-10, 8], [16, 6]], kn: [10, 14], an: [8, -2] },
    squat: { y: -0.42, pel: [22, 0, 0], spine: [18, 0, 0], head: [-20, 0, 0], sh: [[55, 14], [55, 14]], el: [40, 40], hip: [[118, 14, 14], [118, 14, 14]], kn: [128, 128], an: [32, 32] },
    kneel: { y: -0.44, spine: [6, 0, 0], sh: [[40, 14], [40, 14]], el: [70, 70], hip: [[2, 4], [92, 8]], kn: [96, 92], an: [-40, 0], toe: [70, 0] }, sit: { y: -0.47, sh: [[30, 10], [30, 10]], el: [60, 60], hip: [[90, 8], [90, 8]], kn: [88, 88] },
    run: { y: -0.05, pel: [8, 8, 0], spine: [6, -16, 0], head: [-10, 8, 0], sh: [[40, 10], [-45, 12]], el: [92, 88], hip: [[-22, 2], [66, 2]], kn: [28, 98], an: [-18, 6], toe: [30, 0] }, stride: { y: -0.03, pel: [2, 5, 0], spine: [2, -9, 0], sh: [[22, 7], [-20, 8]], el: [30, 18], hip: [[-18, 1], [26, 1]], kn: [8, 6], an: [-6, 6], toe: [24, 0] },
    twist: { pel: [0, -25, 0], spine: [4, 62, 0], head: [0, 20, 0], sh: [[20, 16], [20, 16]], el: [40, 40] }, bend: { pel: [30, 0, 0], spine: [44, 0, 0], head: [-30, 0, 0], sh: [[70, 8], [70, 8]], el: [20, 20], hip: [[42, 3], [42, 3]], kn: [18, 18], an: [6, 6] }, lean: { spine: [0, 0, 26], head: [0, 0, -14], sh: [[10, 14], [10, 22]], el: [20, 20] }
  };

  /* 목의 이음매: 머리의 살갗은 이 고리에서 끝나고, 몸의 살갗은 이 고리에서 시작한다. a 라디안(0 앞, +는 그 사람의 왼쪽). 앞은 복장뼈 위 오목한 곳, 뒤는 일곱째 목뼈.
     두 쪽 모두 고리의 정점은 NECKW 무게로 물리고, 서로 2 cm쯤 안쪽으로 겹친다(틈이 보이지 않게) */
  function neck(build, a, out) { const m = build ? 1 : 0, h = BUILD[m].HIP; return (out || V()).set(Math.sin(a) * (m ? 0.066 : 0.056), h + 0.5485 - Math.cos(a) * 0.0365, -0.005 + Math.cos(a) * (m ? 0.057 : 0.05)); }
  const NECKW = [B.che, 0.7, B.nek, 0.3];
  /* 머리뼈(머리카락 빼고): 가운데와 반지름. 방탄모·모자·머리카락이 이 크기를 기준으로 삼는다 */
  const SKULL = [{ c: [0, BASE.HIP + 0.757, -0.004], r: [0.073, 0.092, 0.093] }, { c: [0, BASE.HIP + 0.757, -0.004], r: [0.077, 0.094, 0.098] }];

  /* 사람마다의 키: 성별 × 체형(LOOKS.body 차례: 보통, 마른, 탄탄한, 어깨 넓은, 통통한, 골반 넓은, 듬직한, 아담한) × 조금씩의 차이. root.scale에 넣는다 */
  const TALL = [1, 1.012, 1, 1.008, 0.985, 0.99, 1.025, 0.948];
  function size(L) { L = L || {}; const v = Math.sin(((L.jacket | 0) % 977) * 1.7 + ((L.face | 0) + 1) * 12.9 + ((L.hair | 0) % 613) * 0.37) * 43758.5; return (G.sexOf(L) ? 1 : 0.94) * (TALL[L.body | 0] || 1) * (0.985 + 0.03 * (v - Math.floor(v))); }

  G.RIG = { size: size, neck: neck, NECKW: NECKW, SKULL: SKULL, BUILD: BUILD, B: B, N: N, REST: REST, ARM: ARM, ELB: ELB, Rig: Rig, Joints: Joints, put: put, trunk: trunk, ik: ik, arm: arm, leg: leg, write: write, fk: fk, POSES: POSES, limbQ: limbQ, handQ: handQ, IDM: IDM };
  /* 여성 0, 남성 1. 차림에 sex가 없으면 얼굴 번호로 정한다 */
  G.FACE_SEX = [0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1];
  G.sexOf = (L) => (L && (L.sex === 0 || L.sex === 1) ? L.sex : G.FACE_SEX[Math.abs((L && L.face) | 0) % G.FACE_SEX.length]);
  /* 새 사람의 겉모습을 짓는 곳. 자세한 약속은 docs/people.md. q: 0 PC 가까이, 1 헤드셋 가까이, 2 멀리. wait: 불러오는 중인 자료(Promise)들 */
  G.PP = { body: null, head: null, gear: null, far: null, wait: [], hook: (mat) => mat };
})();
