/* 잿빛 고리 · pmarms — 움직임의 셋째 켜(G.PM.arms): 총을 들고, 겨누고, 쏘고, 장전하고, 바꿔 들고, 던지고, 치료하고, 휘두르는 윗몸과 두 팔.
   받는 것: gait·acts가 다 정한 p.T(골반·가슴·머리·다리·빈손의 팔). 남기는 것: 가슴·머리·골반을 더 돌리고 총의 자리(m.gun)와 두 팔을 다시 푼 p.T, 손 모양(m.grip), 손에 든 작은 물건(m.prop).
   차례: 1 상태 읽기 → 2 윗몸(총 겨누는 틀, 던지기의 비틀림) → 3 총의 자리(내려 듦·뜀·겨눔·장전…) → 4 두 손의 자리(총에 붙은 자리 또는 손길 표) → 5 어깨와 팔꿈치.
   총의 틀: 원점은 권총 손잡이 위, +z 총구, +y 위, -x 오른쪽. 손의 틀: 손목이 원점, +z 손가락, +y 손등. 길이는 모두 뿌리 틀(root.scale로 나눈 값) */
(function () {
  'use strict';
  const G = window.G, RIG = G.RIG, PM = G.PM, clamp = G.clamp, lerp = G.lerp, kOf = PM.kOf, PI = Math.PI;
  const V3 = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), Q4 = () => new THREE.Quaternion(), sm = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)), st = (v, a, b) => sm((v - a) / (b - a)), bump = (u, a, b, c, d) => st(u, a, b) * (1 - st(u, c, d));
  const EU = new THREE.Euler(), eq = (q, x, y, z) => q.setFromEuler(EU.set(x, y, z, 'YXZ')), hq = RIG.handQ;

  /* ───── 총마다의 치수(총의 틀, m) ─────
     k 다루는 법, g 손잡이 가운데 [y, z, 기운 각], f 왼손이 받치는 자리(밑면) [y, z], b 개머리판 끝 [y, z], s 가늠쇠 높이, m 탄창을 쥐는 자리 [y, z, 빠지는 각], c 장전 손잡이 [x, y, z], w 무게(소총 1) */
  const TAB = {
    rifle: { k: 'mag', g: [-0.054, -0.017, 0.27], f: [-0.001, 0.3], b: [0, -0.287], s: 0.1, m: [-0.15, 0.205, 0.17], c: [-0.01, 0.075, 0.1], w: 1 },
    smg: { k: 'mag', g: [-0.052, -0.017, 0.24], f: [0.006, 0.265], b: [0.003, -0.28], s: 0.092, m: [-0.15, 0.148, 0.12], c: [0.01, 0.06, 0.1], w: 0.8 },
    burst: { k: 'bull', g: [-0.052, -0.017, 0.24], f: [-0.012, 0.225], b: [0.018, -0.306], s: 0.122, m: [-0.14, -0.108, 0.1], c: [0, 0.08, 0.2], w: 0.95 },
    dmr: { k: 'mag', g: [-0.054, -0.017, 0.24], f: [-0.006, 0.295], b: [-0.005, -0.309], s: 0.125, m: [-0.1, 0.188, 0.06], c: [-0.01, 0.075, 0.06], w: 1.25 },
    sniper: { k: 'bolt', g: [-0.052, -0.024, 0.32], f: [-0.024, 0.275], b: [-0.005, -0.341], s: 0.115, m: [-0.072, 0.185, 0.05], c: [-0.075, 0.03, 0], w: 1.35 },
    shotgun: { k: 'pump', g: [-0.034, -0.05, 0.62], f: [-0.013, 0.3], b: [-0.03, -0.326], s: 0.076, m: [-0.04, 0.05, 0], c: [0, 0, 0.33], w: 1.05 },
    autoshot: { k: 'drum', g: [-0.054, -0.017, 0.24], f: [-0.012, 0.3], b: [0, -0.295], s: 0.12, m: [-0.115, 0.16, 0], c: [-0.01, 0.08, 0.1], w: 1.4 },
    lmg: { k: 'belt', g: [-0.056, -0.017, 0.24], f: [-0.022, 0.255], b: [-0.004, -0.326], s: 0.123, m: [-0.135, 0.118, 0], c: [-0.045, 0.04, 0.12], w: 1.9 },
    pdw: { k: 'pdw', g: [-0.052, -0.017, 0.2], f: [-0.052, 0.225], b: [0.022, -0.208], s: 0.098, m: [-0.165, -0.036, -0.2], c: [0, 0.075, 0.08], w: 0.6, v: 1 },
    pistol: { k: 'pist', g: [-0.049, -0.017, 0.27], b: [0, -0.05], s: 0.063, m: [-0.105, -0.032, -0.27], c: [0, 0.047, -0.025], w: 0.4, p: 1 },
    revolver: { k: 'rev', g: [-0.052, -0.019, 0.3], b: [0, -0.05], s: 0.071, m: [0.026, -0.05, 0], c: [0.02, 0.026, 0], w: 0.45, p: 1 },
    axe: { k: 'axe', g: [-0.05, -0.004, 0], b: [0, 0], s: 0.05, m: [0, 0, 0], c: [0, 0, 0], w: 0.6, x: 1 }
  };
  /* 손의 틀에서 물건이 닿는 자리: 감아쥔 손잡이의 가운데 / 밑에서 받친 손바닥 / 손끝 */
  const CG = V3(0, -0.034, 0.075), CS = V3(0, -0.02, 0.082), CT = V3(0, -0.03, 0.14);
  const _p = V3(), _d = V3(), _n = V3(), _u = V3(), _f = V3(), _e = V3(), _w = V3(), _c = V3(), _t = V3(), _q = Q4(), _r = Q4(), _o = Q4(), I4 = Q4();
  const KIT = {};
  function kit(id) {
    if (KIT[id]) return KIT[id];
    const t = TAB[id] || (G.WEAPONS && G.WEAPONS[id] && (G.WEAPONS[id].slot === 'side' ? TAB.pistol : G.WEAPONS[id].slot === 'melee' ? TAB.axe : null)) || TAB.rifle, K = (KIT[id] = Object.assign({ id: id, T: {} }, t)), g = t.g, m = t.m, c = t.c, f = t.f;
    const add = (n, o, ct, D, N) => { const q = hq(Q4(), V3(D[0], D[1], D[2]), V3(N[0], N[1], N[2])), v = V3(o[0], o[1], o[2]).sub(ct.clone().applyQuaternion(q)); K.T[n] = { p: v, q: q }; };
    const tl = g[2] - 0.52;
    if (t.x) add('r', [0, g[0], g[1]], CG, [0.12, 0.1, 1], [-1, 0.05, 0.05]); else add('r', [0, g[0], g[1]], CG, [0.2, -Math.sin(tl), Math.cos(tl)], [-1, 0, 0.18]);
    if (t.p) add('f', [0.014, g[0] - 0.012, g[1] + 0.012], CG, [-0.42, 0.02, 0.9], [0.9, 0.1, 0.42]);                 // 권총: 왼손이 오른손을 앞에서 감싼다
    else if (t.v) add('f', [0, f[0], f[1]], CG, [-0.2, 0.1, 0.97], [0.97, 0, 0.2]);                                   // 앞손잡이
    else if (f) add('f', [0, f[0], f[1]], CS, [-0.6, 0.14, 0.78], [0.3, -0.94, 0.1]);
    if (t.x) { K.sl = V3(0, 1, 0); return K; }
    const sn = Math.sin(m[2]), cs = Math.cos(m[2]); K.md = V3(0, -cs, sn);                                             // 탄창이 빠지는 쪽
    const M = (n, l) => add(n, [0, m[0] - cs * l, m[1] + sn * l], CG, t.k === 'drum' || t.k === 'belt' ? [-0.35, 0.5, 0.8] : [-0.3, 0.62, 0.72], t.k === 'drum' || t.k === 'belt' ? [0.6, -0.8, 0.1] : [0.93, 0.1, 0.35]);
    M('m', 0); M('mi', 0.018); M('mo', 0.15); M('ma', 0.24);
    add('c', [c[0], c[1] + 0.012, c[2]], CT, [-0.82, -0.22, 0.5], [0.12, 0.96, 0.24]); add('cb', [c[0], c[1] + 0.012, c[2] - 0.075], CT, [-0.82, -0.22, 0.5], [0.12, 0.96, 0.24]);      // 장전 손잡이를 위에서 건다
    if (t.p) { add('c', [0, 0.05, -0.012], CG, [-0.8, -0.05, 0.6], [0.1, 0.99, 0.1]); add('cb', [0, 0.05, -0.055], CG, [-0.8, -0.05, 0.6], [0.1, 0.99, 0.1]); }      // 슬라이드를 위에서 움켜쥔다
    if (t.k === 'pump') { add('po', [0, -0.052, 0.0], CT, [-0.25, 0.55, 0.8], [0.6, -0.75, 0.3]); add('pi', [0, -0.038, 0.055], CT, [-0.25, 0.55, 0.8], [0.6, -0.75, 0.3]); add('fb', [0, f[0], f[1] - 0.09], CS, [-0.6, 0.14, 0.78], [0.3, -0.94, 0.1]); }
    if (t.k === 'bolt') { const B = (n, x, y, z) => add(n, [x, y, z], CT, [0.32, -0.12, 0.94], [-0.35, 0.9, 0.2]); B('bk', -0.082, 0.028, 0.004); B('bu', -0.058, 0.078, 0.004); B('bb', -0.058, 0.078, -0.09); }
    if (t.k === 'belt') { add('v0', [0, 0.1, 0.17], CS, [-0.85, -0.2, 0.45], [0.15, 0.95, 0.25]); add('v1', [0.02, 0.2, 0.12], CS, [-0.85, 0.15, 0.45], [0.35, 0.8, -0.45]); add('bt', [0.03, 0.062, 0.11], CT, [-0.9, -0.2, 0.35], [0.1, 0.95, 0.2]); }
    if (t.k === 'rev') { add('d', [0.03, 0.02, 0.0], CG, [-0.55, 0.35, 0.75], [0.8, -0.1, 0.6]); add('do', [0.065, -0.005, 0.0], CG, [-0.5, 0.45, 0.72], [0.8, -0.1, 0.6]); add('ro', [0.05, 0.0, 0.1], CG, [-0.45, 0.5, -0.72], [0.6, 0.2, 0.75]); add('rp', [0.05, 0.0, 0.055], CG, [-0.45, 0.5, -0.72], [0.6, 0.2, 0.75]); add('la', [0.05, 0.005, -0.12], CT, [-0.2, -0.05, 0.98], [0.75, 0.6, 0.1]); add('l', [0.05, 0.005, -0.05], CT, [-0.2, -0.05, 0.98], [0.75, 0.6, 0.1]); }
    return K;
  }
  /* 몸에 붙은 손의 자리. b: 0 골반, 1 가슴, 2 머리. 오른손은 x를 뒤집어 쓴다 */
  const BT = {}, bt = (n, b, o, ct, D, N) => { const q = hq(Q4(), V3(D[0], D[1], D[2]), V3(N[0], N[1], N[2])); BT[n] = { b: b, p: V3(o[0], o[1], o[2]).sub(ct.clone().applyQuaternion(q)), q: q }; };
  bt('p', 0, [0.145, 0.06, 0.125], CT, [-0.3, -0.9, 0.05], [0.72, -0.1, 0.62]); bt('p1', 0, [0.165, 0.15, 0.185], CT, [-0.3, -0.75, 0.1], [0.72, 0.1, 0.62]);      // 왼쪽 앞 허리의 주머니, 그 위

  bt('q', 1, [0.17, -0.1, 0.13], CT, [-0.5, -0.55, 0.6], [0.7, -0.2, 0.62]); bt('q1', 1, [0.19, -0.02, 0.24], CT, [-0.5, -0.35, 0.75], [0.7, 0.2, 0.62]);      // 엎드렸을 때는 옆구리의 주머니

  /* ───── 손길 표 ───── t: 때, n: 자리 이름, h: 그 자리에서 떠날 때의 손 모양, pr: [물건, 언제부터, 언제까지]… */
  const TR = {
    mag: { t: [0, 0.09, 0.16, 0.23, 0.34, 0.39, 0.45, 0.53, 0.645, 0.675, 0.71, 0.79, 0.82, 0.86, 0.9, 1], n: ['f', 'm', 'm', 'mo', 'p1', 'p', 'p', 'p1', 'ma', 'mi', 'm', 'c', 'c', 'cb', 'c', 'f'], h: ['open', 'grip', 'grip', 'grip', 'open', 'open', 'grip', 'grip', 'grip', 'flat', 'open', 'fist', 'fist', 'open', 'open', 'support'], pr: ['mag', 0.16, 0.39, 'mag', 0.43, 0.69], out: [0.16, 0.69], in: 0.685, ch: 0.86, look: [0.06, 0.72] },
    belt: { t: [0, 0.06, 0.1, 0.17, 0.24, 0.29, 0.36, 0.42, 0.47, 0.55, 0.6, 0.64, 0.7, 0.75, 0.8, 0.85, 0.9, 0.93, 1], n: ['f', 'v0', 'v0', 'v1', 'm', 'mo', 'p', 'p', 'p1', 'ma', 'm', 'm', 'bt', 'bt', 'v1', 'v0', 'c', 'cb', 'f'], h: ['open', 'fist', 'grip', 'open', 'grip', 'grip', 'open', 'grip', 'grip', 'grip', 'flat', 'open', 'grip', 'open', 'flat', 'open', 'fist', 'open', 'support'], pr: ['mag', 0.24, 0.36, 'mag', 0.41, 0.61], out: [0.24, 0.61], in: 0.6, ch: 0.93, look: [0.04, 0.88] },
    pist: { t: [0, 0.1, 0.24, 0.32, 0.44, 0.54, 0.6, 0.64, 0.72, 0.78, 0.84, 0.88, 1], n: ['f', 'mo', 'p', 'p', 'p1', 'ma', 'mi', 'm', 'c', 'c', 'cb', 'cb', 'f'], h: ['open', 'open', 'grip', 'grip', 'grip', 'grip', 'flat', 'open', 'fist', 'fist', 'open', 'open', 'wrap'], pr: ['mag', 0.31, 0.61], out: [0.08, 0.61], in: 0.6, ch: 0.84, look: [0.06, 0.66] },
    rev: { t: [0, 0.08, 0.14, 0.2, 0.27, 0.31, 0.35, 0.46, 0.52, 0.62, 0.7, 0.76, 0.8, 0.87, 0.92, 1], n: ['f', 'd', 'do', 'do', 'ro', 'rp', 'ro', 'p', 'p', 'la', 'l', 'l', 'la', 'do', 'd', 'f'], h: ['open', 'grip', 'grip', 'open', 'flat', 'open', 'open', 'grip', 'grip', 'grip', 'grip', 'open', 'open', 'grip', 'open', 'wrap'], pr: ['loader', 0.5, 0.75], in: 0.72, ch: 0.9, look: [0.05, 0.88] },
    bmag: { t: [0, 0.14, 0.2, 0.26, 0.36, 0.42, 0.48, 0.57, 0.65, 0.69, 0.73, 0.83, 1], n: ['f', 'm', 'm', 'mo', 'p1', 'p', 'p', 'p1', 'ma', 'mi', 'm', 'f', 'f'], h: ['open', 'grip', 'grip', 'grip', 'open', 'open', 'grip', 'grip', 'grip', 'flat', 'open', 'support', 'support'], pr: ['mag', 0.2, 0.42, 'mag', 0.46, 0.71], out: [0.2, 0.71], in: 0.7, ch: 9, look: [0.02, 0.74] },
    bolt: { t: [0, 0.08, 0.3, 0.42, 0.5, 0.62, 0.8, 0.9, 1], n: ['r', 'bk', 'bu', 'bb', 'bb', 'bu', 'bk', 'bk', 'r'], h: ['open', 'fist', 'fist', 'fist', 'fist', 'fist', 'fist', 'open', 'grip'] }
  };
  TR.drum = TR.mag; TR.bull = TR.mag; TR.pdw = TR.pist;
  /* 저격총: 노리쇠를 당겨 열고 탄창을 갈고 닫는다(오른손은 R) */
  /* ───── 손의 자리 계산 ───── */
  function frameOf(T, b, at, q) { if (b === 0) { at.copy(T.pel); q.copy(T.pq); } else if (b === 1) { at.copy(T.che); q.copy(T.cq); } else { at.copy(T.hed); q.copy(T.hq); } }
  const fa = V3(), fq = Q4(); let PRN = false;
  function spot(T, m, K, n, P, Q) {                              // 이름난 자리 n을 뿌리 틀로
    const g = K && K.T[n]; if (g) { P.copy(g.p).applyQuaternion(m.gun.q).add(m.gun.p); Q.copy(m.gun.q).multiply(g.q);
      if (n === 'f') { _s.subVectors(P, T.S[1]); const l2 = _s.lengthSq(), R2 = 0.602 * 0.602; if (l2 > R2) { _sz.set(0, 0, -1).applyQuaternion(m.gun.q); const b = _s.dot(_sz), c = l2 - R2, d = b * b - c, t = Math.min(0.12, d > 0 ? Math.max(0, -b - Math.sqrt(d)) : Math.max(0, -b)); P.addScaledVector(_sz, t); } }      // 팔이 닿지 않으면 받치는 손을 손잡이 쪽으로 물려 잡는다
      return; }
    const b = BT[PRN && n === 'p' ? 'q' : PRN && n === 'p1' ? 'q1' : n]; frameOf(T, b.b, fa, fq); P.copy(b.p).applyQuaternion(fq).add(fa); Q.copy(fq).multiply(b.q);
  }
  const p1 = V3(), p2 = V3(), k1 = Q4(), k2 = Q4(), _s = V3(), _sz = V3();
  function track(T, m, K, R, u, P, Q) {                         // 표를 따라 u(0~1)의 자리. 돌려주는 값은 지금 구간
    let i = 0; const t = R.t; while (i < t.length - 2 && u >= t[i + 1]) i++;
    const e = sm((u - t[i]) / (t[i + 1] - t[i])); spot(T, m, K, R.n[i], p1, k1); if (R.n[i + 1] === R.n[i]) { P.copy(p1); Q.copy(k1); return i; }
    spot(T, m, K, R.n[i + 1], p2, k2); const far = p1.distanceTo(p2); P.copy(p1).lerp(p2, e); Q.copy(k1).slerp(k2, e);
    if (far > 0.16) { if (PRN) _t.set(0.75, 0.55, 0.3); else _t.set(0.35, 0, 1).applyQuaternion(T.cq); P.addScaledVector(_t, Math.sin(PI * e) * far * 0.16); }      // 멀리 옮길 때는 몸 앞으로 둥글게 돈다
    return i;
  }

  /* ───── 총을 드는 자세들 ───── 두 어깨의 가운데를 원점으로, 가슴을 따라 도는 틀에서: R 손잡이 자리, D 총구 쪽, U 위쪽 */
  const pose = (R, D, U) => { const q = hq(Q4(), V3(D[0], D[1], D[2]), V3(U[0], U[1], U[2])); return { p: V3(R[0], R[1], R[2]), q: q }; };
  const P_ = {
    long: [pose([-0.105, -0.235, 0.215], [0.5, -0.66, 0.47], [0.3, 0.7, 0.5]), pose([-0.185, -0.265, 0.205], [0.72, -0.36, 0.55], [0.1, 1, 0.3]), pose([-0.165, -0.34, 0.2], [0.5, 0.55, 0.55], [-0.5, 0.75, -0.2])],
    pist: [pose([-0.02, -0.29, 0.325], [0.05, -0.72, 0.7], [0, 0.7, 0.7]), pose([-0.02, -0.29, 0.325], [0.05, -0.72, 0.7], [0, 0.7, 0.7]), pose([-0.045, -0.2, 0.29], [0.55, -0.75, 0.3], [0.3, 0.5, 0.6])],
    run: pose([-0.15, -0.3, 0.21], [0.78, 0.38, 0.34], [-0.45, 0.8, 0.2]), alert: pose([-0.1, -0.16, 0.34], [0.12, -0.5, 0.86], [0, 0.9, 0.4]), squat: pose([-0.09, -0.12, 0.37], [0.14, -0.12, 0.98], [0, 1, 0.1]), cheer: pose([-0.17, 0.46, 0.19], [0.92, 0.12, 0.08], [-0.1, 0.9, 0.35]), cheerP: pose([-0.2, 0.42, 0.08], [0.1, 0.96, 0.2], [0, -0.2, 1]),
    load: pose([-0.13, -0.2, 0.3], [0.26, 0.3, 0.92], [-0.42, 0.9, -0.2]), loadP: pose([-0.05, -0.13, 0.33], [0.24, 0.42, 0.87], [-0.4, 0.85, -0.35]), revU: pose([-0.05, -0.16, 0.31], [0.12, 0.95, 0.25], [-0.45, -0.2, -0.85]), revD: pose([-0.04, -0.14, 0.3], [0.16, -0.62, 0.75], [-0.3, 0.7, 0.62]), pump: pose([-0.13, -0.24, 0.24], [0.34, 0.12, 0.93], [-0.55, 0.82, 0.1]),
    hang: pose([-0.2, -0.36, 0.12], [0.18, -0.96, 0.14], [0.55, 0.1, 0.8]), toss: pose([0.0, -0.36, 0.22], [0.5, -0.45, 0.72], [0.1, 0.9, 0.4]),
    m1: pose([-0.24, -0.2, 0.15], [0.25, 0.9, 0.35], [-0.3, 0.35, -0.9]), m2: pose([-0.05, -0.04, 0.38], [0.42, 0.34, -0.84], [-0.5, -0.5, -0.45]), sling: pose([-0.27, -0.33, -0.08], [0.05, 0.97, -0.2], [0, 0.2, 1]),
    pm1: pose([-0.34, 0.0, 0.17], [0.15, 0.95, 0.2], [0, -0.2, 1]), pm2: pose([-0.06, -0.07, 0.48], [0.3, -0.3, 0.9], [0.1, 0.95, 0.3]),
    ax0: pose([-0.21, -0.24, 0.26], [0.1, -0.35, 0.93], [0, 0.93, 0.35]), ax1: pose([-0.36, 0.11, 0.06], [0.1, 0.8, 0.6], [0.05, 0.55, -0.8]), ax2: pose([-0.04, -0.08, 0.5], [0.15, -0.95, -0.25], [0.25, -0.2, 0.94]), ax3: pose([0.14, -0.38, 0.3], [0.2, -0.75, -0.62], [0.6, -0.55, 0.55]),
    fi0: pose([-0.1, -0.08, 0.27], [0, 0, 1], [0, 1, 0])
  };
  const HIP = { p: V3(-0.22, 0.045, 0.0), q: hq(Q4(), V3(0, -0.98, 0.18), V3(0, 0.18, 0.98)) };      // 오른쪽 엉덩이의 권총집(골반 틀)

  function init(m) {
    const ch = () => ({ m: '', op: V3(), oq: Q4(), k: 0, lp: V3(), lq: Q4(), on: false });
    return (m.w = Object.assign(m.w || {}, { on: true, a: 0, r: 0, al: 0, c: 0, pit: 0, lean: 0, low: 0, ti: 0, id: undefined, dr: 1, drT: 0.6, thr: 1, mel: 1, mside: 0, hT: 0, hM: 0, hk: 0, rT: 0, rM: 1, rl: 0, k: 0, kv: 0, kick: 0, shots: 0, cy: 1, habit: Math.floor(m.rnd(3) * 2.999), hb: Math.floor(m.rnd(3) * 2.999), nf: 3 + 9 * m.rnd(4), fk: 1, fs: 1, gun: ch(), h: [ch(), ch()], po: [V3(), V3()], prn: 0, cl: 0, tw: 0, ts: 0, ac: 0, up: 1, hang: 0, gp: V3(), gv: V3(), tp: V3(), tq: Q4(), sprung: false, free: 0, ff: 0 }));
  }
  /* 임계 감쇠로 따라가기: 처음과 끝이 모두 부드럽다(첫 프레임에 튀지 않는다). w가 클수록 빠르다(4.7/w초에 95%) */
  function sd(A, k, to, w, dt) { const kv = k + 'V', x = A[k] - to, e = Math.exp(-w * dt), j = ((A[kv] || 0) + w * x) * dt; A[kv] = ((A[kv] || 0) - w * j) * e; A[k] = to + (x + j) * e; }
  /* 이어 주기: 하던 일이 바뀌면(이름 m이 달라지면) 그 순간의 어긋남을 기억했다가 T초 동안 지운다. 어떤 상태로 바뀌어도 튀지 않는다 */
  function ease(c, name, P, Q, dt, T, bow) {
    if (!c.on) { c.on = true; c.m = name; c.k = 0; }
    else if (c.m !== name) { c.m = name; c.op.subVectors(c.lp, P); c.oq.copy(Q).invert().premultiply(c.lq); if (c.oq.w < 0) c.oq.set(-c.oq.x, -c.oq.y, -c.oq.z, -c.oq.w); c.k = 1; }
    if (c.k > 0) { const e = sm(c.k); P.addScaledVector(c.op, e); Q.premultiply(_o.copy(I4).slerp(c.oq, e)); if (bow) { const l = c.op.length(); if (l > 0.12) P.addScaledVector(bow, 4 * e * (1 - e) * Math.min(0.13, (l - 0.12) * 0.7)); } c.k -= dt / T; }      // bow: 먼 길은 몸 앞으로 둥글게 돌아간다
    c.lp.copy(P); c.lq.copy(Q);
  }

  /* 팔꿈치 쪽도 갑자기 바뀌지 않게 따라간다 */
  function elbow(o, h, w, dt, now) { h.normalize(); if (now || o.lengthSq() < 0.01) { o.copy(h); return; } o.lerp(h, kOf(w, dt)); if (o.lengthSq() < 0.02) o.copy(h); else o.normalize(); h.copy(o); }

  /* ───── 몸통 ───── */
  const sO = [V3(), V3()], kP = [V3(), V3()], hE = [V3(), V3()], cq0 = Q4(), ch0 = V3();
  function defS(T, J, i, out) { return out.set(i ? J.SHX : -J.SHX, J.SHO - J.CHY, J.SHZ).applyQuaternion(T.cq).add(T.che); }
  /* 가슴·골반을 더 돌리고(뿌리 축, 라디안) 옮긴 뒤 다리를 다시 푼다. 딛은 발과 빈손의 팔은 그대로 따라온다 */
  const DLT = { cp: 0, cy: 0, cr: 0, pp: 0, py: 0, pr: 0, x: 0, y: 0, z: 0 };
  function bend(T, sex, J) {
    const d = DLT; for (let i = 0; i < 2; i++) { defS(T, J, i, _t); sO[i].subVectors(T.S[i], _t).applyQuaternion(_q.copy(T.cq).invert()); kP[i].set(0, 0, 1).applyQuaternion(T.tq[i]); }
    cq0.copy(T.cq); ch0.copy(T.che); const legs = Math.abs(d.pp) + Math.abs(d.py) + Math.abs(d.pr) + Math.abs(d.x) + Math.abs(d.y) + Math.abs(d.z) > 1e-4;
    T.cq.premultiply(eq(_q, d.cp, d.cy, d.cr)); if (legs) { T.pq.premultiply(eq(_q, d.pp, d.py, d.pr)); T.pel.x += d.x; T.pel.y += d.y; T.pel.z += d.z; }
    RIG.trunk(T, sex);
    if (legs) {
      const L = J.TH + J.ANK - 0.003; let dy = 0; for (let i = 0; i < 2; i++) { const hx = T.A[i].x - T.H[i].x, hz = T.A[i].z - T.H[i].z, r = Math.sqrt(Math.max(0.01, L * L - hx * hx - hz * hz)); dy = Math.min(dy, T.A[i].y + r - T.H[i].y); }
      if (dy < 0) { T.pel.y += dy; RIG.trunk(T, sex); }
      for (let i = 0; i < 2; i++) RIG.leg(T, i, kP[i], sex);
    }
    _r.copy(cq0).invert().premultiply(T.cq);
    for (let i = 0; i < 2; i++) { T.S[i].add(_t.copy(sO[i]).applyQuaternion(T.cq)); T.E[i].sub(ch0).applyQuaternion(_r).add(T.che); T.W[i].sub(ch0).applyQuaternion(_r).add(T.che); T.hdq[i].premultiply(_r); T.uq[i].premultiply(_r); T.fq[i].premultiply(_r); }
  }

  /* ───── 팔 풀기 ───── at: 손목 자리·방향·팔꿈치 쪽. 손목이 50° 넘게 꺾이면 쥔 자리를 축으로 손을 돌려 덜어 낸다 */
  const ct = V3();
  function reach(T, i, P, Q, pole, sex, give, lim) {
    const S = T.S[i]; _d.subVectors(P, S); const len = _d.length(), over = clamp(len - 0.522, 0, 0.055); if (over > 0) S.addScaledVector(_d, over / len);      // 멀면 어깨를 내민다
    _t.set(0, 1, 0).applyQuaternion(T.cq); S.addScaledVector(_t, 0.03 * st(_d.dot(_t) / (len || 1), 0.1, 0.95));                                           // 손이 어깨 위로 오르면 빗장뼈도 오른다
    T.W[i].copy(P); T.hdq[i].copy(Q); RIG.arm(T, i, pole, sex);
    if (lim) for (let n = 0; n < 2; n++) {
      _f.subVectors(T.W[i], T.E[i]).normalize(); _n.set(0, 0, 1).applyQuaternion(T.hdq[i]); const a = Math.acos(clamp(_f.dot(_n), -1, 1)); if (a < lim) break;
      ct.copy(give).applyQuaternion(T.hdq[i]).add(T.W[i]); _q.setFromUnitVectors(_n, _f); _o.copy(I4).slerp(_q, (a - lim) / a); T.hdq[i].premultiply(_o); T.W[i].copy(ct).sub(_t.copy(give).applyQuaternion(T.hdq[i])); RIG.arm(T, i, pole, sex);
    }
  }

  const C0 = V3(), cQ = Q4(), gP = V3(), gQ = Q4(), F = V3(), U = V3(), EY = V3(), PK = V3(), hP = [V3(), V3()], hQ = [Q4(), Q4()], hO = [V3(), V3()], g0 = [V3(), V3()], gq0 = [Q4(), Q4()], g1 = [V3(), V3()], nq = Q4(), qA = Q4(), pA = V3(), qB = Q4(), pB = V3();
  const at = (O, P, Q) => { P.copy(O.p).applyQuaternion(cQ).add(C0); Q.copy(cQ).multiply(O.q); };      // 자세 표의 총을 뿌리 틀로
  const to = (P, Q, k) => { if (k > 0) { gP.lerp(P, k); gQ.slerp(Q, k); } };
  const mix3 = (O, k) => { at(O, pB, qB); pA.lerp(pB, k); qA.slerp(qB, k); };

  const laid = (y) => { gP.set(C0.x - 0.26, 0.05, C0.z + 0.16); eq(gQ, 0, 0.12 + y, 1.5); };      // 엎드려 두 손을 쓸 때: 총은 오른쪽 땅에 눕혀 둔다
  const NM = ['n', 'n1', 'n2'];
  const NB = [0, 0], wholeBody = (s) => !!(s.swim || s.glide || s.climb || s.climb === 0 || s.vault || s.mantle || s.down || s.drive || s.push || s.revT > 0);
  function weaponOf(p, s) { if (p.bare) return null; const w = s.weapon !== undefined ? s.weapon : p.gunId !== undefined ? p.gunId : p.heldId; return w && (TAB[w] || (G.WEAPONS && G.WEAPONS[w])) ? w : null; }

  /* ───────────────────────── 켜 ───────────────────────── */
  function arms(p, m, s, dt) {
    const T = p.T, sex = p.sex, J = RIG.BUILD[sex ? 1 : 0], A = m.w.on ? m.w : init(m), id = weaponOf(p, s), K = id ? kit(id) : null, long = !!K && !K.p && !K.x, now = m.t, snap = m.jump || !A.gun.on;
    /* 1 ── 상태 ── */
    const mb = m.busy || NB, busy = m.busy ? m.gunAt === 2 || (mb[0] > 0.97 && m.gunAt !== 1) : wholeBody(s);      // 온몸을 쓰는 동작: 두 손을 acts에 맡기고 총은 몸에 멘다(m.busy·m.gunAt는 acts가 남긴다)
    const aimW = s.aim && !busy ? 1 : 0; if (snap) { A.a = aimW; A.aV = 0; } else sd(A, 'a', aimW, aimW ? 14.5 : 10, dt); if (A.a < 0.002 && !aimW) A.a = A.aV = 0; else if (A.a > 1) A.a = 1; A.al = aimW ? 3.5 : Math.max(0, A.al - dt);
    sd(A, 'pit', aimW ? clamp(s.pitch || 0, -1.25, 1.25) : 0, 24, dt); sd(A, 'lean', clamp(s.lean || 0, -1, 1), 15, dt);
    const running = m.v > (A.r > 0.5 ? 3.7 : 4.3) && !s.aim && !s.prone && !s.crouch; sd(A, 'r', running ? 1 : 0, 11, dt); if (A.r < 0.002) A.r = 0; A.c += ((s.crouch ? 1 : 0) - A.c) * kOf(8, dt);
    const raise = s.low !== undefined && s.low < 0.2 ? clamp((0.2 - s.low) / 1.2, 0, 1) : 0; sd(A, 'low', raise, 11, dt); sd(A, 'prn', s.prone ? 1 : 0, 9, dt); if (snap) { A.prn = s.prone ? 1 : 0; A.prnV = 0; } PRN = A.prn > 0.5;
    if (id !== A.id) { if (A.id !== undefined && id) { A.dr = 0; A.drT = ((G.WEAPONS && G.WEAPONS[id] && G.WEAPONS[id].draw) || 0.45) + 0.22; } A.id = id; A.sprung = false; A.gun.k = 0; A.h[0].m = A.h[1].m = ''; }
    if (A.dr < 1) A.dr += dt / A.drT;
    let rl = 0; if (s.reloadT > 0 && K && !K.x) { if (!(A.rT > 0) || s.reloadT > A.rT + 0.05) A.rM = Math.max(s.reloadMax || 0, s.reloadT); A.rT = s.reloadT; rl = clamp(1 - s.reloadT / A.rM, 0.0001, 1); } else A.rT = 0;
    const heal = s.healT > 0 && !busy ? s.healKind || 'med' : ''; if (heal) { if (!A.heal) { A.hT = 0; A.hM = s.healMax || (s.healT > 1.05 ? s.healT : 0); } A.hT += dt; A.heal = A.kd = heal; } else A.heal = ''; A.hk += ((heal ? 1 : 0) - A.hk) * kOf(7, dt); if (A.hk < 0.004) A.hk = 0;
    let th = -1; if (s.throwT > 0 && s.throwMax) { th = clamp(1 - s.throwT / s.throwMax, 0, 1) * 0.62; A.thr = th; } else if (A.thr < 1) { A.thr = Math.min(1, A.thr + dt / 0.85); th = A.thr; } if (th >= 1 || busy) th = -1;      // 준비(throwT)는 0~0.62, 놓은 뒤는 혼자 흘러간다
    if (s.meleeT > 0 && A.mel >= 1 && !A.mw) { A.mel = 0; A.mside ^= 1; } A.mw = s.meleeT > 0; if (A.mel < 1) A.mel = Math.min(1, A.mel + dt / (K && !(K.k === 'axe' || K.p) ? 0.68 : K ? 0.74 : 0.56)); const ml = A.mel < 1 && !busy ? A.mel : -1;
    /* 엎드리거나 미끄러지는 중에도 장전·치료·던지기·바꿔 들기는 두 손이 다 필요하다: acts가 쥐고 있던 손과 총을 그동안 넘겨받는다 */
    if (m.busy) { sd(A, 'cl', (m.st === 'prone' || m.st === 'slide') && (rl > 0 || heal || th >= 0 || ml >= 0 || A.dr < 1) ? 1 : 0, 13, dt); if (A.cl > 0.004) { const e = 1 - clamp(A.cl, 0, 1); mb[0] *= e; mb[1] *= e; if (A.cl > 0.35) m.gunAt = 0; } else A.cl = 0; }
    /* 쏜 순간: 스프링에 충격을 준다 */
    const kk = p.kick || 0; if (K && (kk > A.kick + 0.2 || (p.shots | 0) > A.shots)) { const wk = (G.WEAPONS && G.WEAPONS[id] && G.WEAPONS[id].kick) || 0.5; A.kv += (K.p ? 44 : 52) * (0.55 + 0.5 * wk) * (A.k > 0.5 ? 0.6 : 1); A.cyc = (K.k === 'pump' || K.k === 'bolt') && !(rl > 0); if (A.cyc) A.cy = 0; } A.kick = kk; A.shots = p.shots | 0;
    { const w = K && K.p ? 24 : 30, n = dt > 0.02 ? Math.ceil(dt / 0.016) : 1, h = dt / n; for (let i = 0; i < n; i++) { A.kv += (-w * w * A.k - 2 * 0.52 * w * A.kv) * h; A.k += A.kv * h; } if (A.k > 1.9) { A.k = 1.9; A.kv = 0; } }
    if (A.cy < 1) A.cy += dt / (K && K.k === 'bolt' ? 1.0 : 0.62); const cyc = A.cy < 1 && K && !(rl > 0) ? A.cy : -1;
    const a = lerp(A.a, sm(A.a), 0.25) * (1 - 0.45 * (rl > 0 ? bump(rl, 0, 0.1, 0.88, 1) : 0)), k = A.k, prone = !!s.prone, h = m.g || {}, bl = long ? 1 : K && K.p ? 0.3 : 0.55, pit = A.pit; sd(A, 'ac', clamp(m.act || 0, 0, 1), 14, dt); sd(A, 'up', prone ? 0.15 : s.slide || s.sit || s.ride ? 0.4 : 1, 11, dt); if (snap) { A.ac = clamp(m.act || 0, 0, 1); A.acV = 0; A.up = prone ? 0.15 : s.slide || s.sit || s.ride ? 0.4 : 1; A.upV = 0; } const act = clamp(A.ac, 0, 1), up = clamp(A.up, 0, 1), uf = st(up, 0.45, 0.98);

    /* 2 ── 윗몸 ── */
    const d = DLT; d.cp = d.cy = d.cr = d.pp = d.py = d.pr = d.x = d.y = d.z = 0;
    _f.set(0, 0, 1).applyQuaternion(T.cq); const cyaw = Math.abs(_f.y) > 0.95 ? 0 : Math.atan2(_f.x, _f.z);
    if (a > 0 && K && !K.x) {                                    // 겨누는 몸: 가슴을 과녁에서 27°쯤 틀고 골반도 반쯤 따라간다. 위아래는 골반·허리·목이 나눠 진다
      const yw = clamp(-0.47 * bl - cyaw, -0.75, 0.75) * a * up; d.cy += yw; d.py += clamp(yw * 0.45, -0.24, 0.24) * uf;
      d.cp += a * lerp(-0.3 * pit, (lerp(long ? 0.25 : 0.13, 0.34, A.c) - Math.asin(clamp(-_f.y, -1, 1))) * 0.85 - 0.42 * pit, uf); d.pp -= 0.13 * pit * a * uf; d.z += uf * a * ((pit > 0 ? 0.03 : 0.055) * pit + 0.012); d.y -= 0.02 * a * uf * (1 - A.c);
    }
    if (Math.abs(A.lean) > 0.004 && !prone) { d.cr += 0.32 * A.lean; d.pr += 0.1 * A.lean; d.x -= 0.055 * A.lean; } else if (Math.abs(A.lean) > 0.004) d.cr += 0.2 * A.lean;      // 기울여 내다보기
    if (K && k) { d.cp -= (long ? 0.044 : 0.026) * k; d.cy -= (long ? 0.05 : 0.012) * k * up; d.z -= 0.008 * k * uf; }      // 반동: 오른 어깨가 밀리며 가슴이 젖혀진다
    if (rl > 0) { const e = bump(rl, 0, 0.12, 0.85, 1); d.cp += 0.05 * e; d.cy += 0.1 * e * (1 - a); }
    if (A.hk > 0) d.cp += (A.kd === 'drink' ? -0.04 : 0.16) * A.hk * uf;
    sd(A, 'tw', th >= 0 ? 1 : 0, 28, dt); if (th < 0) A.ts = 0; else if (th < 0.15) A.ts = 1;      // PM.toss로 도중에 시작해도 몸이 튀지 않게, 발은 처음부터 던질 때만 내딛는다
    if (th >= 0) {                                               // 던지기: 오른쪽으로 비틀어 뒷발에 싣고 → 골반, 가슴, 팔 차례로 풀린다
      const tw = clamp(A.tw, 0, 1), w = tw * bump(th, 0.0, 0.34, 0.5, 0.6), r = tw * bump(th, 0.52, 0.68, 0.78, 1), pw = tw * bump(th, 0, 0.3, 0.42, 0.56), pr = tw * bump(th, 0.46, 0.6, 0.76, 1);
      d.cy += -0.72 * w + 0.5 * r; d.cp += -0.16 * w + 0.3 * r; d.cr += 0.14 * w - 0.1 * r; if (uf > 0) { d.py += (-0.36 * pw + 0.26 * pr) * uf; d.z += (-0.075 * pw + 0.085 * pr) * uf; d.y -= (0.03 * w + 0.035 * r) * uf + 0.001;
        if (A.ts && m.v < 0.5 && A.c < 0.3 && uf > 0.95) { const g1 = st(th, 0.2, 0.46), b1 = st(th, 0.8, 0.98), lf = Math.sin(PI * clamp((th - 0.2) / 0.26, 0, 1)) + 0.7 * Math.sin(PI * clamp((th - 0.8) / 0.18, 0, 1)); T.A[1].z += 0.2 * (g1 - b1); T.A[1].y += 0.075 * lf; T.ftq[1].premultiply(eq(_q, -0.25 * lf * (th < 0.6 ? 1 : -0.6), 0, 0)); T.ftq[0].premultiply(eq(_q, 0.5 * pr, 0, 0)); T.A[0].y += 0.045 * pr; T.A[0].z += 0.035 * pr; } }
    }
    if (ml >= 0) {                                               // 휘두르기: 감았다가 푼다. 몸무게를 앞발로 옮긴다
      const w = bump(ml, 0, 0.24, 0.3, 0.44), r = bump(ml, 0.3, 0.46, 0.62, 1), sg = K ? 1 : A.mside ? 1 : -1; d.cy += (-0.55 * w + 0.5 * r) * (K ? 1 : 0.8 * sg); d.cp += (K && K.x ? -0.12 : -0.02) * w + 0.2 * r; d.py += (-0.22 * w + 0.2 * r) * sg * uf; d.z += (-0.03 * w + 0.07 * r) * uf; d.y -= (0.02 * w + 0.035 * r) * uf;
    }
    if (d.cp || d.cy || d.cr || d.pp || d.py || d.pr || d.x || d.y || d.z) bend(T, sex, J);
    else for (let i = 0; i < 2; i++) sO[i].set(0, 0, 0);
    for (let i = 0; i < 2; i++) { g0[i].copy(T.W[i]); gq0[i].copy(T.hdq[i]); g1[i].copy(T.S[i]).add(T.W[i]).multiplyScalar(-0.5).add(T.E[i]); if (g1[i].lengthSq() < 1e-5) g1[i].set(i ? 0.3 : -0.3, -0.4, -0.8); g1[i].normalize(); }
    /* 머리: 겨눌 때는 과녁을 보고 개머리판 쪽으로 기운다. 목은 앞으로 뻗고 뺨을 붙인다 */
    let lk = 0, lp = A.lp || 0, ly = A.ly || 0;
    if (rl > 0) { const L = (TR[K.k === 'bolt' ? 'bmag' : K.k] || TR.mag).look; lk = bump(rl, L[0], L[0] + 0.1, L[1], L[1] + 0.12) * 0.9; lp = K.p ? 0.42 : 0.55; ly = -0.2; }
    if (A.hk > 0) { lk = Math.max(lk, A.hk); lp = A.kd === 'drink' ? 0.02 : 0.52; ly = 0.06; }
    A.lk = (A.lk || 0) + (lk - (A.lk || 0)) * kOf(11, dt); lk = A.lk < 0.004 ? 0 : A.lk; A.lp = lp; A.ly = ly; A.tl = (A.tl || 0) + ((heal === 'drink' ? A.tlT || 0 : 0) - (A.tl || 0)) * kOf(9, dt); if (A.tl < 0.003) A.tl = 0;
    if (a > 0 || lk > 0) {
      const he = a * (K && !K.x ? 1 : 0.6); eq(_q, -pit + 0.05 * bl - 0.03 * k, 0, 0.03 + 0.19 * bl); T.hq.slerp(_q, he); if (lk > 0) { _f.set(0, 0, 1).applyQuaternion(T.cq); eq(_q, lp, Math.atan2(_f.x, _f.z) * 0.8 + ly, 0.02); T.hq.slerp(_q, lk); }
      const hb = he * (1 - lk) * lerp(0.5, 1, st(up, 0.15, 0.4)); if (hb > 0) { _f.set(0, 0, 1).applyQuaternion(T.cq); const cp = Math.asin(clamp(-_f.y, -1, 1)); T.nq.copy(T.cq).slerp(T.hq, 0.5); eq(_q, cp + 0.2 + 0.24 * bl - 0.28 * pit, Math.atan2(_f.x, _f.z) * 0.45, 0.07 + 0.4 * bl); _q.slerp(T.nq, 1 - hb); _t.set(0, J.HEAD - J.NECK - J.NKD, J.HDZ - J.NKZ).applyQuaternion(_q).add(T.nek); T.no.add(_t).sub(T.hed); T.hed.copy(_t); T.nq.copy(_q); }
      else RIG_neck(T, J);
    }
    if (A.tl > 0) { T.hq.multiply(eq(_q, -0.42 * A.tl, 0, 0)); RIG_neck(T, J); }

    /* 3 ── 총 ── */
    const g = m.gun; C0.set(0, J.SHO - J.CHY, J.SHZ).applyQuaternion(T.cq).add(T.che); cQ.copy(T.cq); { const e = 0.5 * (1 - Math.max(clamp(A.prn, 0, 1), act)); if (e > 0.001) { _f.set(0, 0, 1).applyQuaternion(T.cq); cQ.slerp(eq(_q, 0, Math.atan2(_f.x, _f.z), 0), e); } }      // 숙인 가슴을 반만 따라간다
    if (!K) { free(p, m, s, dt, A, a, ml, th, heal, sex, J); return; }
    let gm = 'n', wr = 1, wl = 1, trk = null, tu = 0, prop = '', pH = 1, off = 0, pump = 0, n1T = 0;
    const idle = A.a < 0.02 && A.al <= 0 && !(rl > 0) && act < 0.1, hb = p.pin || s.low !== undefined || A.c > 0.5 || A.al > 0 ? 0 : A.hb, two = !K.x && (!K.p || a > 0.02 || A.al > 0 || hb !== 1);
    /* 권총·도끼를 한 손에 늘어뜨리면 총이 걸음 켜가 흔드는 오른손을 따라간다 */
    let hang = K.x || m.gunAt === 1 ? 1 : K.p ? Math.max(A.r, two ? 0 : 1) : 0; hang *= 1 - sm(A.a); if (A.hang === undefined || snap) { A.hang = hang; A.hangV = 0; } else sd(A, 'hang', hang, idle ? 5 : 14, dt); hang = clamp(A.hang, 0, 1); if (hang > 0.997) hang = 1; else if (hang < 0.003) hang = 0;
    if (K.x) { at(P_.ax0, gP, gQ); A.axe = (A.axe || 0) + ((A.a > 0.3 || A.al > 0 ? 1 : 0) - (A.axe || 0)) * kOf(7, dt); hang *= 1 - A.axe; }
    else {
      at((K.p ? P_.pist : P_.long)[hb], gP, gQ); A.alk = (A.alk || 0) + ((A.al > 0 || A.c > 0.5 || s.air ? 1 : 0) - (A.alk || 0)) * kOf(5, dt); if (!K.p) { at(P_.alert, pB, qB); to(pB, qB, A.alk * 0.85); if (A.c > 0.01) { at(P_.squat, pB, qB); to(pB, qB, A.c * 0.9); } }
      if (A.r > 0 && !K.p) { at(P_.run, pB, qB); to(pB, qB, sm(A.r)); }
      if (A.prn > 0.01) { pB.set(K.p ? -0.02 : -0.07, 0.0, K.p ? 0.38 : 0.42); pB.applyQuaternion(eq(_q, 0, cyaw, 0)).add(C0); pB.y = Math.max(pB.y - 0.1, 0.16); eq(qB, -0.05, (K.p ? 0.08 : 0.2) + cyaw, K.p ? 0.1 : 0.25); to(pB, qB, Math.min(clamp(A.prn, 0, 1), Math.max(act, 0.3))); }
    }
    if (A.low > 0.003) { at(K.p || K.x ? P_.cheerP : P_.cheer, pB, qB); to(pB, qB, sm(A.low)); hang *= 1 - A.low; if (K.p || K.x) wl *= 1 - A.low; }
    /* 가만히 있어도 총은 조금씩 움직인다: 팔에 실린 숨과 무게, 이따금 추슬러 쥐거나 드는 버릇을 바꾼다 */
    if (s.hold !== undefined && A.habit !== s.hold) { A.habit = A.hb = s.hold; }      // 총을 드는 버릇을 밖에서 정해 준다(대기실: 나란히 선 사람들이 서로 다르게 든다)
    if (idle) {
      if ((A.nf -= dt) <= 0) { A.nf = 5 + 9 * Math.random(); A.fk = 0; A.fs = Math.random() < 0.5 ? -1 : 1; if (m.v < 0.3) A.hb = Math.random() < 0.4 ? Math.floor(Math.random() * 2.999) : A.habit; }
      const f1 = Math.sin(now * 0.61), f2 = Math.sin(now * 0.43 + 1.3), f3 = Math.sin(now * 0.27 + 2.1); let z = 0; if (A.fk < 1) { A.fk += dt / 1.25; z = Math.sin(PI * clamp(A.fk, 0, 1)); z *= z; }
      _t.set(0.006 * f2, 0.006 * f1 + 0.024 * z, 0.005 * f3 + 0.012 * z).applyQuaternion(cQ); gP.add(_t); eq(_q, 0.03 * f2 - 0.1 * z, 0.045 * f3 + 0.12 * z * A.fs, 0.03 * f1 + 0.08 * z * A.fs); gQ.premultiply(_o.copy(cQ).multiply(_q).multiply(_r.copy(cQ).invert()));
    } else A.hb = A.habit;
    /* 걸음에 실린 흔들림: 어깨와 함께 좌우로 흔들리고, 발을 디딜 때마다 총구가 처졌다가 되오른다 */
    { const mv = h.mv === undefined ? st(m.v, 0.2, 1.2) : h.mv, e = mv * (1 - 0.88 * a) * (1 - act), rk = h.rk === undefined ? A.r : h.rk; if (e > 0.01 && !(rl > 0.05 && rl < 0.9)) { const ph = (h.phase || 0) * 2 * PI, c1 = Math.cos(ph - 0.5), s1 = Math.cos(ph - 1.1), c2 = Math.cos(2 * ph - 0.9), L = (x, y) => lerp(x, y, rk); _t.set(-L(0.011, 0.03) * c1 * e, -L(0.007, 0.02) * c2 * e, L(0.004, 0.014) * c2 * e).applyQuaternion(cQ); gP.add(_t); eq(_q, L(0.03, 0.07) * c2 * e, -L(0.05, 0.11) * s1 * e, L(0.03, 0.09) * c1 * e); _o.copy(cQ).multiply(_q).multiply(_r.copy(cQ).invert()); gQ.premultiply(_o); } }
    if (hang > 0 && K.p && A.r > 0) { _t.set(-0.2, -0.3, 0.16).applyQuaternion(cQ).add(C0); g0[0].lerp(_t, 0.38 * A.r); }      // 권총을 든 팔은 맨팔보다 덜 젓는다
    if (hang > 0) { const r = K.T.r; qB.copy(r.q).invert().premultiply(gq0[0]); pB.copy(r.p).applyQuaternion(qB).negate().add(g0[0]); to(pB, qB, hang); wl *= 1 - hang; }
    if (K.x) wl = 0;
    /* 무게: 총은 몸보다 조금 늦게 따라온다(걸음의 들썩임에 처지고, 돌면 뒤처진다) */
    if (!A.sprung || snap || hang > 0.5) { A.sprung = true; A.gp.copy(gP); A.gv.set(0, 0, 0); }
    else {
      const w = 27 - 6 * Math.min(1.6, K.w), n = Math.max(1, Math.ceil(dt / 0.02)), q = dt / n; for (let i = 0; i < n; i++) { _t.subVectors(gP, A.gp).multiplyScalar(w * w).addScaledVector(A.gv, -1.25 * w); A.gv.addScaledVector(_t, q); A.gp.addScaledVector(A.gv, q); }
      _d.subVectors(A.gp, gP); const l = _d.length(); if (l > 0.045) { _d.multiplyScalar(0.045 / l); A.gp.copy(gP).add(_d); A.gv.multiplyScalar(0.6); }
      const e = (1 - a) * (1 - act * 0.5); gP.addScaledVector(_d, e); eq(_q, clamp(_d.y * 2.6, -0.1, 0.1) * e, clamp(-m.yr * 0.035 - _d.x * 2, -0.16, 0.16) * e, clamp(_d.x * 3, -0.1, 0.1) * e); gQ.premultiply(_q);
    }
    /* 겨눔: 오른눈·가늠쇠·총구가 한 줄. 긴 총은 개머리판이 어깨 앞 오목한 곳에 닿는 만큼 앞에 놓인다 */
    if (a > 0 && !K.x) {
      const wob = (1 - 0.5 * A.c) * (prone ? 0.4 : 1) * 0.0045, b1 = Math.sin(now * 1.55) * wob, b2 = Math.sin(now * 0.93 + 1) * wob, py = pit + b1 + (K.p ? 0.15 : 0.04) * k; F.set(b2 + (K.p ? 0 : -0.006) * k, Math.sin(py), Math.cos(py)).normalize(); U.set(-0.02, Math.cos(py), -Math.sin(py)); hq(qB, F, U); U.set(0, 1, 0).applyQuaternion(qB);
      EY.set(-J.EYEX, J.EYE - J.HEAD + 0.004, J.EYEZ - J.HDZ).applyQuaternion(T.hq).add(T.hed); const sg = (G.GUN_SIGHT && G.GUN_SIGHT[id]) || K.s;
      pB.copy(EY).addScaledVector(U, -sg);
      if (K.p) { _t.copy(C0).sub(pB); pB.addScaledVector(F, _t.dot(F) + lerp(0.575, 0.44, clamp(A.prn, 0, 1)) - 0.03 * k); pB.y += 0.02 * k; }
      else { PK.set(0.055, -0.008, 0.088 + (s.vestLv > 0 ? 0.018 : 0)).applyQuaternion(T.cq).add(T.S[0]); _t.subVectors(PK, pB); pB.addScaledVector(F, _t.dot(F) - K.b[1] - 0.026 * k); }
      to(pB, qB, a);
    }
    /* 장전 */
    if (rl > 0) {
      const e = bump(rl, 0, K.k === 'pump' ? 0.12 : 0.1, 0.87, 1), R = K.k === 'pump' ? null : TR[K.k === 'bolt' ? 'bmag' : K.k] || TR.mag; gm = 'r';
      if (prone) { eq(_q, -0.1, 0.12, K.p ? 0.55 : 1.0); pB.copy(gP); pB.y = Math.max(pB.y + 0.03, 0.2); qB.copy(gQ).multiply(_q); to(pB, qB, e); }
      else if (K.k === 'rev') { at(P_.loadP, pA, qA); mix3(P_.revU, bump(rl, 0.16, 0.26, 0.36, 0.48)); mix3(P_.revD, bump(rl, 0.4, 0.58, 0.8, 0.9)); to(pA, qA, e); }
      else { at(K.p ? P_.loadP : K.k === 'pump' ? P_.pump : P_.load, pB, qB); to(pB, qB, e); }
      if (R) {                                                   // 탄창이 들어갈 때 위로 툭, 손잡이를 당길 때 뒤로, 놓을 때 앞으로
        const hit = bump(rl, R.in - 0.015, R.in + 0.01, R.in + 0.015, R.in + 0.06), pl = bump(rl, R.ch - 0.05, R.ch - 0.005, R.ch, R.ch + 0.03), rs = bump(rl, R.ch + 0.005, R.ch + 0.025, R.ch + 0.03, R.ch + 0.09); _u.set(0, 1, 0).applyQuaternion(gQ); _f.set(0, 0, 1).applyQuaternion(gQ); gP.addScaledVector(_u, 0.016 * hit).addScaledVector(_f, -0.018 * pl + 0.014 * rs); gQ.multiply(eq(_q, -0.05 * hit + 0.06 * rs, 0, 0)); trk = R; tu = rl;
        for (let i = 0; i < R.pr.length; i += 3) if (rl >= R.pr[i + 1] && rl < R.pr[i + 2]) prop = R.pr[i]; off = R.out && rl >= R.out[0] && rl < R.out[1] ? 1 : 0;
      }
    }
    if (cyc >= 0 && K.k === 'pump') { const e = bump(cyc, 0.22, 0.42, 0.5, 0.7); _f.set(0, 0, 1).applyQuaternion(gQ); gP.addScaledVector(_f, -0.012 * e); gQ.multiply(eq(_q, -0.03 * e, 0, 0.05 * e)); }
    if (cyc >= 0 && K.k === 'bolt') { const e = bump(cyc, 0.1, 0.25, 0.7, 0.9); gQ.multiply(eq(_q, -0.03 * e, 0, 0.06 * e)); }
    /* 치료·던지기·휘두르기·꺼내 들기 */
    if (heal) { gm = 'h'; if (K.p || K.x) { gP.copy(HIP.p).applyQuaternion(T.pq).add(T.pel); gQ.copy(T.pq).multiply(HIP.q); } else if (prone) laid(cyaw); else at(P_.hang, gP, gQ); wr = wl = 0; }
    else if (th >= 0) { gm = 't'; if (long && prone) { laid(cyaw); wl = 0; n1T = 1; } else if (long) at(P_.toss, gP, gQ); else { gP.copy(HIP.p).applyQuaternion(T.pq).add(T.pel); gQ.copy(T.pq).multiply(HIP.q); wl = 0; } wr = 0; if (th > 0.86) { gm = 'e'; wr = 1; } if (!long) n1T = 1; }
    else if (ml >= 0) {
      gm = 'n'; pA.copy(gP); qA.copy(gQ); if (K.x) { mix3(P_.ax1, bump(ml, 0, 0.26, 2, 3)); if (ml > 0.28) mix3(P_.ax2, st(ml, 0.28, 0.44)); if (ml > 0.44) mix3(P_.ax3, st(ml, 0.44, 0.6)); if (ml > 0.62) { pA.lerp(gP, st(ml, 0.62, 1)); qA.slerp(gQ, st(ml, 0.62, 1)); } wl = 0; }
      else { mix3(K.p ? P_.pm1 : P_.m1, st(ml, 0, 0.26)); if (ml > 0.26) mix3(K.p ? P_.pm2 : P_.m2, st(ml, 0.26, 0.46)); if (ml > 0.6) { pA.lerp(gP, st(ml, 0.6, 1)); qA.slerp(gQ, st(ml, 0.6, 1)); } if (K.p) { wl = 0; gm = 'pm'; } } gP.copy(pA); gQ.copy(qA);
    }
    let vis = true;
    if (A.dr < 1 && gm === 'n') {                                // 바꿔 들기: 손이 멜빵(긴 총)이나 허리(권총·도끼)로 갔다가 총을 앞으로 끌어온다
      const u = A.dr, e = st(u, 0.4, 0.95); if (long) at(P_.sling, pB, qB); else { pB.copy(HIP.p).applyQuaternion(T.pq).add(T.pel); qB.copy(T.pq).multiply(HIP.q); } pB.lerp(gP, e); qB.slerp(gQ, long ? st(u, 0.52, 0.97) : e); if (long) { _t.set(-0.8, 0, 0.6).applyQuaternion(T.cq); pB.addScaledVector(_t, 0.24 * Math.sin(PI * e)); } gP.copy(pB); gQ.copy(qB); gm = 'd'; vis = u > 0.36; wl *= st(u, 0.72, 0.96); if (u > 0.96) gm = 'd';
    }
    if (busy) { gm = 'b'; vis = false; }
    ease(A.gun, gm === 'd' || gm === 'n' ? NM[hb] : gm, gP, gQ, dt, gm === 'h' || gm === 't' ? 0.34 : idle && gm === 'n' && (A.gun.m === 'n' || A.gun.m === 'n1' || A.gun.m === 'n2') && A.gT > 0.5 ? 0.9 : 0.3); A.gT = gm === 'n' ? (A.gT || 0) + dt : 0;; if (snap) { A.gun.k = 0; } g.p.copy(gP); g.q.copy(gQ); g.on = vis; g.stock = -K.b[1];

    /* 4 ── 두 손 ── */
    const gr = m.grip, eg = m.st === 'emote' ? gr[1] : ''; let n0 = 'g', n1 = 'g'; wl *= 1 - mb[1]; if (m.gunAt !== 1) wr *= 1 - mb[0]; gr[0] = wr > 0.5 ? 'grip' : 'open'; gr[1] = wl > 0.5 ? (K.p ? 'wrap' : K.v ? 'grip' : 'support') : eg || 'open'; m.prop = null;
    _w.set(0, 0, 1).applyQuaternion(cQ); for (let i = 0; i < 2; i++) { const w = i ? wl : wr, n = i ? 'f' : 'r'; if (w > 0 && K.T[n]) { spot(T, m, K, n, hP[i], hQ[i]); if (w < 1) { const l = hP[i].distanceTo(g0[i]); hP[i].lerp(g0[i], 1 - w); hQ[i].slerp(gq0[i], 1 - w); if (l > 0.12 && !(m.busy && m.busy[i] > 0.01)) hP[i].addScaledVector(_w, 4 * w * (1 - w) * Math.min(0.14, (l - 0.12) * 0.7)); } } else { hP[i].copy(g0[i]); hQ[i].copy(gq0[i]); } }
    LOAD.e = rl > 0 ? bump(rl, 0, 0.12, 0.86, 1) : 0; pole(0, a, A, K, prone, wr); pole(1, a, A, K, prone, wl);
    if (trk) { const i = track(T, m, K, trk, tu, hP[1], hQ[1]); gr[1] = trk.h[i]; n1 = 'r'; if (PRN) _t.set(0.95, 0.3, 0.05); else _t.set(0.8, -0.65, -0.25).applyQuaternion(T.cq); hO[1].lerp(_t, bump(tu, 0.02, 0.12, 0.88, 0.98)); }
    if (rl > 0 && K.k === 'pump') { shells(T, m, K, rl, A, hP[1], hQ[1], gr); n1 = 'r'; if (A.shell) { prop = 'shell'; } }
    if (rl > 0 && K.k === 'bolt') { const u = rl < 0.5 ? rl / 0.2 * 0.46 : 0.5 + (rl - 0.75) / 0.23 * 0.5; if (rl < 0.2 || rl > 0.75) { const i = track(T, m, K, TR.bolt, clamp(u, 0, 1), hP[0], hQ[0]); gr[0] = TR.bolt.h[i]; } else { spot(T, m, K, 'bb', hP[0], hQ[0]); gr[0] = 'fist'; } }
    if (cyc >= 0 && K.k === 'bolt') { const i = track(T, m, K, TR.bolt, cyc, hP[0], hQ[0]); gr[0] = TR.bolt.h[i]; }
    if (cyc >= 0 && K.k === 'pump') { spot(T, m, K, 'fb', p1, k1); hP[1].lerp(p1, (pump = bump(cyc, 0.22, 0.42, 0.5, 0.7))); }
    if (K.k === 'bolt' && (rl > 0 || cyc >= 0)) n0 = 'r';
    if (heal) { n0 = n1 = heal; prop = healing(T, m, A, heal, s, gr, J); pH = A.pH; }
    if (th >= 0) { if (th <= 0.86) { n0 = 't'; tossing(T, m, th, gr); if (th < 0.575) { prop = 'nade'; pH = 0; } } if (n1T) n1 = 't'; }
    if (K.x && A.axe > 0.01 && ml < 0 && n1 === 'g' && !busy) { const e = sm(A.axe); cfT(p1, k1, 0.13, -0.17, 0.25, -0.35, 0.72, 0.55, 0.6, -0.05, 0.75); hP[1].lerp(p1, e); hQ[1].slerp(k1, e); hO[1].lerp(_t.set(0.5, -0.85, -0.15).applyQuaternion(cQ), e); if (e > 0.5) gr[1] = 'fist'; }
    if (ml >= 0 && (K.p || K.x)) { n1 = 'm'; cfT(hP[1], hQ[1], 0.11, -0.1, 0.24, -0.3, 0.8, 0.45, 0.55, -0.1, 0.8); hO[1].set(0.45, -0.85, -0.1).applyQuaternion(cQ); gr[1] = 'fist'; }
    if (s.blindT > 0 && !busy && !heal) { n1 = 'e'; shield(T, gr, 1); }
    if (A.dr < 1 && !vis && !busy) { if (long) at(P_.sling, pB, qB); spot(T, m, K, 'r', hP[0], hQ[0]); gr[0] = 'open'; }
    if (busy) { n0 = n1 = 'b'; gr[0] = m.g0 ? m.g0[0] : 'open'; gr[1] = m.g0 ? m.g0[1] : 'open'; for (let i = 0; i < 2; i++) { hP[i].copy(g0[i]); hQ[i].copy(gq0[i]); hO[i].copy(g1[i]); } }
    _w.set(0, 0, 1).applyQuaternion(cQ); if (A.dr < 1 && !busy) { if (n0 === 'g') n0 = 'dr'; } ease(A.h[0], n0, hP[0], hQ[0], dt, 0.28, _w); ease(A.h[1], n1, hP[1], hQ[1], dt, 0.28, _w); if (PRN && !busy) { hP[0].y = Math.max(hP[0].y, 0.05); hP[1].y = Math.max(hP[1].y, 0.05); } if (snap) A.h[0].k = A.h[1].k = 0;
    const own = hang > 0.98 && n0 === 'g' && ml < 0; elbow(A.po[0], hO[0], th >= 0 || ml >= 0 ? 40 : 20, dt, snap || busy || (A.h[0].k <= 0 && (own || (n0 === 'g' && wr < 0.02)))); elbow(A.po[1], hO[1], 20, dt, snap || busy || (A.h[1].k <= 0 && n1 === 'g' && wl < 0.02 && !(A.axe > 0.01)));

    /* 5 ── 어깨와 팔 ── */
    if (a > 0 && !K.x) { shrug(T, m, K, a, k, long); }
    const L0 = (n0 === 'g' || n0 === 'r') && wr > 0.5 ? 0.8 : 0.95; reach(T, 0, hP[0], hQ[0], hO[0], sex, CG, busy || own && A.h[0].k <= 0 ? 0 : L0); reach(T, 1, hP[1], hQ[1], hO[1], sex, K.p || K.v ? CG : CS, busy || wl < 0.1 && n1 === 'g' && !(A.axe > 0.01) && A.h[1].k <= 0 ? 0 : L0);
    if (prop) { const o = (m.prop = PR); o.k = prop; o.hand = pH; o.off = off; o.id = id; } m.off = off;
    if (PM.props) PM.props(p, m, K, off, pump);
  }
  const PR = { k: '', hand: 1, off: 0, id: '' };
  function RIG_neck(T, J) { T.nq.copy(T.cq).slerp(T.hq, 0.5); T.hed.set(0, J.HEAD - J.NECK - J.NKD, J.HDZ - J.NKZ).applyQuaternion(T.nq).add(T.nek).add(T.no); }
  /* 겨눌 때의 어깨: 오른 어깨는 개머리판 쪽으로 올라붙고, 왼 어깨는 앞으로 나간다 */
  function shrug(T, m, K, a, k, long) {
    if (long) {
      _p.set(0, K.b[0], K.b[1]).applyQuaternion(m.gun.q).add(m.gun.p); PK.set(0.055, -0.008, 0.088).applyQuaternion(T.cq).add(T.S[0]); _d.subVectors(_p, PK).multiplyScalar(0.85); const l = _d.length(); if (l > 0.06) _d.multiplyScalar(0.06 / l); T.S[0].addScaledVector(_d, a);
      T.S[1].add(_t.set(-0.008, 0.008, 0.03 * a).applyQuaternion(T.cq));
    } else for (let i = 0; i < 2; i++) T.S[i].add(_t.set(i ? -0.012 : 0.012, 0.012 * a, (0.024 - 0.012 * k) * a).applyQuaternion(T.cq));
  }
  const LOAD = { e: 0 };
  /* 팔꿈치가 향하는 쪽(가슴 틀) */
  function pole(i, a, A, K, prone, w) {
    const o = hO[i]; if (K.p) o.set(i ? lerp(0.68, 0.42, a) : -lerp(0.66, 0.5, a), -0.85, lerp(-0.35, 0, a)); else if (i) o.set(lerp(0.55, 0.3, a), lerp(-0.8, -0.95, a), lerp(-0.25, 0.05, a)); else o.set(lerp(-0.62, -0.62, a), lerp(-0.42, -0.78, a), lerp(-0.66, -0.15, a));
    if (!i && A.r > 0) o.lerp(_t.set(-0.7, -0.35, -0.62), A.r * (1 - a)); if (i && A.r > 0) o.lerp(_t.set(0.5, -0.85, -0.1), A.r * (1 - a)); o.applyQuaternion(cQ); if (A.prn > 0.01) o.normalize().lerp(_t.set(i ? lerp(0.75, 0.35, a) : lerp(-0.8, -0.5, a), lerp(-0.7, -1, a), -0.15), clamp(A.prn, 0, 1)); if (w < 1) o.lerp(g1[i], 1 - w); if (!i && LOAD.e > 0 && !prone) o.lerp(_t.set(-0.55, -0.85, -0.2).applyQuaternion(cQ), LOAD.e); o.normalize();
  }

  /* 산탄총: 허리 주머니에서 한 발씩 집어 밑의 구멍에 밀어 넣는다. 길이에서 발 수를 셈한다 */
  function shells(T, m, K, u, A, P, Q, gr) {
    const n = clamp(Math.round((A.rM - 0.4) / 0.42), 1, 6), a0 = 0.1, a1 = 0.86, v = (u - a0) / (a1 - a0) * n, i = Math.floor(v), f = v - i; A.shell = false; spot(T, m, K, 'f', P, Q); if (u < a0) { spot(T, m, K, 'p', p1, k1); const e = st(u, 0.02, a0); P.lerp(p1, e); Q.slerp(k1, e); gr[1] = 'open'; return; }
    if (v >= n) { spot(T, m, K, 'pi', p1, k1); const e = 1 - st(u, a1, 0.98); P.lerp(p1, e); Q.slerp(k1, e); gr[1] = e > 0.5 ? 'open' : 'support'; return; }
    spot(T, m, K, 'p', P, Q); spot(T, m, K, 'po', p1, k1); const e = bump(f, 0.1, 0.5, 2, 3), x = st(f, 0.5, 0.66); P.lerp(p1, e); Q.slerp(k1, e); spot(T, m, K, 'pi', p1, k1); if (x > 0) { P.lerp(p1, x); Q.slerp(k1, x); } if (i < n - 1 && f > 0.7) { spot(T, m, K, 'p', p1, k1); const b = st(f, 0.7, 1); P.lerp(p1, b); Q.slerp(k1, b); } gr[1] = f < 0.66 ? 'point' : 'open'; A.shell = f > 0.06 && f < 0.63;
  }

  /* ───── 치료 ───── 자리는 가슴 틀(두 어깨 가운데) */
  const cfT = (P, Q, x, y, z, dx, dy, dz, nx, ny, nz) => { P.set(x, y, z).applyQuaternion(cQ).add(C0); hq(Q, _d.set(dx, dy, dz), _n.set(nx, ny, nz)); Q.premultiply(cQ); };
  function healing(T, m, A, kind, s, gr, J) {
    const M = A.hM || (kind === 'med' ? 4 : kind === 'bandage' ? 2.4 : 2.6), u = A.hM && s.healT > 0 ? clamp(1 - s.healT / M, 0, 1) : (A.hT / M) % 1, t = A.hT; hO[0].set(-0.7, -0.7, -0.1).applyQuaternion(cQ); hO[1].set(0.7, -0.7, -0.1).applyQuaternion(cQ);
    if (kind === 'drink') {                                      // 왼손으로 뚜껑을 비틀어 열고, 오른손의 병을 들어 고개를 젖히며 삼킨다
      const up = bump(u, 0.3, 0.44, 0.86, 0.96), gl = 0.5 + 0.5 * Math.sin(t * 7.5); cfT(p1, k1, -0.1, -0.24, 0.27, 0.45, 0.35, 0.8, -0.85, 0.1, 0.45); A.tlT = up + 0.07 * gl * up; p2.set(-0.078, -0.004, 0.193).applyQuaternion(T.hq).add(T.hed); hq(k2, _d.set(0.75, 0.57, -0.33).applyQuaternion(T.hq), _n.set(-0.66, 0.65, -0.375).applyQuaternion(T.hq)); hO[0].lerp(_t.set(-0.6, -0.8, 0.15).applyQuaternion(cQ), up); hP[0].copy(p1).lerp(p2, up); hP[0].y += 0.004 * gl * up; hQ[0].copy(k1).slerp(k2, up); gr[0] = 'grip';
      const c = bump(u, 0, 0.08, 0.24, 0.32), tw = Math.sin(clamp((u - 0.08) / 0.16, 0, 1) * PI * 3) * 0.5; cfT(p1, k1, 0.045, -0.175, 0.24, -0.72, -0.2, 0.55, 0.2, 0.92, 0.3); k1.multiply(eq(_q, 0, tw, 0)); hP[1].copy(g0[1]).lerp(p1, c); hQ[1].copy(gq0[1]).slerp(k1, c); hO[1].lerp(g1[1], 1 - c); gr[1] = c > 0.4 ? 'grip' : 'open';
      A.pH = 0; return 'drink';
    }
    /* 붕대: 왼 아래팔을 배 앞에 가로로 들고 오른손이 그 둘레를 돌며 감아 나간다. 구급상자: 먼저 주머니를 뜯고(두 손을 벌린다) 상처에 눌러 댄 뒤 감는다 */
    const med = kind === 'med', w = med ? st(u, 0.4, 0.5) : 1, an = t * 8.2, c = Math.cos(an), n = Math.sin(an), sl = med ? clamp((u - 0.45) / 0.5, 0, 1) : u;
    cfT(hP[1], hQ[1], 0.03, -0.25 + 0.006 * n, 0.3, -0.86, 0.12, 0.42, 0.15, 0.62, 0.75); gr[1] = 'fist';
    hO[1].set(0.8, -0.6, 0.1).applyQuaternion(cQ); const x = lerp(0.055, 0.125, sl); cfT(p1, k1, x - 0.115, -0.245 + 0.075 * c, 0.33 + 0.07 * n, 0.72 - 0.1 * c, 0.1 - 0.33 * c, 0.55 - 0.2 * n, -0.35, 0.72 * c + 0.25, 0.62 * n + 0.45); gr[0] = 'grip';
    if (w < 1) {
      const tear = bump(u, 0.06, 0.16, 0.2, 0.28), pr = bump(u, 0.28, 0.36, 2, 3), j = 0.5 + 0.5 * Math.sin(t * 5); cfT(p2, k2, -0.075 - 0.1 * tear, -0.22 + 0.03 * tear, 0.31, 0.62, 0.2, 0.75, -0.6, 0.7, 0.3); cfT(hP[0], hQ[0], -0.03, -0.215 - 0.012 * j, 0.33, 0.8, -0.25, 0.4, -0.2, 0.85, 0.45); p2.lerp(hP[0], pr); k2.slerp(hQ[0], pr); hP[0].copy(p2).lerp(p1, w); hQ[0].copy(k2).slerp(k1, w);
      cfT(p2, k2, 0.08 + 0.02 * tear, -0.22, 0.31, -0.6, 0.2, 0.76, 0.6, 0.7, 0.3); hP[1].lerp(p2, 1 - pr); hQ[1].slerp(k2, 1 - pr); if (pr < 0.5) gr[1] = 'grip';
    } else { hP[0].copy(p1); hQ[0].copy(k1); }
    A.pH = 0; return med && u < 0.4 ? 'med' : 'bandage';
  }
  /* 던지는 오른팔: 귀 뒤로 젖혔다가(팔꿈치가 먼저 나가고) 앞위에서 놓고 왼쪽 아래로 흘린다 */
  const TK = [[0, -0.12, -0.24, 0.3, 0.3, 0.3, 0.9, -0.7, 0.6, 0.1, -0.7, -0.6, -0.2], [0.2, -0.36, -0.12, 0.02, -0.4, 0.75, 0.45, -0.5, 0.2, -0.85, -0.8, -0.35, -0.45], [0.42, -0.37, 0.17, -0.2, -0.1, 0.8, -0.6, -0.25, -0.55, -0.75, -0.9, 0.05, -0.25], [0.5, -0.33, 0.23, -0.08, -0.05, 0.95, -0.25, -0.25, -0.2, -0.95, -0.8, 0.0, 0.45], [0.58, -0.2, 0.33, 0.34, 0.05, 0.65, 0.75, -0.2, 0.72, -0.65, -0.85, 0.1, 0.1], [0.68, -0.02, 0.05, 0.5, 0.15, -0.45, 0.88, -0.25, 0.85, 0.45, -0.85, -0.2, 0.1], [0.8, 0.06, -0.28, 0.38, 0.45, -0.75, 0.45, -0.3, 0.45, 0.85, -0.8, -0.45, 0], [0.9, -0.05, -0.33, 0.34, 0.4, -0.6, 0.6, -0.4, 0.5, 0.75, -0.7, -0.6, -0.2]];
  const tk = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  function tossing(T, m, u, gr) {
    let i = 0; while (i < TK.length - 2 && u >= TK[i + 1][0]) i++; const a = TK[i], b = TK[i + 1], z = TK[Math.max(0, i - 1)], y = TK[Math.min(TK.length - 1, i + 2)], w = b[0] - a[0], q = clamp((u - a[0]) / w, 0, 1), q2 = q * q, q3 = q2 * q, h0 = 2 * q3 - 3 * q2 + 1, h1 = q3 - 2 * q2 + q, h2 = -2 * q3 + 3 * q2, h3 = q3 - q2;
    for (let j = 1; j < 13; j++) { const ma = i ? (b[j] - z[j]) / (b[0] - z[0]) * w : 0, mb = i < TK.length - 2 ? (y[j] - a[j]) / (y[0] - a[0]) * w : 0; tk[j - 1] = h0 * a[j] + h1 * ma + h2 * b[j] + h3 * mb; }
    hP[0].set(tk[0], tk[1], tk[2]).applyQuaternion(cQ).add(C0); hq(hQ[0], _d.set(tk[3], tk[4], tk[5]), _n.set(tk[6], tk[7], tk[8])); hQ[0].premultiply(cQ); hO[0].set(tk[9], tk[10], tk[11]).applyQuaternion(cQ).normalize(); gr[0] = u < 0.57 ? 'grip' : u < 0.8 ? 'flat' : 'open';
  }
  function shield(T, gr, i) { hP[i].set(0.02, 0.075, 0.2).applyQuaternion(T.hq).add(T.hed); hq(hQ[i], _d.set(-0.92, 0.3, -0.05).applyQuaternion(T.hq), _n.set(0.05, 0.2, 0.95).applyQuaternion(T.hq)); hO[i].set(0.75, -0.5, 0.4).applyQuaternion(T.cq); gr[i] = 'flat'; }

  /* ───── 맨손 ───── 팔은 걸음 켜가 흔드는 그대로. 싸울 때는 두 주먹을 턱 앞에 들고 번갈아 지른다 */
  function free(p, m, s, dt, A, a, ml, th, heal, sex, J) {
    m.gun.on = false; A.gun.on = false; const busy = m.busy ? m.busy[0] > 0.5 && m.busy[1] > 0.5 : wholeBody(s), gr = m.grip; let prop = '', n0 = 'g', n1 = 'g';
    A.fst = (A.fst || 0) + (((s.aim || ml >= 0 || A.al > 1.5) && !busy ? 1 : 0) - (A.fst || 0)) * kOf(9, dt); const f = sm(A.fst); m.prop = null; for (let i = 0; i < 2; i++) { hP[i].copy(g0[i]); hQ[i].copy(gq0[i]); hO[i].copy(g1[i]); if (f < 0.4 && !(m.busy && m.busy[i] > 0.5)) gr[i] = 'open'; }
    if (f > 0.003 && !busy) for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1, bo = 0.008 * Math.sin(m.t * 5 + i), pu = ml >= 0 && (A.mside ? 0 : 1) === i ? bump(ml, 0.24, 0.42, 0.48, 0.72) : 0; cfT(p1, k1, sd * 0.1, -0.05 + bo, 0.24, -sd * 0.25, 0.85, 0.45, sd * 0.55, -0.15, 0.8); cfT(p2, k2, sd * 0.02, 0.02, 0.6, -sd * 0.12, 0.02, 1, sd * 0.25, 0.95, 0); p1.lerp(p2, pu); k1.slerp(k2, pu); hP[i].lerp(p1, f); hQ[i].slerp(k1, f); hO[i].lerp(_t.set(sd * lerp(0.35, 0.7, pu), -0.9, -0.1).applyQuaternion(cQ), f); if (f > 0.4) gr[i] = 'fist';
    }
    if (A.low > 0.01 && !busy) for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1; cfT(p1, k1, sd * 0.24, 0.4, 0.06, sd * 0.1, 1, 0.05, sd * 0.3, 0, -0.95); const e = sm(A.low); hP[i].lerp(p1, e); hQ[i].slerp(k1, e); hO[i].lerp(_t.set(sd * 0.9, 0, 0.35).applyQuaternion(cQ), e); if (e > 0.5) gr[i] = 'fist'; }
    if (heal) { n0 = n1 = heal; prop = healing(T_(p), m, A, heal, s, gr, J); }
    if (th >= 0 && th <= 0.86) { n0 = 't'; tossing(p.T, m, th, gr); if (th < 0.575) { prop = 'nade'; A.pH = 0; } }
    if (s.blindT > 0 && !busy && !heal) { n1 = 'e'; shield(p.T, gr, 1); }
    if (busy) n0 = n1 = 'b';
    const same = n0 === 'g' && n1 === 'g' && f < 0.003 && A.low <= 0.01 && !(A.h[0].k > 0) && !(A.h[1].k > 0);
    _w.set(0, 0, 1).applyQuaternion(cQ); ease(A.h[0], n0, hP[0], hQ[0], dt, 0.28, _w); ease(A.h[1], n1, hP[1], hQ[1], dt, 0.28, _w); for (let i = 0; i < 2; i++) elbow(A.po[i], hO[i], 26, dt, m.jump || busy || same); if (m.jump) A.h[0].k = A.h[1].k = 0;
    if (!same && !busy) for (let i = 0; i < 2; i++) reach(p.T, i, hP[i], hQ[i], hO[i], sex, CG, 1.0);
    if (prop) { const o = (m.prop = PR); o.k = prop; o.hand = A.pH || 0; o.off = 0; o.id = ''; } m.off = 0; if (PM.props) PM.props(p, m, null, 0, 0);
  }
  const T_ = (p) => p.T;

  /* 다른 켜가 가슴이나 총을 더 움직인 뒤 두 손을 총에 다시 붙인다(맞은 충격 등): m.gun을 고치고 부른다 */
  function regrip(p, m) { const T = p.T, A = m.w, K = A.id ? kit(A.id) : null; if (!K || !m.gun.on) return; for (let i = 0; i < 2; i++) { const n = i ? 'f' : 'r', c = A.h[i]; if (c.m !== 'g' || c.k > 0 || !K.T[n]) continue; spot(T, m, K, n, hP[i], hQ[i]); if (hP[i].distanceTo(c.lp) > 0.15) continue; reach(T, i, hP[i], hQ[i], _e.copy(T.E[i]).sub(T.S[i]).normalize(), p.sex, CG, 0.9); } }

  PM.arms = arms; PM.kitOf = kit; PM.regrip = regrip; PM.GUNS = TAB; PM.toss = function (p) { if (p && p.m && p.m.w && p.m.w.on && !(p.m.w.thr < 0.62)) p.m.w.thr = 0.5; };
})();
