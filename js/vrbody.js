/* 잿빛 고리 · vrbody — VR에서 내려다보면 보이는 내 몸과, 몸에 단 물건(허리의 총집·탄창집·약주머니, 가슴의 투척물, 등에 멘 총).
   몸통은 머리가 아니라 목을 따라가고, 고개보다 늦게 돈다: 고개만 돌려 둘레를 보는 동안 주머니는 제자리에 있다.
   G.vrTorso가 그 몸통의 틀이다. 총 든 손 쪽이 +x, 눈높이에서 잰 y(내 키에 맞춰 늘고 준다), 앞이 -z. 모두 몸(rig) 기준 좌표라 걷거나 끊어 돌아도 어긋나지 않는다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, NECK = 1.47, V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0);

  /* ───── 몸통의 틀 ───── */
  const fw = V(), up = V(), a = V();
  const T = (G.vrTorso = {
    yaw: 0, eye: V(0, 1.6, 0), neck: V(0, 1.48, 0.1), s: 1, m: 1, stand: 0, fresh: true, freeze: false,
    group: new THREE.Group(),
    /* 틀 좌표 → 몸(rig) 기준 좌표 */
    at: function (x, y, z, out) {
      const c = Math.cos(T.yaw), s = Math.sin(T.yaw), X = x * T.m;
      return out.set(T.neck.x - X * c - z * s, Math.max(0.1, T.eye.y + y * T.s), T.neck.z + X * s - z * c);
    },
    /* 머리(와 두 손)를 보고 몸통이 향한 쪽을 어림한다. hx, hz: 두 손이 뻗은 쪽(모르면 0, 0) */
    update: function (dt, hx, hz) {
      const cam = G.camera, q = cam.quaternion;
      T.m = G.opt.lefty ? -1 : 1;
      T.eye.copy(cam.position);
      T.neck.set(0, -0.12, 0.1).applyQuaternion(q).add(T.eye);
      if (G.vrStand > 0.8) T.stand = G.vrStand; else T.stand = Math.min(2.1, Math.max(T.eye.y, T.stand - dt * 0.002));
      T.s = G.clamp(T.stand / 1.6, 0.72, 1.25);
      /* 고개를 깊이 숙이거나 젖히면 정수리 쪽을 섞어 본다(바로 아래를 볼 때 방향이 뒤집히지 않게) */
      fw.set(0, 0, -1).applyQuaternion(q); up.set(0, 1, 0).applyQuaternion(q);
      const x = fw.x - up.x * fw.y, z = fw.z - up.z * fw.y;
      let hy = x * x + z * z > 1e-4 ? Math.atan2(x, z) : T.yaw;
      if (T.fresh) { T.fresh = false; T.yaw = hy; T.stand = Math.max(T.eye.y, G.vrStand || 0); }
      if (hx * hx + hz * hz > 0.03) hy += G.clamp(G.angDiff(hy, Math.atan2(hx, hz)), -0.7, 0.7) * 0.35;      // 두 손이 뻗은 쪽으로 몸이 따라간다
      const d = G.angDiff(T.yaw, hy), ab = Math.abs(d);
      if (ab > 1.0) T.yaw += (d - Math.sign(d) * 1.0) * (1 - Math.exp(-14 * dt));                              // 고개는 57도까지 혼자 돈다
      if (!T.freeze) T.yaw += d * (1 - Math.exp(-(ab > 0.5 ? 3.2 : ab > 0.2 ? 1.4 : 0.6) * dt));             // 주머니에 손을 뻗는 동안은 돌지 않는다
      const g = T.group;
      g.position.set(T.neck.x, T.eye.y, T.neck.z); g.rotation.y = T.yaw + Math.PI; g.scale.set(1, T.s, 1);
    }
  });

  /* ───── 내려다보면 보이는 몸 ───── */
  let av = null, sig = ''; const BODY = { speed: 0, crouch: false, prone: false, air: false, swim: false, down: false, aim: false, pitch: 0, neckY: undefined };
  function build() {
    const L = G.lookOf(G.profile.look);
    if (av) G.dropAvatar(av);
    av = G.makeAvatar(L.jacket, L, true);
    if (av.head) av.head.visible = false;                      // 머리와 팔은 숨긴다(머리는 내 눈 자리, 팔은 두 손이 대신한다)
    if (av.arms) av.arms.visible = false;
    if (av.far) av.far.visible = false;
    G.scene.add(av.root); av.root.rotation.order = 'YXZ'; av.root.visible = false;
    sig = G.profile.look.join();
  }
  G.initBody = function () { G.onProfile(() => { if (av && sig !== G.profile.look.join()) build(); }); };

  /* ───── 몸에 단 물건 ───── 자리는 xrhands.js의 구역과 같다 */
  const K = 0x24272b, S = 0x34332d, C = 0x4a4436, M = 0x55585c;
  const BELT = () => {
    const o = [];
    for (let i = 0; i < 9; i++) { const t = -1.25 + i * 0.3125, r = 0.175; o.push(['bz', K, Math.sin(t) * r, -0.645, -Math.cos(t) * r * 0.78 + 0.02, 0.062, 0.04, 0.01, 0, -t, 0]); }      // 허리띠
    o.push(['bz', M, 0, -0.645, -0.124, 0.036, 0.034, 0.008]);
    o.push(['bz', S, 0.205, -0.7, -0.005, 0.03, 0.15, 0.085, 0.08], ['bz', K, 0.221, -0.665, -0.005, 0.006, 0.03, 0.09, 0.08], ['bz', S, 0.2, -0.62, 0.005, 0.014, 0.05, 0.05]);         // 총집
    for (const z of [-0.075, -0.012]) o.push(['bz', C, -0.196 + (z < -0.05 ? 0.022 : 0), -0.675, z, 0.04, 0.1, 0.054, 0, z < -0.05 ? 0.5 : 0.1, 0], ['bz', S, -0.196 + (z < -0.05 ? 0.022 : 0), -0.665, z, 0.044, 0.012, 0.058, 0, z < -0.05 ? 0.5 : 0.1, 0]);      // 탄창집
    o.push(['bz', 0x5b6254, 0.085, -0.665, -0.118, 0.088, 0.078, 0.046, 0, -0.45, 0], ['bz', 0x474d42, 0.086, -0.636, -0.121, 0.092, 0.026, 0.052, 0, -0.45, 0],
      ['box', 0xe9e4d6, 0.0965, -0.672, -0.1405, 0.03, 0.009, 0.004, 0, -0.45, 0], ['box', 0xe9e4d6, 0.0965, -0.672, -0.1405, 0.009, 0.03, 0.004, 0, -0.45, 0]);                          // 약주머니(흰 십자)
    return o;
  };
  let belt = null, side = null, backs = null, mags = null, sideId = '', magId = '', lastM = 0, hip = null, chest = null;
  const bk = [null, null], nadeM = {};
  /* 총 한 자루를 한 덩어리로(메고 있는 총) */
  const GEO = {};
  function gunGeo(id) {
    if (GEO[id]) return GEO[id];
    if (G.beltGun && G.beltGun(id)) return (GEO[id] = G.beltGun(id));
    const E = G.GUN_MODELS && G.GUN_MODELS[id];
    if (!E) return null;
    return (GEO[id] = G.assemble(E.parts.concat((G.GUN_DETAIL && G.GUN_DETAIL[id]) || [], (G.GUN_PUMP && G.GUN_PUMP[id]) || [])));
  }
  function gear() {
    const X = G.vrh, g = T.group, mat = X.mat;
    if (!belt) {
      const mk = (geo) => { const m = new THREE.Mesh(geo || new THREE.BufferGeometry(), mat); m.visible = !!geo; g.add(m); return m; };
      belt = mk(G.assemble(BELT())); side = mk(); mags = mk(); backs = bk; bk[0] = mk(); bk[1] = mk();
      hip = new THREE.Group(); g.add(hip); hip.add(belt, side, mags);      // 허리에 단 것은 한 묶음으로 몸의 엉덩이를 따라간다(fit)
      side.rotation.set(-Math.PI / 2 + 0.08, 0, 0);
      for (const k of X.THROWS) nadeM[k] = mk(X.propGeo(k));
    }
    if (lastM !== T.m) { lastM = T.m; belt.geometry = G.assemble(BELT().map((t) => { const o = t.slice(); o[2] *= T.m; if (o[9]) o[9] *= T.m; return o; })); }      // 왼손잡이는 허리띠의 물건도 좌우를 바꿔 단다
    const cur = P.weapons[P.cur], out = X.gunOut, m = T.m;
    let id = X.slotWeapon(3) || '';
    if (id && out && id === cur) id = '';
    const cv = G.COL ? G.COL.ver : 0;
    if (id !== sideId || side.cv !== cv) { sideId = id; side.cv = cv; const q = id && gunGeo(id); if (q) { side.geometry = q; if (G.skinDerive) side.material = G.skinDerive(mat, G.skinOf(G.player, id), id); } side.visible = !!q; }
    side.position.set(0.207 * m, -0.632, 0.02);
    for (let i = 0; i < 2; i++) {
      let w = X.slotWeapon(i + 1) || '';
      if (w && out && w === cur) w = '';
      const b = bk[i], s = (i ? -1 : 1) * m;
      if (b.userData.id !== w || b.cv !== cv) { b.userData.id = w; b.cv = cv; const q = w && gunGeo(w); if (q) { b.geometry = q; if (G.skinDerive) b.material = G.skinDerive(mat, G.skinOf(G.player, w), w); } b.visible = !!q; }
      b.position.set(0.125 * s, -0.36, 0.2 + i * 0.05); b.rotation.set(-Math.PI / 2, 0, 0.3 * s, 'ZXY');      // 개머리판이 어깨 위로 올라온다
    }
    for (let i = 0; i < X.THROWS.length; i++) {
      const k = X.THROWS[i], n = X.throwCount(k) - (X.nadeKind === k ? 1 : 0), q = nadeM[k];
      q.visible = n > 0; if (n > 0) { const x = (-0.155 + i * 0.085) * m; q.position.set(x, -0.375, -0.128 + Math.abs(i - 1.5) * 0.008); if (chest) onChest(x, q.position); }
    }
    if (av && av.posed) fit();
    /* 탄창집에 꽂힌 예비 탄창: 지금 든 총의 것. 바닥이 위로 오게 거꾸로 꽂는다 */
    const Z = X.kit, has = P.ammo > 0 && Z && Z.magGeo && !Z.wheel && X.L.busy !== 'mag' ? Z.id : '';
    if (has !== magId || lastG !== m) {
      magId = has; lastG = m; mags.visible = !!has;
      if (has) {
        mags.geometry = Z.magGeo; mags.matrixAutoUpdate = false;
        const long = Math.min(0.05, Math.abs(Z.mc.y) * 0.3);
        mags.matrix.makeRotationFromEuler(eu.set(Math.PI, 0.5 * m, 0, 'YXZ')).setPosition(-0.176 * m, -0.66 + long, -0.078); im.makeTranslation(-Z.mc.x, -Z.mc.y - long, -Z.mc.z); mags.matrix.multiply(im); mags.matrixWorldNeedsUpdate = true;
      }
    }
  }
  let lastG = 0; const eu = new THREE.Euler(), im = new THREE.Matrix4();

  /* ───── 몸의 겉에 붙이기 ───── 허리띠와 투척물은 입은 옷의 겉(PP.wearing의 부피)에 닿게, 어깨는 두 손이 이어질 자리를 알려 준다. 모두 몸을 그린 뼈에서 읽으므로 앉거나 숙여도 뜨지 않는다 */
  const s1 = V(), s2 = V(), RI = new THREE.Matrix4(), TM = new THREE.Matrix4(), HIP = 0.955;
  T.sh = [{ on: false, x: 0, y: 0, z: 0 }, { on: false, x: 0, y: 0, z: 0 }];
  /* 뿌리 틀의 점 → 몸통의 틀(x 그 사람의 오른쪽이 +, 앞이 -z) */
  const toT = (v) => { const r = av.root, k = r.scale.x; v.multiplyScalar(k); v.set(-v.x, (v.y + r.position.y - T.eyeW) / T.s, 0.03 - v.z); return v; };
  const bone = (b, v) => v.applyMatrix4(TM.fromArray(av.rig.boneMatrices, b * 16));
  function shape() {                                          // 옷이 바뀔 때 한 번: 허리와 가슴의 겉
    const W = G.PP && G.PP.wearing && av && av.look ? G.PP.wearing(av.look) : null, K = W && G.PP.kit; if (!K) return; const v = P.vestLv > 0 ? 0.03 : 0.004, y = 0.05;
    chest = { sig: sig, v: P.vestLv | 0, side: K.trunkR(W.V, y, 1, 0) + 0.012, front: K.trunkR(W.V, y, 0, 1) + 0.012, back: K.trunkR(W.V, y, 0, -1) + 0.012, fz: [0, 0.05, 0.1, 0.15, 0.2].map((x) => { let a = 0; for (let i = 0; i < 12; i++) { const r = K.trunkR(W.V, 0.33, Math.sin(a), Math.cos(a)), e = x - r * Math.sin(a); a = Math.min(1.35, a + e / Math.max(0.05, r)); } return K.trunkR(W.V, 0.33, Math.sin(a), Math.cos(a)) * Math.cos(a) + v; }) };
  }
  function onChest(x, o) {                                    // 가슴 앞 x(몸통의 틀)에서 겉의 자리
    const e = Math.min(3.99, Math.abs(x) / 0.05), i = e | 0, z = chest.fz[i] + (chest.fz[i + 1] - chest.fz[i]) * (e - i), y = o.y; s1.set(-x / av.root.scale.x, HIP + 0.33, z); toT(bone(G.RIG.B.che, s1)); o.set(s1.x, Math.abs(s1.y - y) < 0.12 ? s1.y : y, s1.z - 0.03);
  }
  function fit() {
    if (!chest || chest.sig !== sig || chest.v !== (P.vestLv | 0)) shape(); if (!chest) return; const k = av.root.scale.x;
    s1.set(0, HIP + 0.05, (chest.front - chest.back) / 2); toT(bone(G.RIG.B.pel, s1)); const sx = (chest.side * k) / 0.172, sz = ((chest.front + chest.back) * 0.5 * k) / 0.134;
    hip.position.set(s1.x, G.clamp(s1.y + 0.645, -0.12, 0.12), s1.z - 0.02 * sz); hip.scale.set(sx, 1, sz);
  }
  /* 이번 프레임의 두 손(팔꿈치·손목)을 몸의 뿌리 틀로 옮겨 몸에 알려 준다 */
  const ARMS = (BODY.arms = [{ on: false, E: V(), W: V() }, { on: false, E: V(), W: V() }]);
  function arms(X) {
    const r = av.root, p = T.group.parent; for (const a of ARMS) a.on = false; if (!X || !p) return; r.updateMatrix(); RI.copy(r.matrix).invert();
    for (const h of [X.L, X.R]) { const g = h && h.glove; if (!g || !h.shown || !g.upper.visible) continue; const e = ARMS[(h === X.R ? 1 : -1) * T.m > 0 ? 0 : 1]; e.on = true; e.E.copy(p.localToWorld(s1.copy(g.upper.position))).applyMatrix4(RI); e.W.copy(p.localToWorld(s2.copy(g.fore.position))).applyMatrix4(RI); }
  }

  G.updateBody = function (dt) {
    const s = G.state, X = G.vrh, on = G.inVR && (s === 'play' || s === 'room' || s === 'title' || s === 'lobby') && P.alive && !G.spec;
    if (X) X.late(dt);
    const body = on && !P.vehicle;
    T.group.visible = !!(on && X && !P.down && s !== 'lobby');
    if (T.group.visible) gear();
    if (!body) { if (av) av.root.visible = false; if (!G.inVR) T.fresh = true; return; }
    if (!av) build();
    const headH = Math.max(0.5, P.hy - P.y), k = G.clamp((T.stand || 1.69) / 1.69, 0.72, 1.2);   // 내 키와 앉은 정도에 맞춰 늘이고 줄인다
    const w = G.rig.rotation.y + T.yaw;
    av.root.visible = true;
    a.set(T.neck.x, T.neck.y, T.neck.z); T.group.parent ? T.group.parent.localToWorld(a) : G.rig.localToWorld(a);
    av.root.position.set(a.x - Math.sin(w) * 0.03, P.y, a.z - Math.cos(w) * 0.03);
    av.root.rotation.set(0, w, 0); av.root.scale.setScalar(k); BODY.neckY = (headH - 0.12) / k;
    T.eyeW = T.group.parent ? T.group.parent.localToWorld(s1.copy(T.eye)).y : G.rig.position.y + T.eye.y; arms(X);
    BODY.speed = G.mantle.on ? 0 : P.speed; BODY.crouch = P.crouch || P.down; BODY.air = P.air && !G.mantle.on; BODY.swim = !!P.swim; G.poseAvatar(av, BODY, dt);
    for (let i = 0; i < 2; i++) { const q = T.sh[i]; toT(s1.copy(av.T.S[i])); q.on = !!av.posed; q.x = s1.x; q.y = s1.y; q.z = s1.z; }
  };
})();
