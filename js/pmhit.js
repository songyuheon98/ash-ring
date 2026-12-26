/* 잿빛 고리 · pmhit — 맞는 몸을 새 뼈대에 맞춘다(hitvol.js 다음에 읽어 G.hitParts만 바꾼다. 광선과 캡슐, 뚫고 가는 셈, 움직이는 표적은 hitvol.js 그대로다).
   캡슐은 바탕 자세의 몸속 두 점과 반지름이고 뼈를 따라 옮긴다. 살갗과 같은 뼈 그림을 읽으므로 보이는 몸과 맞는 몸이 늘 같다(먼 모습도 같은 뼈대다).
   내 몸은 화면에 없으므로 보이지 않는 뼈대 하나를 같은 움직임(G.PM.drive)으로 굴린다 */
(function () {
  'use strict';
  const G = window.G, RIG = G.RIG, B = RIG.B, PM = G.PM, P = G.player, clamp = G.clamp, old = G.hitParts;
  /* [부위, 뼈, 처음 xyz, 끝 xyz, 반지름]: 뿌리 틀 바탕 자세의 자리. 차례는 hitvol.js와 같다(몸 여섯, 오른쪽 여섯, 왼쪽 여섯) */
  /* 수는 옷 입은 겉모습의 윤곽에 맞춘 것이다(일곱 자세를 아홉 쪽에서 1.2 cm 칸으로 견주었다). 높이는 모두 엉덩이 관절에서 잰다. head·neck [처음 y z, 끝 y z, 반지름], body(가슴 둘·배 둘) [반너비, y, z, 반지름], limb(왼쪽) [처음 xyz, 끝 xyz, 반지름]. 옷자락·배낭·머리뼈 밖으로 나온 머리카락은 덮지 않는다 */
  const FITTED = [
    { head: [0.69, 0.016, 0.768, -0.008, 0.086], neck: [0.535, -0.022, 0.6, -0.012, 0.058],
      body: [[0.057, 0.431, -0.002, 0.12], [0.043, 0.275, 0.005, 0.131], [0.074, 0.113, -0.004, 0.125], [0.082, -0.024, -0.011, 0.139]],
      limb: [[0.161, 0.477, -0.011, 0.326, 0.266, -0.011, 0.055], [0.348, 0.242, -0.007, 0.489, 0.061, 0.026, 0.042], [0.516, 0.002, 0.046, 0.593, -0.053, 0.053, 0.037], [0.103, -0.055, 0.003, 0.089, -0.423, 0.005, 0.08], [0.092, -0.425, -0.003, 0.092, -0.83, -0.005, 0.067], [0.092, -0.913, -0.047, 0.092, -0.919, 0.174, 0.045]] },
    { head: [0.692, 0.018, 0.768, -0.006, 0.09], neck: [0.535, -0.03, 0.6, -0.016, 0.062],
      body: [[0.061, 0.437, -0.002, 0.13], [0.06, 0.272, 0.002, 0.138], [0.068, 0.131, -0.007, 0.138], [0.076, -0.018, -0.005, 0.139]],
      limb: [[0.184, 0.477, -0.011, 0.349, 0.266, -0.011, 0.059], [0.368, 0.242, -0.01, 0.509, 0.061, 0.023, 0.049], [0.536, -0.004, 0.046, 0.613, -0.068, 0.058, 0.038], [0.102, -0.049, 0, 0.088, -0.426, 0.002, 0.081], [0.088, -0.437, -0.006, 0.088, -0.83, -0.008, 0.069], [0.088, -0.913, -0.044, 0.088, -0.919, 0.17, 0.047]] }
  ];
  /* 방탄모와 조끼는 보이는 만큼 두껍다(1~3단계): 머리와 몸통 네 캡슐을 통째로 바꾼다 */
  const HELM = [[[0.708, 0.014, 0.765, -0.016, 0.102], [0.71, 0.008, 0.763, -0.018, 0.112], [0.715, 0.008, 0.755, -0.016, 0.12]], [[0.71, 0.014, 0.769, -0.014, 0.105], [0.708, 0.008, 0.765, -0.014, 0.115], [0.708, 0.008, 0.758, -0.01, 0.124]]],
    VEST = [[[[0.054, 0.425, -0.008, 0.129], [0.022, 0.263, 0.011, 0.161], [0.08, 0.095, -0.004, 0.125], [0.076, -0.036, -0.008, 0.145]], [[0.081, 0.434, -0.014, 0.12], [0.046, 0.287, 0.005, 0.161], [0.092, 0.143, -0.007, 0.137], [0.079, -0.03, -0.011, 0.142]], [[0.078, 0.401, -0.002, 0.156], [0.046, 0.191, -0.049, 0.149], [0.113, 0.152, 0.014, 0.144], [0.076, -0.033, -0.002, 0.148]]], [[[0.067, 0.425, -0.014, 0.133], [0.042, 0.266, 0.008, 0.165], [0.071, 0.104, -0.007, 0.138], [0.076, -0.039, -0.002, 0.14]], [[0.073, 0.437, -0.026, 0.132], [0.039, 0.305, 0.008, 0.18], [0.092, 0.155, -0.013, 0.147], [0.076, -0.03, -0.005, 0.14]], [[0.079, 0.437, -0.026, 0.133], [0.069, 0.254, -0.028, 0.162], [0.098, 0.158, -0.004, 0.162], [0.07, -0.036, -0.002, 0.145]]]];
  const headRow = (part, bone, q, h) => [part, bone, 0, h + q[0], q[1], 0, h + q[2], q[3], q[4]], bodyRow = (i, q, h) => [i < 2 ? 'chest' : 'belly', i < 2 ? B.che : i === 2 ? B.spi : B.pel, -q[0], h + q[1], q[2], q[0], h + q[1], q[2], q[3]];
  const TAB = RIG.BUILD.map((J, sex) => {
    const h = J.HIP, F = FITTED[sex], T = [headRow('head', B.hed, F.head, h), headRow('neck', B.nek, F.neck, h)].concat(F.body.map((q, i) => bodyRow(i, q, h))), PT = ['arm', 'arm', 'hand', 'thigh', 'shin', 'foot'], BN = [B.uaT, B.fa, B.hd, B.thT, B.sh, B.ft];
    for (let i = 0; i < 2; i++) F.limb.forEach((q, k) => { const s = i ? 1 : -1; T.push([PT[k], BN[k][i], s * q[0], h + q[1], q[2], s * q[3], h + q[4], q[5], q[6]]); });
    return T;
  });
  const GH = RIG.BUILD.map((J, sex) => HELM[sex].map((q) => headRow('head', B.hed, q, J.HIP))), GV = RIG.BUILD.map((J, sex) => VEST[sex].map((l) => l.map((q, i) => bodyRow(i, q, J.HIP))));
  G.HITCAPS2 = TAB; const N = TAB[0].length, FAT = [1, 0.93, 1.06, 1.03, 1.15, 1.05, 1.12, 0.99];      // 체형마다의 굵기(LOOKS.body 차례)
  const mk = () => { const L = []; for (let i = 0; i < N; i++) L.push({ ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, r: 0, part: TAB[0][i][0], side: i > 5 ? ((i - 6) / 6) | 0 : -1 }); L.fx = L.fy = 0; L.fz = 1; L.hx = L.hy = L.hz = 0; L.src = ''; return L; };
  const RM = new Float64Array(12);                            // 뿌리 → 세계(회전에 배율까지 곱한 9, 자리 3)
  function rootOf(pos, q, s) {
    const x = q.x, y = q.y, z = q.z, w = q.w, x2 = x + x, y2 = y + y, z2 = z + z;
    RM[0] = (1 - y * y2 - z * z2) * s; RM[1] = (x * y2 - w * z2) * s; RM[2] = (x * z2 + w * y2) * s; RM[3] = (x * y2 + w * z2) * s; RM[4] = (1 - x * x2 - z * z2) * s; RM[5] = (y * z2 - w * x2) * s; RM[6] = (x * z2 - w * y2) * s; RM[7] = (y * z2 + w * x2) * s; RM[8] = (1 - x * x2 - y * y2) * s; RM[9] = pos.x; RM[10] = pos.y; RM[11] = pos.z;
  }
  function read(L, rig, sex, fat, sc, vest, helm) {
    const m = rig.boneMatrices, T = TAB[sex], VT = vest > 0 ? GV[sex][Math.min(3, vest) - 1] : null, HT = helm > 0 ? GH[sex][Math.min(3, helm) - 1] : null;
    for (let i = 0; i < N; i++) {
      const t = i === 0 && HT ? HT : VT && i > 1 && i < 6 ? VT[i - 2] : T[i], c = L[i], o = t[1] * 16;
      for (let e = 0; e < 2; e++) {
        const x = t[2 + e * 3], y = t[3 + e * 3], z = t[4 + e * 3], X = m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12], Y = m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13], Z = m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14];
        const wx = RM[0] * X + RM[1] * Y + RM[2] * Z + RM[9], wy = RM[3] * X + RM[4] * Y + RM[5] * Z + RM[10], wz = RM[6] * X + RM[7] * Y + RM[8] * Z + RM[11];
        if (e) { c.bx = wx; c.by = wy; c.bz = wz; } else { c.ax = wx; c.ay = wy; c.az = wz; }
      }
      c.r = t[8] * sc * (i > 0 && i !== 8 && i !== 14 ? fat : 1);
    }
    const o = B.hed * 16, x = m[o + 8], y = m[o + 9], z = m[o + 10], h = L[0]; L.fx = (RM[0] * x + RM[1] * y + RM[2] * z) / sc; L.fy = (RM[3] * x + RM[4] * y + RM[5] * z) / sc; L.fz = (RM[6] * x + RM[7] * y + RM[8] * z) / sc; L.hx = (h.ax + h.bx) / 2; L.hy = (h.ay + h.by) / 2; L.hz = (h.az + h.bz) / 2;      // 얼굴이 보는 쪽과 머리 한가운데
    L.src = 'rig'; return L;
  }

  /* ── 나 ── 탄이 곁을 지날 때만 움직이고, 오래 쉬었으면 바로 그 자세로 선다 */
  let gh = null, ghT = -9, sig = '';
  const GS = { speed: 0, crouch: false, prone: false, slide: false, swim: false, air: false, glide: false, down: false, revK: 0, aim: true, pitch: 0, lean: 0, ride: null, drive: false, vault: null, climb: undefined, reloadT: 0, reloadMax: 1, healT: 0, healKind: null, weapon: 'rifle' };
  function me(L) {
    const now = G.now || 0, gap = now - ghT, v = P.vehicle || null;
    if (!gh || sig !== G.profile.look.join()) { sig = G.profile.look.join(); const K = G.lookOf(G.profile.look), sex = G.sexOf(K); gh = { root: new THREE.Object3D(), rig: new RIG.Rig(sex), T: new RIG.Joints(), sex: sex, look: K, ghost: true, seed: 1.3, face: null }; gh.root.rotation.order = 'YXZ'; gh.root.scale.setScalar((G.cfg.EYE || 1.62) / 1.69); ghT = -9; }
    const r = gh.root;
    if (gap !== 0) {
      GS.speed = v ? 0 : P.speed || 0; GS.down = !!P.down; GS.crouch = !!(P.crouch || P.down || (G.inVR && P.hy - P.y < 1.25)); GS.prone = !!P.prone; GS.slide = !!(P.slideT > 0); GS.swim = !!P.swim; GS.air = !!(P.air || P.deploy); GS.glide = !!(P.glide || P.deploy); GS.lean = P.lean || 0; GS.revK = P.revK || 0;
      GS.ride = v; GS.drive = !!v && v.driver === P; GS.reloadT = P.reloadT; GS.reloadMax = P.reloadMax || 1; GS.healT = P.healT; GS.healKind = P.healKind || null; GS.weapon = P.weapons[P.cur]; GS.aim = !P.down; GS.climb = G.mantle && G.mantle.on ? 0.5 : undefined; GS.pitch = clamp(G.inVR ? 0 : G.camera.rotation.x, -1.3, 1.3);
      const own = P.bx !== undefined && Math.abs(P.bx - P.hx) + Math.abs(P.bz - P.hz) < 1; r.position.set(own ? P.bx : P.hx, P.y, own ? P.bz : P.hz); r.rotation.set(0, Math.atan2(P.fx, P.fz), 0); if (v && G.vehPose) G.vehPose(r, v, P.vehSeat || 0);
      const fp = G.footprint; G.footprint = null;
      try { const cold = !(gap > 0 && gap < 0.3); if (cold) { gh.m = null; for (let k = 0; k < 6; k++) PM.drive(gh, GS, 0.1); } else PM.drive(gh, GS, gap); } finally { G.footprint = fp; }
      ghT = now;
    }
    rootOf(r.position, r.quaternion, r.scale.x); read(L, gh.rig, gh.sex, FAT[gh.look.body | 0] || 1, r.scale.x, P.vestLv, P.helmLv); L.src = 'me';
    /* 눈은 실제 카메라에 있다(기울이기·앉는 도중·VR에서 몸을 숙인 것): 머리 캡슐을 진짜 머리 자리로 옮기고 목을 잇는다. 카메라는 눈이고 머리 한가운데는 그 뒤 9 cm다 */
    if (!v && P.hy !== undefined && !P.down) {
      const h = L[0], dy = P.hy + 0.01 - (h.ay + h.by) / 2; let dx = P.hx - P.fx * 0.09 - (h.ax + h.bx) / 2, dz = P.hz - P.fz * 0.09 - (h.az + h.bz) / 2;
      if (!G.inVR) { const f = (dx * P.fx + dz * P.fz) / (P.fx * P.fx + P.fz * P.fz || 1); dx -= P.fx * f; dz -= P.fz * f; }
      if (Math.hypot(dx, dy, dz) < 0.5) for (let i = 0; i < 2; i++) { const c = L[i], k = i ? 0.6 : 1; c.ax += dx * k; c.bx += dx * k; c.ay += dy * k; c.by += dy * k; c.az += dz * k; c.bz += dz * k; }
      L.hx = (h.ax + h.bx) / 2; L.hy = (h.ay + h.by) / 2; L.hz = (h.az + h.bz) / 2;
    }
    return L;
  }
  G.hitGhost = () => gh;

  G.hitParts = function (t) {
    if (t.isTarget) return old(t);
    const L = t.hv2 || (t.hv2 = mk()); t.hv = L; if (t.isPlayer) return me(L);
    const av = t.av, g = av && av.root; if (!g) return L;
    rootOf(g.position, g.quaternion, g.scale.x || 1); if (!g.visible || Math.abs(g.position.x - t.x) + Math.abs(g.position.z - t.z) > 3) { RM[9] = t.x; RM[10] = t.y; RM[11] = t.z; }      // 그려지지 않는 사람(안개 너머): 셈으로 있는 자리
    return read(L, av.rig, av.sex, FAT[av.look.body | 0] || 1, g.scale.x || 1, av.vLv, av.hLv);
  };
  G.hitParts.read = read; G.hitParts.root = rootOf; G.hitParts.mk = mk;
})();
