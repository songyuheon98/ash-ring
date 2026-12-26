/* 잿빛 고리 · pmavatar — 새 사람을 게임에 세운다. 뼈대(pprig.js) + 겉모습(G.PP.body·head·gear·far) + 움직임(pmcore.js의 G.PM.drive)을 한 사람(av)으로 묶는다.
   av는 곧 움직임이 말하는 p다: { root, rig, T, sex, look, face, m, hand(i, 모양) } + 게임이 쓰던 이름들(held, back, isFar, nearOK, pin, want, body, heldId, backId, c …).
   겉모습은 세 벌이고 모두 뼈대 하나를 같이 쓴다: 0 가까이(PC 14 m까지), 1 가운데(PC 110 m까지. 헤드셋은 0번이 20 m까지이고 1번은 코앞의 두 사람), 2 먼 모습(한 덩어리, 그리기 한 번).
   벌마다 필요할 때 짓고, 짓는 일은 한 프레임에 한 단계(몸 → 머리 → 장비)씩 가까운 사람부터 한다. 오래 안 보인 벌은 버린다.
   쓰러짐은 pmfall.js, 맞는 몸은 pmhit.js, 재질의 테와 비는 pmhook.js */
(function () {
  'use strict';
  const G = window.G, PP = G.PP, RIG = G.RIG, B = RIG.B, PM = G.PM, Q = !!G.isQuest, V3 = THREE.Vector3, Q4 = THREE.Quaternion, clamp = G.clamp, kOf = PM.kOf;
  const DEF = { helm: 0x3c4634, vest: 0x4d5340, pack: 0x8a7a55, skin: 0xd8a47c };
  const NEAR = 14, NR = [Q ? 0 : 8, Q ? 7 : 24], POOL = [Q ? 12 : 10, Q ? 6 : 30], MS = Q ? 1 : 1.8;      // NR: 0벌·1벌로 동시에 보이는 사람 수, POOL: 메모리에 두는 수, MS: 이만큼 썼으면 이번 프레임에는 그만 짓는다
  G.LOD = Q ? 20 : 110;
  G.lodCut = G.LOD;
  /* 겉모습을 짓는 함수: G.PP의 것, 없으면 시험용 마네킹(G.PPS) */
  const maker = (k) => PP[k] || (G.PPS && G.PPS[k]) || null;
  const _a = new V3(), _b = new V3(), q0 = new Q4(), q1 = new Q4(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), eq = (q, x, y, z) => q.setFromEuler(EU.set(x, y, z, 'YXZ'));
  const A = (G.AV = G.AV || {}), ALL = [];
  A.all = ALL;

  /* ───── 손에 든 총 ───── +z가 총구, 원점은 권총 손잡이 자리. 1인칭과 같은 모델(gunthird.js의 G.heldGun), 없는 것은 옛 모델을 뒤로 돌려 쓴다 */
  const HELD = {};
  function heldGeo(id, light) {
    const nw = G.heldGun && G.heldGun(id, light); if (nw) return nw;
    const hk = light ? id + '|b' : id; if (HELD[hk]) return HELD[hk];
    const M = G.GUN_MODELS && G.GUN_MODELS[id]; if (!M) return id === 'rifle' ? null : heldGeo('rifle', light);
    const parts = M.parts.concat((!Q && !light && G.GUN_DETAIL && G.GUN_DETAIL[id]) || [], (G.GUN_PUMP && G.GUN_PUMP[id]) || [], (G.GUN_MOVE && G.GUN_MOVE[id]) || []).map((t) => { const q = t.slice(); q[2] = -q[2]; q[4] = -q[4]; if (q[0] === 'bone') { q[5] = -q[5]; q[7] = -q[7]; } else { if (q[8]) q[8] = -q[8]; if (q[10]) q[10] = -q[10]; } return q; });
    const g = (HELD[hk] = G.assemble(parts)), p = g.attributes.position.array; let z = 0; for (let k = 2; k < p.length; k += 3) z = Math.min(z, p[k]); g.userData.stock = -z; return g;
  }
  let gunM = null; const gunMat = () => gunM || (gunM = G.cloudify ? G.cloudify(new THREE.MeshLambertMaterial({ vertexColors: true })) : new THREE.MeshLambertMaterial({ vertexColors: true }));
  const longGun = (id) => { const W = G.WEAPONS && G.WEAPONS[id]; return !(id === 'pistol' || (W && (W.slot === 'side' || W.slot === 'melee'))); };
  function setHeld(av) {
    if (av.body) return; const g = heldGeo(av.heldId); av.gunId = av.heldId; av.pose = longGun(av.heldId) ? 'long' : 'pistol';
    if (!g) { if (av.held) av.held.visible = false; return; }
    if (!av.held) { const m = (av.held = av.gunM = new THREE.Mesh(g, gunMat())); m.castShadow = m.receiveShadow = true; m.rotation.order = 'YXZ'; av.root.add(m); } else if (av.held.geometry !== g) av.held.geometry = g; if (A.onGun) A.onGun(av);
  }
  function setBack(av) {
    const g = av.backId && !av.body ? heldGeo(av.backId, true) : null; if (!g) { if (av.back) av.back.visible = false; return; }
    if (!av.back) { const m = (av.back = new THREE.Mesh(g, gunMat())); m.castShadow = m.receiveShadow = true; av.root.add(m); } else av.back.geometry = g; if (A.onGun) A.onGun(av);
  }
  /* 총 모델은 첫 자세를 잡을 때 만든다(시작할 때는 아직 총의 자료가 다 준비되지 않았다) */
  G.holdWeapon = function (av, id) { if (av.body || av.heldId === id) return; if (!PP.ok) { av.heldId = id; return; } if (!heldGeo(id)) return; av.heldId = id; setHeld(av); };
  G.backWeapon = function (av, id) { id = id && G.GUN_MODELS && G.GUN_MODELS[id] ? id : null; if (av.backId === id) return; av.backId = id; if (PP.ok) setBack(av); else av.lateB = true; };
  /* 총을 쏜 순간: 움직임 켜(arms, react)가 m.kick(1에서 줄어든다)·m.shotT(쏜 뒤 시간)·m.shots를 읽는다 */
  G.kickAvatar = function (av) { if (av) { const m = av.m || newM(av); av.kick = m.kick = 1; av.shots = m.shots = (m.shots || 0) + 1; av.shotT = m.shotT = 0; } };

  /* ───── 등과 손의 물건 ───── */
  /* 등에 멘 총: 배낭의 오른쪽 옆에 총구가 위로 가게. 배낭이 없으면 등에 비껴 멘다. 손을 쓰는 동안(m.gun.on이 거짓) 든 총은 왼쪽 옆에 멘다 */
  function sling(av, M, side) {
    const T = av.T, pk = av.packLv > 0; _a.set(side * (pk ? 0.2 + 0.012 * av.packLv : 0.05), 0.075 - 0.27 + (pk ? 0 : 0.06), pk ? -0.17 : -0.19).applyQuaternion(T.cq);
    eq(q0, -1.5, 0, 0); q1.setFromAxisAngle(_b.set(0, 0, 1), pk ? -side * 0.1 : side * 0.62); M.quaternion.copy(T.cq).multiply(q1).multiply(q0); M.position.copy(T.che).add(_a); M.visible = true;
  }
  const PROPS = {}, WH = 0xe8e6de;
  function prop(k) {
    return PROPS[k] || (PROPS[k] = G.assemble(k === 'mag' ? [['by', 0x38383c, 0, -0.045, 0, 0.028, 0.15, 0.055, 0.12], ['box', 0x55565c, 0, 0.032, 0, 0.02, 0.012, 0.042]]
      : k === 'shell' ? [['bone', 0xa8472e, 0, 0, -0.025, 0, 0, 0.025, 0.011], ['bone', 0xc9a24a, 0, 0, -0.033, 0, 0, -0.02, 0.0115]]
        : k === 'drink' ? [['cyl', 0x2f6f9a, 0, 0.02, 0.02, 0.028, 0.1, 0.028], ['cyl', WH, 0, 0.082, 0.02, 0.012, 0.024, 0.012], ['cyl', WH, 0, 0.02, 0.02, 0.0285, 0.03, 0.0285]]
          : k === 'bandage' ? [['cyl', WH, 0, 0.01, 0.02, 0.03, 0.05, 0.03, 0, 0, 1.57], ['cyl', 0xb9b3a4, 0, 0.01, 0.02, 0.012, 0.054, 0.012, 0, 0, 1.57]]
            : k === 'nade' ? [['sph', 0x4a5a3a, 0, 0, 0.03, 0.032, 0.04, 0.032], ['cyl', 0x2a2a2c, 0, 0.044, 0.03, 0.013, 0.02, 0.013]]
              : [['bz', WH, 0, 0.02, 0.02, 0.1, 0.07, 0.05], ['box', 0x2f6fb0, 0, 0.02, 0.0465, 0.05, 0.014, 0.004], ['box', 0x2f6fb0, 0, 0.02, 0.0465, 0.014, 0.05, 0.004]]));      // 구급상자(흰 상자에 파란 십자)
  }
  /* 활강 날개(가슴 틀): 배낭 양옆에서 펴지는 살 세 줄과 천. 펴지는 만큼(m.wing 0~1) 가로로 늘어난다 */
  let wingG = null;
  function wing() {
    if (wingG) return wingG; const P = [], c = 0x39434e, d = 0x24262a;
    for (const s of [-1, 1]) {
      const T = [[0.1, 0.2, -0.22], [0.55, 0.36, -0.26], [1.12, 0.24, -0.35]], U = [[0.1, -0.14, -0.22], [0.5, -0.24, -0.29], [0.9, -0.14, -0.38]];
      for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) { const t = (k + 0.5) / 3, a = T[i].map((v, j) => v + (U[i][j] - v) * t), b = T[i + 1].map((v, j) => v + (U[i + 1][j] - v) * t), w = Math.hypot(b[0] - a[0], b[1] - a[1]); P.push(['box', k === 1 ? 0x55616e : c, s * (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, w, 0.13, 0.008, 0, s * Math.atan2(a[2] - b[2], b[0] - a[0]), s * Math.atan2(b[1] - a[1], b[0] - a[0])]); }
      P.push(['bone', d, s * 0.1, 0.2, -0.22, s * 0.55, 0.36, -0.26, 0.013, 0.01], ['bone', d, s * 0.55, 0.36, -0.26, s * 1.13, 0.24, -0.35, 0.01, 0.005], ['bone', d, s * 0.1, 0.13, -0.22, s * 0.5, -0.25, -0.29, 0.008, 0.005], ['box', WH, s * 0.8, 0.18, -0.312, 0.16, 0.03, 0.012, 0, s * 0.15, s * -0.2]);
    }
    return (wingG = G.assemble(P));
  }
  A.gear = { prop: prop, wing: wing }; A.heldGeo = heldGeo; A.things = things; A.sling = sling; A.gunMat = gunMat;
  let lineG = null; const _ln = new THREE.Vector3(), UP_ = new THREE.Vector3(0, 1, 0);
  function things(av, near) {
    const m = av.m, T = av.T, sq = m.st === 'seat' && m.a && m.a.x.seat, car = !!(sq && sq.v && sq.v.kind !== 'bike');      // 차 안에서는 멘 총을 발치에 내려 둔다(등받이를 뚫고 나오지 않게)
    if (av.held) { const on = m.gun.on !== false && near; if (!on) av.held.visible = false; if (near && !car && m.gun.on === false && m.sling !== false && longGun(av.heldId)) sling(av, av.held, 1); }
    if (av.back) { if (av.backId && near && !car) sling(av, av.back, -1); else av.back.visible = false; }
    const k = near && m.prop && !PM.props ? m.prop : '';      // 손에 드는 작은 물건은 pmprops.js가 그린다. 그 파일이 없을 때만 여기서 그린다(m.prop 이름, m.propH 손)
    if (k && !av.propM) { av.propM = new THREE.Mesh(prop(k), gunMat()); av.propM.castShadow = true; av.root.add(av.propM); }
    if (av.propM && !PM.props) { const M = av.propM; M.visible = !!k; if (k) { const g = prop(k), i = m.propH || 0; if (M.geometry !== g) M.geometry = g; if (m.propP) { M.position.copy(m.propP); M.quaternion.copy(m.propQ || T.hdq[i]); } else { M.position.set(0, -0.026, 0.075).applyQuaternion(T.hdq[i]).add(T.W[i]); M.quaternion.copy(T.hdq[i]); } } }
    /* 날개의 조종 줄: 날개(flight2.js의 돛)의 줄이 모이는 자리에서 쥔 손까지. 손이 줄을 당기면 줄도 따라 내려온다 */
    const hg = near && m.st === 'hang' && !av.body && av.want < 60; if (hg && !av.ln) { if (!lineG) lineG = G.assemble([['bone', 0x23282c, 0, 0, 0, 0, 1, 0, 0.006]]); av.ln = [0, 1].map(() => { const M = new THREE.Mesh(lineG, gunMat()); av.root.add(M); return M; }); }
    if (av.ln) for (let i = 0; i < 2; i++) { const M = av.ln[i]; M.visible = hg; if (!hg) continue; const sc = av.root.scale.x || 1; M.position.set(0, -0.03, 0.05).applyQuaternion(T.hdq[i]).add(T.W[i]); _ln.set((i ? 0.34 : -0.34) / sc, 1.5 / sc, 0.02 / sc).sub(M.position); const l = Math.max(0.1, _ln.length()); if (l > 0.12) M.quaternion.setFromUnitVectors(UP_, _ln.multiplyScalar(1 / l)); else M.quaternion.identity(); M.scale.set(1, l, 1); }
    const w = near ? m.wing || 0 : 0; if (w > 0.02 && !av.wingM && !av.body) { av.wingM = new THREE.Mesh(wing(), gunMat()); av.wingM.castShadow = true; av.root.add(av.wingM); }
    if (av.wingM) { const M = av.wingM; M.visible = w > 0.02; if (M.visible) { M.position.copy(T.che); M.quaternion.copy(T.cq); M.scale.set(Math.max(0.05, w), 1, 0.4 + 0.6 * w); } }
  }

  /* ───── 겉모습 한 벌 ───── V는 av를 물려받은 '그 벌에서 본 사람'이다: V.parts는 그 벌의 그물들, V.src는 G.PP가 돌려준 것들 */
  const SPH = new THREE.Sphere(new V3(0, 0.9, 0), 2.1);         // 바탕 자세의 가운데. 눕거나 날아가도 화면 밖으로 잘못 버리지 않게 넉넉하다
  const depM = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });      // 그림자용 재질은 사람만 따로 쓴다(뼈 있는 것과 없는 것이 재질 하나를 번갈아 쓰면 그릴 때마다 셰이더를 다시 찾는다)
  const sigOf = (av) => av.vLv + '|' + av.hLv + '|' + av.packLv, kit = (av) => ({ vest: av.vLv, helm: av.hLv, pack: av.packLv });
  function level(av, q) { const V = (av.lv[q] = Object.create(av)); V.q = q; V.parts = []; V.src = []; V.at = 0; V.ok = false; V.sig = ''; V.seen = G.now || 0; V.gear = null; V.head = null; V.bodyP = null; V.h0 = V.h1 = undefined; V.grp = new THREE.Group(); V.grp.matrixAutoUpdate = false; return V; }
  function wear(V, r) {
    if (!r) return null; V.src.push(r); r.ms_ = [];
    for (const s of r.parts || []) {
      const m = new THREE.SkinnedMesh(s.geo, s.mat); m.bindMode = 'detached'; m.bind(V.rig, RIG.IDM); if (!s.geo.boundingSphere || s.geo.boundingSphere.radius < 2) s.geo.boundingSphere = SPH; m.matrixAutoUpdate = false;
      m.castShadow = s.shadow !== false && !(V.body && Q); m.receiveShadow = true; m.renderOrder = s.order || 0; m.customDepthMaterial = s.depth || depM; m.userData.part = s; m.userData.mat = s.mat; V.grp.add(m); V.parts.push(m); r.ms_.push(m);
    }
    return r;
  }
  /* 헤드셋: 가까운 사람의 옷·손·장비는 재질이 하나다. 한 그물로 묶어 그리기를 세 번에서 한 번으로 줄인다. 손 모양이 바뀌면 그 자리만 다시 적는다 */
  const FA = [['position', 3], ['normal', 3], ['ppU', 2], ['ppM', 4], ['ppA', 4], ['ppB', 4], ['skinIndex', 4], ['skinWeight', 4]], NF = 2;      // NF: 헤드셋에서 옷·손까지 자세한 사람 수(3.2 m 안, 셋째·넷째는 2 m 안). G.AV.allFull = true면 모두 자세하게(견줄 때)
  function fuse(V) {
    if (!Q || V.body || V.q !== 1 || V.fz || !V.bodyP || A.noFuse) return; const L = V.bodyP.ms_.concat(V.gear ? V.gear.ms_ : []), mt = L.length > 1 && L[0].material; if (!mt || L.some((m) => m.material !== mt || FA.some((k) => !m.geometry.attributes[k[0]]))) return;
    let n = 0, ni = 0, o = 0; const at = L.map((m) => { const z = n; n += m.geometry.attributes.position.count; ni += m.geometry.index.count; return z; }), g = new THREE.BufferGeometry(), I = new (n > 65535 ? Uint32Array : Uint16Array)(ni);
    for (const [k, z] of FA) { const a0 = L[0].geometry.attributes[k], a = new a0.array.constructor(n * z); L.forEach((m, i) => a.set(m.geometry.attributes[k].array, at[i] * z)); g.setAttribute(k, new THREE.BufferAttribute(a, z, a0.normalized)); }
    L.forEach((m, i) => { const x = m.geometry.index.array; for (let j = 0; j < x.length; j++) I[o++] = x[j] + at[i]; }); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = SPH;
    const m = new THREE.SkinnedMesh(g, mt), s = L[0]; m.bindMode = 'detached'; m.bind(V.rig, RIG.IDM); m.matrixAutoUpdate = false; m.castShadow = s.castShadow; m.receiveShadow = true; m.renderOrder = s.renderOrder; m.frustumCulled = s.frustumCulled; m.customDepthMaterial = s.customDepthMaterial; m.userData.part = { geo: g, mat: mt }; m.userData.mat = mt;
    for (const x of L) { V.grp.remove(x); V.parts.splice(V.parts.indexOf(x), 1); } V.grp.add(m); V.parts.unshift(m); V.fz = { m: m, L: L, at: at };
  }
  function unfuse(V) { const F = V.fz; if (!F) return; V.fz = null; V.grp.remove(F.m); V.parts.splice(V.parts.indexOf(F.m), 1); for (const x of F.L) { x.frustumCulled = F.m.frustumCulled; V.grp.add(x); V.parts.push(x); } F.m.geometry.dispose(); }
  function hands(V) { const F = V.fz, h = F && V.bodyP.ms_[1]; if (!h) return; for (const k of ['position', 'normal']) { const a = F.m.geometry.attributes[k], x = h.geometry.attributes[k].array, o = F.at[1] * 3; a.array.set(x, o); a.updateRange.offset = o; a.updateRange.count = x.length; a.needsUpdate = true; } }
  function shed(V, r) { if (!r) return; unfuse(V); for (const m of r.ms_) { V.grp.remove(m); V.parts.splice(V.parts.indexOf(m), 1); } V.src.splice(V.src.indexOf(r), 1); if (r.dispose) r.dispose(); }
  /* 한 단계 짓는다. 다 지었으면 참 */
  const fault = (e) => { if (!fault.n) console.error('pmavatar', e); fault.n = (fault.n || 0) + 1; };
  /* 짓는 함수에 steps가 있으면(function*: 잘게 나누어 짓고 return으로 같은 { parts… }를 준다) 한 프레임에 MS ms씩만 돌린다. SYNC면 끝까지 */
  let SYNC = false;
  function make(V, f, a, b, c) {
    if (!f.steps || SYNC) { V.gen = null; return f(a, b, c); } if (!V.gen) V.gen = f.steps(a, b, c); const t = performance.now(), ms = slot(); let z;
    try { do z = V.gen.next(); while (!z.done && performance.now() - t < ms); } catch (e) { V.gen = null; throw e; } if (!z.done) return null; V.gen = null; return z.value;
  }
  /* 판이 도는 중이 아니거나, 보여야 하는데 아직 아무 모습도 없는 사람이 있으면(bare) 조금 더 쓴다 */
  let bare = 0; const slot = () => (G.state !== 'play' || bare > lodF ? MS * 3.5 : MS);
  function step(av, q) {
    const V = av.lv[q] || level(av, q); if (V.ok) return true;
    try {
      if (q === 2) { const f = maker('far'); if (!V.gen) V.sig = sigOf(av); if (f) { const z = make(V, f, av.look, kit(av)); if (V.gen) return false; wear(V, z); } V.at = 3; }
      else if (Q && q === 0 && V.at === 0) { if (!V.gen) V.sig = sigOf(av); const z = make(V, PP.mid, av.look, kit(av)); if (V.gen) return false; V.bodyP = wear(V, z); }
      else if (V.at === 0) { const f = maker('body'); if (f) { const z = make(V, f, av.look, q, { vr: av.body }); if (V.gen) return false; V.bodyP = wear(V, z); } }
      else if (V.at === 1) { const f = av.body ? null : maker('head'); if (f) { const z = make(V, f, av.look, Q ? 1 : q, {}); if (V.gen) return false; V.head = wear(V, z); } }
      else if (!Q || q === 1) { if (!V.gen) V.sig = sigOf(av); const f = maker('gear'), k = kit(av); if (f && (k.vest || k.helm || k.pack)) { const z = make(V, f, av.look, q, k); if (V.gen) return false; V.gear = wear(V, z); } }
    } catch (e) { fault(e); }
    if (++V.at < 3) return false; if (V.head && V.head.helm) V.head.helm(V, av.hLv);
    V.ok = true; av.nearOK = !!((av.lv[0] && av.lv[0].ok) || (av.lv[1] && av.lv[1].ok)); for (let i = 0; i < 2; i++) if (q < 2) handOn(V, i, av.m.grip[i]); fuse(V); return true;
  }
  function regear(V, av) { if (Q && V.q === 0) { if (!V.gen) V.sg = sigOf(av); const z = make(V, PP.mid, av.look, kit(av)); if (V.gen) return; V.sig = V.sg; const o = V.bodyP; V.bodyP = wear(V, z); if (z.hand) for (let i = 0; i < 2; i++) z.hand(V, i, V['h' + i]); shed(V, o); if (V.head && V.head.helm) V.head.helm(V, av.hLv); return; }
    const f = maker('gear'), k = kit(av), old = V.gear; if (!V.gen) V.sg = sigOf(av); let z = null; if (f && (k.vest || k.helm || k.pack)) { z = make(V, f, av.look, V.q, k); if (V.gen) return; } V.sig = V.sg; unfuse(V); V.gear = wear(V, z); if (old) shed(V, old); if (V.head && V.head.helm) V.head.helm(V, av.hLv); fuse(V); }
  function refar(av) { const V = av.lv[2], f = maker('far'); if (!V.gen) V.sg = sigOf(av); let z = null; if (f) { z = make(V, f, av.look, kit(av)); if (V.gen) return; } const old = V.src.slice(); V.sig = V.sg; wear(V, z); for (const r of old) shed(V, r); }
  function handOn(V, i, k) { if (V['h' + i] === k) return; V['h' + i] = k; for (const r of V.src) if (r.hand) r.hand(V, i, k); if (V.fz) hands(V); }
  function drop(av, q) { const V = av.lv[q]; if (!V) return; if (V.gen && V.gen.return) { V.gen.return(); V.gen = null; } for (const r of V.src.slice()) shed(V, r); if (V.grp.parent) V.grp.parent.remove(V.grp); av.lv[q] = null; if (av.shown === q) av.shown = -1; av.nearOK = !!((av.lv[0] && av.lv[0].ok) || (av.lv[1] && av.lv[1].ok)); }
  /* q벌을 보인다. 아직 짓지 않았으면 있는 것 가운데 가장 가까운 벌 */
  const ORD = [[0, 1, 2], [1, 0, 2], [2, 1, 0]];
  function show(av, q) {
    let k = -1, z = -1; for (const j of ORD[q]) { const V = av.lv[j]; if (!V || !V.ok) continue; if (z < 0) z = j; if (V.head && V.head.ready && !V.head.ready()) continue; k = j; break; } if (k < 0) k = z;      // 얼굴 그림이 풀리기 전의 벌은 눈썹과 입술이 없다: 그동안은 다른 벌(먼 모습)을 보인다
    if (k !== av.shown) { const o = av.lv[av.shown]; if (o && o.grp.parent) av.root.remove(o.grp); av.shown = k; if (k >= 0) av.root.add(av.lv[k].grp); av.isFar = k === 2; }      // 안 보이는 벌은 장면에서 빼 둔다
    if (k >= 0) av.lv[k].seen = G.now || 0;
  }

  /* ───── 사람 만들기 ───── look: 차림(색과 번호). body가 참이면 VR에서 내려다보는 내 몸(머리와 팔이 없다) */
  const newM = (av) => { const m = (av.m = PM.fresh(av)); m.shotT = 9; m.kick = 0; m.shots = av.shots | 0; m.pins = []; return m; };
  G.makeAvatar = function (jacket, look, body) {
    const L = Object.assign({}, DEF, look || {}); L.jacket = L.jacket === undefined || jacket !== undefined ? jacket : L.jacket;
    const sex = G.sexOf(L), root = new THREE.Group(), h = Math.abs(Math.sin((L.jacket | 0) * 0.71 + (L.face | 0) * 3.3 + (L.hair | 0) * 0.013) * 951.3) % 1; root.rotation.order = 'YXZ';
    const av = { look: L, jacket: L.jacket, body: !!body, sex: sex, root: root, rig: new RIG.Rig(sex), T: new RIG.Joints(), seed: Math.random() * 6.283, k: body ? 1 : RIG.size(L), face: { blink: 0, gaze: [0, 0], expr: 'calm', k: 1, talk: 0 },
      lv: [null, null, null], shown: -1, isFar: true, nearOK: false, pin: !!body, want: 1e9, lodF: -1, goal: 2, acc: 0, tick: h, posed: false,
      held: null, gunM: null, back: null, backId: null, heldId: 'rifle', gunId: 'rifle', pose: 'long', propM: null, wingM: null, bands: null, marked: false, rim: false,
      vLv: 0, hLv: 0, packLv: body ? 0 : L.packLv !== undefined ? L.packLv : 1 + Math.floor(h * 2.2), bared: false, head: null, arms: null, far: null, hips: root, skins: [],
      c: 0, vs: 0, kick: 0, shots: 0, shotT: 9, fall: null, gone: false, px: undefined, step_: [0, 0], fw: [new V3(), new V3()] };
    newM(av); av.hand = (i, k) => { for (let q = 0; q < 2; q++) if (av.lv[q]) handOn(av.lv[q], i, k); };
    root.scale.setScalar(av.k); RIG.fk(av.T, RIG.POSES.stand, sex); RIG.write(av.rig, av.T); ALL.push(av); if (body && PP.ok) { now(av, Q ? 1 : 0); show(av, Q ? 1 : 0); }
    return av;
  };
  const now = (av, q) => { SYNC = true; try { while (!step(av, q)); } finally { SYNC = false; } };
  G.dropAvatar = function (av) {
    if (!av || av.gone) return; if (av.root.parent) av.root.parent.remove(av.root); for (let q = 0; q < 3; q++) drop(av, q);
    if (av.rig.boneTexture) { av.rig.boneTexture.dispose(); av.rig.boneTexture = null; } av.gone = true; const i = ALL.indexOf(av); if (i >= 0) ALL.splice(i, 1);
  };
  G.freeAvatar = G.dropAvatar;

  /* ───── 방탄구 ───── 자세를 잡을 때마다 vestLv·helmLv로 저절로 불리고, 바뀌었을 때만 적어 둔다(다시 짓는 일은 updateLod가 차례대로) */
  G.gearAvatar = function (av, vest, helm, pack) { av.vLv = clamp(vest | 0, 0, 3); av.hLv = av.body ? 0 : clamp(helm | 0, 0, 3); if (pack !== undefined) av.packLv = clamp(pack | 0, 0, 3); };
  G.gearReset = function (av) { if (av && !av.gone) G.gearAvatar(av, 0, 0); };

  /* ───── 표시 ───── 우리 편: 위팔 띠(흰 줄이 든 파란 띠)와 배낭의 네모. 적 윤곽(설정 rim): 가장자리의 밝은 테. 색만으로 가르지 않게 무늬와 자리가 있다 */
  const RIMC = [0, 0xeaf6ff, 0xffe14d, 0x7fdcff, 0xff6fd0], rimC = new THREE.Color(1, 0.5, 0.1), BAND = []; let rimK = 0, bandM = null;
  function band(sex) {
    if (BAND[sex]) return BAND[sex]; const Z = RIG.REST[sex], P = [], C = [], S = [], W = [], I = [], blue = [0.028, 0.27, 0.8], wh = [0.8, 0.8, 0.78], n = 14, k = sex ? 1 : 0.9;
    for (let i = 0; i < 2; i++) { const a = Z.p[B.ua[i]], d = Z.armD[i], ex = new V3(0, 0, 1), ey = new V3().crossVectors(d, ex); for (const [t, r, c] of [[0.36, 0.062, blue], [0.36, 0.0655, blue], [0.42, 0.066, blue], [0.42, 0.0662, wh], [0.46, 0.0662, wh], [0.46, 0.066, blue], [0.52, 0.0655, blue], [0.52, 0.062, blue]]) for (let j = 0; j < n; j++) { const u = (j / n) * 6.2832; _a.copy(a).addScaledVector(d, t * Z.J.AL1).addScaledVector(ex, Math.cos(u) * r * k).addScaledVector(ey, Math.sin(u) * r * k); P.push(_a.x, _a.y, _a.z); C.push(c[0], c[1], c[2]); S.push(B.ua[i], B.uaT[i], 0, 0); W.push(0.5, 0.5, 0, 0); }
      const o = i * 8 * n; for (let r = 0; r < 7; r++) for (let j = 0; j < n; j++) { const x = o + r * n + j, y = o + r * n + (j + 1) % n; I.push(x, x + n, y, y, x + n, y + n); } }
    const g = G.assemble([['box', 0x2f8fe8, 0, Z.J.HIP + 0.36, -0.286, 0.15, 0.13, 0.01], ['box', WH, 0, Z.J.HIP + 0.36, -0.289, 0.15, 0.03, 0.01]]), p = g.attributes.position.array, c = g.attributes.color.array, o = P.length / 3; for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); C.push(c[i], c[i + 1], c[i + 2]); S.push(B.pk, 0, 0, 0); W.push(1, 0, 0, 0); } if (g.index) for (const i of g.index.array) I.push(o + i); else for (let i = 0; i < p.length / 3; i++) I.push(o + i);
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(S, 4)); q.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4)); q.setIndex(I); q.computeVertexNormals(); q.boundingSphere = SPH; return (BAND[sex] = q);
  }
  G.markAvatar = function (av, on) {
    av.marked = !!on; if (av.bands) { av.bands.visible = av.marked; return; } if (!on || av.body) return;
    if (!bandM) bandM = PP.hook(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x101418 }));
    const m = (av.bands = new THREE.SkinnedMesh(band(av.sex), bandM)); m.bindMode = 'detached'; m.bind(av.rig, RIG.IDM); m.matrixAutoUpdate = false; m.receiveShadow = true; av.root.add(m);
  };
  G.rimAvatar = function (av, on) { av.rim = !!on; };
  function info(av, s, dt) {                                    // 셰이더에 넘기는 값: 테, 젖음, 다친 정도
    const T = av.T, M = T.mark, r = av.root.position;
    if (av.marked) { M[0] = 0.1; M[1] = 0.45; M[2] = 1; M[3] = 0.35; } else if (av.rim && rimK > 0) { M[0] = rimC.r; M[1] = rimC.g; M[2] = rimC.b; { const e = CE(), p = av.root.position, d = Math.hypot(p.x - e[12], p.z - e[14]), k0 = G.opt.rim > 1 ? 0.45 : 0.1; M[3] = rimK * (k0 + (1 - k0) * Math.min(1, Math.max(0, (d - 9) / 28))); } } else M[3] = 0;
    const rain = G.wetK ? G.wetK.value : 0, st = av.m.st; if (st === 'swim' || s.swim) av.wet = Math.min(1, (av.wet || 0) + dt * 1.5); else if (rain > 0.05 || av.wet > 0) { if ((av.wt = (av.wt || 0) - dt) < 0) { av.wt = 0.7; av.dry = !!(G.under && G.under(r.x, r.z, 0)); } av.wet = clamp((av.wet || 0) + (rain > (av.wet || 0) && !av.dry ? rain * dt * 0.08 : -dt * 0.02), 0, 1); }
    T.wet = av.wet || 0; T.hurt = s.hp !== undefined && s.hp > 0 ? clamp(1 - s.hp / 100, 0, 1) : 0;
  }

  /* ───── 표정 ───── 얼굴의 life(pfrhead.js)가 이 값으로 다가간다 */
  function mood(av, s, dt) {
    const F = av.face, m = av.m; if (s.flinchT > 0) av.oT = 0.45; else if (av.oT > 0) av.oT -= dt;
    F.look = av.fall || s.aim ? null : s.look || null; F.expr = av.fall ? 'dead' : av.oT > 0 || s.blindT > 0 || s.down ? 'pain' : s.cheer || s.smile ? 'smile' : m.shotT < 0.18 || s.meleeT > 0 || s.throwT > 0 || s.vault || s.climb || m.v > 5 ? 'effort' : s.aim ? 'aim' : 'calm'; F.k = av.oT > 0 && !s.down ? 1 : s.down ? 0.6 : 1;
  }

  /* ───── 발자국 ───── 발목이 내려와 멈춘 순간(어느 걸음 켜든 상관없다). 내 둘레 45 m 안에서만 */
  function prints(av, s, dt) {
    const m = av.m, P = G.player; if (!G.footprint || av.body || s.air || s.ride || s.swim || s.prone || s.down || m.v < 0.5 || !P || Math.abs(av.root.position.x - P.hx) > 45 || Math.abs(av.root.position.z - P.hz) > 45) { av.step_[0] = av.step_[1] = 1; return; }
    for (let i = 0; i < 2; i++) {
      PM.toWorld(av, m, av.T.A[i], _a); const w = av.fw[i], v = Math.hypot(_a.x - w.x, _a.z - w.z) / dt, on = v < 0.35 * m.v + 0.12; w.copy(_a);
      if (on && !av.step_[i]) {
        const yaw = m.ry + Math.atan2(m.vx, m.vz) * (m.vz > 0 ? 0.5 : 0), n = Math.sin(m.ry) * 0.05, c = Math.cos(m.ry) * 0.05; G.footprint(_a.x + n, _a.z + c, m.vz > 0 ? yaw : m.ry, i === 1);
        if (m.v > 4 && G.dust && G.printable && G.printable(_a.x, _a.z) && !(G.wetK && G.wetK.value > 0) && Math.random() < 0.6) { const h = G.heightAt(_a.x, _a.z), g = G.groundRGB(_a.x, _a.z, h, 0); G.dust(_a.x, h + 0.06, _a.z, 0.62 + g[0] * 0.25, 0.56 + g[1] * 0.2, 0.46 + g[2] * 0.15, 0.45, 0.55 + Math.random() * 0.25, 0.2); }
      }
      av.step_[i] = on ? 1 : 0;
    }
  }

  /* ───── 자세 ───── 부르는 쪽은 예전과 같다: G.poseAvatar(av, s, dt). 멀수록 드물게 한다(시간으로 센다: 부르는 쪽이 이미 드물게 불러도 겹쳐 느려지지 않는다) */
  const TINY = 1e-4;
  /* 비행선 갑판에 있으면 배가 지난번 뒤로 간 만큼을 걸음에서 뺀다(부르는 쪽은 아무것도 하지 않아도 된다) */
  const _d = { x: 0, z: 0 };
  function aboard(av) {
    const F = G.flight, r = av.root.position; if (!F || !F.vis || !F.toLocal || Math.abs(r.y - F.y) > 6) { av.ship = false; return; }
    F.toLocal(r.x, r.z, _d); if (Math.abs(_d.x) > 14 || Math.abs(_d.z) > 40) { av.ship = false; return; }
    if (av.ship) PM.carry(av, F.x - av.shx, F.y - av.shy, F.z - av.shz); av.ship = true; av.shx = F.x; av.shy = F.y; av.shz = F.z;
  }
  G.poseAvatar = function (av, s, dt) {
    if (!av || av.gone) return;
    if (s.weapon && av.heldId !== s.weapon) G.holdWeapon(av, s.weapon);
    if (av.body) G.gearAvatar(av, G.player.vestLv, 0); else if (s.vestLv !== undefined || s.helmLv !== undefined) G.gearAvatar(av, s.vestLv, s.helmLv, s.packLv);
    if (s.weapon2 !== undefined) G.backWeapon(av, s.weapon2 === s.weapon ? null : s.weapon2);
    if (av.fall) { A.unfall(av); if (!av.m) newM(av); }
    const m = av.m || newM(av); if (av.px === undefined) av.px = 0; if (PP.ok && !av.held && !av.body && !av.noGun) { setHeld(av); if (!av.held) av.noGun = true; if (av.lateB) { av.lateB = false; setBack(av); } }
    av.acc += dt;
    if (!av.pin && G.state === 'play') {
      if (!av.root.visible) { m.init = false; av.acc = 0; return; }      // 안개 너머라 보이지 않는다: 다시 보일 때 그 자리에서 새로 선다
      const w = av.want, e = av.isFar ? (w > 200 ? 12 : w > 60 ? 6 : 3) : w > (Q ? 45 : 80) ? 3 : w > (Q ? 14 : 45) ? 2 : 1;      // 1/60초 단위
      if (e > 1 && m.init && av.acc < (e - 0.5 + av.tick * e * 0.5) / 60) return; av.tick = 0;      // 처음 한 번만 저마다 다르게 늦춰, 모두가 한 프레임에 몰리지 않게 한다
    }
    dt = clamp(av.acc, 0.0005, 0.4); av.acc = 0;
    if (s.reloadT > 0) { if (!(s.reloadMax > 0) || av.autoRl) { if (!(av.rl > 0) || s.reloadT > av.rl + 0.05) { s.reloadMax = s.reloadT; av.autoRl = true; } } av.rl = s.reloadT; m.shots = 0; } else av.rl = 0;
    if (s.throwAuto > 0) { s.throwT = s.throwAuto; s.throwMax = 0.62; if ((s.throwAuto -= dt) <= 0) { s.throwAuto = 0; s.throwT = 0; } }      // 봇의 던지기(아래 init의 갈고리)
    m.kick *= Math.exp(-15 * dt); m.shotT += dt; av.kick = m.kick; av.shotT = m.shotT;
    info(av, s, dt); mood(av, s, dt);
    aboard(av); av.bare = av.ship && !s.air && !s.aim;      // 비행선 갑판에서는 총을 넣어 두고 빈손으로 저마다 다르게 서 있다
    /* 일으켜 세워진 직후에는 눈높이가 낮아 '엎드림'으로 잠깐 읽힌다: 도로 엎드렸다 일어나지 않게 1.2초 동안은 앉은 것으로 본다 */
    if (s.down) m.dnT = m.t; const lie = s.prone && !s.down && m.t - (m.dnT === undefined ? -9 : m.dnT) < 1.2; if (lie) s.prone = false;
    PM.drive(av, s, dt); av.posed = true; if (lie) s.prone = true;
    { const T = av.T, z = T.pel.y + T.hed.x + T.hed.y + T.hed.z + T.W[0].y + T.W[1].y + T.A[0].y + T.A[1].y; if (z - z !== 0) { if (!A.bad) A.bad = 0; if (A.bad++ < 3) console.error('자세가 깨졌다: ' + (av.m.st || '')); newM(av); RIG.fk(T, RIG.POSES.stand, av.sex); RIG.write(av.rig, T); return; } }      // 숫자가 깨지면 그 프레임만 버리고 새로 선다
    av.c += ((s.crouch ? 1 : 0) - av.c) * kOf(9, dt); av.vs = m.v;
    if (av.body) legsOnly(av, s);
    const near = av.want < 160 || av.pin || G.state !== 'play'; things(av, near); prints(av, s, dt);
    const V = av.lv[av.shown]; if (V && av.shown < 2 && (av.want < 40 || av.pin || G.state !== 'play')) for (let i = 0; i < V.src.length; i++) if (V.src[i].life) V.src[i].life(V, dt);
  };
  /* VR에서 내려다보는 내 몸: 목을 내 목 높이(s.neckY, 뿌리 틀)에 맞추고 무릎이 굽는다. 팔과 목은 몸통 속으로 접어 넣는다 */
  function legsOnly(av, s) {
    const T = av.T, X = av.rig, sw = av.m.st === 'swim' || av.m.st === 'air' || av.m.st === 'fall' || av.m.st === 'hang';
    if (!sw) {                                                  // 윗몸은 곧게, 조금 뒤로: 내려다볼 때 가슴이 다리를 가리지 않는다
      eq(q0, -0.1, 0, 0); T.cq.slerp(q0, 0.85); T.pel.z -= 0.05; if (s.neckY !== undefined) { RIG.trunk(T, av.sex); T.pel.y += clamp(s.neckY - T.nek.y, -0.62, 0.05); }
      RIG.trunk(T, av.sex); for (let i = 0; i < 2; i++) RIG.leg(T, i, _b.set(i ? 0.2 : -0.2, 0, 1), av.sex); RIG.write(X, T);
    }
    /* 어깨의 소매 뿌리는 진짜 두 팔(xrhands.js의 손)을 따라 돈다: s.arms[i] = { on, E 팔꿈치, W 손목 }(뿌리 틀, vrbody.js가 적는다). 손이 없으면 곧게 늘어뜨린다 */
    for (let i = 0; i < 2; i++) { const e = s.arms && s.arms[i], sg = i ? 1 : -1; if (e && e.on) { T.W[i].copy(e.W); _b.copy(e.E).sub(T.S[i]); } else { T.W[i].set(sg * 0.09, -0.52, 0.06).applyQuaternion(T.cq).add(T.S[i]); _b.set(sg * 0.3, -0.2, -1); } RIG.arm(T, i, _b, av.sex); } RIG.write(X, T);
    _a.set(0, -0.05, -0.01).applyQuaternion(T.cq).add(T.nek); RIG.put(X, B.nek, _a, T.cq, TINY); RIG.put(X, B.hed, _a, T.cq, TINY);
  }
  /* 움직이는 바닥(비행선 갑판)이 실어 나른 만큼은 걸음으로 치지 않는다. 디딘 발을 월드에 못 박아 두는 켜는 그 Vector3를 m.pins에 넣어 두면 함께 옮겨진다 */
  PM.carry = function (p, dx, dy, dz) {
    const m = p.m; if (!m || !m.init) return; m.px += dx; m.py += dy; m.pz += dz; const mv = (v) => { v.x += dx; v.y += dy; v.z += dz; }; for (const v of m.pins || []) mv(v);
    if (m.g && m.g.f) { m.g.gy += dy; for (const f of m.g.f) { mv(f.p); mv(f.to); mv(f.last); mv(f.from); f.ty += dy; f.fgy += dy; } }      // pmgait의 두 발
    if (m.a && m.a.x) for (const k in m.a.x) { const z = m.a.x[k].pins; if (z) for (const q of z) { mv(q.w); mv(q.f); } }      // pmacts의 짚은 손과 무릎
    if (PM.flowCarry) PM.flowCarry(m, dx, dy, dz);
    if (p.fw) for (const v of p.fw) { v.x += dx; v.z += dz; }
  };

  /* ───── 거리에 따른 모습 ───── */
  const LS = []; let lodF = 0, jobs = 0;
  const CE = () => G.camera.matrixWorld.elements;
  A.dist = (av) => { const e = CE(), p = av.root.position, dx = p.x - e[12], dy = p.y + 1 - e[13], dz = p.z - e[14], d = Math.sqrt(dx * dx + dy * dy + dz * dz), f = G.camera.fov; return f < 50 && !G.inVR && -(dx * e[8] + dy * e[9] + dz * e[10]) > d * 0.93 ? (d * f) / 72 : d; };      // 캐릭터와 카메라 사이의 거리(확대해 보고 있으면 줄여서)
  G.lodDist = function (av, d) { if (av.lodF === lodF) return; av.lodF = lodF; av.want = G.inVR ? (lens(), LZ.on ? Math.min(d, inLens(av, d)) : d) : G.camera.fov < 50 ? Math.min(d, A.dist(av)) : d; LS.push(av); };
  /* 헤드셋: 총에 달린 확대 조준경이 가리키는 사람도 그만큼 가까운 것으로 친다(렌즈 속에 먼 모습이 비치지 않게). 렌즈가 향한 곳은 한 프레임에 한 번만 구한다 */
  const LZ = { f: -1, on: false, e: null, k: 1, c: 1 };
  function lens() {
    if (LZ.f === lodF) return; LZ.f = lodF; const O = G.optic, g = G.gun && G.gun.parent; LZ.on = !!(O && O.fov > 0 && O.fov < 50 && g && g !== G.camera);
    if (LZ.on) { LZ.e = g.matrixWorld.elements; LZ.k = O.fov / 72; LZ.c = Math.cos(O.fov * 0.0105); }
  }
  function inLens(av, d) { const e = LZ.e, p = av.root.position, x = p.x - e[12], y = p.y + 1 - e[13], z = p.z - e[14], r = Math.sqrt(x * x + y * y + z * z); return r > 20 && -(x * e[8] + y * e[9] + z * e[10]) > r * LZ.c ? r * LZ.k : d; }
  G.lodAvatar = function (av, far) {
    const now_ = G.now || 0;
    if (far) { av.goal = 2; av.pin = false; av.want = 200; if (PP.ok && av.shown < 0 && G.state !== 'play') now(av, 2); show(av, 2); return; }
    if (G.state === 'play') { G.lodDist(av, A.dist(av) * 0.6); return; }      // 판이 도는 중: 다른 사람들과 함께 차례를 매긴다
    av.pin = true; av.want = 3; av.goal = Q ? 1 : 0; if (!PP.ok) return;
    now(av, av.goal); show(av, av.goal); av.lv[av.goal].seen = now_;      // 대기실·우승 장면: 지금 바로 보여야 한다
  };
  const stale = (av, q) => av.lv[q] && av.lv[q].ok && av.lv[q].sig !== sigOf(av);
  G.updateLod = function () {
    rimK = [0, 0.7, 1.6][G.opt.rim] || 0; rimC.setHex(RIMC[G.opt.rimCol] || (G.opt.cvd ? 0xeaf6ff : 0xff6a3d)).convertSRGBToLinear();
    const t = G.now || 0; lodF++; jobs = 0;
    for (const a of LS) { a.pin = false; a.key = a.want * (a.shown === 0 || a.shown === 1 ? 0.9 : 1); }      // 경계에서 깜빡이지 않게
    for (let i = 1; i < LS.length; i++) { const a = LS[i]; let j = i - 1; while (j >= 0 && LS[j].key > a.key) { LS[j + 1] = LS[j]; j--; } LS[j + 1] = a; }
    let near = 0, cut = 0;
    for (let i = 0; i < LS.length; i++) { const a = LS[i]; let g = a.root.visible && i < NR[0] && a.key < NEAR ? 0 : a.root.visible && i < NR[1] && a.key < G.LOD ? 1 : 2; if (Q && g === 1 && !A.allFull && a.want > (i < NF ? 3.2 : i < 4 ? 2 : 0) * (a.shown === 1 ? 1.12 : 1)) g = 0; a.goal = g; if (g < 2) { near++; cut = a.want; } show(a, g); }
    G.nearShown = near; G.lodCut = near >= NR[1] ? cut : G.LOD;
    if (PP.ok) work(LS);
    for (const a of LS) if (a.shown < 0 && a.gunM) a.gunM.visible = false;      // 몸이 아직 없는 사람의 총이 허공에 떠 있지 않게(자세를 잡을 때마다 다시 켜진다)
    LS.length = 0; pool(t);
  };
  /* 짓기: 가까운 사람부터 한 단계씩. 0 아무것도 없는 사람의 먼 모습 1 바라는 벌 2 바뀐 방탄구(보이는 벌) 3 나머지 사람의 먼 모습(쉬는 때) */
  function work(L) {
    const t = performance.now(), out = () => performance.now() - t > MS; let n = 0;
    for (const a of L) if (a.shown < 0 && !a.gone && a.root.visible) { bare = lodF + 2; break; }
    if (Q) for (const a of L) if (!a.gone && a.root.visible && a.shown < 0 && a.goal !== 1 && !(a.lv[2] && a.lv[2].ok)) { step(a, 2); show(a, a.goal); jobs++; return; }      // 아무것도 없는 사람부터
    for (const a of L) { if (a.gone || !a.root.visible) continue; if (a.shown < 0 && !(a.lv[2] && a.lv[2].ok) && a.goal !== 1) { step(a, 2); show(a, a.goal); n++; } else if (!a.lv[a.goal] || !a.lv[a.goal].ok) { step(a, a.goal); show(a, a.goal); n++; } else if (stale(a, a.shown)) { n++; if (a.shown === 2) refar(a); else regear(a.lv[a.shown], a); } if (n) { jobs++; if (out() || Q) return; n = 0; } }
    for (const a of ALL) { if (a.pin && a.shown >= 0 && stale(a, a.shown)) { if (a.shown === 2) refar(a); else regear(a.lv[a.shown], a); return; } if (a.body) { const q = Q ? 1 : 0; if (!a.lv[q] || !a.lv[q].ok) { step(a, q); show(a, q); return; } if (stale(a, q)) { regear(a.lv[q], a); return; } } }
    if (Q && lodF % 3) return;
    for (const a of ALL) if (!a.body && !(a.lv[2] && a.lv[2].ok)) { step(a, 2); if (a.shown < 0) show(a, 2); jobs++; if (out() || Q) return; }
    for (const a of ALL) if (stale(a, 2) && a.root.visible) { refar(a); return; }
    if (PP.idle && !n) PP.idle(slot(), ALL);      // 할 일이 없으면 곧 쓸 옷과 장비의 틀을 미리 짓는다(pmpeople.js)
  }
  /* 헤드셋: 가까운 사람의 그림자는 먼 모습(한 덩어리, 같은 뼈대)이 드리운다. 그림자만 그리는 동안 바꿔 끼우므로 화면의 몸은 그대로다. 한 사람에 그리기 1~3번과 세모 4천 개가 준다 */
  const swp = [];
  function shade(R) {
    const S = R.shadowMap, f = S.render; if (!Q || S.pm_) return; S.pm_ = true;
    S.render = function (l, sc, c) {
      swp.length = 0;
      if (S.enabled && l.length && (S.autoUpdate || S.needsUpdate) && !A.fullShade) for (const a of ALL) { const v = a.shown >= 0 && a.shown < 2 && !a.body && a.root.visible && a.lv[a.shown], w = v && a.lv[2]; if (!w || !w.ok || !w.parts.length || !v.parts.length) continue; for (const m of v.parts) { m.userData.cs = m.castShadow; m.castShadow = false; } for (const m of w.parts) m.matrixWorld.copy(v.parts[0].matrixWorld); a.root.children.push(w.grp); swp.push(a); }
      try { return f.call(S, l, sc, c); } finally { for (const a of swp) { a.root.children.pop(); for (const m of a.lv[a.shown].parts) m.castShadow = m.userData.cs; } swp.length = 0; }
    };
  }
  G.on('init', () => shade(G.renderer));
  function pool(t) { for (let q = 0; q < 2; q++) { let n = 0, o = null; for (const a of ALL) { const V = a.lv[q]; if (!V) continue; n++; if (a.shown !== q && !a.body && t - V.seen > 0.5 && (!o || V.seen < o.lv[q].seen)) o = a; } if (n > POOL[q] && o) drop(o, q); } }
  A.stats = () => ({ people: ALL.length, q0: ALL.filter((a) => a.lv[0]).length, q1: ALL.filter((a) => a.lv[1]).length, far: ALL.filter((a) => a.lv[2]).length, shown: [0, 1, 2].map((q) => ALL.filter((a) => a.shown === q && a.root.visible).length), near: G.nearShown, cut: Math.round(G.lodCut), jobs: jobs });
  A.built = ALL; A.warmHeads = () => {}; A.regear = () => {}; A.rebuild = (av) => { for (let q = 0; q < 3; q++) drop(av, q); now(av, 2); if (!Q) now(av, 0); show(av, Q ? 1 : 0); }; A.settle = () => {}; A.recolor = (av, o) => { Object.assign(av.look, o); for (let q = 0; q < 3; q++) drop(av, q); };      // 색만 바꾼다(분대의 강조색): 보일 때 다시 짓는다
  /* 다시 살아났다(되살리기, 새 판): 처음부터 다시 선다 */
  /* 화면 밖 솎기는 뿌리 둘레 2.1 m 공으로 한다. 몸이 뿌리에서 멀어지면 끈다(안 그러면 눈앞의 몸이 사라진다) */
  function cull(av, on) { for (const V of av.lv) if (V && V.parts) for (const m of V.parts) m.frustumCulled = on; if (av.bands) av.bands.frustumCulled = on; }
  A.unfall = function (av) { av.fall = null; cull(av, true); newM(av); };

  /* ───── 준비 ───── 그림 같은 자료(PP.wait)가 다 되어야 짓기 시작한다. 셰이더는 warm.js가 미리 만들도록 세 벌을 숨겨 둔 사람 하나를 세운다 */
  PP.ok = false;
  G.on('init', () => {
    PP.ready = Promise.all(PP.wait || []).catch((e) => fault(e)).then(() => { PP.ok = true; });
    const w = G.warm; if (w) G.warm = (done, say) => PP.ready.then(() => { performance.mark('pp-ready'); try { sample(); performance.mark('pp-sample'); for (const a of ALL) if (a.root.visible && !a.body && a.lv[2] === null) { now(a, 2); show(a, 2); } } catch (e) { fault(e); } w(done, say); });
    if (/studio/.test(location.hash)) PP.ok = true;             // 스튜디오는 PP.wait를 기다린 뒤에 init을 부른다
    G.on('over', () => { if (G.meAv) G.gearAvatar(G.meAv, G.player.vestLv, G.player.helmLv); });      // 우승 장면에는 입고 있던 방탄구 그대로 선다
    G.on('title', () => G.gearReset(G.meAv)); G.on('match', () => { for (const b of G.bots) G.gearReset(b.av); for (const p of G.others || []) G.gearReset(p.av); });
    /* 봇이 수류탄을 던지는 순간을 엿들어 팔을 뿌리게 한다 */
    const h = (name, at) => { const f = G[name]; if (typeof f !== 'function') return; G[name] = function () { const o = arguments[at]; if (o && o.av && !(o.throwT > 0)) o.throwAuto = 0.43; return f.apply(this, arguments); }; }; h('throwNade', 6); h('throwKindAt', 1);
    /* 쓰러지는 동안에도 등에 멘 총과 얼굴이 몸을 따라간다(쓰러짐은 pmfall.js가 셈한다. 그 파일의 init이 먼저 돌도록 앞에 읽는다) */
    const d0 = G.dropBody; if (d0) G.dropBody = function (o, dt) {
      const av = o.av, F = av && av.fall, still = !!(F && F.done && F.shown); d0(o, dt); if (!av || !av.T || (still && !av.isNew)) return; av.isNew = false;
      if (av.back) { if (av.backId && av.want < 160) sling(av, av.back, -1); else av.back.visible = false; } if (av.propM) av.propM.visible = false; if (av.wingM) av.wingM.visible = false;
      { const P = av.T.pel; cull(av, Math.abs(P.x) + Math.abs(P.z) < 0.7); }      // 달리다 쓰러지면 뿌리에서 3 m 넘게 미끄러진다
      av.T.speed = 0; const V = av.lv[av.shown]; if (V && av.shown < 2 && av.want < 40) for (const r of V.src) if (r.life) r.life(V, dt);
    };
  });
  /* 가까운 모습의 셰이더만 있으면 된다: 몸과 장비는 중간 모습의 그물에 가까운 재질을 입힌다(가까운 몸의 틀을 여기서 지으면 불러오는 시간이 는다) */
  function near(a, mid) {
    const V = level(a, 0), M = PP.getMats(), H = maker('head'), re = (r) => ({ parts: r.parts.map((s) => Object.assign({}, s, { mat: s.mat === M[1] ? M[0] : s.mat })) }), b = mid.lv[1]; if (b.bodyP) V.bodyP = wear(V, re(b.bodyP)); if (b.gear) V.gear = wear(V, re(b.gear)); if (H) V.head = wear(V, H(a.look, 0, {}));
    if (V.head && V.head.helm) V.head.helm(V, a.hLv); V.sig = sigOf(a); V.at = 3; V.ok = a.nearOK = true;
  }
  function sample() {
    const g = new THREE.Group(); g.position.set(0, -60, 0); g.visible = false; const me = G.lookOf && G.profile ? G.lookOf(G.profile.look) : G.randomLook ? G.randomLook(3) : {}; let mid = null;      // 내 차림으로: 지은 틀을 대기실의 내가 그대로 쓴다
    for (const q of Q ? [1, 2] : [1, 2, 0]) { const a = G.makeAvatar(0x556070, Object.assign({}, me)); a.vLv = a.hLv = a.packLv = 2; G.markAvatar(a, true); if (q) now(a, q); else near(a, mid); if (q === 1) mid = a; show(a, q); g.add(a.root); ALL.splice(ALL.indexOf(a), 1); }
    G.scene.add(g);
  }
})();
