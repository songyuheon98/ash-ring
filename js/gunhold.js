/* 잿빛 고리 · gunhold — 총을 놓은 손이 하는 일: 치료, 던지기, 헤엄, 담 넘기, 그리고 손에 드는 작은 물건(산탄·여섯 발 묶음·붕대·물약). 자리는 모두 화면 틀에서 적는다 */
(function () {
  'use strict';
  const G = window.G, V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), sin = Math.sin, PI = Math.PI, P = G.player;
  const H = (G.gunHold = { rp: V(), rq: new THREE.Quaternion(), lp: V(), lq: new THREE.Quaternion() }), rp = H.rp, rq = H.rq, lp = H.lp, lq = H.lq;      // gun.js와 함께 쓰는 두 손의 자리
  const p2 = V(), q2 = new THREE.Quaternion(), prim = V(), sd = V(), hm = new THREE.Matrix4(), im = new THREE.Matrix4(), ONE = V(1, 1, 1);
  let AR = null, propR = null, propL = null, strap = null, thr = 0, thrK = 'nade', relT = 9, aimS = null, softK = 0, softT = false, wick = 0;
  const camF = (p, Z, N) => G.arms.frame(p, Z, N, 0, false);

  /* 손에 드는 작은 물건 */
  const PG = {}, mk = (f) => { const b = G.gunBuilder(G.isQuest ? 1 : 2); f(b); return b.done(); };
  const PROP = {
    shell: () => mk((b) => { b.mat('red', 0xb03226); b.T([[-0.034, 0.003], [-0.0335, 0.0068], [-0.031, 0.0094], [0.012, 0.0097]], { n: 20, b: 0.0008, pat: 'rib', cell: 0.0022 }); b.mat('bs'); b.T([[0.012, 0.0099], [0.0265, 0.0099], [0.0265, 0.0112], [0.0285, 0.0112], [0.0288, 0.0]], { n: 20, b: 0.0006 }); b.mat('cu'); b.pin(0, 0, 0.0288, 'z', 0.0032, 0.0008); }),
    loader: () => mk((b) => { b.mat('pk'); b.T([[0.012, 0.0], [0.012, 0.0165], [0.024, 0.0172], [0.026, 0.0155], [0.026, 0.0]], { n: 24 }); b.mat('al'); b.T([[0.026, 0.0075], [0.041, 0.0085], [0.042, 0.0]], { n: 18, pat: 'knurl', cell: 0.0024 }); for (let i = 0; i < 6; i++) { const a = i * 1.0472; b.at(sin(a) * 0.0112, Math.cos(a) * 0.0112, 0, 0, 0, 0, () => { b.mat('bs'); b.T([[-0.011, 0.0048], [0.0125, 0.0049], [0.0125, 0.0058], [0.014, 0.0058]], { n: 12, b: 0.0004 }); b.mat('cu'); b.T([[-0.0195, 0.0], [-0.0192, 0.002], [-0.0168, 0.0038], [-0.011, 0.0046]], { n: 12, b: 0.0004 }); }); } }),
    nade: () => G.assemble([['sph', 0x4d5a3a, 0, 0, 0, 0.031, 0.037, 0.031], ['cyl', 0x26282c, 0, 0.037, 0, 0.013, 0.022, 0.013], ['box', 0x8f9a9c, 0.016, 0.022, 0, 0.006, 0.052, 0.012], ['cyl', 0xf2542d, 0, 0, 0, 0.0322, 0.009, 0.0322]]),
    smoke: () => can(0x7d8a90, 0xdfe6e3), flash: () => can(0x9a9c96, 0xffe066), fire: () => G.assemble([['cyl', 0x5a3a22, 0, -0.012, 0, 0.03, 0.085, 0.03], ['cyl', 0x5a3a22, 0, 0.045, 0, 0.013, 0.04, 0.013], ['cyl', 0xe6dcc2, 0, 0.068, 0, 0.015, 0.018, 0.015], ['cyl', 0xe2b53c, 0, -0.012, 0, 0.0306, 0.03, 0.0306]]),
    roll: () => A2([G.gunatt.lathe([[-0.026, 0.008, 0x8a8270], [-0.026, 0.026, 0xe6dfcd], [0.026, 0.026, 0xe6dfcd], [0.026, 0.008, 0x8a8270], [-0.026, 0.008, 0x6a6354]], 18, 0, 0)]),
    jab: () => G.assemble([['cyl', 0xdfe6e3, 0, 0, 0, 0.0115, 0.085, 0.0115], ['cyl', 0x3d86c6, 0, 0.049, 0, 0.0125, 0.016, 0.0125], ['cyl', 0xe2b53c, 0, -0.046, 0, 0.0095, 0.012, 0.0095], ['box', 0x2c3136, 0, 0.004, 0.0112, 0.012, 0.04, 0.002]]),
    kit: () => G.assemble([['bz', 0xd8d5cb, 0, 0, 0, 0.15, 0.036, 0.105], ['box', 0x8d8a80, 0, 0.0185, 0, 0.136, 0.003, 0.091], ['bz', 0xd8d5cb, 0, 0.055, -0.056, 0.15, 0.086, 0.016, -0.25], ['box', 0x2d6aa8, 0, 0.056, -0.0468, 0.016, 0.05, 0.002, -0.25], ['box', 0x2d6aa8, 0, 0.056, -0.0466, 0.05, 0.016, 0.002, -0.25],
      ['cyl', 0xe6dfcd, 0.038, 0.027, 0.012, 0.018, 0.03, 0.018, 0, 0, 1.5708], ['cyl', 0x3d86c6, -0.03, 0.025, 0.0, 0.009, 0.06, 0.009, 1.5708], ['cyl', 0xe2b53c, -0.052, 0.025, 0.0, 0.008, 0.05, 0.008, 1.5708], ['box', 0x5a6068, 0, 0, 0.054, 0.03, 0.012, 0.006]]),
    bottle: () => A2([G.gunatt.lathe([[-0.075, 0.002, 0x9aa6ac], [-0.075, 0.024, 0x2d6aa8], [-0.07, 0.0275, 0x2d6aa8], [-0.03, 0.0275, 0xdfe6e3], [0.02, 0.0275, 0xdfe6e3], [0.03, 0.027, 0x2d6aa8], [0.05, 0.016, 0x2d6aa8], [0.06, 0.012, 0xe2b53c], [0.078, 0.012, 0xe2b53c], [0.078, 0.002, 0xe2b53c]], 20, 0, 0)])
  };
  const can = (c, s) => G.assemble([['cyl', c, 0, 0, 0, 0.026, 0.105, 0.026], ['cyl', s, 0, 0.012, 0, 0.0265, 0.016, 0.0265], ['cyl', 0x26282c, 0, 0.058, 0, 0.018, 0.016, 0.018], ['box', 0x8f9a9c, 0.019, 0.034, 0, 0.005, 0.066, 0.012]]);
  const A2 = (l) => G.arms.join(l);
  function setProp(m, name) { if (m.userData.n !== name) { m.userData.n = name; m.geometry = PG[name] || (PG[name] = PROP[name]()); } }
  const E3 = new THREE.Euler();
  function hold(m, p, qt, x, y, z, rx, ry, rz) { hm.compose(p, qt, ONE); im.makeRotationFromEuler(E3.set(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z); m.matrix.multiplyMatrices(hm, im); m.visible = true; }

  /* 치료와 던지기의 손: 화면 틀에서 적은 자리 [x, y, z], 손가락 쪽 Z, 손등 쪽 N */
  let CF = null, wrapK = '';
  function camFrames() {
    CF = {
      armL: camF([0.02, -0.135, -0.45], [0.9, 0.24, -0.36], [-0.2, 0.86, 0.45]), kitL: camF([-0.115, -0.2, -0.38], [0.62, 0.12, -0.78], [-0.05, -0.98, 0.12]), kitR: camF([0.085, -0.12, -0.38], [-0.62, -0.42, -0.66], [0.2, 0.75, -0.6]), rollR: camF([0, 0, 0], [-0.72, 0.1, -0.62], [0.3, 0.86, -0.2]),
      jabR: camF([0.1, -0.15, -0.34], [-0.78, -0.12, -0.5], [0.3, 0.78, 0.4]), jabL: camF([-0.11, -0.22, -0.34], [0.72, 0.25, -0.62], [-0.15, 0.95, 0.25]),
      botR: camF([0.135, -0.19, -0.4], [-0.35, 0.3, -0.88], [0.92, 0.1, 0.36]), capL: camF([-0.035, -0.12, -0.37], [0.8, 0.05, -0.6], [-0.15, 0.95, 0.1]), mouR: camF([0.115, -0.125, -0.215], [-0.85, 0.2, -0.3], [-0.015, 0.74, 0.54]),
      gdL: camF([-0.2, -0.285, -0.4], [0.42, 0.42, -0.8], [-0.75, 0.62, -0.05]), offL: camF([-0.2, -0.45, -0.25], [0.3, 0.6, -0.75], [-0.9, 0.2, -0.2]), offR: camF([0.24, -0.46, -0.25], [-0.2, 0.6, -0.75], [0.9, 0.2, -0.2]),
      cokR: camF([0.235, -0.085, -0.3], [-0.12, 0.93, 0.05], [0.25, -0.1, 0.95]), pinL: camF([0.05, -0.11, -0.4], [0.78, 0.4, 0.05], [-0.4, 0.75, 0.5]), sofR: camF([0.2, -0.27, -0.33], [-0.1, 0.1, -0.98], [0.5, -0.82, -0.05]), sorR: camF([0.12, -0.13, -0.55], [-0.12, 0.55, -0.82], [0.3, -0.8, -0.5]), relR: camF([0.13, -0.095, -0.5], [-0.12, 0.35, -0.92], [0.2, 0.93, 0.3]), folR: camF([-0.06, -0.24, -0.48], [-0.4, -0.55, -0.72], [0.5, 0.6, -0.6])
    };
  }
  const mix = (a, b, k, p, qt) => { p.copy(a.p).lerp(b.p, k); qt.copy(a.q).slerp(b.q, k); };
  const st = (t, a, b) => G.smooth(G.clamp((t - a) / (b - a), 0, 1));
  function healing(kind, t) {
    const bobY = sin(G.now * 1.8) * 0.003;
    if (kind === 'bandage') {                                  // 왼팔을 앞에 두고 붕대를 감는다
      mix(CF.offL, CF.armL, st(t, 0, 0.14) * (1 - st(t, 0.9, 1)), lp, lq); lp.y += bobY; AR.L.pose('fist', null, 0.15);
      const a = t * 6.2832 * 3.4, z = 0.05 + 0.13 * G.clamp((t - 0.14) / 0.74, 0, 1), F = AR.L.fore;
      prim.set(0, 1, 0).applyQuaternion(F.quaternion); p2.set(0, 0, 1).applyQuaternion(F.quaternion); sd.set(p2.z, 0, -p2.x).normalize(); if (sd.z < 0) sd.negate(); prim.crossVectors(p2, sd); if (prim.y < 0) prim.negate();
      rp.copy(F.position).addScaledVector(p2, z).addScaledVector(prim, 0.052 * Math.cos(a) + 0.004).addScaledVector(sd, 0.06 * sin(a) + 0.03); rq.copy(CF.rollR.q);      // 손끝이 팔 둘레를 돈다
      rp.addScaledVector(prim.set(0, 0, 1).applyQuaternion(rq), -0.118).addScaledVector(prim.set(0, 1, 0).applyQuaternion(rq), 0.05);
      const off = 1 - st(t, 0.02, 0.16) * (1 - st(t, 0.88, 0.97)); rp.lerp(CF.offR.p, off); rq.slerp(CF.offR.q, off); AR.R.pose('pinch', null, 0.12);
      setProp(propR, 'roll'); hold(propR, rp, rq, 0.002, -0.052, 0.118, 0, 1.0, 0);
      const O = G.lookOf(G.profile.look), key = O.outfit + '/' + O.jacket;
      if (wrapK !== key) { wrapK = key; strap.geometry = AR.wrapGeo(); }
      strap.visible = t > 0.14; strap.userData.w = G.clamp((t - 0.14) / 0.74, 0.02, 1);
    } else if (kind === 'med') {                               // 구급상자를 펼쳐 들고 주사와 붕대를 꺼내 쓴다
      const c = t < 0.5 ? t / 0.5 : (t - 0.5) / 0.5, out = st(t, 0, 0.1) * (1 - st(t, 0.93, 1));
      mix(CF.offL, CF.kitL, out, lp, lq); lp.y += bobY; AR.L.pose('open', null, 0.15);
      const g = st(c, 0.08, 0.3) * (1 - st(c, 0.4, 0.6)); mix(CF.jabR, CF.kitR, g, rp, rq); rp.lerp(CF.offR.p, 1 - out); rq.slerp(CF.offR.q, 1 - out); rp.y += bobY;
      if (c > 0.6) { const j = st(c, 0.62, 0.76) * (1 - st(c, 0.86, 0.96)); rp.y -= 0.075 * j; rp.x -= 0.06 * j; rp.z += 0.03 * j; }      // 왼 손목에 대고 누른다
      AR.R.pose(c > 0.32 ? 'pinch' : 'open', null, 0.1);
      setProp(propL, 'kit'); prim.set(0.004, -0.044, 0.082).applyQuaternion(lq).add(lp); propL.matrix.compose(prim, q2.setFromEuler(E3.set(0.42, 0.22, 0.05)), p2.set(0.9, 0.9, 0.9)); propL.visible = true;
      if (c > 0.36 && c < 0.94) { setProp(propR, t < 0.5 ? 'jab' : 'roll'); hold(propR, rp, rq, 0.0, -0.05, 0.12, t < 0.5 ? 2.5 : 0, t < 0.5 ? 0 : 1.0, t < 0.5 ? 0.3 : 0); }
    } else {                                                   // 물약: 뚜껑을 돌려 따고 마신다
      const up = st(t, 0.34, 0.5) * (1 - st(t, 0.86, 0.96)), out = st(t, 0, 0.12) * (1 - st(t, 0.93, 1));
      mix(CF.botR, CF.mouR, up, rp, rq); rp.lerp(CF.offR.p, 1 - out); rq.slerp(CF.offR.q, 1 - out); if (up > 0.95) rp.y += 0.004 * sin(G.now * 17); AR.R.pose('cup', null, 0.12);
      const cp = st(t, 0.08, 0.18) * (1 - st(t, 0.28, 0.38)); mix(CF.offL, CF.capL, cp, lp, lq); if (t > 0.16 && t < 0.3) lq.multiply(q2.setFromAxisAngle(prim.set(0, 1, 0), 0.5 * sin((t - 0.16) * 70))); AR.L.pose('pinch', null, 0.12);
      setProp(propR, 'bottle'); hold(propR, rp, rq, 0.02, -0.044, 0.082, 0, 1.5708, 0); 
    }
  }
  /* 던지기: 겨누는 동안 왼손이 핀을 뽑고 오른팔이 뒤로 젖혀진다. 놓으면 앞으로 뿌린다 */
  function throwing(dt) {
    const kind = thrK, soft = aimS && aimS.on ? aimS.soft : softT; softK += ((soft ? 1 : 0) - softK) * (1 - Math.exp(-13 * dt));      // 살짝 던지기: 허리께에서 아래로 던진다
    if (relT < 0.5) {
      relT += dt; const a = st(relT, 0, 0.1), b = st(relT, 0.12, 0.42);
      mix(CF.cokR, CF.relR, a, rp, rq); rp.lerp(CF.folR.p, b); rq.slerp(CF.folR.q, b);
      if (softK > 0.02) { mix(CF.sofR, CF.sorR, a, p2, q2); p2.lerp(CF.offR.p, b * 0.7); rp.lerp(p2, softK); rq.slerp(q2, softK); } AR.R.pose('open', null, 0.07); lp.copy(CF.offL.p); lq.copy(CF.offL.q); return;
    }
    thr = Math.min(1, thr + dt / 0.34);
    mix(CF.offR, CF.cokR, st(thr, 0, 0.55), rp, rq); if (softK > 0.02) { rp.lerp(CF.sofR.p, softK); rq.slerp(CF.sofR.q, softK); }
    if (aimS && aimS.cook) rp.x += sin(G.now * 47) * 0.0018;      // 핀을 뽑은 뒤에는 손이 떨린다
    rp.y += sin(G.now * 2.1) * 0.003; rp.x += sin(G.now * 1.3) * 0.002; AR.R.pose('cup', null, 0.1);
    const pn = st(thr, 0.05, 0.45), pu = st(thr, 0.6, 1); mix(CF.offL, CF.pinL, pn, lp, lq); lp.x += 0.1 * sin(Math.min(1, thr * 1.6) * PI) * 0.4; lp.lerp(CF.offL.p, pu); AR.L.pose('pinch', null, 0.1);
    setProp(propR, PROP[kind] ? kind : 'nade'); hold(propR, rp, rq, 0.012, -0.046, 0.088, 1.35, 0, 0.25);
    if (kind === 'fire' && G.flameAt && thr > 0.6 && (wick -= dt) < 0) { wick = 0.03; G.armPoint(prim.set(0, 0.108, 0).applyMatrix4(propR.matrix)); const f = G.flameAt(prim.x, prim.y, prim.z, 0.06 + Math.random() * 0.03, 0.12); if (f) { f.vy = 0.25; f.vx = P.vx || 0; f.vz = P.vz || 0; } }
  }

  /* ───── 헤엄 ───── 앞으로 뻗어 물을 가르고, 옆으로 끌고, 가슴으로 모은다. 달리듯 헤엄치면 두 팔이 번갈아 물을 젓는다. 가만히 있으면 손바닥으로 물을 누른다 */
  let SW = null, sph = 0, crawl = 0, mvK = 0;
  function swimFrames() {
    const R = (p, Z, N) => [camF(p, Z, N), camF([-p[0], p[1], p[2]], [-Z[0], Z[1], Z[2]], [-N[0], N[1], N[2]])];
    SW = {
      brs: [[0, R([0.05, -0.17, -0.5], [-0.1, 0.08, -1], [0.55, 0.8, 0.1])], [0.2, R([0.09, -0.16, -0.58], [0.05, 0.02, -1], [0.85, 0.5, 0.05])], [0.46, R([0.36, -0.2, -0.4], [0.75, -0.15, -0.65], [0.35, 0.65, -0.65])], [0.66, R([0.3, -0.3, -0.24], [-0.1, -0.35, -0.93], [0.5, 0.75, -0.4])], [0.82, R([0.08, -0.27, -0.27], [-0.35, 0.2, -0.9], [0.75, 0.62, -0.1])], [1, null]],
      crl: [[0, R([0.1, -0.1, -0.62], [-0.04, -0.12, -1], [0.1, 1, -0.1])], [0.2, R([0.1, -0.2, -0.54], [-0.1, -0.7, -0.7], [0.05, 0.7, -0.75])], [0.45, R([0.16, -0.42, -0.26], [-0.1, -0.9, -0.2], [0.1, 0.2, -1])], [0.7, R([0.34, -0.3, -0.12], [0.1, 0.2, -0.95], [0.6, 0.8, 0.1])], [0.86, R([0.26, -0.02, -0.36], [-0.3, 0.05, -0.95], [0.2, 0.95, 0.2])], [1, null]],
      idl: [camF([0.24, -0.27, -0.4], [-0.35, -0.12, -0.92], [0.12, 0.98, -0.12]), camF([-0.24, -0.27, -0.4], [0.35, -0.12, -0.92], [-0.12, 0.98, -0.12])]
    };
  }
  const cyc = (T, t, s, p, q) => { t -= Math.floor(t); let i = 0; while (t > T[i + 1][0]) i++; const a = T[i][1][s], b = (T[i + 1][1] || T[0][1])[s], k = G.smooth((t - T[i][0]) / (T[i + 1][0] - T[i][0])); p.copy(a.p).lerp(b.p, k); q.copy(a.q).slerp(b.q, k); };
  function swim(dt) {
    if (!SW) swimFrames();
    const v = P.speed || 0, fast = v > 2.2, u = Math.min(1, v / 1.4);
    crawl += ((fast ? 1 : 0) - crawl) * (1 - Math.exp(-5 * dt)); mvK += (u - mvK) * (1 - Math.exp(-5 * dt)); sph += dt * (fast ? 0.95 : 0.4 + 0.3 * u); if (sph > 100) sph -= 100;
    const s1 = sin(G.now * 1.9), s2 = Math.cos(G.now * 1.9);
    for (let s = 0; s < 2; s++) {
      const p = s ? lp : rp, q = s ? lq : rq;
      cyc(SW.brs, sph, s, p, q);
      if (crawl > 0.01) { cyc(SW.crl, sph + s * 0.5, s, p2, q2); p.lerp(p2, crawl); q.slerp(q2, crawl); }
      if (mvK < 0.99) { const F = SW.idl[s], e = 1 - mvK; prim.copy(F.p); prim.x += (s ? -1 : 1) * 0.045 * s1; prim.z += 0.03 * s2; prim.y += 0.012 * s2; p.lerp(prim, e); q.slerp(F.q, e); }
      p.y += 0.055 - 0.4 * (1 - H.in);
    }
    H.in = Math.min(1, H.in + dt / 0.35); AR.R.pose('blade', null, 0.2); AR.L.pose('blade', null, 0.2);
  }
  /* ───── 담 넘기 ───── 두 손이 턱 위를 짚고, 몸이 오르는 동안 그 자리에 붙어 있다가 밀어 내며 뒤로 빠진다. 한 번에 뛰어넘을 때는 한 손만 짚고 다른 손은 옆에서 중심을 잡는다 */
  const wp = V(), fw = V(), im4 = new THREE.Matrix4();
  function climb() {
    const M = G.mantle, k = G.clamp(M.t / (M.T || 1), 0, 1), cam = G.camera;
    let dx = M.x1 - M.x0, dz = M.z1 - M.z0; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    cam.updateWorldMatrix(true, false); im4.copy(cam.matrixWorld).invert();
    for (let s = 0; s < 2; s++) {
      const p = s ? lp : rp, q = s ? lq : rq, sg = s ? -1 : 1, on = !M.over || (M.side > 0 ? !s : !!s), d = Math.min(0.62, l * 0.5);
      if (on) {
        wp.set(M.x0 + dx * d - dz * 0.17 * sg, M.top + 0.035, M.z0 + dz * d + dx * 0.17 * sg).applyMatrix4(im4);
        prim.set(dx - dz * -0.18 * sg, -0.05, dz + dx * -0.18 * sg).transformDirection(im4); fw.set(0, 1, 0).transformDirection(im4); const F = camF([0, 0, 0], [prim.x, prim.y, prim.z], [fw.x, fw.y, fw.z]); q.copy(F.q);
        wp.addScaledVector(prim, -0.05); if (wp.z > -0.36) wp.z = -0.36; const r = wp.length(); if (r > 0.7) wp.multiplyScalar(0.7 / r); wp.y = Math.max(wp.y, -0.02 - 0.6 * Math.abs(wp.z)); wp.x = 0.17 * sg + (wp.x - 0.17 * sg) * 0.6;      // 턱을 내려다보지 않아도 짚는 손이 화면 아래에 보이게
        const e = st(k, 0, 0.16) * (1 - st(k, 0.72, 0.95)); p.set(0.2 * sg, -0.42, -0.26).lerp(wp, e);
      } else { const F = SW ? SW.idl[s] : null; p.set(0.3 * sg, -0.3 + 0.1 * sin(PI * k), -0.36); if (F) q.copy(F.q); else q.copy((s ? CF.offL : CF.offR).q); }
      (s ? AR.L : AR.R).pose(on && k < 0.8 ? 'plant' : 'open', null, 0.12);
    }
  }

  /* ───── 기절해 기기 ───── 총 없이 두 손으로 땅을 짚고 기어간다. 짚은 손은 땅에 붙어 있고(몸이 나아간 만큼 뒤로 온다), 다 온 손을 들어 앞으로 옮긴다 */
  let dnS = 0, dnX = 0, dnZ = 0;
  function down() {
    const cam = G.camera; cam.updateWorldMatrix(true, false); const M = cam.matrixWorld, e = M.elements; im4.copy(M).invert();
    let dx = -e[8], dz = -e[10], l = Math.hypot(dx, dz); if (l < 0.2) { dx = P.fx; dz = P.fz; l = Math.hypot(dx, dz) || 1; } dx /= l; dz /= l;
    const go = (P.hx - dnX) * dx + (P.hz - dnZ) * dz, sd = Math.abs((P.hx - dnX) * -dz + (P.hz - dnZ) * dx); dnX = P.hx; dnZ = P.hz; if (Math.abs(go) + sd < 0.5) dnS += (go < 0 ? go - sd * 0.6 : go + sd * 0.6) / 0.56;
    for (let s = 0; s < 2; s++) {
      const p = s ? lp : rp, q = s ? lq : rq, sg = s ? -1 : 1, a = dnS + s * 0.5 + 0.12, u = a - Math.floor(a), on = u < 0.62, k = on ? u / 0.62 : 1 - G.smooth((u - 0.62) / 0.38), f = 0.74 - 0.35 * k - 0.14 * G.clamp(e[9] / 0.6, 0, 1) - 0.24 * G.clamp((e[9] - 0.5) / 0.4, 0, 1), w = 0.2 - 0.03 * k, up = on ? 0 : 0.085 * sin(PI * (u - 0.62) / 0.38);
      wp.set(e[12] + dx * f - dz * w * sg, 0, e[14] + dz * f + dx * w * sg); wp.y = G.clamp(G.floorAt(wp.x, wp.z, P.y + 0.4), P.y - 0.3, P.y + 0.3) + 0.045 + up + 0.004 * sin(G.now * 2.3 + s); wp.applyMatrix4(im4);
      prim.set(dx + dz * 0.2 * sg, on ? 0 : 0.25 * up / 0.085, dz - dx * 0.2 * sg).transformDirection(im4); fw.set(0, 1, 0).transformDirection(im4); const F = camF([0, 0, 0], [prim.x, prim.y, prim.z], [fw.x, fw.y, fw.z]); q.copy(F.q);
      p.copy(wp); p.y = Math.max(p.y, Math.min(-0.64 * Math.abs(p.z), p.y + 0.16));      // 앞을 볼 때도 손끝이 화면 아래에 걸린다
      (s ? AR.L : AR.R).pose(on ? 'plant' : 'open', null, 0.12);
    }
  }

  /* ───── 동료를 일으키기 ───── 총을 놓고 두 손을 동료의 가슴에 얹어 누른다 */
  const revving = () => !!(G.sq && G.sq.revT > 0 && G.sq.revTarget && !P.trig);
  function help() {
    const t = G.sq.revTarget, av = t && t.av, cam = G.camera; if (!av) return; cam.updateWorldMatrix(true, false); const e = cam.matrixWorld.elements; im4.copy(cam.matrixWorld).invert();
    const r = av.root.position; if (av.T && av.T.che) av.root.localToWorld(prim.copy(av.T.che)); else prim.set(r.x, r.y + 0.4, r.z); const cx = prim.x, cy = prim.y, cz = prim.z;
    let dx = cx - e[12], dz = cz - e[14]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const ps = 0.5 + 0.5 * sin(G.now * 5.2);
    for (let s = 0; s < 2; s++) {
      const p = s ? lp : rp, q = s ? lq : rq, sg = s ? -1 : 1;
      p.set(cx - dx * 0.2 - dz * 0.1 * sg, cy + 0.06 - 0.03 * (s ? ps : 1 - ps), cz - dz * 0.2 + dx * 0.1 * sg).applyMatrix4(im4); if (p.z > -0.3) p.z = -0.3; const d = p.length(); if (d > 0.62) p.multiplyScalar(0.62 / d); p.x = G.clamp(p.x, sg > 0 ? 0.03 : -0.24, sg > 0 ? 0.24 : -0.03); p.y = G.clamp(p.y, -0.62 * Math.abs(p.z), -0.08);
      prim.set(dx + dz * 0.35 * sg, -0.35, dz - dx * 0.35 * sg).transformDirection(im4); fw.set(dx * 0.35, 1, dz * 0.35).transformDirection(im4); const F = camF([0, 0, 0], [prim.x, prim.y, prim.z], [fw.x, fw.y, fw.z]); q.copy(F.q); (s ? AR.L : AR.R).pose('plant', null, 0.12);
    }
  }

  /* ───── 부르는 곳 ───── */
  H.in = 0;
  H.init = function (R, L, S) {
    AR = G.arms; propR = R; propL = L; strap = S; camFrames(); swimFrames();
    AR.POSES.blade = { f: [[0.1, 0.16, 0.1, 0.03], [0.1, 0.16, 0.1, 0.005], [0.12, 0.18, 0.12, -0.02], [0.16, 0.22, 0.14, -0.05]], t: [0.6, -0.3, 0.8, 0.05, 0.1, 0.1, -0.2, -0.4, 0.9] };
    AR.POSES.plant = { f: [[0.02, 0.22, 0.12, 0.1], [0.02, 0.2, 0.12, 0.02], [0.04, 0.22, 0.14, -0.06], [0.06, 0.26, 0.16, -0.16]], t: [0.85, -0.15, 0.5, 0.02, 0.08, 0.06, -0.1, -0.4, 0.9] };
    /* 던지기를 겨누고 놓는 때를 엿듣는다(PC: desk.js가 부르는 G.nadeAim) */
    const f = G.nadeAim;
    if (f) G.nadeAim = function (on) {
      const was = G.nadeAiming ? G.nadeAiming() : false;
      if (!on && was) { thrK = P.throwKind || 'nade'; }
      const r = f.apply(this, arguments), now = G.nadeAiming ? G.nadeAiming() : on;
      if (on && now) { thr = 0; relT = 9; thrK = P.throwKind || 'nade'; }
      return r;
    };
    G.on('throw', (id, soft) => { if (G.inVR) return; relT = 0; thrK = id || thrK; softT = !!soft; });      // 단추를 놓든 왼쪽 클릭이든, 정말 던졌을 때만 팔을 뿌린다
  };
  /* nade.js가 겨누는 동안과 던진 직후에 부른다: 옛 왼손 대신 여기의 두 팔이 던진다. aim = { on, soft, cook, … } */
  G.ownThrow = (aim) => { aimS = aim; };
  G.throwArm = () => !G.inVR && !!AR && AR.group.visible;      // 던지는 팔은 여기서 그리는 오른팔이다: nade.js가 오른손 자리에서 내보낸다
  H.frames = () => CF; H.st = st; H.prop = setProp; H.hold = hold; H.heal = healing; H.throwing = throwing; H.swim = swim; H.climb = climb; H.down = down; H.help = help; H.revving = revving;
  H.thrown = () => relT; H.reset = () => { relT = 9; H.in = 0; };
})();
