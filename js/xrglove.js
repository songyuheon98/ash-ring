/* 잿빛 고리 · xrglove — VR의 두 손: 마디마다 굽는 장갑 손, 물건에 닿을 때까지 감아쥐는 셈, 손 모양 모음, 소매.
   손목이 원점, +z 손가락 쪽, +y 손등 쪽, +x 엄지 쪽(오른손). 왼손은 x를 뒤집는다.
   손 모양은 숫자 25개다: 손가락 넷의 [첫 마디, 가운데 마디, 끝 마디가 굽은 각, 벌린 각], 엄지의 [뻗는 쪽 x y z, 마디가 굽은 각 셋, 굽어 가는 쪽 x y z].
   숫자끼리 섞으면 어느 모양 사이든 마디가 제 길로 돈다(꼭짓점을 섞으면 도중에 손가락이 쪼그라든다). gunvis의 arms.js와 뼈 길이가 같아 총 쥐는 자리를 함께 쓴다 */
(function () {
  'use strict';
  const G = window.G, LOW = !!G.isQuest, TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const A = (G.glove = {});

  /* ───── 뼈대 ───── */
  const FX = [0.0275, 0.0095, -0.0085, -0.0255], FY = [-0.0005, 0.0008, 0, -0.0025], FZ = [0.088, 0.092, 0.088, 0.079];
  const LEN = [[0.042, 0.026, 0.0215], [0.046, 0.0295, 0.0225], [0.042, 0.0275, 0.022], [0.033, 0.021, 0.0195]], FR = [0.0096, 0.0098, 0.0093, 0.0083];
  const TB = [0.02, -0.0075, 0.016], TL = [0.043, 0.0335, 0.0275], TR = 0.0116;
  const dir = [V(), V(), V()], jnt = [V(), V(), V(), V()], S = V(), U = V(), T = V(), W1 = V(), W2 = V();
  function finger(P, o, k) {                                   // P[o..o+3]의 각으로 손가락 k의 마디 방향과 관절 자리를 셈한다
    const ab = P[o + 3], sa = Math.sin(ab), ca = Math.cos(ab);
    let an = 0;
    S.set(ca, 0, -sa); jnt[0].set(FX[k], FY[k], FZ[k]);
    for (let s = 0; s < 3; s++) { an += P[o + s]; const h = Math.cos(an); dir[s].set(sa * h, -Math.sin(an), ca * h); jnt[s + 1].copy(jnt[s]).addScaledVector(dir[s], LEN[k][s]); }
  }
  function thumb(P, o) {
    T.set(P[o], P[o + 1], P[o + 2]).normalize(); W1.set(P[o + 6], P[o + 7], P[o + 8]).normalize();
    jnt[0].set(TB[0], TB[1], TB[2]);
    for (let s = 0; s < 3; s++) {
      const a = s ? dir[s - 1] : T;
      W2.crossVectors(a, W1); dir[s].copy(a);
      if (W2.lengthSq() > 1e-8) dir[s].applyAxisAngle(W2.normalize(), Math.min(P[o + 3 + s], a.angleTo(W1) + 0.5));
      jnt[s + 1].copy(jnt[s]).addScaledVector(dir[s], TL[s]);
    }
    U.copy(W1).addScaledVector(dir[0], -W1.dot(dir[0])).negate(); if (U.lengthSq() < 1e-6) U.set(1, 0, 0);
    S.crossVectors(U.normalize(), dir[0]).normalize();
  }

  /* ───── 겉모습 ───── 손바닥은 한 번만 빚고, 손가락은 모양이 바뀐 프레임에만 다시 셈한다.
     손바닥의 줄: [z, 가운데 x, 반너비, 손등 쪽 두께, 손바닥 쪽 두께, 종류(0 손목, 1 띠, 2 장갑)] */
  const PALM = [[-0.034, 0, 0.012, 0.008, 0.008, 0], [-0.0205, 0, 0.0245, 0.0166, 0.0168, 0], [-0.0125, 0, 0.0268, 0.0175, 0.018, 0], [-0.012, 0, 0.0295, 0.0202, 0.0204, 1], [0.004, 0.0004, 0.0318, 0.0202, 0.021, 1], [0.0045, 0.0004, 0.0308, 0.0182, 0.0197, 2],
    [0.02, 0.0012, 0.0348, 0.0172, 0.0215, 2], [0.036, 0.0016, 0.0388, 0.0162, 0.0218, 2], [0.052, 0.0014, 0.0412, 0.0153, 0.0198, 2], [0.066, 0.001, 0.0418, 0.0147, 0.0172, 2], [0.079, 0.0008, 0.0412, 0.0143, 0.0148, 2], [0.0885, 0.0004, 0.0385, 0.0118, 0.0118, 2], [0.096, 0, 0.033, 0.006, 0.0072, 2]];
  /* 손가락의 줄: [어느 마디, 마디 위의 자리(m, end가 참이면 끝에서부터), 굵기, end, 끝으로 갈수록 법선이 앞을 보는 정도] */
  const ROW = [[0, -0.012, 1.02, 0, 0], [0, 0, 1.1, 0, 0], [0, 0.011, 1.05, 0, 0], [0, 0.021, 0.98, 0, 0], [0, -0.0095, 1.07, 1, 0], [0, -0.0085, 0.99, 1, 0], [1, 0, 1.05, 0, 0], [1, 0.0085, 0.97, 0, 0], [1, -0.0075, 0.89, 1, 0], [2, 0, 0.93, 0, 0], [2, 0.0065, 0.88, 0, 0.05], [2, -0.0075, 0.85, 1, 0.12], [2, -0.003, 0.62, 1, 0.8], [2, -0.0005, 0.24, 1, 2.5]];
  const NC = LOW ? 7 : 10, NP = LOW ? 14 : 22, NR = ROW.length, F0 = PALM.length * NP + 2, FN = NR * NC + 2, N = F0 + 5 * FN;
  const COS = [], SIN = []; for (let j = 0; j < NC; j++) { COS.push(Math.cos((j / NC) * TAU)); SIN.push(Math.sin((j / NC) * TAU)); }
  let IDX = null, KIND = null, PP = null, PN = null;
  function base() {
    if (IDX) return;
    IDX = []; KIND = new Uint8Array(N); PP = new Float32Array(F0 * 3); PN = new Float32Array(F0 * 3);
    const quad = (b, rows, n) => { for (let r = 0; r < rows - 1; r++) for (let j = 0; j < n; j++) { const a = b + r * n + j, c = b + r * n + ((j + 1) % n); IDX.push(a, c, a + n, c, c + n, a + n); } };
    const cap = (b, n, p, back) => { for (let j = 0; j < n; j++) { const a = b + j, c = b + ((j + 1) % n); if (back) IDX.push(p, c, a); else IDX.push(p, a, c); } };
    PALM.forEach((q, r) => {
      for (let j = 0; j < NP; j++) {
        const a = (j / NP) * TAU, c = Math.cos(a), s = Math.sin(a), i = r * NP + j;
        let x = Math.sign(c) * Math.pow(Math.abs(c), 0.82) * q[2], y = Math.sign(s) * Math.pow(Math.abs(s), 0.82) * (s > 0 ? q[3] : q[4]), z = q[0], pad = 0;
        if (q[5] === 2) {
          z -= clamp((z - 0.04) / 0.05, 0, 1) * x * x * (x < 0 ? 9.5 : 3.2);                              // 손마디의 줄은 새끼 쪽으로 갈수록 물러난다
          if (s > 0) for (let k = 0; k < 4; k++) { const e = Math.exp(-Math.pow((x - FX[k]) / 0.0068, 2) - Math.pow((q[0] - 0.0835) / 0.0105, 2)); y += 0.0042 * e; pad = Math.max(pad, e); }
          else y += -0.0048 * Math.exp(-Math.pow((x - 0.019) / 0.014, 2) - Math.pow((q[0] - 0.03) / 0.022, 2)) - 0.0026 * Math.exp(-Math.pow((x + 0.024) / 0.012, 2) - Math.pow((q[0] - 0.034) / 0.026, 2)) + 0.0035 * Math.exp(-Math.pow((x + 0.002) / 0.013, 2) - Math.pow((q[0] - 0.05) / 0.02, 2));
        }
        PP[i * 3] = q[1] + x; PP[i * 3 + 1] = y; PP[i * 3 + 2] = z;
        KIND[i] = q[5] === 0 ? 2 : q[5] === 1 ? (s > 0.75 ? 6 : 4) : s > 0.25 && pad > 0.35 && r > 8 ? 1 : s < -0.35 ? 5 : 0;
      }
    });
    const last = (PALM.length - 1) * NP;
    for (const [b, p] of [[0, F0 - 2], [last, F0 - 1]]) { for (let j = 0; j < NP; j++) for (let e = 0; e < 3; e++) PP[p * 3 + e] += PP[(b + j) * 3 + e] / NP; KIND[p] = KIND[b]; }
    quad(0, PALM.length, NP); cap(0, NP, F0 - 2, true); cap(last, NP, F0 - 1, false);
    for (let i = 0; i < IDX.length; i += 3) {
      const a = IDX[i] * 3, b = IDX[i + 1] * 3, c = IDX[i + 2] * 3;
      T.set(PP[b] - PP[a], PP[b + 1] - PP[a + 1], PP[b + 2] - PP[a + 2]); U.set(PP[c] - PP[a], PP[c + 1] - PP[a + 1], PP[c + 2] - PP[a + 2]); T.cross(U);
      for (const e of [a, b, c]) { PN[e] += T.x; PN[e + 1] += T.y; PN[e + 2] += T.z; }
    }
    for (let i = 0; i < F0; i++) { const l = Math.hypot(PN[i * 3], PN[i * 3 + 1], PN[i * 3 + 2]) || 1; PN[i * 3] /= l; PN[i * 3 + 1] /= l; PN[i * 3 + 2] /= l; }
    for (let k = 0; k < 5; k++) {
      const b = F0 + k * FN;
      quad(b, NR, NC); cap(b, NC, b + FN - 2, true); cap(b + (NR - 1) * NC, NC, b + FN - 1, false);
      for (let r = 0; r < NR; r++) for (let j = 0; j < NC; j++) {
        const si = SIN[j], top = si > 0.45;
        KIND[b + r * NC + j] = r > 4 ? (top && (r === 10 || r === 11) && si > 0.8 ? 9 : r === 6 && top ? 8 : r === 9 && top ? 8 : 7) : r === 4 ? 5 : top ? 1 : si < -0.5 ? 5 : 0;
      }
      KIND[b + FN - 2] = 0; KIND[b + FN - 1] = 7;
    }
  }
  /* 손가락 다섯을 P의 각대로 p(자리)·n(법선)에 적는다. m: 왼손이면 -1 */
  function shape(P, p, n, m) {
    for (let k = 0; k < 5; k++) {
      const th = k === 4, L = th ? TL : LEN[k], R = th ? TR : FR[k];
      let w = (F0 + k * FN) * 3;
      if (th) thumb(P, 16); else finger(P, k * 4, k);
      for (let r = 0; r < NR; r++) {
        const q = ROW[r], s = q[0], d = q[3] ? L[s] + q[1] : r && q[1] > 0 && L[s] < 0.042 ? q[1] * Math.max(0.7, L[s] / 0.042) : q[1];
        const rad = R * q[2] * (th ? (r < 2 ? 1.49 : r === 2 ? 1.36 : r === 3 ? 1.22 : 1.02) : 1);        // 엄지 밑동은 도톰하다
        T.copy(dir[s]);
        let k2 = 1;
        if (s && !q[1]) { T.add(dir[s - 1]).normalize(); k2 = Math.min(1.22, 1 / Math.max(0.5, T.dot(dir[s]))); } else if (r < 2 && !th) { T.z += 1; T.normalize(); }   // 굽은 관절의 단면은 두 마디 사이를 똑같이 나눈다
        U.crossVectors(T, S).normalize();
        const cx = jnt[s].x + dir[s].x * d, cy = jnt[s].y + dir[s].y * d, cz = jnt[s].z + dir[s].z * d, tk = q[4], tl = 1 / Math.sqrt(1 + tk * tk);
        for (let j = 0; j < NC; j++, w += 3) {
          const c = COS[j], si = SIN[j], ru = rad * k2 * (si > 0 ? 0.94 : 1) * (si > 0.45 && r >= 2 && r <= 4 ? 1.1 : 1);      // 첫 마디 등에 덧댄 보호대
          p[w] = m * (cx + S.x * c * rad + U.x * si * ru); p[w + 1] = cy + S.y * c * rad + U.y * si * ru; p[w + 2] = cz + S.z * c * rad + U.z * si * ru;
          n[w] = m * (S.x * c + U.x * si + T.x * tk) * tl; n[w + 1] = (S.y * c + U.y * si + T.y * tk) * tl; n[w + 2] = (S.z * c + U.z * si + T.z * tk) * tl;
        }
        if (!r) { p[w + (NR * NC - NC) * 3] = m * cx; p[w + (NR * NC - NC) * 3 + 1] = cy; p[w + (NR * NC - NC) * 3 + 2] = cz; }
      }
      const s3 = jnt[3], d3 = dir[2];
      p[w + 3] = m * (s3.x + d3.x * 0.0002); p[w + 4] = s3.y + d3.y * 0.0002; p[w + 5] = s3.z + d3.z * 0.0002; n[w + 3] = m * d3.x; n[w + 4] = d3.y; n[w + 5] = d3.z; n[w + 1] = 0; n[w + 2] = -1;
    }
  }

  /* ───── 손 모양 모음 ───── 앞의 열여섯은 손가락, 뒤의 아홉은 엄지 */
  const mk = (f, t) => { const o = new Float32Array(25); for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) o[k * 4 + i] = f[k][i] || 0; for (let i = 0; i < 9; i++) o[16 + i] = t[i]; return o; };
  A.pack = mk;
  A.POSES = {
    open: mk([[0.1, 0.22, 0.14, 0.1], [0.12, 0.24, 0.16, 0.02], [0.15, 0.28, 0.18, -0.06], [0.2, 0.32, 0.2, -0.15]], [0.8, -0.16, 0.6, 0.05, 0.1, 0.1, -0.2, -0.4, 0.9]),
    relax: mk([[0.42, 0.55, 0.32, 0.05], [0.5, 0.62, 0.36, 0.01], [0.56, 0.68, 0.4, -0.03], [0.6, 0.72, 0.42, -0.09]], [0.68, -0.34, 0.65, 0.12, 0.22, 0.2, -0.35, -0.35, 0.86]),
    fist: mk([[1.32, 1.6, 0.95, 0.03], [1.38, 1.62, 0.95, 0.01], [1.42, 1.62, 0.95, -0.01], [1.42, 1.6, 0.95, -0.04]], [0.62, -0.5, 0.6, 0.35, 0.45, 0.7, -0.75, -0.35, 0.5]),
    /* 집게만 편 손: 메뉴·물건을 가리킨다 */
    point: mk([[0.02, 0.08, 0.06, 0.02], [1.3, 1.55, 0.9, 0.01], [1.38, 1.6, 0.95, -0.01], [1.4, 1.58, 0.95, -0.04]], [0.6, -0.5, 0.62, 0.3, 0.4, 0.5, -0.7, -0.3, 0.6]),
    pinch: mk([[0.95, 0.75, 0.35, 0.02], [1.0, 0.8, 0.4, 0], [1.15, 1.05, 0.6, -0.02], [1.25, 1.2, 0.7, -0.05]], [0.5, -0.72, 0.5, 0.12, 0.1, 0.15, -0.3, -0.35, 0.9]),
    cup: mk([[0.72, 0.85, 0.5, 0.05], [0.74, 0.85, 0.5, 0], [0.78, 0.88, 0.52, -0.03], [0.82, 0.9, 0.55, -0.07]], [0.6, -0.62, 0.52, 0.15, 0.2, 0.25, -0.25, -0.35, 0.9]),
    /* 손잡이에 손가락 둘을 건 손(장전 손잡이, 노리쇠) */
    hook: mk([[0.78, 1.25, 0.7, 0.03], [0.84, 1.3, 0.75, 0], [1.05, 1.35, 0.8, -0.02], [1.1, 1.35, 0.8, -0.05]], [0.62, -0.62, 0.5, 0.18, 0.28, 0.3, -0.35, -0.4, 0.85])
  };
  A.lerpPose = (a, b, k, out) => { for (let i = 0; i < 25; i++) out[i] = a[i] + (b[i] - a[i]) * k; return out; };
  /* 빈손: 그립을 쥔 만큼 네 손가락이, 방아쇠를 당긴 만큼 집게가 굽는다. 그립만 쥐면 집게를 편 가리키는 손이 된다. rest: 단추에 손을 얹지 않은 손(펼친 손) */
  A.freePose = function (g, t, spread, out) {
    const O = A.POSES.open, R = A.POSES.relax, F = A.POSES.fist, Q = A.POSES.point;
    for (let i = 0; i < 25; i++) {
      const lo = R[i] + (O[i] - R[i]) * spread;
      if (i < 4) { const up = lo + (Q[i] - lo) * g; out[i] = up + (F[i] - up) * t; } else out[i] = lo + ((i < 16 ? F[i] : Q[i] + (F[i] - Q[i]) * t) - lo) * g;
    }
    return out;
  };

  /* ───── 닿을 때까지 감아쥐기 ───── 물건을 상자·원기둥·공·막대의 모임으로 보고, 마디를 하나씩 닿을 때까지 굽힌다 */
  const M4 = new THREE.Matrix4(), E = new THREE.Euler();
  A.prims = (parts) => parts.map((t) => {
    if (t[0] === 'bone') return { k: 1, a: V(t[2], t[3], t[4]), b: V(t[5], t[6], t[7]), r: Math.max(t[8], t[9] || 0) };
    const ball = t[0] === 'sph' || t[0] === 'ico' || t[0] === 'dome';
    return { k: t[0] === 'cyl' ? 2 : ball ? 3 : 0, c: V(t[2], t[3], t[4]), q: new THREE.Quaternion().setFromEuler(E.set(t[8] || 0, t[9] || 0, t[10] || 0)).invert(), h: t[0] === 'cyl' ? V(t[5], t[6] / 2, t[7]) : ball ? V(t[5], t[6], t[7]) : V(t[5] / 2, t[6] / 2, t[7] / 2) };
  });
  const a1 = V(), a2 = V(), a3 = V(), a4 = V();
  function one(o, p) {
    if (o.k === 1) { a1.subVectors(o.b, o.a); a2.subVectors(p, o.a); return a2.addScaledVector(a1, -clamp(a2.dot(a1) / (a1.lengthSq() || 1), 0, 1)).length() - o.r; }
    a1.subVectors(p, o.c).applyQuaternion(o.q);
    if (o.k === 3) return (Math.hypot(a1.x / o.h.x, a1.y / o.h.y, a1.z / o.h.z) - 1) * Math.min(o.h.x, o.h.y, o.h.z);
    let x = Math.abs(a1.x) - o.h.x, y = Math.abs(a1.y) - o.h.y, z = Math.abs(a1.z) - o.h.z;
    if (o.k === 2) { x = Math.hypot(a1.x, a1.z) - o.h.x; z = -1; }
    return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0);
  }
  /* 물건마다 둘러싼 공(cx cy cz, br)을 적어 두고, 그 공까지가 이미 찾은 거리보다 멀면 건너뛴다 */
  function ball(o) {
    if (o.k === 1) { o.cx = (o.a.x + o.b.x) / 2; o.cy = (o.a.y + o.b.y) / 2; o.cz = (o.a.z + o.b.z) / 2; o.br = o.a.distanceTo(o.b) / 2 + o.r; } else { o.cx = o.c.x; o.cy = o.c.y; o.cz = o.c.z; o.br = o.k === 3 ? Math.max(o.h.x, o.h.y, o.h.z) : o.k === 2 ? Math.hypot(Math.max(o.h.x, o.h.z), o.h.y) : Math.hypot(o.h.x, o.h.y, o.h.z); }
  }
  const dist = (A.dist = (pr, p) => {
    let d = 1;
    for (let i = 0; i < pr.length; i++) { const o = pr[i]; if (o.br === undefined) ball(o); const x = p.x - o.cx, y = p.y - o.cy, z = p.z - o.cz, m = d + o.br; if (m <= 0 || x * x + y * y + z * z > m * m) continue; const e = one(o, p); if (e < d) d = e; }
    return d;
  });
  /* 손의 틀: 손가락이 뻗는 쪽 Z, 손등이 보는 쪽 Y. 손목에서 along만큼 나아간 손바닥이 at에 오게 하고, 손등 쪽에서 다가가 닿는 데서 멈춘다. mir: 왼손 */
  A.frame = function (at, Z, Y, along, mir, pr, press) {
    const z = V(Z[0], Z[1], Z[2]).normalize(), y = V(Y[0], Y[1], Y[2]); y.addScaledVector(z, -y.dot(z)).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(M4.makeBasis(V().crossVectors(y, z), y, z)), p = V(at[0], at[1], at[2]).addScaledVector(z, -along), F = { p: p, q: q, mir: !!mir };
    if (pr) {
      const c = V(); let best = 0.09;
      for (let t = 0.09; t > -0.03; t -= 0.0015) {
        let d = 1;
        for (const s of [[0, 0.036], [0.014, 0.03], [-0.02, 0.04], [0.004, 0.058], [-0.012, 0.062], [0.018, 0.062]]) d = Math.min(d, dist(pr, c.set((mir ? -1 : 1) * s[0], -0.0172, s[1]).applyQuaternion(q).add(p).addScaledVector(y, t)));
        best = t; if (d < (press || 0)) break;
      }
      p.addScaledVector(y, best);
    }
    return F;
  };
  const world = (F, v) => { a4.copy(v); if (F.mir) a4.x = -a4.x; return a4.applyQuaternion(F.q).add(F.p); };
  function touch(F, pr, seg, r) { for (let i = 1; i <= 3; i++) { a3.copy(jnt[seg]).lerp(jnt[seg + 1], i / 3); if (dist(pr, world(F, a3)) < r) return true; } return false; }
  /* o: core 네 손가락은 손바닥 안의 손잡이만 감싼다(방아쇠울에 걸려 뜨지 않게), ab 벌린 각, max 마디마다 굽는 한계, from 펴기 시작하는 각, t 엄지가 뻗는 쪽과 굽어 가는 쪽 [x,y,z,x,y,z] */
  A.grasp = function (F, prims, o) {
    o = o || {};
    const pr = prims.filter((q) => one(q, world(F, a3.set(0, -0.02, 0.09))) < 0.16), ab = o.ab || [0.06, 0.02, -0.02, -0.07], M = o.max || [1.45, 1.75, 1.05], P = new Float32Array(25), TT = o.t || [0.62, -0.45, 0.65, -0.35, -0.6, 0.5];
    const near = o.core ? prims.filter((q) => { for (let i = -1; i < 1; i++) if (one(q, world(F, a3.set(i * 0.02, -0.036, 0.082))) < 0.004) return true; return false; }) : pr, gr = near.length ? near : pr;
    for (let k = 0; k < 4; k++) {
      const r = FR[k] * 0.9, i = k * 4; P[i] = o.from === undefined ? -0.3 : o.from; P[i + 1] = 0.14; P[i + 2] = 0.1; P[i + 3] = ab[k];
      const any = (a) => { finger(P, i, k); return (a < 1 && touch(F, gr, 0, r)) || (a < 2 && touch(F, gr, 1, r * 0.95)) || touch(F, gr, 2, r * 0.9); };
      while (P[i] < M[0] && !any(0)) P[i] += 0.05;
      P[i] -= 0.05;
      const bend = () => {
        while (P[i + 1] < M[1]) { P[i + 1] += 0.05; if (any(1)) { P[i + 1] -= 0.05; break; } }
        while (P[i + 2] < M[2]) { P[i + 2] += 0.05; if (any(2)) { P[i + 2] -= 0.05; break; } }
      };
      if (!o.core) { bend(); continue; }
      /* 첫 마디를 조금씩 덜 굽혀 보며 세 마디가 손잡이에 가장 바싹 붙는 모양을 고른다 */
      let bs = 9, b0 = 0, b1 = 0, b2 = 0;
      for (let d = 0, top = P[i]; d < 7; d++) {
        P[i] = top - d * 0.07; P[i + 1] = 0.14; P[i + 2] = 0.1; bend(); finger(P, i, k);
        const e = dist(gr, world(F, a3.copy(jnt[2]))) + dist(gr, world(F, a3.copy(jnt[3]))) + 0.4 * dist(gr, world(F, a3.copy(jnt[1])));
        if (e < bs) { bs = e; b0 = P[i]; b1 = P[i + 1]; b2 = P[i + 2]; }
      }
      P[i] = b0; P[i + 1] = b1; P[i + 2] = b2;
    }
    for (let i = 0; i < 3; i++) { P[16 + i] = TT[i]; P[22 + i] = TT[3 + i]; }
    P[20] = P[21] = 0.05;
    const r = TR * 0.9, hit = (a) => { thumb(P, 16); return (a < 1 && touch(F, pr, 0, r)) || (a < 2 && touch(F, pr, 1, r * 0.92)) || touch(F, pr, 2, r * 0.92); };
    while (P[19] < 1.1 && !hit(0)) P[19] += 0.05;
    while (P[20] < 1.0) { P[20] += 0.05; if (hit(1)) { P[20] -= 0.05; break; } }
    while (P[21] < 1.1) { P[21] += 0.05; if (hit(2)) { P[21] -= 0.05; break; } }
    return P;
  };
  /* 가장 잘 감기는 모양을 찾기: 굽은 각을 성글게 훑고 가장 나은 데서 두 번 촘촘히 좁힌다. 파고들면 크게, 뜨면 뜬 만큼, 옆 손가락과 어긋나면 조금 깎는다.
     마디가 처음부터 물건에 걸려 뻣뻣하게 펴지던 자리(홈 파인 총열 덮개, 각진 몸통)도 자연스럽게 감긴다. 무기마다 한 번만 셈한다 */
  function bite(F, pr, seg, r) { let p = 0; for (let i = 1; i <= 3; i++) { a3.copy(jnt[seg]).lerp(jnt[seg + 1], i / 3); const e = r - dist(pr, world(F, a3)); if (e > 0) p += e; } return p; }
  const gap = (F, pr, j, r) => Math.abs(dist(pr, world(F, a3.copy(jnt[j]))) - r);
  A.wrap = function (F, prims, o) {
    o = o || {};
    const pr = prims.filter((q) => one(q, world(F, a3.set(0, -0.03, 0.085))) < 0.1), P = new Float32Array(25), ab = o.ab || [0.07, 0.02, -0.03, -0.09];
    let q0 = 0.45, q1 = 0.7;
    if (!o.thumb) for (const k of [1, 2, 3, 0]) {
      const r = FR[k] * 0.94, i = k * 4; let bc = 1e9, b0 = q0, b1 = q1;
      if (k === 0) { q0 = P[4]; q1 = P[5]; }
      const cost = (a, b) => {
        P[i] = a; P[i + 1] = b; P[i + 2] = Math.min(1.05, 0.08 + b * 0.55); P[i + 3] = ab[k]; finger(P, i, k);
        return 30 * (bite(F, pr, 0, r * 0.94) + bite(F, pr, 1, r * 0.94) + bite(F, pr, 2, r * 0.94)) + gap(F, pr, 2, r) + gap(F, pr, 3, r) + 0.35 * gap(F, pr, 1, r) + 0.007 * Math.abs(a - q0) + 0.005 * Math.abs(b - q1) + (a < 0 ? -a * 0.03 : 0);
      };
      const scan = (a0, a1, sa, c0, c1, sc) => { for (let a = a0; a <= a1 + 1e-6; a += sa) for (let b = c0; b <= c1 + 1e-6; b += sc) { const c = cost(a, b); if (c < bc) { bc = c; b0 = a; b1 = b; } } };
      scan(-0.3, 1.38, 0.21, 0.1, 1.6, 0.25); scan(b0 - 0.12, b0 + 0.12, 0.08, Math.max(0.05, b1 - 0.15), b1 + 0.15, 0.1); scan(b0 - 0.03, b0 + 0.03, 0.03, Math.max(0.05, b1 - 0.05), b1 + 0.05, 0.05);
      cost(b0, b1); q0 = b0; q1 = b1;
    }
    /* 엄지: 뻗는 쪽을 벌린 쪽(open)과 물건 쪽(t) 사이에서 고르며 굽힌다 */
    const t = o.t || [0.62, -0.45, 0.65, -0.35, -0.6, 0.5], u = o.u || [0.86, 0.02, 0.5], r = TR * 0.94; let bc = 1e9, s0 = 0, s1 = 0, s2 = 0;
    for (let i = 0; i < 3; i++) P[22 + i] = t[3 + i];
    const cost = (s, a, b) => {
      for (let i = 0; i < 3; i++) P[16 + i] = u[i] + (t[i] - u[i]) * s; P[19] = a; P[20] = b; P[21] = b * 1.1; thumb(P, 16);
      return 30 * (0.5 * bite(F, pr, 0, r * 0.8) + bite(F, pr, 1, r) + bite(F, pr, 2, r)) + gap(F, pr, 3, r) + 0.6 * gap(F, pr, 2, r) + (o.in ? 6 * (Math.max(0, world(F, jnt[3]).x + o.in) + Math.max(0, world(F, jnt[2]).x + o.in * 0.7)) : 0) + 0.004 * Math.abs(a - 0.2) + 0.004 * Math.abs(b - 0.3) + 0.004 * Math.abs(s - 0.8);
    };
    const scan = (x0, x1, dx, a0, a1, da, c0, c1, dc) => { for (let x = x0; x <= x1 + 1e-6; x += dx) for (let a = a0; a <= a1 + 1e-6; a += da) for (let b = c0; b <= c1 + 1e-6; b += dc) { const c = cost(x, a, b); if (c < bc) { bc = c; s0 = x; s1 = a; s2 = b; } } };
    scan(-0.2, 1.4, 0.32, 0, 0.8, 0.2, 0.02, 0.9, 0.22); const x = s0, y = s1, z = s2; scan(x - 0.12, x + 0.12, 0.12, Math.max(0, y - 0.08), y + 0.08, 0.08, Math.max(0, z - 0.08), z + 0.08, 0.08);
    cost(s0, s1, s2);
    return P;
  };
  /* 집게손가락 끝을 한 점에 댄 모양(방아쇠) */
  A.reach = function (F, to, P) {
    const g = V(to[0], to[1], to[2]), Q = new Float32Array(P), out = new Float32Array(P);
    let bd = 1e9;
    const scan = (x0, x1, dx, a0, a1, da, b0, b1, db) => {
      for (let ab = x0; ab <= x1; ab += dx) for (let a = a0; a <= a1; a += da) for (let b = b0; b <= b1; b += db) {
        Q[0] = a; Q[1] = b; Q[2] = 0.06 + b * 0.5; Q[3] = ab; finger(Q, 0, 0);
        const e = world(F, a3.copy(jnt[3]).lerp(jnt[2], 0.3)).distanceTo(g) + 0.002 * b + 0.002 * Math.abs(ab);
        if (e < bd) { bd = e; for (let i = 0; i < 4; i++) out[i] = Q[i]; }
      }
    };
    scan(-0.25, 0.41, 0.13, -0.35, 1.2, 0.2, 0.05, 1.6, 0.22);      // 성글게 훑은 뒤 두 번 좁힌다
    for (const k of [0.33, 0.1]) { const a = out[0], b = Math.max(0.05, out[1]), ab = out[3]; scan(ab - 0.13 * k * 1.5, ab + 0.13 * k * 1.6, 0.13 * k, a - 0.2 * k * 1.5, a + 0.2 * k * 1.6, 0.2 * k, Math.max(0.05, b - 0.22 * k * 1.5), b + 0.22 * k * 1.6, 0.22 * k); }
    return out;
  };
  /* 오른손의 틀을 왼손의 틀로(그 반대도) */
  A.mirror = (F) => ({ p: V(-F.p.x, F.p.y, F.p.z), q: new THREE.Quaternion(F.q.x, -F.q.y, -F.q.z, F.q.w), mir: !F.mir });

  /* ───── 색 ───── 장갑을 끼는 옷(재킷·전술 조끼·테크웨어)은 손끝까지, 나머지는 손가락 끝이 드러난 반장갑 */
  function paint(col) {
    const L = G.lookOf(G.profile.look), O = L.outfit || 0, AK = G.human.armLook ? G.human.armLook(L) : null, full = AK ? AK.full : O === 2 || O === 3 || O === 11, skin = G.human.skinRGB(L.skin), glove = AK ? AK.glove : G.hexRGB(0x4a4a46), dark = G.hexRGB(0x26282c), tag = G.hexRGB(L.jacket);
    const C = [glove, dark, full ? glove : skin, skin, G.hexRGB(0x1f2124), G.hexRGB(0x5a5347), tag, full ? glove : skin, full ? dark : [skin[0] * 0.98, skin[1] * 0.84, skin[2] * 0.82], full ? glove : [skin[0] * 0.9 + 0.08, skin[1] * 0.86 + 0.06, skin[2] * 0.86 + 0.06]];
    for (let i = 0; i < N; i++) { const c = C[KIND[i]]; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; }
  }
  /* 소매와 아래팔(팔꿈치까지 0.27 m). 손목이 원점, +z가 팔꿈치 쪽. arms.js가 있으면 그쪽의 소매를 같이 쓴다 */
  function sleeve(side) {
    const L = G.lookOf(G.profile.look), O = L.outfit || 0, AK = G.human.armLook ? G.human.armLook(L) : null, bare = AK ? AK.sl === 2 : O >= 4 && O <= 8, j = AK ? AK.j : G.hexRGB(L.jacket), sk = G.human.skinRGB(L.skin), n = LOW ? 10 : 16, pos = [], col = [], idx = [], rows = [], dim = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
    if (bare) { rows.push([-0.02, 0.012, 0.008, sk]); for (let i = 0; i <= 8; i++) { const d = (i / 8) * 0.27; rows.push([d - 0.008, G.lerp(0.0235, 0.046, G.smooth(clamp(d / 0.2, 0, 1))), G.lerp(0.0165, 0.043, G.smooth(clamp(d / 0.17, 0, 1))), sk]); } }
    else {
      rows.push([0.016, 0.026, 0.026, dim(j, 0.12)], [-0.012, 0.031, 0.031, dim(j, 0.2)], [-0.0135, 0.034, 0.034, dim(j, 0.6)]);
      for (let i = 0; i <= 5; i++) rows.push([-0.011 + i * 0.008, 0.0355 * (i % 2 ? 1.03 : 0.985), 0.0355 * (i % 2 ? 1.03 : 0.985), dim(j, i % 2 ? 0.7 : 0.56)]);
      const m = LOW ? 11 : 20;
      for (let i = 0; i <= m; i++) { const d = 0.034 + (i / m) * 0.236, b = Math.exp(-Math.pow((d - 0.06) / 0.032, 2)), w = 0.0355 * (1.06 + 0.13 * b) + 0.022 * G.smooth(clamp(d / 0.26, 0, 1)); rows.push([d, w, w, j, 0.03 + 0.05 * b]); }
    }
    const e = rows[rows.length - 1]; rows.push([e[0] + 0.02, e[1] * 0.75, e[2] * 0.75, e[3]], [e[0] + 0.028, 0.004, 0.004, e[3]]);
    rows.forEach((q, r) => {
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU, f = q[4] ? q[4] * (0.6 * (1 - 2 * Math.abs(Math.sin(q[0] * 150 + 2.1 * Math.sin(a + side) + a))) + 0.4 * Math.sin(q[0] * 262 - 1.7 * Math.sin(a * 2 + side * 2))) : 0, sh = clamp((1 + f * 4.2) * (0.82 + 0.18 * (Math.sin(a) * 0.5 + 0.5)), 0.4, 1.2);      // 옷 주름의 골은 어둡다
        pos.push(Math.cos(a) * q[1] * (1 + f), Math.sin(a) * q[2] * (1 + f), q[0]); col.push(q[3][0] * sh, q[3][1] * sh, q[3][2] * sh);
        if (r < rows.length - 1) { const A0 = r * n + k, B0 = r * n + ((k + 1) % n); idx.push(A0, B0, A0 + n, B0, B0 + n, A0 + n); }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  /* 위팔: 팔꿈치가 원점, +z(길이 1)가 어깨 쪽. 반소매면 위쪽만 옷이다 */
  function upper() {
    const L = G.lookOf(G.profile.look), O = L.outfit || 0, AK = G.human.armLook ? G.human.armLook(L) : null, bare = AK ? AK.sl === 2 : O >= 4 && O <= 8, j = AK ? AK.j : G.hexRGB(L.jacket), sk = G.human.skinRGB(L.skin), n = LOW ? 10 : 14, pos = [], col = [], idx = [];
    const R0 = bare ? [[-0.09, 0.022, 0], [-0.03, 0.041, 0], [0.06, 0.046, 0], [0.4, 0.049, 0], [0.42, 0.049, 0], [0.425, 0.054, 2], [0.46, 0.055, 1], [0.8, 0.056, 1]] : [[-0.1, 0.026, 1], [-0.03, 0.046, 1], [0.05, 0.0525, 1], [0.2, 0.0525, 1], [0.24, 0.0505, 2], [0.29, 0.0535, 1], [0.6, 0.0535, 1], [0.8, 0.055, 1]];
    R0.push([1, 0.056, 1], [1.1, 0.048, 1], [1.17, 0.026, 1], [1.19, 0.003, 1]);
    R0.forEach((q, i) => {
      const c = q[2] ? j : sk, d = q[2] === 2 ? 0.62 : 1;
      for (let k = 0; k < n; k++) { const a = (k / n) * TAU, h = d * (0.84 + 0.16 * (Math.sin(a) * 0.5 + 0.5)); pos.push(Math.cos(a) * q[1], Math.sin(a) * q[1], q[0]); col.push(c[0] * h, c[1] * h, c[2] * h); if (i < R0.length - 1) { const A0 = i * n + k, B0 = i * n + ((k + 1) % n); idx.push(A0, B0, A0 + n, B0, B0 + n, A0 + n); } }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  /* ───── 손 하나 ───── left: 왼손 모양 */
  function Hand(left) {
    base();
    const g = (this.geo = new THREE.BufferGeometry()), idx = left ? IDX.slice() : IDX, m = left ? -1 : 1;
    if (left) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    this.left = left; this.m = m; this.cur = new Float32Array(A.POSES.relax); this.dirty = true;
    this.aP = new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage); this.aN = new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage); this.aC = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
    for (let i = 0; i < F0 * 3; i++) { const s = i % 3 ? 1 : m; this.aP.array[i] = PP[i] * s; this.aN.array[i] = PN[i] * s; }
    g.setAttribute('position', this.aP); g.setAttribute('normal', this.aN); g.setAttribute('color', this.aC); g.setIndex(idx);
    const K = G.arms && G.arms.R, mt = K ? K.mesh.material : new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 14, specular: 0x141414 });
    this.mesh = new THREE.Mesh(g, mt); this.fore = new THREE.Mesh(new THREE.BufferGeometry(), K ? K.fore.material : mt); this.upper = new THREE.Mesh(new THREE.BufferGeometry(), this.fore.material);
    this.mesh.frustumCulled = this.fore.frustumCulled = this.upper.frustumCulled = false; this.mesh.castShadow = false;
    if (!LOW) this.mesh.receiveShadow = this.fore.receiveShadow = true;
    (A.all = A.all || []).push(this); this.dress();
  }
  Hand.prototype.dress = function () {
    paint(this.aC.array); this.aC.needsUpdate = true;
    if (this.own) this.fore.geometry.dispose();
    this.upper.geometry.dispose(); this.upper.geometry = upper();
    this.own = !(G.arms && G.arms.R); this.fore.geometry = this.own ? sleeve(this.left ? 1 : 0) : (this.left ? G.arms.L : G.arms.R).fore.geometry;
  };
  /* 손 모양을 to 쪽으로 옮긴다. k: 이번 프레임에 다가갈 몫(0~1). 다 왔으면 아무것도 셈하지 않는다 */
  Hand.prototype.pose = function (to, k) {
    const c = this.cur; let d = this.dirty ? 1 : 0;
    for (let i = 0; i < 25; i++) { const e = to[i] - c[i]; if (e > 0.003 || e < -0.003) { c[i] += e * k; d = 1; } }
    if (!d) return;
    this.dirty = false; shape(c, this.aP.array, this.aN.array, this.m);
    this.aP.needsUpdate = this.aN.needsUpdate = true;
  };
  /* 손목을 p·q에 놓고 어깨 sh에서 이어진 팔을 두 마디로 접는다. el은 팔꿈치가 처지는 쪽. 손목이 너무 꺾이면 아래팔을 손 쪽으로 당기고 위팔이 따라간다 */
  const f1 = V(), b1 = V(), r1 = V(), n1 = V(), s1 = V(), FL = 0.262, UL = 0.28;
  Hand.prototype.place = function (p, q, el, sh) {
    this.mesh.position.copy(p); this.mesh.quaternion.copy(q);
    b1.set(0, 0, -1).applyQuaternion(q); n1.set(0, 1, 0).applyQuaternion(q);
    s1.subVectors(p, sh); const d = Math.max(0.05, s1.length()); s1.multiplyScalar(1 / d);                    // 어깨에서 손목 쪽
    if (d >= FL + UL - 0.002) f1.copy(s1).negate();
    else {
      const al = clamp((UL * UL - FL * FL + d * d) / (2 * d), -UL, UL), h = Math.sqrt(Math.max(0, UL * UL - al * al));
      r1.subVectors(el, sh); r1.addScaledVector(s1, -r1.dot(s1)); if (r1.lengthSq() < 1e-6) r1.set(0, -1, 0); r1.normalize();
      f1.copy(sh).addScaledVector(s1, al).addScaledVector(r1, h).sub(p).normalize();
    }
    const an = b1.angleTo(f1);
    if (an > 0.95) { r1.crossVectors(f1, b1); if (r1.lengthSq() > 1e-8) f1.applyAxisAngle(r1.normalize(), an - 0.95); }
    n1.addScaledVector(f1, -n1.dot(f1)).normalize(); r1.crossVectors(n1, f1);
    this.fore.quaternion.setFromRotationMatrix(M4.makeBasis(r1, n1, f1)); this.fore.position.copy(p).addScaledVector(b1, 0.012);
    this.upper.position.copy(p).addScaledVector(f1, FL + 0.006); s1.subVectors(sh, this.upper.position); const l = Math.max(0.08, s1.length()); s1.multiplyScalar(1 / l);
    n1.addScaledVector(s1, -n1.dot(s1)); if (n1.lengthSq() < 1e-6) n1.set(0, 1, 0.01); n1.normalize(); r1.crossVectors(n1, s1).normalize(); n1.crossVectors(s1, r1);
    this.upper.quaternion.setFromRotationMatrix(M4.makeBasis(r1, n1, s1)); this.upper.scale.z = Math.min(l, 0.5);
    if (!this.own) { const g = (this.left ? G.arms.L : G.arms.R).fore.geometry; if (this.fore.geometry !== g) this.fore.geometry = g; }
  };
  Hand.prototype.show = function (on) { this.mesh.visible = this.fore.visible = this.upper.visible = on; };
  A.Hand = Hand;
})();
