/* 잿빛 고리 · pmprops — 손에 드는 작은 물건(G.PM.props): 갈아 끼우는 탄창(그 총의 진짜 탄창), 산탄, 여섯 발 묶음, 수류탄, 붕대, 구급 주머니, 병, 그리고 당겨지는 펌프.
   pmarms.js가 한 프레임에 한 번 부른다: props(p, m, K, off, pump). m.prop = { k 물건, hand 0 오른손·1 왼손 }, off 1이면 총에서 탄창이 빠져 있다, pump 0~1 펌프가 당겨진 만큼.
   사람마다 그물(p.propM) 하나만 더 쓰고, 재질은 총의 것을 같이 쓴다. 멀리 있는 사람(p.isFar)에게는 그리지 않는다 */
(function () {
  'use strict';
  const G = window.G, PM = G.PM, Q4 = THREE.Quaternion, V3 = THREE.Vector3;
  const W = 0xe6e2d6, GEO = {}, SHAPE = {
    shell: [['cyl', 0x9c3226, 0, 0, 0.006, 0.0102, 0.052, 0.0102, 1.5708], ['cyl', 0xb8924a, 0, 0, -0.026, 0.0108, 0.014, 0.0108, 1.5708]],
    loader: [['cyl', 0x24262a, 0, 0, -0.012, 0.0165, 0.014, 0.0165, 1.5708], ['cyl', 0x8f9498, 0, 0, -0.026, 0.008, 0.016, 0.008, 1.5708]].concat([0, 1, 2, 3, 4, 5].map((i) => ['cyl', 0xb8924a, Math.sin(i * 1.0472) * 0.0112, Math.cos(i * 1.0472) * 0.0112, 0.01, 0.0048, 0.032, 0.0048, 1.5708])),
    nade: [['sph', 0x4d5a3a, 0, 0, 0, 0.031, 0.037, 0.031], ['cyl', 0x26282c, 0, 0.037, 0, 0.013, 0.022, 0.013], ['box', 0x8f9a9c, 0.016, 0.022, 0, 0.006, 0.052, 0.012]],
    bandage: [['cyl', W, 0, 0, 0, 0.027, 0.056, 0.027], ['cyl', 0xa8a294, 0, 0, 0, 0.011, 0.0575, 0.011]],
    med: [['bz', 0xb9b09a, 0, 0, 0, 0.13, 0.095, 0.034], ['box', 0x2f6fb0, 0, 0, 0.0178, 0.045, 0.013, 0.002], ['box', 0x2f6fb0, 0, 0, 0.0178, 0.013, 0.045, 0.002], ['box', W, 0, 0.049, 0, 0.12, 0.008, 0.03]],
    drink: [['cyl', 0x2d6aa8, 0, 0, 0, 0.027, 0.12, 0.027], ['cyl', 0xdfe6e3, 0, -0.005, 0, 0.0276, 0.05, 0.0276], ['cyl', 0x2d6aa8, 0, 0.068, 0, 0.017, 0.022, 0.017], ['cyl', 0xd9b45a, 0, 0.086, 0, 0.0125, 0.018, 0.0125]]
  };
  /* 손의 틀에서 본 자리와 방향. 손의 +x는 오른손에서는 엄지 쪽(위), 왼손에서는 새끼손가락 쪽이다 */
  const E = (x, y, z) => new Q4().setFromEuler(new THREE.Euler(x, y, z)), AT = {
    shell: [new V3(0, -0.028, 0.148), E(0, 0, 0)], loader: [new V3(0, -0.03, 0.142), E(0, 0, 0)], nade: [new V3(0.004, -0.045, 0.085), E(0, 0, -1.5708)],
    bandage: [new V3(0, -0.05, 0.1), E(0, 0, -1.5708)], med: [new V3(0.02, -0.052, 0.13), E(-1.5708, 0, 0.2)], drink: [new V3(0.02, -0.04, 0.078), E(0, 0, -1.5708)]
  };
  const geo = (k) => GEO[k] || (GEO[k] = G.assemble(SHAPE[k] || SHAPE.nade));
  let own = null; const matOf = (p, M) => (M && M.material) || own || (own = new THREE.MeshLambertMaterial({ vertexColors: true }));

  /* 총 그물을 조각 번호(1·8 탄창, 3 펌프)로 가른다. gunfp.js의 gunFar와 같은 차례로 세므로 부착물이 달려 있어도 맞는다 */
  const CUT = {};
  function cut(g) {
    const key = g.userData.key; if (!key || !G.gunBuild) return null; if (CUT[key]) return CUT[key];
    const a = key.split('|'), q = parseInt(a[6], 10) || 0, b = G.gunBuild(a[0], q), opt = !!(a[1] || b.info.own), P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, n = P.length / 3, id = new Uint8Array(n), late = []; let j = 0;
    for (let i = 0; i < b.A.length / 4 && j < n; i++) { const k = Math.floor(b.A[i * 4] / 256); if ((k === 4 && opt) || (k === 8 && a[4] !== 'mag')) continue; if (k === 1 || k === 8) late.push(k); else id[j++] = k; }
    for (let i = late.length; i > 0; i--) id[n - i] = late[late.length - i];      // 탄창 조각은 gunFar가 맨 뒤(부착물보다도 뒤)에 붙인다
    const pick = (f) => { const p = [], o = [], c = []; for (let i = 0; i < n; i++) if (f(id[i])) for (let k = 0; k < 3; k++) { p.push(P[i * 3 + k]); o.push(N[i * 3 + k]); c.push(C[i * 3 + k]); } if (!p.length) return null; const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(o, 3)); r.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return r; };
    const mg = (k) => k === 1 || k === 8, pp = (k) => k === 3, o = (CUT[key] = { mag: pick(mg), noMag: pick((k) => !mg(k)), pump: pick(pp), noPump: pick((k) => !pp(k)) });
    for (const k of ['noMag', 'noPump']) if (o[k]) o[k].userData = { key: key, stock: g.userData.stock, base: g }; return o;
  }
  const q = new Q4(), v = new V3();
  function props(p, m, K, off, pump) {
    const M = p.gunM, far = !!p.isFar, o = far ? null : m.prop, tak = pump > 0.01 && !o && !far && M && m.gun.on; let R = p.propM;
    /* 총에서 떼어 낸 조각 */
    if (M && M.geometry && M.geometry.userData) { const base = M.geometry.userData.base || M.geometry, want = far || !(off || tak) ? '' : off ? 'noMag' : 'noPump', c = want ? cut(base) : null, g = (c && c[want] && (want === 'noMag' ? c.mag : c.pump) && c[want]) || base; if (M.geometry !== g) M.geometry = g; }
    if (!o && !tak) { if (R) R.visible = false; return; }
    if (!R) { R = p.propM = new THREE.Mesh(geo('nade'), matOf(p, M)); R.castShadow = true; R.frustumCulled = false; }
    if (R.parent !== p.root) p.root.add(R); R.material = matOf(p, M); R.visible = true;
    if (tak) { const c = cut(M.geometry.userData.base || M.geometry); if (!c || !c.pump) { R.visible = false; return; } R.geometry = c.pump; R.quaternion.copy(m.gun.q); R.position.set(0, 0, -0.085 * pump).applyQuaternion(m.gun.q).add(m.gun.p); return; }
    const T = p.T, i = o.hand;
    if (o.k === 'mag') {                                         // 그 총의 탄창: 총에 꽂혀 있을 때 쥔 그대로 손에 붙어 다닌다
      const c = M && M.geometry && cut(M.geometry.userData.base || M.geometry), t = K && K.T.m; if (!c || !c.mag || !t) { R.visible = false; return; }
      R.geometry = c.mag; q.copy(t.q).invert().premultiply(T.hdq[i]); R.quaternion.copy(q); R.position.copy(T.W[i]).sub(v.copy(t.p).applyQuaternion(q)); return;
    }
    const a = AT[o.k] || AT.nade; R.geometry = geo(o.k); R.quaternion.copy(T.hdq[i]).multiply(a[1]); if (i && a[1].z < -0.5) R.quaternion.multiply(q.set(1, 0, 0, 0)); R.position.copy(a[0]).applyQuaternion(T.hdq[i]).add(T.W[i]);
  }
  PM.props = props; PM.PROP = { AT: AT, geo: geo, cut: cut };
})();
