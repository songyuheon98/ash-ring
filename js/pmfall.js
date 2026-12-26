/* 잿빛 고리 · pmfall — 쓰러짐. 그 순간의 자세와 빠르기를 그대로 물려받은 관절 열여섯 점(엉덩이 둘, 허리, 어깨 둘, 머리, 팔꿈치·손목·무릎·발목·발볼)이 무게와 마찰을 가지고 떨어진다.
   한 프레임을 다섯으로 잘게 나누어 풀어 팔다리가 늘어나지 않고, 관절마다 굽는 쪽과 한계가 있다(무릎·팔꿈치는 한쪽으로만, 목·허리·어깨·엉덩이는 원뿔 안에서).
   땅은 G.floorAt(비탈·층계), 벽은 G.nearBoxes. 몸통이 닿은 뒤 2.5초 안에 멎고, 멎으면 셈을 그친다.
   G.PM.drop(p, o, dt): p 스튜디오의 사람이나 게임의 아바타(T, rig, root, m), o = { hitBy·alertBy 쏜 사람 {x, z}, hitZ 'head'·'body'·'limb'·'blast', hitDir 밀리는 쪽(월드 각, 있으면 먼저), air, pack }.  p.fall.done 이면 멎었다. G.PM.unfall(p): 되살림
   게임의 G.dropBody(o, dt)는 그대로 쓴다: 새 뼈대(av.T·av.rig)를 가진 아바타면 이리로 온다 */
(function () {
  'use strict';
  const G = window.G, PM = G.PM, RIG = G.RIG, V3 = THREE.Vector3, Q4 = THREE.Quaternion, clamp = G.clamp, PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new V3(x || 0, y || 0, z || 0), kOf = PM.kOf;
  const st01 = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, EU = new THREE.Euler(), eq = (q, x, y, z) => q.setFromEuler(EU.set(x, y || 0, z || 0, 'YXZ'));
  /* 점: 0·1 엉덩이(오, 왼), 2 허리, 3·4 어깨, 5 머리, 6·7 팔꿈치, 8·9 손목, 10·11 무릎, 12·13 발목, 14·15 발볼. RAD 땅에 닿는 반지름, IM 무게의 역수(몸통이 무겁다) */
  const n = 16, RAD = [0.108, 0.108, 0.105, 0.075, 0.075, 0.098, 0.045, 0.045, 0.034, 0.034, 0.062, 0.062, 0.05, 0.05, 0.034, 0.034], IM = [0.1, 0.1, 0.09, 0.11, 0.11, 0.2, 0.45, 0.45, 0.7, 0.7, 0.2, 0.2, 0.36, 0.36, 0.9, 0.9], MU = [0.75, 0.75, 0.8, 0.8, 0.8, 0.7, 0.6, 0.6, 0.45, 0.45, 0.7, 0.7, 0.55, 0.55, 0.75, 0.75];
  const GAP = [[10, 11, 0.13], [12, 13, 0.1], [14, 15, 0.09], [8, 0, 0.16], [9, 1, 0.16], [8, 1, 0.17], [9, 0, 0.17], [8, 2, 0.17], [9, 2, 0.17], [6, 2, 0.2], [7, 2, 0.2], [5, 8, 0.13], [5, 9, 0.13], [8, 9, 0.07], [8, 3, 0.18], [9, 4, 0.18], [0, 12, 0.24], [1, 13, 0.24], [3, 10, 0.24], [4, 11, 0.24], [10, 13, 0.11], [11, 12, 0.11], [10, 9, 0.09], [11, 8, 0.09]];
  const DAMP = [[0, 10], [1, 11], [10, 12], [11, 13], [3, 6], [4, 7], [6, 8], [7, 9], [10, 11], [5, 3], [5, 4]];
  const TONE = [[0, 12], [1, 13], [3, 10], [4, 11], [3, 8], [4, 9], [3, 12], [4, 13]];
  const a = V(), b = V(), c = V(), d = V(), e = V(), X = V(), Y = V(), Z = V(), pX = V(), pY = V(), pZ = V(), q0 = new Q4(), q1 = new Q4(), q2 = new Q4(), QI = new Q4(), m4 = new THREE.Matrix4(), UP = V(0, 1, 0);
  const bars = RIG.BUILD.map((J) => { const sy = J.SHO - J.CHY, hy = J.CHY; return [[0, 1, 2 * J.HPX], [0, 2, Math.hypot(J.HPX, hy)], [1, 2, Math.hypot(J.HPX, hy)], [3, 4, 2 * J.SHX], [3, 2, Math.hypot(J.SHX, sy)], [4, 2, Math.hypot(J.SHX, sy)], [3, 6, J.AL1], [4, 7, J.AL1], [6, 8, J.AL2], [7, 9, J.AL2], [0, 10, J.TH], [1, 11, J.TH], [10, 12, J.ANK], [11, 13, J.ANK], [12, 14, Math.hypot(J.TOE[1], J.TOE[2])], [13, 15, Math.hypot(J.TOE[1], J.TOE[2])]]; });

  const at = (P, i, w) => w.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), put = (P, i, w) => { P[i * 3] = w.x; P[i * 3 + 1] = w.y; P[i * 3 + 2] = w.z; };
  function link(P, i, j, L, k, mode) {                          // mode 0 꼭 L, 1 L보다 가깝지 않게, 2 L보다 멀지 않게
    const u = i * 3, v = j * 3, x = P[v] - P[u], y = P[v + 1] - P[u + 1], z = P[v + 2] - P[u + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-5; if (mode === 1 ? l >= L : mode === 2 ? l <= L : false) return;
    const f = ((l - L) / l) * k / (IM[i] + IM[j]), fi = f * IM[i], fj = f * IM[j]; P[u] += x * fi; P[u + 1] += y * fi; P[u + 2] += z * fi; P[v] -= x * fj; P[v + 1] -= y * fj; P[v + 2] -= z * fj;
  }
  /* 점 j를 w만큼 옮기되 그만큼을 점 i가 무게에 맞춰 되돌려 받는다(발처럼 작은 마디에만 쓴다) */
  function shift(P, j, i, w, k) { const f = k / (IM[j] + IM[i]), fj = f * IM[j], fi = f * IM[i]; j *= 3; i *= 3; P[j] += w.x * fj; P[j + 1] += w.y * fj; P[j + 2] += w.z * fj; P[i] -= w.x * fi; P[i + 1] -= w.y * fi; P[i + 2] -= w.z * fi; }
  /* 관절 돌리기: 마디 mid→end의 방향 lo를 to 쪽으로 돌린다. 반작용은 anchor→mid 마디(방향 up, 길이 la)가 거꾸로 돌며 받는다: 밀림도 돎도 새로 생기지 않는다.
     m2·e2·a2: 두 점이 함께 움직이는 자리(어깨 둘, 엉덩이 둘)일 때의 짝 */
  const ux = V(), gE = V(), gA = V(), gM = V();
  function turn(P, an, mid, end, up, la, lo, lb, to, k, a2, m2, e2) {
    ux.crossVectors(lo, to); const sn = ux.length(); if (sn < 1e-5) return; const th = Math.atan2(sn, lo.dot(to)); ux.multiplyScalar(1 / sn); gE.crossVectors(ux, lo).multiplyScalar(1 / lb); gA.crossVectors(ux, up).multiplyScalar(1 / la); gM.addVectors(gE, gA).negate();
    const wE = e2 === undefined ? IM[end] : IM[end] / 2, wA = a2 === undefined ? IM[an] : IM[an] / 2, wM = m2 === undefined ? IM[mid] : IM[mid] / 2, f = (k * Math.min(th, 0.6)) / (wE * gE.lengthSq() + wA * gA.lengthSq() + wM * gM.lengthSq() + 1e-9);
    mv(P, end, gE, f * wE); mv(P, an, gA, f * wA); mv(P, mid, gM, f * wM); if (e2 !== undefined) mv(P, e2, gE, f * wE); if (a2 !== undefined) mv(P, a2, gA, f * wA); if (m2 !== undefined) mv(P, m2, gM, f * wM);
  }
  const mv = (P, i, g, f) => { i *= 3; P[i] += g.x * f; P[i + 1] += g.y * f; P[i + 2] += g.z * f; };
  /* 골반과 가슴의 틀 */
  function frames(P) {
    at(P, 0, a); at(P, 1, b); pX.subVectors(b, a); c.addVectors(a, b).multiplyScalar(0.5); at(P, 2, d); pY.subVectors(d, c).normalize(); pX.addScaledVector(pY, -pX.dot(pY)).normalize(); pZ.crossVectors(pX, pY);
    at(P, 3, a); at(P, 4, b); X.subVectors(b, a); e.addVectors(a, b).multiplyScalar(0.5); Y.subVectors(e, d).normalize(); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y);
  }
  const dir = V(), ax = V(), per = V(), hl = V(), hk = V(), up = V(), tg = V(), Yn = V();
  /* dir이 축 axis에서 max 라디안보다 멀면 tg에 한계 위의 방향을 적는다 */
  function cone(dr, axis, max) { const cs = clamp(dr.dot(axis), -1, 1); if (cs >= Math.cos(max)) return false; per.copy(dr).addScaledVector(axis, -cs); if (per.lengthSq() < 1e-8) per.set(axis.y, axis.z, axis.x); tg.copy(per.normalize()).multiplyScalar(Math.sin(max)).addScaledVector(axis, Math.cos(max)); return true; }

  function limits(P, J) {                                       // 관절마다의 한계
    frames(P); const SL = J.SHO - J.CHY;
    /* 허리: 앞으로 65°, 뒤로 25°, 옆으로 32°, 비틀기 40° */
    const fx = Math.atan2(Y.dot(pZ), Y.dot(pY)), sd = Math.asin(clamp(Y.dot(pX), -1, 1)), f1 = clamp(fx, -0.42, 1.15), s1 = clamp(sd, -0.55, 0.55);
    if (f1 !== fx || s1 !== sd) { tg.copy(pY).multiplyScalar(Math.cos(f1) * Math.cos(s1)).addScaledVector(pZ, Math.sin(f1) * Math.cos(s1)).addScaledVector(pX, Math.sin(s1)); turn(P, 0, 2, 3, pY, J.CHY, Y, SL, tg, 0.6, 1, undefined, 4); }
    const tw = Math.atan2(X.dot(pZ), X.dot(pX)); if (Math.abs(tw) > 0.7) { const is = IM[3] / (J.SHX * J.SHX), ih = IM[0] / (J.HPX * J.HPX), g = (Math.abs(tw) - 0.7) * Math.sign(tw) * 0.5 / (is + ih); mv(P, 3, Z, g * is * J.SHX); mv(P, 4, Z, -g * is * J.SHX); mv(P, 0, pZ, -g * ih * J.HPX); mv(P, 1, pZ, g * ih * J.HPX); }
    /* 목: 어깨 가운데에서 0.28, 가슴의 축에서 45° */
    at(P, 3, a); at(P, 4, b); e.addVectors(a, b).multiplyScalar(0.5); at(P, 5, dir).sub(e); const l = dir.length() || 1e-4; dir.multiplyScalar(1 / l); { const f = (0.28 - l) / (IM[5] + IM[3] / 2); mv(P, 5, dir, f * IM[5]); mv(P, 3, dir, -f * IM[3] / 2); mv(P, 4, dir, -f * IM[3] / 2); } ax.copy(Y).addScaledVector(Z, 0.12).normalize(); if (cone(dir, ax, 0.74)) turn(P, 2, 3, 5, Y, SL, dir, 0.28, tg, 0.6, undefined, 4);
    Yn.copy(Y).negate();
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      /* 어깨: 바깥 앞을 축으로 하는 넓은 원뿔. 등 뒤로는 덜 간다. 반작용은 허리가 받는다 */
      const E = 6 + i, W = 8 + i, S = 3 + i; at(P, S, a); at(P, E, b); dir.subVectors(b, a).normalize(); ax.copy(X).multiplyScalar(s * 0.62).addScaledVector(Y, -0.25).addScaledVector(Z, 0.7).normalize(); if (cone(dir, ax, 1.72)) { up.subVectors(a, at(P, 2, c)); const q = up.length(); turn(P, 2, S, E, up.multiplyScalar(1 / q), q, dir, J.AL1, tg, 0.5); }
      /* 팔꿈치: 0~140°, 위팔에서 본 굽는 쪽(앞)으로만. 위팔이 도는 만큼 넓게 봐준다 */
      at(P, S, a); at(P, E, b); dir.subVectors(b, a).normalize(); q0.setFromUnitVectors(Yn, dir); hk.copy(Z).applyQuaternion(q0); at(P, W, c).sub(b).normalize(); hinge(P, S, E, W, dir, J.AL1, c, J.AL2, hk, 1.75 + 1.4 * (1 - st01(dir.dot(Yn), -0.5, 0.25)), 2.44);      // 팔을 머리 위로 들면 어느 쪽으로든 굽는다
      /* 엉덩이: 앞으로 115°, 뒤로 22°, 밖으로 50°, 안으로 18° */
      const H = i, Kn = 10 + i, A = 12 + i; at(P, H, a); at(P, Kn, b); dir.subVectors(b, a).normalize(); const fw = Math.atan2(dir.dot(pZ), -dir.dot(pY)), out = Math.asin(clamp(s * dir.dot(pX), -1, 1)), f2 = fw < -2.4 ? 2 : clamp(fw, -0.38, 2.0), o2_ = clamp(out, -0.3, 0.85);
      if (f2 !== fw || o2_ !== out) { tg.copy(pY).multiplyScalar(-Math.cos(f2) * Math.cos(o2_)).addScaledVector(pZ, Math.sin(f2) * Math.cos(o2_)).addScaledVector(pX, s * Math.sin(o2_)); up.subVectors(a, at(P, 2, c)); const q = up.length(); turn(P, 2, H, Kn, up.multiplyScalar(1 / q), q, dir, J.TH, tg, 0.5); }
      /* 무릎: 0~130°, 뒤로만 굽는다 */
      at(P, H, a); at(P, Kn, b); dir.subVectors(b, a).normalize(); q0.setFromUnitVectors(d.copy(pY).negate(), dir); hk.copy(pZ).negate().applyQuaternion(q0); at(P, A, c).sub(b).normalize(); hinge(P, H, Kn, A, dir, J.TH, c, J.ANK, hk, 0.75, 2.27);
      /* 발목: 발등 쪽 15° ~ 발바닥 쪽 55°, 발끝은 정강이 앞쪽 */
      const Tn = 14 + i; link(P, Kn, Tn, 0.475, 0.7, 1); link(P, Kn, Tn, 0.568, 0.7, 2); at(P, A, a); at(P, Tn, c).sub(a); const fr = -c.dot(hk); if (fr < 0.06) shift(P, Tn, A, per.copy(hk).multiplyScalar(-(0.06 - fr)), 0.6);
    }
  }
  /* 경첩: 아래 마디 lo(방향)가 위 마디 up에 견줘 k 쪽(±tol)으로 0~max만 굽는다 */
  function hinge(P, top, mid, end, up, la, lo, lb, k, tol, max) {
    const cs = clamp(lo.dot(up), -1, 1); per.copy(lo).addScaledVector(up, -cs); const sn = per.length(); if (sn < 0.02 && cs > 0) return; if (sn > 1e-5) per.multiplyScalar(1 / sn); else per.copy(k); let bad = false, an = Math.atan2(sn, cs);
    const off = Math.acos(clamp(per.dot(k), -1, 1)); if (off > tol) { hl.crossVectors(up, k); const sg = per.dot(hl) < 0 ? -1 : 1; per.copy(k).multiplyScalar(Math.cos(tol)).addScaledVector(hl, sg * Math.sin(tol)); an *= Math.max(0, 1 - (off - tol) * 0.9); bad = true; }      // 굽는 쪽이 틀렸다: 조금이면 펴고, 크면 바른 쪽으로 돌린다
    if (an > max) { an = max; bad = true; } if (!bad) return; tg.copy(per).multiplyScalar(Math.sin(an)).addScaledVector(up, Math.cos(an)); turn(P, top, mid, end, up, la, lo, lb, tg, 0.5);
  }

  /* ───── 시작 ───── */
  const OPEN = [[5, 0, 0.8], [5, 1, 0.8], [3, 10, 0.86], [4, 11, 0.86], [0, 12, 0.7], [1, 13, 0.7]], c1y = (T) => d.set(0, 1, 0).applyQuaternion(T.cq).y;
  function push(p, o, F) {
    const by = o.hitBy || o.alertBy, r = p.root.position; let an = p.root.rotation.y + PI + (p.m ? p.m.rnd(11) - 0.5 : 0) * 2.4, k = 0.85;
    if (o.hitDir !== undefined) { an = o.hitDir; k = 1; } else if (by && by !== o && (by.x !== undefined || by.hx !== undefined)) { const x = by.isPlayer ? by.hx : by.x, z = by.isPlayer ? by.hz : by.z, l = Math.hypot(r.x - x, r.z - z); if (l > 0.3) { an = Math.atan2(r.x - x, r.z - z); k = 0.9 + 0.5 * clamp(1 - l / 12, 0, 1); } }
    F.dx = Math.sin(an); F.dz = Math.cos(an); F.k = k; F.blast = o.hitZ === 'blast' || !!o.blast; F.air = !!o.air;
  }
  function start(p, o) {
    const m = p.m || (p.m = PM.fresh(p)), T = p.T, r = p.root.position, ry = p.root.rotation.y, sc = p.root.scale.x || 1, J = RIG.BUILD[p.sex ? 1 : 0], F = (p.fall = { t: 0, tc: -1, rest: 0, ck: 0, sv: new Float32Array(n * 3), done: false, acc: 0, P: new Float32Array(n * 3), O: new Float32Array(n * 3), VV: new Float32Array(n * 3), fl: new Float32Array(n).fill(-1e9), fx: new Float32Array(n).fill(1e9), fz: new Float32Array(n), hit: new Uint8Array(n), nor: V(0, 1, 0), nt: 0, box: [], sc: sc, ry: ry, c: Math.cos(ry), s: Math.sin(ry), J: J, sex: p.sex, pole: [V(), V(), V(), V()], pk: o.pack || p.packLv ? 0.07 : 0, off: null, k: 1 });
    push(p, o, F); const P = F.P, W = (i, v) => { P[i * 3] = F.c * v.x + F.s * v.z; P[i * 3 + 1] = v.y; P[i * 3 + 2] = -F.s * v.x + F.c * v.z; };
    /* 뼈대의 자리 → 점(월드 축, 뿌리가 원점, 길이는 root.scale로 나눈 값) */
    for (let i = 0; i < 2; i++) { W(i, T.H[i]); W(3 + i, a.set(i ? J.SHX : -J.SHX, J.SHO - J.CHY, 0).applyQuaternion(T.cq).add(T.che)); W(6 + i, T.E[i]); W(8 + i, T.W[i]); W(10 + i, T.K[i]); W(12 + i, T.A[i]); W(14 + i, a.fromArray(J.TOE).applyQuaternion(T.ftq[i]).add(T.A[i])); }
    W(2, T.che); W(5, a.set(0, 0.075, 0.012).applyQuaternion(T.hq).add(T.hed)); F.tone = TONE.map((t) => Math.hypot(P[t[0] * 3] - P[t[1] * 3], P[t[0] * 3 + 1] - P[t[1] * 3 + 1], P[t[0] * 3 + 2] - P[t[1] * 3 + 2]));
    /* 처음 빠르기: 움직이던 빠르기(디딘 발은 땅에 걸린다) + 맞은 충격(맞은 곳일수록 세다) */
    const wx = (F.c * m.vx + F.s * m.vz) / sc, wz = (-F.s * m.vx + F.c * m.vz) / sc, vy = o.air ? m.vy / sc : 0, hd = o.hitZ === 'head', lb = o.hitZ === 'limb', bl = F.blast, side = m.rnd(12) < 0.5 ? 0 : 1; F.wx = wx; F.wz = wz; F.weak = side;
    for (let i = 0; i < n; i++) {
      const y = P[i * 3 + 1], h = clamp(y / 1.4, 0, 1), foot = i >= 12 && !o.air, kv = foot ? (y < 0.16 ? 0.12 : 0.9) : 0.8 + 0.25 * h; let kh = (bl ? 1.2 + 2.9 * h : hd ? (i === 5 ? 3.2 : 0.55 * h) : lb ? (i === 10 + side ? 1.6 : 0.7 * h) : i === 3 || i === 4 || i === 2 ? 1.5 : i === 5 ? 0.8 : 1.0 * h) * F.k; if (foot) kh = bl ? 1.1 : 0;      // 폭발: 윗몸이 더 멀리 밀려 몸이 뒤집히며 날아간다
      F.VV[i * 3] = wx * kv + F.dx * kh; F.VV[i * 3 + 1] = vy + (bl ? 2.6 + h : foot ? 0 : -0.25); F.VV[i * 3 + 2] = wz * kv + F.dz * kh;
    }
    if (c1y(T) < 0.55 && !o.air) { const u = side ? 1 : -1; for (let i = 0; i < 6; i++) { const f = u * 2.1 * clamp(P[i * 3 + 1] / 0.5, 0, 1); F.VV[i * 3] += F.c * f; F.VV[i * 3 + 2] -= F.s * f; } }      // 네 발로 있거나 엎드려 있었으면 옆으로 넘어간다
    const tw = (side ? 1 : -1) * (bl ? 1.2 : 0.7) * F.k; for (const i of [3 + side, 6 + side]) { F.VV[i * 3] += F.dx * tw; F.VV[i * 3 + 2] += F.dz * tw; }      // 한쪽 어깨가 더 밀려 비틀린다
    F.VV[(10 + side) * 3] += F.s * 0.7; F.VV[(10 + side) * 3 + 2] += F.c * 0.7;      // 한쪽 무릎이 먼저 풀린다
    F.opn = OPEN.map((q, i) => (i < 2 ? 1 : (i % 2 === side ? 0.6 + 0.3 * m.rnd(20 + (i >> 1)) : 1)));      // 한쪽 다리는 조금 굽은 채 남는다
    F.e0 = 0; for (let i = 0; i < n; i++) { const k = i * 3; F.e0 += ((F.VV[k] ** 2 + F.VV[k + 1] ** 2 + F.VV[k + 2] ** 2) / 2 + (9.8 / sc) * P[k + 1]) / IM[i]; }
    /* 둘레의 벽 */
    if (G.nearBoxes) { const L = G.nearBoxes(r.x - 2.3, r.x + 2.3, r.z - 2.3, r.z + 2.3, F.box) || F.box; const K = []; for (const q of L) if (q.y1 > r.y + 0.3 && q.y0 < r.y + 1.7 && q.x1 > r.x - 2.3 && q.x0 < r.x + 2.3 && q.z1 > r.z - 2.3 && q.z0 < r.z + 2.3 && K.length < 14) K.push([(q.x0 - r.x) / sc, (q.x1 - r.x) / sc, (q.y0 - r.y) / sc, (q.y1 - r.y) / sc, (q.z0 - r.z) / sc, (q.z1 - r.z) / sc]); F.box = K; }
    /* 처음 자세와 되짚은 자세의 차이: 잠깐 사이에 사라진다 */
    const S = F.snap = { pq: T.pq.clone(), cq: T.cq.clone(), hq: T.hq.clone(), q: [T.uq[0].clone(), T.uq[1].clone(), T.fq[0].clone(), T.fq[1].clone(), T.hdq[0].clone(), T.hdq[1].clone(), T.tq[0].clone(), T.tq[1].clone(), T.kq[0].clone(), T.kq[1].clone(), T.ftq[0].clone(), T.ftq[1].clone()], pel: T.pel.clone(), S: [T.S[0].clone(), T.S[1].clone()], toe: [T.toe[0], T.toe[1]] };
    for (let i = 0; i < 2; i++) { F.pole[i].set(0, 0, 1).applyQuaternion(T.tq[i]); F.pole[2 + i].set(0, 0, 1).applyQuaternion(T.uq[i]); } F.hdq = [T.hdq[0].clone(), T.hdq[1].clone()];
    floors(p, F); pose(p, F, 0); const N = p.T; F.off = { pel: S.pel.sub(N.pel), S: [S.S[0].sub(N.S[0]), S.S[1].sub(N.S[1])], pq: dq(S.pq, N.pq), cq: dq(S.cq, N.cq), hq: dq(S.hq, N.hq), q: S.q.map((q, i) => dq(q, [N.uq, N.fq, N.hdq, N.tq, N.kq, N.ftq][i >> 1][i & 1])), toe: S.toe }; F.snap = null;
    /* 총은 손을 떠난다 */
    if (m.gun.on && p.gunM && p.gunM.visible) { const g = (F.gun = { p: V(), q: new Q4(), v: V(), w: 0, rest: false, flat: new Q4(), fl: 0 }); const y = m.gun.p; g.p.set(F.c * y.x + F.s * y.z, y.y, -F.s * y.x + F.c * y.z); eq(q0, 0, ry, 0); g.q.copy(q0).multiply(m.gun.q); { const gk = bl ? 2.4 * F.k : 0.5; g.v.set(wx * 0.8 + F.dx * gk, bl ? 2.4 : 0.5, wz * 0.8 + F.dz * gk); } a.set(0, 0, 1).applyQuaternion(g.q); eq(g.flat, 0, Math.atan2(a.x, a.z) + 0.6 * (m.rnd(13) - 0.5), m.rnd(14) < 0.5 ? 1.52 : -1.52);
      q1.copy(T.hdq[0]).invert(); g.hp = V().subVectors(m.gun.p, T.W[0]).applyQuaternion(q1); g.hq = q1.clone().multiply(m.gun.q); g.hold = g.hp.length() < 0.3 ? 0.1 + 0.22 * m.rnd(16) : 0; }      // 쥔 손은 조금 늦게 풀린다
    if (p.face) { p.face.expr = 'pain'; p.face.k = 1; }
  }
  const dq = (o, x) => { const q = o.clone().multiply(q0.copy(x).invert()); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); return q; };

  /* 점마다 아래 땅의 높이(옆으로 2 cm 넘게 옮겼을 때만 다시 묻는다)와 비탈의 방향 */
  function height(p, F, x, z, y) { const r = p.root.position; return ((G.standAt || G.floorAt)(r.x + x * F.sc, r.z + z * F.sc, r.y + y * F.sc - 0.15) - r.y) / F.sc; }
  function floors(p, F) {
    const P = F.P; for (let i = 0; i < n; i++) { const x = P[i * 3], z = P[i * 3 + 2]; if (Math.abs(x - F.fx[i]) + Math.abs(z - F.fz[i]) < 0.02) continue; const h = height(p, F, x, z, P[i * 3 + 1]); if (h - P[i * 3 + 1] > 0.1 && F.fl[i] > -1e8 && h - F.fl[i] > 0.09) { P[i * 3] = F.fx[i]; P[i * 3 + 2] = F.fz[i]; F.VV[i * 3] *= 0.2; F.VV[i * 3 + 2] *= 0.2; continue; }      // 층계의 앞면은 벽이다
      F.fx[i] = x; F.fz[i] = z; F.fl[i] = h; }
    if ((F.nt -= 1) <= 0) { F.nt = 10; const x = P[6], z = P[8], y = P[7], g = 0.36, l = height(p, F, x - g, z, y), r = height(p, F, x + g, z, y), f = height(p, F, x, z + g, y), k = height(p, F, x, z - g, y), h = height(p, F, x, z, y), l2 = height(p, F, x - g / 2, z, y), f2 = height(p, F, x, z + g / 2, y); const flat = Math.abs(l + r - 2 * h) > 0.05 || Math.abs(f + k - 2 * h) > 0.05 || Math.abs(l + h - 2 * l2) > 0.05 || Math.abs(f + h - 2 * f2) > 0.05 || Math.abs(l - r) > 1.3 || Math.abs(f - k) > 1.3; if (flat) F.nor.set(0, 1, 0); else F.nor.set(-(r - l) / (2 * g), 1, -(f - k) / (2 * g)).normalize(); }
  }
  /* ───── 한 걸음(1/60초를 SUB로 나눈다) ───── */
  function step(p, F, dt) {
    const P = F.P, O = F.O, VV = F.VV, SUB = G.isQuest ? 4 : 5, h = dt / SUB, J = F.J, B = bars[F.sex ? 1 : 0], N = F.nor, g = (9.8 / F.sc) * h, pre = F.t, tone = 0.16 * Math.exp(-pre * 7), calm = F.tc < 0 ? 0 : 6 * st01(F.tc, 0.7, 1.4) + 24 * st01(F.tc, 1.4, 2.1), dr = Math.exp(-(0.25 + calm) * h), drD = Math.exp(-(0.25 + calm * 0.12) * h), stick = 1 + 4 * st01(F.tc, 0.6, 1.5), open = F.tc < 0 ? 0 : 0.018 * st01(F.tc, 0, 0.3), wet = F.deep ? F.wy : -1e9;
    const wk = F.blast || F.air ? 0 : 0.5 * (1 - st01(pre, 0.12, 0.62));      // 힘은 한순간이 아니라 0.5초쯤에 걸쳐 풀린다: 그동안 다리가 몸무게를 조금 받친다
    let e2 = 0, body = false, held = F.hit[12] || F.hit[13] || F.hit[10] || F.hit[11] || F.t < 0.05;
    for (let u = 0; u < SUB; u++) {
      O.set(P); for (let i = 0; i < n * 3; i += 3) { const w = P[i + 1] < wet; VV[i + 1] -= w ? g * -0.4 : held && i < 18 ? g * (1 - wk) : g; const k = w ? dr * Math.exp(-3.5 * h) : dr; VV[i] *= k; VV[i + 1] *= !w && VV[i + 1] < 0 && !F.hit[i / 3] ? drD : k; VV[i + 2] *= k; P[i] += VV[i] * h; P[i + 1] += VV[i + 1] * h; P[i + 2] += VV[i + 2] * h; }
      if (tone > 0.004) for (let i = 0; i < TONE.length; i++) link(P, TONE[i][0], TONE[i][1], F.tone[i] * (i < 2 ? 1 - 0.5 * st01(pre, 0, i === F.weak ? 0.22 : 0.4) : 1), i < 2 ? tone * (i === F.weak ? 0.3 : 0.9) : tone * 0.6, 0);
      if (u & 1 || SUB === 4) for (let i = 0; i < GAP.length; i++) link(P, GAP[i][0], GAP[i][1], GAP[i][2], 0.6, 1);
      if (open > 0) for (let i = 0; i < OPEN.length; i++) link(P, OPEN[i][0], OPEN[i][1], OPEN[i][2] * F.opn[i], open, 1);      // 힘이 빠진 몸은 접힌 채 있지 못하고 펴진다
      for (let i = 0; i < B.length; i++) link(P, B[i][0], B[i][1], B[i][2], 1, 0);
      limits(P, J); const lie = Math.abs(Z.y), bk = Math.max(0, Z.y) * F.pk;
      for (let i = B.length - 1; i >= 0; i--) link(P, B[i][0], B[i][1], B[i][2], 1, 0);
      for (let i = 0; i < n; i++) {
        const k = i * 3, r = RAD[i] + (i === 3 || i === 4 ? 0.032 * lie + bk : i === 2 ? bk : 0); let pen = r - (P[k + 1] - F.fl[i]) * N.y; F.hit[i] = 0;
        if (pen > 0) {
          if (pen > 0.16 && O[k + 1] - F.fl[i] > -0.4 && F.t > 0.05) pen = 0.16;      // 층계 턱에 걸린 점은 한 번에 튀어 오르지 않는다
          P[k] += N.x * pen; P[k + 1] += N.y * pen; P[k + 2] += N.z * pen; rub(P, O, k, N.x, N.y, N.z, pen, MU[i] * stick); F.hit[i] = 1; if (i < 6) body = true;
        }
        for (let w = 0; w < F.box.length; w++) { const q = F.box[w], x = P[k], y = P[k + 1], z = P[k + 2]; if (x < q[0] - r || x > q[1] + r || z < q[4] - r || z > q[5] + r || y > q[3] || y < q[2] - r) continue; const l0 = x - q[0] + r, l1 = q[1] + r - x, l2 = z - q[4] + r, l3 = q[5] + r - z, l4 = q[3] - y, mn = Math.min(l0, l1, l2, l3); if (l4 < 0.08 && l4 < mn) { P[k + 1] = q[3]; rub(P, O, k, 0, 1, 0, l4 + 0.001, MU[i]); continue; } if (mn > 0.3) continue; if (mn === l0) { P[k] -= l0; rub(P, O, k, -1, 0, 0, l0, 0.35); } else if (mn === l1) { P[k] += l1; rub(P, O, k, 1, 0, 0, l1, 0.35); } else if (mn === l2) { P[k + 2] -= l2; rub(P, O, k, 0, 0, -1, l2, 0.35); } else { P[k + 2] += l3; rub(P, O, k, 0, 0, 1, l3, 0.35); } }
      }
      e2 = 0; for (let i = 0; i < n * 3; i += 3) { let x = (P[i] - O[i]) / h, y = (P[i + 1] - O[i + 1]) / h, z = (P[i + 2] - O[i + 2]) / h, s = x * x + y * y + z * z; if (F.hit[i / 3] && y > 0.6) y = 0.6; if (s > 200) { const f = 14.1 / Math.sqrt(s); x *= f; y *= f; z *= f; } VV[i] = x; VV[i + 1] = y; VV[i + 2] = z; e2 = Math.max(e2, s); }
    }
    /* 살과 힘줄의 저항: 이웃한 마디끼리는 빠르기가 닮아 간다. 팔다리가 채찍처럼 휘돌거나 하늘로 치솟지 않고 몸에 끌려 내려앉는다 */
    { const lie = F.tc >= 0, c0 = 1 - Math.exp(-(lie ? 7 : 3.2) * dt), c1 = Math.exp(-(lie ? 16 : 5) * dt); for (let j = 0; j < DAMP.length; j++) { const u = DAMP[j][0], v = DAMP[j][1], w = c0 / (IM[u] + IM[v]), wu = w * IM[u], wv = w * IM[v]; for (let q = 0; q < 3; q++) { const e0 = VV[v * 3 + q] - VV[u * 3 + q]; VV[u * 3 + q] += e0 * wu; VV[v * 3 + q] -= e0 * wv; } } if (!F.blast && !F.air) for (let i = 6; i < n; i++) if (VV[i * 3 + 1] > 0) VV[i * 3 + 1] *= c1; }
    /* 무릎을 꿇거나 쪼그린 채 균형을 잡고 서 있지 못한다: 윗몸이 밀린 쪽·이미 기운 쪽으로 넘어간다 */
    if (!F.blast && !F.air && F.t > 0.12 && F.tc < 1.2) {
      const hx = (P[0] + P[3]) / 2, hy = (P[1] + P[4]) / 2, hz = (P[2] + P[5]) / 2, u = (P[10] + P[13]) / 2 - Math.max(hy, 0.1), ax0 = (P[9] + P[12]) / 2 - hx, az0 = (P[11] + P[14]) / 2 - hz, wk1 = F.weak ? 1 : -1; let x, z, k = 0, i0 = 2;
      if (u > 0.1) { x = ax0 * 1.6 + F.dx * 0.3 + wk1 * 0.1 * F.dz; z = az0 * 1.6 + F.dz * 0.3 - wk1 * 0.1 * F.dx; k = Math.min(1, u / 0.3); }
      else if (hy - F.fl[0] > 0.24 && F.fl[0] > -1e8) { x = wk1 * az0; z = -wk1 * ax0; k = 0.8; i0 = 0; }      // 팔다리로 버틴 등: 한쪽 무릎과 팔이 무너져 옆으로 눕는다
      if (k > 0) { const l = Math.hypot(x, z) || 1; x /= l; z /= l; const fx = i0 ? ((VV[9] + VV[12] - VV[0] - VV[3]) * x + (VV[11] + VV[14] - VV[2] - VV[5]) * z) / 2 : ((VV[0] + VV[3]) * x + (VV[2] + VV[5]) * z) / 2, f = 11 * dt * st01(F.t, 0.12, 0.45) * k * clamp(1.5 - fx / (i0 ? 1.3 : 1.0), 0, 1); for (let i = i0; i < 6; i++) { const w = i === 2 ? 0.5 : i === 5 ? 1.2 : 1; VV[i * 3] += x * f * w; VV[i * 3 + 2] += z * f * w; } }
      const c2 = Math.exp(-9 * dt); for (let i = 0; i < 6; i++) if (VV[i * 3 + 1] > 0) VV[i * 3 + 1] *= c2;      // 한번 내려앉기 시작한 몸통은 다시 솟지 않는다
    }
    /* 관절의 한계를 지키느라 밀어낸 몫이 힘으로 바뀌어 몸이 튀지 않게: 온몸의 에너지는 늘지 못한다 */
    let ek = 0, ep = 0; for (let i = 0; i < n; i++) { const k = i * 3, w = 1 / IM[i]; ek += w * (VV[k] * VV[k] + VV[k + 1] * VV[k + 1] + VV[k + 2] * VV[k + 2]) / 2; ep += w * (9.8 / F.sc) * P[k + 1]; } if (F.en === undefined) F.en = F.e0 + 1; if (ek + ep > F.en) { const f = Math.sqrt(Math.max(0, F.en - ep) / Math.max(ek, 1e-6)); if (f < 1) for (let i = 0; i < n * 3; i++) VV[i] *= f; } F.en = Math.min(F.en, ek + ep + 45 * Math.exp(-3 * Math.max(0, F.tc)));
    F.t += dt; if (body && F.tc < 0) F.tc = 0; else if (F.tc >= 0) F.tc += dt; if ((F.ck += dt) >= 0.1) { F.ck = 0; let q = 0; const S = F.sv; for (let i = 0; i < n * 3; i++) q = Math.max(q, Math.abs(P[i] - S[i])); S.set(P); F.rest = q < 0.009 ? F.rest + 1 : 0; }      // 0.1초마다 어디까지 옮겨 갔는지 본다
    if ((F.rest > 1 && F.tc > 0.3) || F.tc > 2.4 || F.t > 9) F.done = true;
  }
  function rub(P, O, k, x, y, z, pen, mu) { let u = P[k] - O[k], v = P[k + 1] - O[k + 1], w = P[k + 2] - O[k + 2]; const nn = u * x + v * y + w * z; u -= nn * x; v -= nn * y; w -= nn * z; const l = Math.sqrt(u * u + v * v + w * w), f = l < 1e-7 ? 0 : Math.min(1, (mu * Math.max(pen, 0.00008)) / l); P[k] -= u * f; P[k + 1] -= v * f; P[k + 2] -= w * f; }

  /* ───── 점 → 관절 자세 ───── */
  const L = new Float32Array(n * 3), bend = V(), shd = V();
  function pose(p, F, dt) {
    const T = p.T, J = F.J, P = F.P, c1 = F.c, s1 = F.s, fade = F.off ? 1 - st01(F.t, 0, 0.28) : 0, Of = F.off, k = dt > 0 ? kOf(16, dt) : 1;
    for (let i = 0; i < n * 3; i += 3) { L[i] = c1 * P[i] - s1 * P[i + 2]; L[i + 1] = P[i + 1]; L[i + 2] = s1 * P[i] + c1 * P[i + 2]; }
    frames(L); T.pel.copy(c); T.pq.setFromRotationMatrix(m4.makeBasis(pX, pY, pZ)); T.cq.setFromRotationMatrix(m4.makeBasis(X, Y, Z));
    at(L, 5, dir).sub(e.addVectors(at(L, 3, a), at(L, 4, b)).multiplyScalar(0.5)); dir.normalize(); q0.setFromUnitVectors(Y, dir); T.hq.copy(q0).multiply(T.cq); shd.set(0, 0, 0);      // 고개: 어깨 가운데에서 머리를 보는 쪽
    T.hq.multiply(eq(q1, 0, (p.m.rnd(15) - 0.5) * 1.3 * st01(F.t, 0.15, 0.7), 0));
    if (fade > 0) { off(T.pq, Of.pq, fade); off(T.cq, Of.cq, fade); off(T.hq, Of.hq, fade); T.pel.addScaledVector(Of.pel, fade); } T.no.set(0, 0, 0); RIG.trunk(T, F.sex);
    at(L, 2, a).sub(T.che).multiplyScalar(0.5); if (!(fade > 0.99)) { T.pel.addScaledVector(a, 1 - fade); RIG.trunk(T, F.sex); }
    const fl = lying(F);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1; if (fade > 0) T.S[i].addScaledVector(Of.S[i], fade);
      /* 팔 */
      at(L, 3 + i, a); at(L, 6 + i, b); at(L, 8 + i, c); dir.subVectors(b, a).normalize(); hl.subVectors(c, b).normalize(); X.set(1, 0, 0).applyQuaternion(T.cq); Y.set(0, -1, 0).applyQuaternion(T.cq); Z.set(0, 0, 1).applyQuaternion(T.cq); q0.setFromUnitVectors(Y, dir); hk.copy(Z).applyQuaternion(q0); swivel(F.pole[2 + i], dir, hl, hk, k);
      fore(dir, hl, J.AL1, J.AL2, F.pole[2 + i], -1); RIG.limbQ(T.uq[i], dir, ff); if (fade > 0) off(T.uq[i], Of.q[i], fade); T.E[i].set(0, -J.AL1, 0).applyQuaternion(T.uq[i]).add(T.S[i]); RIG.limbQ(T.fq[i], hl, ff); if (fade > 0) off(T.fq[i], Of.q[2 + i], fade); T.W[i].set(0, -J.AL2, 0).applyQuaternion(T.fq[i]).add(T.E[i]);
      /* 손: 힘이 빠져 손목이 처지고, 땅에 닿으면 손바닥이나 손등이 땅에 붙는다 */
      a.set(0, -1, 0).applyQuaternion(T.fq[i]); b.set(0, 1, 0).applyQuaternion(F.hdq[i]); const low = 1 - st01(T.W[i].y - (F.fl[8 + i] > -1e8 ? F.fl[8 + i] : 0), 0.05, 0.16); d.copy(a); d.y -= 0.35 * (1 - low); if (low > 0) { d.y = d.y * (1 - low) - 0.05 * low; const u = b.y > -0.25 ? 1 : -1; b.lerp(e.set(0, u, 0).addScaledVector(a, 0.0), low); } else b.addScaledVector(e.set(s, 0, 0).applyQuaternion(T.cq), 0.3); RIG.handQ(q1, d, b); F.hdq[i].slerp(q1, dt > 0 ? kOf(9, dt) : 0); T.hdq[i].copy(F.hdq[i]);
      /* 다리 */
      at(L, i, a); at(L, 10 + i, b); at(L, 12 + i, c); dir.subVectors(b, a).normalize(); hl.subVectors(c, b).normalize(); Y.set(0, -1, 0).applyQuaternion(T.pq); Z.set(0, 0, 1).applyQuaternion(T.pq); q0.setFromUnitVectors(Y, dir); hk.copy(Z).applyQuaternion(q0); per.copy(hl).negate(); swivelLeg(F.pole[i], dir, hl, hk, k);
      fore(dir, hl, J.TH, J.ANK, F.pole[i], 1); RIG.limbQ(T.tq[i], dir, ff); if (fade > 0) off(T.tq[i], Of.q[6 + i], fade); T.K[i].set(0, -J.TH, 0).applyQuaternion(T.tq[i]).add(T.H[i]); RIG.limbQ(T.kq[i], hl, ff); if (fade > 0) off(T.kq[i], Of.q[8 + i], fade); T.A[i].set(0, -J.ANK, 0).applyQuaternion(T.kq[i]).add(T.K[i]);
      at(L, 14 + i, d).sub(c).normalize(); e.set(0, 1, 0).applyQuaternion(T.kq[i]); e.addScaledVector(d, -e.dot(d)); if (e.lengthSq() < 1e-4) e.set(0, 0, 1).applyQuaternion(T.kq[i]); e.normalize(); a.copy(d).multiplyScalar(0.9088).addScaledVector(e, 0.4173); b.copy(e).multiplyScalar(0.9088).addScaledVector(d, -0.4173); RIG.handQ(T.ftq[i], a, b); if (fade > 0) off(T.ftq[i], Of.q[10 + i], fade); T.toe[i] = Of ? Of.toe[i] * fade : T.toe[i];
      if (F.fl[12 + i] > -1e8) { const y = F.fl[12 + i] + 0.045 - T.A[i].y; if (y > 0 && y < 0.1) { T.A[i].y += y; } }
    }
    T.speed = 0; T.breath = 0; T.flap[0] = T.flap[1] = T.flap[2] = T.flap[3] = 0;
  }
  /* 두 마디가 함께 보는 앞쪽: 굽었으면 관절이 나간 쪽(다리) 또는 그 반대(팔) → ff */
  const ff = V(); function fore(up, lo, l1, l2, pole, sg) { d.copy(up).multiplyScalar(l1).addScaledVector(lo, l2); const L = d.length() || 1; d.multiplyScalar(1 / L); ff.copy(up).addScaledVector(d, -up.dot(d)); const w = st01(ff.length(), 0.03, 0.16); if (w > 0) ff.normalize(); ff.multiplyScalar(sg * w).addScaledVector(pole, 1 - w); }
  const off = (q, o, w) => { q0.identity().slerp(o, w); q.premultiply(q0); }, lying = () => 0;
  /* 팔의 굽는 쪽(+z): 충분히 굽었으면 실제로 굽은 쪽, 곧으면 지난번의 쪽을 이어 간다 */
  function swivel(o, up, lo, hint, k) { bend.copy(lo).addScaledVector(up, -lo.dot(up)); const w = st01(bend.length(), 0.08, 0.4); if (w > 0) bend.normalize(); d.copy(o).addScaledVector(up, -o.dot(up)); if (d.lengthSq() < 1e-4) d.copy(hint); d.normalize().lerp(hint, 0.02); if (w > 0) d.lerp(bend, w * Math.min(1, k * 1.5)); if (d.lengthSq() > 1e-5) o.copy(d.normalize()); }
  function swivelLeg(o, up, lo, hint, k) { bend.copy(lo).negate().addScaledVector(up, lo.dot(up)); const w = st01(bend.length(), 0.08, 0.4); if (w > 0) bend.normalize(); d.copy(o).addScaledVector(up, -o.dot(up)); if (d.lengthSq() < 1e-4) d.copy(hint); d.normalize().lerp(hint, 0.05); if (w > 0) d.lerp(bend, w * Math.min(1, k * 1.5)); if (d.lengthSq() > 1e-5) o.copy(d.normalize()); }

  function gunStep(p, F, dt) {
    const g = F.gun; if (!g || g.rest) return;
    if (g.hold > 0) { const T = p.T; g.hold -= dt; a.copy(g.hp).applyQuaternion(T.hdq[0]).add(T.W[0]); b.set(F.c * a.x + F.s * a.z, a.y, -F.s * a.x + F.c * a.z); if (dt > 0) { g.v.subVectors(b, g.p).multiplyScalar(1 / dt); if (g.v.lengthSq() > 9) g.v.setLength(3); } g.p.copy(b); eq(q0, 0, F.ry, 0); g.q.copy(q0).multiply(T.hdq[0]).multiply(g.hq); a.set(0, 0, 1).applyQuaternion(g.q); const y0 = height(p, F, g.p.x, g.p.z, g.p.y) + 0.035; if (g.p.y > y0) return; g.hold = 0; g.p.y = y0; }
    g.v.y -= (9.8 / F.sc) * dt; g.p.addScaledVector(g.v, dt); g.fl = height(p, F, g.p.x, g.p.z, g.p.y); const y = g.fl + 0.035; if (g.p.y < y + 0.6) { q1.setFromUnitVectors(UP, F.nor); q1.multiply(g.flat); g.q.slerp(q1, kOf(g.p.y < y + 0.05 ? 16 : 6, dt)); } if (g.p.y < y) { g.p.y = y; g.v.y = g.v.y < -1.4 ? -g.v.y * 0.22 : 0; const f = Math.exp(-8 * dt); g.v.x *= f; g.v.z *= f; if (g.v.lengthSq() < 0.004) g.rest = true; }
    if (F.t > 4) g.rest = true;
  }
  function show(p, F) {
    RIG.write(p.rig, p.T); if (p.gunM) { if (F.gun) { const g = F.gun, m = p.m.gun; m.p.set(F.c * g.p.x - F.s * g.p.z, g.p.y, F.s * g.p.x + F.c * g.p.z); eq(q0, 0, -F.ry, 0); m.q.copy(q0).multiply(g.q); p.gunM.position.copy(m.p); p.gunM.quaternion.copy(m.q); } else p.gunM.visible = false; }
    if (p.hand) for (let i = 0; i < 2; i++) if (p.m['h' + i] !== 'open') p.hand(i, (p.m['h' + i] = 'open'));
  }
  /* 부르는 곳: 죽은 뒤 매 프레임. 멎은 뒤에는 거저 돌아간다 */
  function drop(p, o, dt) {
    if (!p.fall) { start(p, o || {}); if (o && o.old) settle(p); } const F = p.fall; if (F.done && F.shown) return F; if (!F.done || (F.gun && !F.gun.rest)) {
      F.acc = Math.min(F.acc + dt, 0.1); const wy = typeof G.waterY === 'number' ? G.waterY : 0; F.deep = p.root.position.y < wy + 0.3 && G.heightAt && G.heightAt(p.root.position.x, p.root.position.z) < wy - 0.3; F.wy = (wy - p.root.position.y) / F.sc - 0.1;
      while (F.acc >= 1 / 60 - 1e-6 && !F.done) { floors(p, F); step(p, F, 1 / 60); F.acc -= 1 / 60; } gunStep(p, F, dt); if (p.face && F.t > 0.4 && p.face.expr !== 'dead') { p.face.expr = 'dead'; p.face.k = 1; p.face.blink = 1; }
    } else F.shown = true;
    pose(p, F, dt); show(p, F); return F;
  }
  /* 이미 쓰러져 있던 사람에게 다가왔다: 누운 모습까지 한 번에 푼다 */
  function settle(p) { const F = p.fall; for (let i = 0; i < 170 && !F.done; i++) { floors(p, F); step(p, F, 1 / 60); gunStep(p, F, 1 / 60); } F.done = true; F.off = null; for (let i = 0; i < 20; i++) pose(p, F, 0.05); }
  function unfall(p) { p.fall = null; if (p.m) { const g = p.m.gun; p.m = null; } if (p.face) { p.face.expr = 'calm'; p.face.blink = undefined; } }

  PM.drop = drop; PM.unfall = unfall; PM.settle = settle;
  /* 게임과 잇기 */
  function hook() {
    const old = G.dropBody, A = G.AV; if (old && old.pm) return;
    G.dropBody = function (o, dt) { const av = o.av; if (!(av && av.T && av.rig)) return old && old(o, dt); o.deadT += dt; if (G.state === 'play' && G.lodDist && A && A.dist) G.lodDist(av, A.dist(av) + (av.fall && av.fall.done ? 12 : 0)); O1.hitBy = o.hitBy; O1.alertBy = o.alertBy; O1.hitZ = o.hitZ; O1.hitDir = o.hitDir; O1.air = o.air; O1.old = !av.fall && o.deadT > 0.35; O1.pack = o.packLv; if (!av.m) G.poseAvatar(av, { speed: 0, crouch: o.crouch }, 0.016); drop(av, O1, dt); };
    G.dropBody.pm = true; if (A) { const u0 = A.unfall, f0 = A.fallPose; A.unfall = (av) => (av.T && av.rig ? unfall(av) : u0 && u0(av)); A.fallPose = (av) => { if (av.T && av.rig) { if (av.fall && av.fall.P) { av.fall.shown = false; pose(av, av.fall, 0); show(av, av.fall); } } else if (f0) f0(av); }; }
  }
  const O1 = {}; if (G.on) G.on('init', hook); else hook();
})();
