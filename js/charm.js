/* 잿빛 고리 · charm — 총에 매다는 장식 고리 열둘. 짧은 끈 끝에서 작은 추처럼 흔들린다(총을 돌리거나 쏘거나 뛰면 따라 출렁인다).
   내 총에는 늘 하나, 남의 총에는 PC에서 가까운 셋까지만 단다. 그리기 호출은 하나에 하나뿐이다 */
(function () {
  'use strict';
  const G = window.G, LOW = G.isQuest, CO = G.COL, V3 = THREE.Vector3;
  const L0 = 0.026;                                          // 끈 길이(m). 모양의 원점은 끈의 윗끝, 추는 그 아래에 매달린다
  const CORD = 0x3a3530, INK = 0x2a2e31, BR = 0xb08d3c;
  /* 끈 끝(y = 0)에서 아래로 그린 추. 단위는 mm */
  const mm = (P) => P.map((p) => { const q = p.slice(); const n = p[0] === 'bone' ? 10 : 8; for (let i = 2; i < Math.min(n, q.length); i++) q[i] /= 1000; for (const i of p[0] === 'bone' ? [3, 6] : [3]) q[i] -= L0; return q; });
  const cord = [['bone', CORD, 0, -L0, 0, 0, 0, 0, 0.0009], ['sph', BR, 0, -L0 * 0.12, 0, 0.0022, 0.0022, 0.0022]];
  const ringOf = (col, r, w, y, n, tilt) => { const o = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; o.push(['bone', col, Math.cos(a) * r, y + Math.sin(a) * r, tilt ? Math.sin(a) * tilt : 0, Math.cos(b) * r, y + Math.sin(b) * r, tilt ? Math.sin(b) * tilt : 0, w]); } return o; };
  /* 세로 축으로 돌린다: 뒤(내 눈)에서도 옆(대기실·남의 총)에서도 앞모습이 비스듬히 보인다 */
  const turn = (a, P) => { const c = Math.cos(a), s = Math.sin(a), f = (p, i) => { const x = p[i], z = p[i + 2]; p[i] = x * c + z * s; p[i + 2] = z * c - x * s; }; for (const p of P) { f(p, 2); if (p[0] === 'bone') f(p, 5); } return P; };
  const SHAPE = {
    knot: () => turn(0.85, [['bone', 0x9c3a2c, 0, 0, 0, -7, -7, 1, 1.7], ['bone', 0x9c3a2c, -7, -7, 1, 0, -14, 0, 1.7], ['bone', 0x9c3a2c, 0, 0, 0, 7, -7, -1, 1.7], ['bone', 0x9c3a2c, 7, -7, -1, 0, -14, 0, 1.7], ['bone', 0xd8b45a, -5, -3, -1, 5, -11, 1, 1.6], ['bone', 0xd8b45a, 5, -3, 1, -5, -11, -1, 1.6], ['sph', 0x9c3a2c, 0, -15, 0, 2.8, 2.6, 2.8], ['bone', 0x9c3a2c, 0, -16, 0, -1.6, -30, 0, 1.6, 2.2], ['bone', 0xb7503c, 0, -16, 0, 1.8, -29, 0.8, 1.5, 2.1]]),
    buoy: () => [['cyl', INK, 0, -1, 0, 1.8, 3, 1.8], ['bone', 0xd9531e, 0, -10, 0, 0, -3, 0, 7.5, 3], ['cyl', 0xeef0ea, 0, -13, 0, 7.6, 6, 7.6], ['bone', 0xd9531e, 0, -16, 0, 0, -23, 0, 7.5, 3.2], ['cyl', INK, 0, -24.5, 0, 2.2, 3, 2.2]],
    tang: () => [['sph', 0xe27a1c, 0, -10, 0, 9, 7.8, 9], ['sph', 0xf09a38, -2, -8, -2.5, 6.6, 5.6, 6.2], ['bone', 0x5b4a2c, 0, -3, 0, 0, 0, 0, 1], ['box', 0x3f6b3a, 4.2, -1.6, 0, 8, 0.9, 4, 0, 0, -0.35], ['box', 0x55824a, -3.4, -1.9, 1, 6.4, 0.9, 3.4, 0, 0.5, 0.3]],
    conch: () => [['bone', 0xe9d9bd, 0, -6, 0, 0, -21, 0, 7.6, 1.4], ['bone', 0xd8b894, 0, -2.5, 0, 0, -6.5, 0, 3.4, 7.6], ['bone', 0xefe4d0, 0, 0, 0, 0, -2.5, 0, 1, 3.4], ['cyl', 0xb98a62, 0, -6.4, 0, 7.9, 1, 7.9], ['cyl', 0xb98a62, 0, -10.6, 0, 6.3, 0.9, 6.3], ['cyl', 0xb98a62, 0, -14.6, 0, 4.6, 0.8, 4.6], ['sph', 0xe7a58c, -4.6, -10, 0, 2.6, 5.4, 3.2, 0, 0, -0.22]],
    cairn: () => [['cyl', BR, 0, -1, 0, 1.4, 2, 1.4], ['sph', 0x9aa1a1, 0.4, -4.6, 0, 3.4, 2.5, 3.2], ['sph', 0x6b7274, -0.5, -9.4, 0.3, 5.2, 3.1, 4.6], ['sph', 0x878c86, 0.5, -15, 0, 7, 3.7, 6.2], ['sph', 0x575e61, 0, -21.6, 0, 9.2, 4.2, 7.8]],
    bell: () => [['cyl', BR, 0, -1, 0, 1.6, 2, 1.6], ['dome', 0xc39a45, 0, -8.6, 0, 6, 6.6, 6], ['bone', 0xb58a36, 0, -8.6, 0, 0, -17, 0, 6, 9.2], ['cyl', 0xd9b661, 0, -17.4, 0, 9.8, 1.8, 9.8], ['sph', INK, 0, -20, 0, 2.6, 2.6, 2.6]],
    fish: () => [['sph', 0x8fa3ae, 0, -11, 0, 2.8, 11, 4.6], ['sph', 0xe4ebec, 0, -11.5, -1.5, 2.9, 8.4, 3], ['bone', 0x4f6470, 0, -20, 0, 0, -28.5, -5.4, 1.1, 2.3], ['bone', 0x4f6470, 0, -20, 0, 0, -28.5, 5.4, 1.1, 2.3], ['bone', 0x4f6470, 0, -8, 3.8, 0, -13.5, 7.4, 1.6, 0.6], ['bone', 0x4f6470, 0, -11.5, -4, 0, -15.5, -6.8, 1.3, 0.5], ['sph', INK, -2.6, -6, -1.4, 0.9, 1.1, 1.1], ['sph', INK, 2.6, -6, -1.4, 0.9, 1.1, 1.1], ['box', 0x4f6470, 0, -7.9, 0, 5.2, 0.8, 5.4]],
    compas: () => [['cyl', BR, 0, -2, 0, 1.6, 4, 1.6], ['cyl', 0xb08d3c, 0, -13, 0, 9.6, 4.4, 9.6, 0, 0, 1.5708], ['cyl', 0xe9e4d2, 0, -13, 0, 8, 4.9, 8, 0, 0, 1.5708], ['box', 0xb23a2a, -2.6, -9.6, 0, 0.8, 6.8, 1.9], ['box', INK, -2.6, -16.4, 0, 0.8, 6.8, 1.9], ['box', 0xb23a2a, 2.6, -9.6, 0, 0.8, 6.8, 1.9], ['box', INK, 2.6, -16.4, 0, 0.8, 6.8, 1.9]],
    pouch: () => [['sph', 0x7f6a48, 0, -14, 0, 8.4, 8, 7], ['bone', 0x937c56, 0, -8, 0, 0, -3, 0, 5.4, 3], ['cyl', 0xc9a24a, 0, -4.4, 0, 3.8, 1.8, 3.8], ['bone', 0x937c56, 0, -4, 0, 0, 0, 0, 3.2, 5], ['box', 0xe8dcc0, -7.6, -14, 0, 1.4, 6.4, 5.8], ['box', 0x5a7a46, -8.4, -13.4, 0, 0.8, 3.4, 2.4, 0.7, 0, 0]],
    bird: () => [['sph', 0xeef0ec, 0, -12, 0, 5, 5.4, 9.6], ['sph', 0xeef0ec, 0, -6, -7, 3.7, 3.7, 4], ['bone', 0xe0952c, 0, -6.4, -10, 0, -7.4, -15, 1.2, 0.3], ['box', 0x7f8b92, -4.8, -10.6, 2.6, 1.6, 4.4, 14, 0.12, 0.1, 0.2], ['box', 0x7f8b92, 4.8, -10.6, 2.6, 1.6, 4.4, 14, 0.12, -0.1, -0.2], ['box', INK, 0, -10.6, 11.6, 4.4, 1.2, 6, 0.2, 0, 0], ['sph', INK, -2.9, -5.2, -8.4, 0.8, 0.8, 0.8], ['sph', INK, 2.9, -5.2, -8.4, 0.8, 0.8, 0.8], ['bone', CORD, 0, 0, 0, 0, -7, 0, 0.8]],
    light: () => [['bone', INK, -6, -8, 0, 0, -0.5, 0, 0.9], ['bone', INK, 6, -8, 0, 0, -0.5, 0, 0.9], ['bone', INK, 0, -3.4, 0, 0, -8, 0, 2.4, 6], ['cyl', 0xffd98a, 0, -13.4, 0, 5, 10.6, 5], ['bone', INK, -5.4, -8, 0, -5.4, -19, 0, 0.8], ['bone', INK, 5.4, -8, 0, 5.4, -19, 0, 0.8], ['bone', INK, 0, -8, 5.4, 0, -19, 5.4, 0.8], ['bone', INK, 0, -8, -5.4, 0, -19, -5.4, 0.8], ['bone', INK, 0, -18.6, 0, 0, -22.6, 0, 6, 7.4]],
    ring: () => turn(0.8, ringOf(0x8f979b, 9.4, 2.1, -11, LOW ? 9 : 14, 1.6).concat(ringOf(0x3b4043, 6, 1, -11, LOW ? 8 : 12, -1.4), [['ico', 0xf0692c, 0, -11, 0, 3, 3, 3]]))
  };
  const GEO = {};
  G.charmGeo = function (id) { if (!SHAPE[id]) return null; if (GEO[id]) return GEO[id]; const g = (GEO[id] = G.assemble(cord.concat(mm(SHAPE[id]())))); g.computeBoundingSphere(); return g; };
  let mat = null; const M = () => mat || (mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x4a4a46 }));
  G.charmMat = M;

  /* 매다는 자리: 총 왼쪽 옆면, 손잡이 바로 앞. 총 모델에서 그 언저리의 가장 왼쪽 점을 찾는다 */
  const AN = {};
  G.charmAt = function (gun) {
    if (AN[gun]) return AN[gun];
    const E = G.GUN_MODELS && G.GUN_MODELS[gun]; if (!E || gun === 'axe') return (AN[gun] = gun === 'axe' ? new V3(-0.018, -0.02, 0.0) : new V3(-0.02, 0, -0.05));
    const g = G.assemble(E.parts), p = g.attributes.position; g.computeBoundingBox(); const side = G.WEAPONS[gun] && G.WEAPONS[gun].slot === 'side', zc = side ? -0.05 : -0.125; let x = -0.012, y = 0.012, b = 1e9;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); if (Math.abs(Z - zc) > 0.06 || Y < -0.01 || Y > 0.05 || X > -0.006) continue; if (X < x + 0.001) x = Math.min(x, X); const q = Math.abs(Y - 0.03); if (q < b) { b = q; y = Y; } }
    g.dispose(); return (AN[gun] = new V3(x - 0.004, Math.min(0.036, y), zc));
  };

  /* 추 하나: 세계 자리에서 흔들리고, 총의 자리로 되돌려 그린다. flip: 든 총 모델은 x·z가 뒤집혀 있다 */
  const a = new V3(), b = new V3(), c = new V3(), d = new V3(), X = new V3(), Y = new V3(), Z = new V3(), iv = new THREE.Matrix4(), rm = new THREE.Matrix4();
  const LEN = L0 + 0.012;
  function Pend() { this.m = new THREE.Mesh(new THREE.BufferGeometry(), M()); this.m.frustumCulled = false; this.m.visible = false; this.p = new V3(); this.v = new V3(); this.on = false; this.id = ''; this.t = 0; }
  Pend.prototype.set = function (id) { if (this.id === id) return; this.id = id; const g = id ? G.charmGeo(id) : null; if (g) this.m.geometry = g; this.on = false; };
  Pend.prototype.step = function (dt, par, at, flip) {
    const m = this.m; a.copy(at); if (flip) { a.x = -a.x; a.z = -a.z; } m.position.copy(a);
    const lx = a.x, w = par.matrixWorld; a.applyMatrix4(w); dt = Math.min(dt, 0.05);
    if (!this.on || this.p.distanceToSquared(a) > 0.09) { this.on = true; this.p.copy(a); this.p.y -= LEN; this.v.set(0, 0, 0); }
    /* 잘게 나눠 셈한다: 중력, 공기의 저항, 끈 길이 */
    const n = dt > 0.02 ? 3 : 2, h = dt / n; for (let i = 0; i < n; i++) {
      b.copy(this.p); this.v.y -= 9.8 * h; this.v.multiplyScalar(Math.max(0, 1 - 3.2 * h)); this.p.addScaledVector(this.v, h);
      c.subVectors(this.p, a); const l = c.length() || 1; c.multiplyScalar(1 / l); if (c.y > -0.25) { c.y = -0.25; c.normalize(); } this.p.copy(a).addScaledVector(c, LEN); this.v.subVectors(this.p, b).multiplyScalar(h > 0 ? 1 / h : 0); if (this.v.lengthSq() > 9) this.v.setLength(3);
    }
    /* 총 옆면 안으로는 들어가지 않는다 */
    iv.copy(w).invert(); d.copy(this.p).applyMatrix4(iv); const out = flip ? 1 : -1; if ((d.x - lx) * out < 0.004) { d.x = lx + out * 0.004; this.p.copy(d).applyMatrix4(w); }
    d.sub(m.position); if (d.lengthSq() < 1e-8) d.set(0, -1, 0); Y.copy(d).normalize().negate(); Z.set(0, 0, 1).addScaledVector(Y, -Y.z); if (Z.lengthSq() < 0.01) Z.set(1, 0, 0); Z.normalize(); X.crossVectors(Y, Z); rm.makeBasis(X, Y, Z); m.quaternion.setFromRotationMatrix(rm); m.visible = true;
  };
  G.CharmPend = Pend;

  let me = null, cx = 0, cz = 0; const near = [], pick = [];
  function cand(w) { const av = w.av; if (!av || !av.cos || !av.cos.ch || !av.held || !av.held.visible || !av.root.visible) return; const dx = w.g ? w.g.position.x - cx : 1e3, dz = w.g ? w.g.position.z - cz : 1e3, q = dx * dx + dz * dz; if (q > 81) return; av.cq = q; let i = pick.length; if (i > 2) { if (pick[2].cq <= q) return; i = pick.length = 2; } pick.push(av); while (i > 0 && pick[i - 1].cq > q) { pick[i] = pick[i - 1]; i--; } pick[i] = av; }
  G.on('init', () => { me = new Pend(); me.m.receiveShadow = !LOW; me.m.scale.setScalar(1.2); if (G.gun) G.gun.add(me.m); me.m.geometry = G.charmGeo(CO.charm() || 'knot'); if (!LOW) for (let i = 0; i < 3; i++) near.push(new Pend()); G.myCharm = me; });
  G.on('tick', (dt, now, state) => {
    if (!me) return;
    const P = G.player, gun = P.weapons && P.weapons[P.cur], id = CO.charm();
    me.set(id); if (!id || !gun || !G.gun.visible || (state !== 'play' && state !== 'room' && state !== 'lobby')) { me.m.visible = false; me.on = false; } else { G.gun.updateWorldMatrix(true, false); me.step(dt, G.gun, G.charmAt(gun), false); }
    if (LOW) return;
    /* 남의 총: 9 m 안에서 가까운 셋 */
    pick.length = 0; if (state === 'play' || state === 'room' || state === 'over') { const cam = G.camera.matrixWorld.elements; cx = cam[12]; cz = cam[14];
      for (let i = 0; i < G.bots.length; i++) if (G.bots[i].alive) cand(G.bots[i]); if (!G.solo) for (const k in G.others) cand(G.others[k]); }
    for (let i = 0; i < 3; i++) { const q = near[i], av = pick[i]; if (!av) { if (q.m.parent) { q.m.parent.remove(q.m); q.on = false; } continue; } if (q.m.parent !== av.held) { av.held.add(q.m); q.on = false; } q.set(av.cos.ch); av.held.updateWorldMatrix(true, false); q.step(dt, av.held, G.charmAt(av.heldId || 'rifle'), true); }
  });
})();
