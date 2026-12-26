/* 잿빛 고리 · vehicle4 — 탈것(4/4): 운전석에서 보이는 것(PC). 운전대를 쥔 두 손과 팔, 계기 바늘. 그리기 네 번이고, 운전하는 동안에만 보인다 */
(function () {
  'use strict';
  const G = window.G, P = () => G.player, V3 = THREE.Vector3;
  let hands = null, arms = null, own = null, needles = null, sig = '', turn = 0;
  const M = new THREE.Matrix4(), L = new THREE.Matrix4(), T = new THREE.Matrix4(), R = new THREE.Matrix4(), A = new V3(), U = new V3(), H = new V3(), X = new V3(), Y = new V3(), Z = new V3(), E = new V3(), Q = new THREE.Quaternion(), ONE = new V3(1, 1, 1);

  /* 왼손 하나와 팔뚝(오른손은 좌우를 뒤집어 만든다). 쥔 봉이 x축(+x가 바깥쪽), 몸 쪽이 -z, 위가 +y. 손목이 (0, -0.012, -0.075), 팔뚝은 -z로 뻗는다 */
  function handGeo(jacket, skin, flip) {
    const GL = 0x2b2622, GL2 = 0x3a332c, d = [], bone = (c, a, b, r, q) => d.push(['bone', c].concat(a, b, [r, q === undefined ? r : q]));
    /* 손바닥과 손등: 봉 뒤에서 위로 비스듬히 덮는다 */
    d.push(['sph', GL, 0.004, 0.012, -0.04, 0.045, 0.026, 0.042], ['sph', GL2, 0.002, 0.03, -0.034, 0.038, 0.014, 0.034]);
    for (let i = 0; i < 4; i++) {
      const x = -0.033 + i * 0.0215, k = [0.92, 1.06, 1, 0.86][i], r = [0.0092, 0.0098, 0.0096, 0.0088][i];
      /* 손가락 세 마디가 봉(반지름 0.014)을 감아 돈다. 끝마디는 장갑 밖으로 나온 살 */
      const a = [x, 0.032, -0.014], b = [x, 0.03, 0.016 * k], c = [x * 0.98, 0.008, 0.03 * k], e = [x * 0.96, -0.016, 0.02 * k];
      d.push(['sph', GL2, x, 0.034, -0.017, 0.0118, 0.01, 0.0118]);
      bone(GL, a, b, r * 1.12, r * 1.05); bone(GL, b, c, r * 1.08, r); bone(skin, c, e, r * 0.92, r * 0.8); d.push(['sph', GL, b[0], b[1], b[2], r * 1.08, r * 1.08, r * 1.08], ['sph', skin, c[0], c[1], c[2], r * 0.93, r * 0.93, r * 0.93], ['sph', skin, e[0], e[1], e[2], r * 0.82, r * 0.82, r * 0.82]);
    }
    /* 엄지: 봉 위로 걸친다(안쪽) */
    bone(GL, [-0.03, 0.004, -0.045], [-0.055, 0.016, -0.014], 0.0135, 0.011); bone(skin, [-0.055, 0.016, -0.014], [-0.06, 0.02, 0.012], 0.0105, 0.009); d.push(['sph', GL, -0.055, 0.016, -0.014, 0.0115, 0.0115, 0.0115], ['sph', skin, -0.06, 0.02, 0.013, 0.0092, 0.0092, 0.0092]);
    /* 손목 띠 */
    bone(GL2, [0, -0.004, -0.07], [0, -0.012, -0.098], 0.03, 0.031);
    const g = G.assemble(d);
    if (flip) for (const k of ['position', 'normal', 'color']) {                // 거울상: x를 뒤집고 삼각형의 도는 방향도 바꾼다
      const a = g.attributes[k].array;
      if (k !== 'color') for (let i = 0; i < a.length; i += 3) a[i] = -a[i];
      if (!g.index) for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; }
    }
    if (flip && g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } }
    return g;
  }
  /* 새 사람의 손(pphand·pparms): 장갑과 살빛이 내 차림 그대로다. 주먹 쥔 손의 손목을 봉에서 뒤로 8.5 cm, 위로 2.6 cm에 놓으면 손가락이 봉을 감는다(pmacts2의 wheel과 같은 수) */
  const REAL = () => G.PP && G.PP.arms && G.PP.arms.Skin && G.PP.handKit;
  function realHand(k, i) { const s = new G.PP.arms.Skin({}, i); s.v.set(G.PP.handKit.vec('fist')); s.dress(k); return s.g.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.026, -0.085)); }
  /* 팔뚝: 손목(원점)에서 -z로 뻗는 소매. 손과 따로 돌아 손목이 꺾인다 */
  const armGeo = (jacket) => G.assemble([['sph', 0x3a332c, 0, 0, 0, 0.031, 0.029, 0.031], ['bone', jacket, 0, 0, -0.012, 0, 0, -0.034, 0.038, 0.0395], ['bone', jacket, 0, 0, -0.03, 0, -0.004, -0.2, 0.0345, 0.045], ['bone', jacket, 0, -0.004, -0.2, 0, 0, -0.44, 0.045, 0.05]]);
  /* 입은 소매를 쓸 때 그 속의 맨 손목: 소매가 짧은 옷에서도 장갑과 소매 사이가 비지 않는다 */
  const wristGeo = (skin) => G.assemble([['sph', 0x3a332c, 0, 0, 0, 0.03, 0.028, 0.03], ['bone', skin, 0, 0, -0.02, 0, 0, -0.2, 0.0225, 0.033]]);
  /* 바늘 하나: +y로 뻗은 가는 막대와 가운데 꼭지(반지름 1 기준) */
  const needleGeo = () => G.assemble([['bone', 0xe0a030, 0, -0.18, 0.03, 0, 0.8, 0.03, 0.05, 0.022], ['cyl', 0x6a7074, 0, 0, 0.03, 0.13, 0.06, 0.13, 1.5708]]);

  function build() {
    const s = G.profile.look.join();
    if (hands && s === sig) return;
    const k = G.lookOf(G.profile.look), g = [1, 0].map((f) => REAL() ? realHand(k, f ? 0 : 1) : handGeo(k.jacket === undefined ? 0x3a4048 : k.jacket, k.skin === undefined ? 0xe0b088 : k.skin, f));
    const ag = G.PP && G.PP.arms ? wristGeo(k.skin === undefined ? 0xe0b088 : k.skin) : armGeo(k.jacket === undefined ? 0x3a4048 : k.jacket);
    sig = s;
    if (hands) { hands.forEach((m, i) => { m.geometry.dispose(); m.geometry = g[i]; }); arms.geometry.dispose(); arms.geometry = ag; return; }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    hands = g.map((q) => { const m = new THREE.Mesh(q, REAL() ? G.PP.arms.mat() : mat); m.matrixAutoUpdate = false; return m; }); needles = new THREE.InstancedMesh(needleGeo(), mat, 2);
    arms = new THREE.InstancedMesh(ag, mat, 2);
    for (const m of [hands[0], hands[1], arms, needles]) { m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.visible = false; G.scene.add(m); }
  }
  G.on('init', build);
  /* 입은 윗도리의 소매(pparms.js): 있으면 단색 팔뚝 대신 이것을 쓴다. 팔뚝의 틀은 손목에서 +z가 팔꿈치라 y축으로 반 바퀴 돌려 붙인다 */
  const TURN = new THREE.Matrix4().makeRotationY(Math.PI).multiply(new THREE.Matrix4().makeScale(1, 1, 1.15)); let ownSig = '';
  function sleeves() {
    const PA = G.PP && G.PP.arms; if (!PA || ownSig === sig) return; ownSig = sig; const k = G.lookOf(G.profile.look);
    if (!own) own = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), PA.mat()); m.matrixAutoUpdate = false; m.frustumCulled = false; m.receiveShadow = true; m.visible = false; G.scene.add(m); return m; });
    own.forEach((m, i) => { m.geometry.dispose(); m.geometry = PA.armGeo(k, i, 0.232, 9, false, 0.282); });
  }

  /* 손 하나의 자리: 봉 위의 점 H, 봉 방향 X(오른손의 바깥쪽), 팔꿈치 E 쪽으로 팔뚝이 간다. 모두 차 기준 */
  function put(i, flip) {
    Z.copy(H).sub(E); Z.addScaledVector(X, -Z.dot(X)).normalize();             // 팔꿈치에서 손으로
    if (flip) { Y.crossVectors(X, Z); X.negate(); } else Y.crossVectors(Z, X);   // 오른손 모양은 이미 거울상이라 x를 다시 안쪽으로 둔다
    L.makeBasis(X, Y, Z).setPosition(H); hands[i].matrix.multiplyMatrices(M, L); hands[i].matrixWorldNeedsUpdate = true;
    H.set(0, REAL() ? 0.018 : -0.013, -0.098).applyMatrix4(L); Z.copy(H).sub(E).normalize(); Y.set(0, 1, 0).addScaledVector(Z, -Z.y).normalize(); X.crossVectors(Y, Z); L.makeBasis(X, Y, Z).setPosition(H).premultiply(M); arms.setMatrixAt(i, L); if (own) { own[i].matrix.multiplyMatrices(L, TURN); own[i].matrixWorldNeedsUpdate = true; }
  }

  G.vehDash = function (dt) {
    const Q0 = P(), v = Q0.vehicle, show = !!v && v.driver === Q0 && !G.inVR && G.state === 'play' && !G.vehChase() && !v.dead;
    if (!hands) return;
    if (!show) { hands[0].visible = hands[1].visible = arms.visible = needles.visible = false; if (own) own[0].visible = own[1].visible = false; return; }
    build(); sleeves();
    const K = v.K, st = v.steer * K.ratio;
    turn += (G.clamp(st, -1.25, 1.25) - turn) * Math.min(1, dt * 14);           // 손은 어느 정도까지만 핸들을 따라 돌고, 그 뒤로는 손 안에서 미끄러진다
    G.vehMatrix(v, M, false);
    A.fromArray(K.axis[1]).normalize();
    const eye = K.seats[0];
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;                                                     // 0 오른손(-x), 1 왼손(+x). 차 기준 +x가 왼쪽이다
      if (K.rim) {
        /* 고리 위의 자리: 위에서 바깥으로 1.15 라디안(두 시·열 시보다 조금 아래). U는 고리 면의 위쪽 */
        U.set(0, 1, 0).addScaledVector(A, -A.y).normalize(); X.crossVectors(U, A).normalize(); if (X.x < 0) X.negate();     // X는 고리 면의 왼쪽
        const a = 1.15 * s; H.fromArray(K.axis[0]).addScaledVector(X, Math.sin(a) * K.rim).addScaledVector(U, Math.cos(a) * K.rim);
        E.copy(U).multiplyScalar(-Math.sin(a) * s).addScaledVector(X, Math.cos(a) * s);        // 고리의 접선(바깥·아래로)
        X.copy(E); Q.setFromAxisAngle(A, turn); H.sub(Z.fromArray(K.axis[0])).applyQuaternion(Q).add(Z.fromArray(K.axis[0])); X.applyQuaternion(Q);
      } else {
        const p = Z.fromArray(K.axis[0]); H.set(s * 0.3, 1.112, 0.352).sub(p); X.set(s * 0.12, 0.025, -0.035).normalize(); Q.setFromAxisAngle(A, st); H.applyQuaternion(Q).add(p); X.applyQuaternion(Q);
      }
      E.set(eye[0] + s * 0.3, eye[1] - 0.56, eye[2] + (K.rim ? 0.14 : 0));
      put(i, i === 0);
    }
    hands[0].visible = hands[1].visible = true; arms.visible = true; if (own) own[0].visible = own[1].visible = true; arms.instanceMatrix.needsUpdate = true;
    if (K.dial) {
      const D = K.dial, tp = [Math.min(1.05, Math.hypot(v.speed, v.lat) / 30), v.fuel];
      for (let i = 0; i < 2; i++) {
        const s = i ? -1 : 1, a = (-0.75 + 1.5 * tp[i]) * Math.PI;
        /* 판의 면: 왼쪽이 +x이므로 보는 사람에게 시계 방향 = -x */
        T.makeBasis(X.set(-1, 0, 0), Y.set(0, Math.cos(D.t), Math.sin(D.t)), Z.set(0, Math.sin(D.t), -Math.cos(D.t))); R.makeRotationZ(-a);
        T.multiply(R).scale(U.setScalar(D.r)); T.setPosition(D.x + s * D.r * 1.12, D.y + Math.sin(D.t) * 0.006, D.z - Math.cos(D.t) * 0.006); T.premultiply(M); needles.setMatrixAt(i, T);
      }
      needles.instanceMatrix.needsUpdate = true;
    }
    needles.visible = !!K.dial;
  };
})();
