/* 잿빛 고리 · xrprops — VR에서 손에 쥐는 작은 것들: 가슴의 투척물(핀·던지기), 약주머니의 회복 물품(감기·마시기·찌르기), 바닥의 물자 집기, 휘둘러 치기.
   던지는 빠르기는 놓는 순간의 손의 빠르기에서 나온다. 쓰는 시간·피해·개수의 셈은 PC와 같다 */
(function () {
  'use strict';
  const G = window.G, X = G.vrh, A = G.glove, T = G.vrTorso, P = G.player;
  if (!X) return;
  const L = X.L, R = X.R, V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), clamp = G.clamp, ONE = V(1, 1, 1), QI = new THREE.Quaternion();
  const LR = [L, R], t1 = V(), t2 = V(), t3 = V(), q1 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
  const solo = () => !(G.net && G.net.inGame && G.net.inGame());

  /* ───── 모양 ───── y가 위, 손에 쥐면 엄지 쪽이 위 */
  const D = 0x26282c, M = 0x8f9a9c, W = 0xe9e4d6;
  const SHAPE = {
    nade: [['sph', 0x4d5a3a, 0, 0, 0, 0.031, 0.037, 0.031], ['cyl', 0x3c4630, 0, 0.012, 0, 0.0316, 0.004, 0.0316], ['cyl', 0x3c4630, 0, -0.012, 0, 0.0308, 0.004, 0.0308], ['cyl', D, 0, 0.038, 0, 0.012, 0.02, 0.012], ['box', M, 0.015, 0.024, 0, 0.005, 0.05, 0.011, 0, 0, 0.12], ['box', M, 0.006, 0.05, 0, 0.022, 0.005, 0.011]],
    smoke: [['cyl', 0x6b7478, 0, 0, 0, 0.027, 0.094, 0.027], ['cyl', W, 0, 0.012, 0, 0.0275, 0.016, 0.0275], ['cyl', D, 0, 0.052, 0, 0.013, 0.016, 0.013], ['box', M, 0.017, 0.03, 0, 0.005, 0.058, 0.011, 0, 0, 0.1], ['cyl', D, 0, -0.047, 0, 0.0278, 0.006, 0.0278]],
    flash: [['cyl', D, 0, 0, 0, 0.022, 0.092, 0.022], ['cyl', 0x55585c, 0, 0.045, 0, 0.025, 0.012, 0.025], ['cyl', 0x55585c, 0, -0.045, 0, 0.025, 0.012, 0.025], ['cyl', 0xffc861, 0, 0.0, 0, 0.0226, 0.01, 0.0226], ['cyl', D, 0, 0.058, 0, 0.011, 0.016, 0.011], ['box', M, 0.015, 0.036, 0, 0.005, 0.056, 0.011, 0, 0, 0.1]],
    fire: [['cyl', 0x6a4a22, 0, -0.012, 0, 0.031, 0.1, 0.031], ['cyl', 0x7a5a30, 0, 0.055, 0, 0.0115, 0.05, 0.0115], ['sph', 0x6a4a22, 0, 0.036, 0, 0.0305, 0.018, 0.0305], ['cyl', W, 0, 0.088, 0, 0.0085, 0.03, 0.0085, 0.2], ['cyl', W, 0, -0.014, 0, 0.0315, 0.05, 0.0315]],
    bandage: [['cyl', W, 0, 0, 0, 0.028, 0.052, 0.028], ['cyl', 0xcfc8b6, 0, 0, 0, 0.0284, 0.006, 0.0284], ['cyl', 0xb9b09a, 0, 0.0262, 0, 0.012, 0.001, 0.012], ['box', W, 0.02, 0, 0.026, 0.034, 0.05, 0.002, 0, 0.5, 0]],
    med: [['cyl', 0xdfe6ea, 0, 0, 0, 0.0125, 0.1, 0.0125], ['cyl', 0x2f6fb0, 0, -0.01, 0, 0.0128, 0.045, 0.0128], ['cyl', D, 0, 0.056, 0, 0.015, 0.014, 0.015], ['cyl', D, 0, -0.054, 0, 0.0085, 0.012, 0.0085], ['cyl', M, 0, -0.072, 0, 0.0016, 0.028, 0.0016]],
    drink: [['cyl', 0x2f4f63, 0, -0.012, 0, 0.0305, 0.11, 0.0305], ['cyl', W, 0, -0.014, 0, 0.031, 0.05, 0.031], ['cyl', 0x2f4f63, 0, 0.052, 0, 0.019, 0.022, 0.019], ['cyl', D, 0, 0.069, 0, 0.014, 0.014, 0.014]]
  };
  const GEO = {}, HOLD = {};
  X.propGeo = (k) => GEO[k] || (GEO[k] = G.assemble(SHAPE[k]));
  /* 물건을 쥔 손의 자리: 물건 좌표에서 오른손은 +x 쪽, 엄지가 위 */
  function holdOf(k, left) {
    const key = k + (left ? 'l' : 'r'); if (HOLD[key]) return HOLD[key];
    const pr = A.prims(SHAPE[k]), F = A.frame([0, k === 'med' ? 0.012 : -0.004, 0], [-0.16, -0.12, -1], [1, 0, -0.1], 0.062, false, pr, -0.001), p = A.grasp(F, pr, { t: k === 'med' ? [0.75, -0.35, 0.5, -0.2, -0.7, 0.5] : [0.7, -0.4, 0.5, -0.3, -0.7, 0.5] }), f = left ? A.mirror(F) : F;
    m1.compose(f.p, f.q, ONE).invert();
    return (HOLD[key] = { m: m1.clone(), p: p });
  }
  const mesh = {};
  const prop = (h) => { let m = mesh[h.role]; if (!m) { m = mesh[h.role] = new THREE.Mesh(new THREE.BufferGeometry(), X.mat); m.matrixAutoUpdate = false; m.frustumCulled = false; m.visible = false; X.root.add(m); } return m; };
  function showProp(h, k) {                                    // 손에 쥔 물건 k를 그린다
    const m = prop(h), o = holdOf(k, h.left), g = X.propGeo(k);
    if (m.geometry !== g) m.geometry = g;
    m.matrix.compose(h.gp, h.gq, ONE).multiply(o.m); m.visible = h.shown;
  }

  /* ───── 투척물 ───── */
  const N = { kind: '', pin: false, t: 0, tk: 0 };
  const thrown = (k) => (G.THROW && G.THROW[k]) || { name: '수류탄', vr: 1.7, cnt: 'nades' };
  const cooks = (k) => !!G.THROW && (k === 'nade' || k === 'flash');
  function pin(h) {
    N.pin = true; N.t = thrown(N.kind).fuse || 2.6; N.tk = 0;
    X.haptic(L, 0.8, 40); X.haptic(R, 0.3, 25); G.audio.clink(0, 0); X.say(h, cooks(N.kind) ? '핀 뽑음 ' + N.t.toFixed(0) : '핀 뽑음');
  }
  function spend(k) { const c = thrown(k).cnt; P[c] = Math.max(0, (P[c] || 0) - 1); if (!P[c] && G.throwNext) G.throwNext(true); }
  X.grabs.push({
    id: 'throw', busy: 'nade', roles: 'L',
    score: function (h) { const z = h.zone; return z && z.id === 'throw' && !(P.healT > 0) && !P.swim && X.throwOn(z.kind) && X.throwCount(z.kind) > 0 && !X.magBusy() ? (h.palm.distanceTo(z.c) / z.r) * 0.55 : -1; },
    start: function (h) {
      N.kind = X.nadeKind = h.zone.kind; P.throwKind = N.kind; N.pin = false;
      X.haptic(h, 0.6, 45); G.audio.clink(0, 0);
      if (G.vrTip) G.vrTip('vrpin', '방아쇠로 핀을 뽑고, 던지며 그립 놓기', 'L', 4);
    },
    tick: function (h, dt, I) {
      if (P.vehicle || P.swim) return false;                   // 차에 타거나 물에 들면 거둔다(PC와 같다)
      if (I.now.lt) I.use.lt = true;                           // 투척물을 쥔 동안 이 손의 방아쇠는 핀이다
      if (!N.pin && (I.hit('lt') || (I.hit('rg') && R.palm.distanceTo(h.palm) < 0.13))) pin(h);
      if (N.pin && cooks(N.kind)) {
        N.t -= dt; N.tk -= dt;
        if (N.tk <= 0) { N.tk = N.t < 1 ? 0.18 : 0.5; X.haptic(h, 0.35, 20); if (N.t > 0.4) X.say(h, '터지기까지 ' + Math.max(0, N.t).toFixed(1)); }
        if (N.t <= 0) { const k = N.kind; X.nadeKind = ''; N.pin = false; spend(k); G.throwNade(h.wp.x, h.wp.y, h.wp.z, 0, 0, 0, P, false, k, 0.02); return false; }
      }
      return true;
    },
    end: function (h, dropped) {
      const k = N.kind, K = thrown(k);
      if (!X.nadeKind) return;
      X.nadeKind = '';
      X.throwVel(h, t1); if (dropped) t1.set(0, 0, 0);
      const sp = t1.length();
      if (!N.pin && (sp < 1.1 || dropped)) { X.haptic(h, 0.3, 25); G.audio.clink(0, 0); return; }      // 던지지 않고 놓았다: 제자리로 돌아간다
      if (X.throwCount(k) <= 0) return;
      if (!P.alive || P.down) {                                // 핀을 뽑은 채 쓰러졌다: 발밑에 떨어져 마저 터진다(PC와 같다)
        if (N.pin && cooks(k) && G.state === 'play') { spend(k); G.throwNade(h.wp.x, h.wp.y, h.wp.z, 0, 0, 0, P, false, k, Math.max(0.05, N.t)); }
        N.pin = false; return;
      }
      if (dropped && !G.inVR) { N.pin = false; return; }       // 헤드셋을 벗었다: 도로 넣은 것으로 친다
      aid(t1); t1.multiplyScalar(K.vr || 1.7); t1.x += P.vx || 0; t1.z += P.vz || 0;
      if (t1.length() > 24) t1.setLength(24);
      spend(k); N.pin = N.pin && cooks(k);
      G.throwNade(h.wp.x, h.wp.y, h.wp.z, t1.x, t1.y, t1.z, P, false, k, N.pin ? Math.max(0.05, N.t) : undefined);
      G.emit('throw', k, false); X.haptic(h, clamp(0.2 + sp * 0.06, 0.2, 0.7), 30); if (G.audio.throwIt) G.audio.throwIt(); N.pin = false;
    }
  });
  /* 약한 조준 도움: 팔을 휘두르면 손은 몸 안쪽으로 감긴다. 보고 있는 쪽과 어긋난 각이 28도 안이면 그 3할을 되돌린다 */
  function aid(v) {
    const h = Math.hypot(v.x, v.z); if (h < 1) return;
    const a = Math.atan2(v.x, v.z), d = G.angDiff(a, Math.atan2(P.fx, P.fz));
    if (Math.abs(d) < 0.49) { const b = a + d * 0.3; v.x = Math.sin(b) * h; v.z = Math.cos(b) * h; }
  }

  /* ───── 회복 물품 ───── */
  const Hl = { kind: '', on: false, inT: 0, outT: 0, tk: 0 }, HN = { bandage: '붕대', med: '구급 주사', drink: '회복 물약' }, HAVE = { bandage: 'bandages', med: 'meds', drink: 'drinks' };
  const kinds = () => ['bandage', 'med', 'drink'].filter((k) => (P[HAVE[k]] || 0) > 0 && (G.HEAL || k === 'med'));
  function best() {
    const K = kinds(), has = (k) => K.indexOf(k) >= 0;
    for (const k of P.hp < 50 ? ['med', 'bandage', 'drink'] : P.hp < 75 ? ['bandage', 'med', 'drink'] : P.hp < 100 ? ['drink', 'med', 'bandage'] : ['drink', 'bandage', 'med']) if (has(k)) return k;
    return '';
  }
  X.healLabel = function () { if (G.state !== 'play') return ''; const s = []; if (P.bandages > 0) s.push('붕대 ' + P.bandages); if (P.meds > 0) s.push('구급 ' + P.meds); if (P.drinks > 0) s.push('물약 ' + P.drinks); return s.join(' · '); };
  const HOW = { bandage: '총 든 팔뚝에 대고 감기', med: '허벅지에 대기', drink: '입에 대고 마시기' };
  /* 그 물품을 쓸 자리까지의 거리(1보다 작으면 닿았다) */
  function reach(h, k) {
    const seg = () => { t1.copy(R.palm); t2.copy(R.elbow).lerp(t1, 0.1); t1.sub(t2); t3.subVectors(h.palm, t2); const u = clamp(t3.dot(t1) / (t1.lengthSq() || 1), 0, 0.85); return t3.addScaledVector(t1, -u).length(); };
    if (k === 'bandage') return seg() / 0.135;
    if (k === 'drink') return h.palm.distanceTo(t1.set(0, -0.085, -0.085).applyQuaternion(G.camera.quaternion).add(T.eye)) / 0.17;
    let d = 9; for (const s of [-1, 1]) d = Math.min(d, h.palm.distanceTo(T.at(s * 0.12, -0.84, -0.1, t1)) / 0.21);
    return Math.min(d, R.on ? seg() / 0.11 : 9);
  }
  X.grabs.push({
    id: 'heal', busy: 'loot', roles: 'L',
    score: (h) => (h.zone && h.zone.id === 'heal' && G.state === 'play' && !X.magBusy() && best() ? Math.min(0.55, (h.palm.distanceTo(h.zone.c) / h.zone.r) * 0.5) : -1),
    start: function (h) { Hl.kind = P.healT > 0 && P.healKind ? P.healKind : best(); Hl.on = P.healT > 0; Hl.inT = Hl.outT = 0; X.haptic(h, 0.5, 35); G.audio.clink(0, 0); X.say(h, HN[Hl.kind] + ' · ' + HOW[Hl.kind]); },
    tick: function (h, dt, I) {
      if (P.vehicle && P.vehicle.driver === P) return false;
      if (I.now.lt) I.use.lt = true;
      if (I.hit('lt') && !(P.healT > 0)) {                     // 방아쇠: 다른 물품으로 바꿔 쥔다
        const K = kinds(), i = K.indexOf(Hl.kind); if (K.length > 1) { Hl.kind = K[(i + 1) % K.length]; X.haptic(h, 0.35, 20); X.say(h, HN[Hl.kind] + ' · ' + HOW[Hl.kind]); }
      }
      const d = reach(h, Hl.kind);
      if (P.healT > 0) {
        Hl.on = true; Hl.outT = d > 1.9 ? Hl.outT + dt : 0;
        if ((Hl.tk -= dt) <= 0) { Hl.tk = 0.28; X.haptic(h, 0.2, 14); }
        if (Hl.outT > 0.8 && G.healStop) { G.healStop('치료를 멈췄다'); Hl.on = false; Hl.inT = -0.5; }
        return true;
      }
      if (Hl.on) { Hl.on = false; X.haptic(h, 0.6, 60); return kinds().indexOf(Hl.kind) >= 0; }      // 다 썼다. 남아 있으면 손에 다음 것이 들린다
      if (d < 1) { Hl.inT += dt; if (Hl.inT > 0.12) { Hl.inT = -0.8; X.hush(); X.haptic(h, 0.55, 40); if (G.healUse) G.healUse(Hl.kind); else G.useMed(); } } else Hl.inT = Math.min(Hl.inT + dt * 0.5, 0);
      return true;
    },
    end: function (h) { X.haptic(h, 0.18, 15); }
  });
  /* 진행 고리: 치료하는 동안 지도 든 손에 뜬다 */
  let ring = null, rback = null;
  function ringTick() {
    const on = P.healT > 0 && L.shown && X.live;
    if (!ring) {
      if (!on) return;
      const m = (o) => new THREE.MeshBasicMaterial({ color: 0xf3ead7, transparent: true, opacity: o, depthTest: false, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide });
      ring = new THREE.Mesh(new THREE.RingGeometry(0.036, 0.0455, 60, 1, Math.PI / 2, Math.PI * 2), m(1)); rback = new THREE.Mesh(new THREE.RingGeometry(0.034, 0.0475, 40), m(0.28)); ring.material.color.setHex(0xffc861);
      for (const q of [rback, ring]) { q.renderOrder = 29; q.frustumCulled = false; X.root.add(q); }
    }
    ring.visible = rback.visible = on; if (!on) return;
    const n = Math.round(60 * clamp(1 - P.healT / (P.healMax || 1), 0, 1)); ring.geometry.setDrawRange(0, n * 6);
    rback.position.copy(L.palm); rback.position.y += 0.115; rback.quaternion.copy(G.camera.quaternion);
    ring.position.copy(rback.position); ring.quaternion.copy(rback.quaternion); ring.scale.x = -1;       // 시계 방향으로 찬다
  }

  /* ───── 바닥의 물자 ───── 가리키거나 손을 뻗으면 테가 둘리고, 그립을 쥐면 손으로 날아온다 */
  const WEAR = { helm1: 'helm', helm2: 'helm', helm3: 'helm', vest1: 'vest', armor: 'vest', vest3: 'vest' }, IM = {};
  function instOf(it) {                                        // 이 물자를 그리는 인스턴스 묶음(종류마다 한 번만 찾는다)
    if (G.lootInst) return G.lootInst(it);                       // lootlod.js: 물자는 이제 종류마다의 메시가 없다
    if (IM[it.kind]) return IM[it.kind];
    for (const m of G.scene.children) {
      if (!m.isInstancedMesh || !m.visible || m.count <= it.slot) continue;
      const a = m.instanceMatrix.array, k = it.slot * 16; if (m.geometry.attributes.color && Math.abs(a[k + 12] - it.x) < 0.02 && Math.abs(a[k + 14] - it.z) < 0.02 && a[k + 13] - it.y < 1.2 && a[k + 13] - it.y > -0.2) {
        m.getMatrixAt(it.slot, m1); if (Math.abs(m1.getMaxScaleOnAxis() - 1) < 0.02 && it.kind !== 'bag') continue;      // 크기가 1인 것은 빛기둥이다
        return (IM[it.kind] = m);
      }
    }
    return null;
  }
  let line = null, scanT = 0;
  const F = { L: null, R: null };                              // 손에 쥔 물자 { it, y0, k 날아온 정도, from, q0, s0, geo }
  function outline() {
    const m = new THREE.MeshBasicMaterial({ color: 0xffc861, side: THREE.BackSide, fog: false, toneMapped: false });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.009;'); };
    line = new THREE.Mesh(new THREE.BufferGeometry(), m); line.matrixAutoUpdate = false; line.frustumCulled = false; line.visible = false; G.scene.add(line);
  }
  X.warmLoot = () => { if (!line) outline(); };                // 시작할 때 xrhands.js가 부른다: 처음 물자를 가리키는 순간 셰이더를 만드느라 끊기지 않게
  const canLoot = (h) => X.live && G.state === 'play' && !P.vehicle && !P.air && !(P.healT > 0) && h.on && !h.hold && (h.busy === '') && (h === L ? !X.magBusy() : !X.gunShown());
  function look(h) {
    if (!canLoot(h) || h.zone) return null;
    X.root.updateWorldMatrix(true, false); t1.set(0, 0, -1).applyQuaternion(h.q).transformDirection(X.root.matrixWorld);
    let best = null, bs = 0.3;
    for (const it of G.items) {
      const dx = it.x - h.wp.x, dz = it.z - h.wp.z; if (dx > 3.2 || dx < -3.2 || dz > 3.2 || dz < -3.2 || it.loot || it.alive === false) continue;
      const dy = it.y + (G.lootMid ? G.lootMid(it) : 0.78) - h.wp.y, r = Math.hypot(dx, dy, dz); if (r > 3 || Math.abs(P.y - it.y) > 2.4 || Math.hypot(P.x - it.x, P.z - it.z) > 3.4) continue;
      const c = (dx * t1.x + dy * t1.y + dz * t1.z) / (r || 1), s = r < 0.32 ? r * 0.3 : Math.acos(clamp(c, -1, 1)) + 0.02 * r - (it === h.loot ? 0.06 : 0);
      if (s < bs) { bs = s; best = it; }
    }
    if (best && best !== h.loot && !G.los(P.hx, P.hy, P.hz, best.x, best.y + (G.lootMid ? G.lootMid(best) + 0.1 : 0.8), best.z)) best = null;
    if (best && h === L && G.tablet && G.tablet.parent) {      // 손목 지도를 보고 있는 동안은 지도 뒤의 물자를 가리킨 것으로 치지 않는다
      G.camera.getWorldDirection(t2); t1.set(best.x - P.hx, best.y + (G.lootMid ? G.lootMid(best) : 0.78) - P.hy, best.z - P.hz).normalize(); t3.set(h.wp.x - P.hx, h.wp.y + 0.12 - P.hy, h.wp.z - P.hz).normalize();
      if (t3.dot(t2) > t1.dot(t2) + 0.004) best = null;
    }
    return best;
  }
  L.loot = R.loot = null;
  X.steps.push(function (dt) {
    if (!X.live) { L.loot = R.loot = null; return; }
    if ((scanT -= dt) <= 0) {
      scanT = 0.1;
      for (const h of LR) { const it = look(h); if (it && it !== h.loot) X.haptic(h, 0.15, 12); h.loot = it; h.spread = it ? 0.9 : 0.3; }
      G.vrLootAt = L.loot || R.loot;
      if (L.loot && G.vrTip) G.vrTip('vrloot', '그립으로 손에 집기', 'L', 3);
    }
    swing(dt);
  });
  const note = (it) => { const n = (G.nearLoot || []).find((q) => q.id === it.id); return (n && n.note) || ''; };
  X.grabs.push({
    id: 'loot', busy: 'loot', roles: 'LR',
    score: (h) => (h.loot && h.loot.alive !== false && G.items.indexOf(h.loot) >= 0 && !(G.grabbable && G.grabbable(h.wp.x, h.wp.y, h.wp.z)) ? 0.9 : -1),
    start: function (h) {
      const it = h.loot, m = instOf(it);
      if (!m) { if (G.pickItem(it.id)) { X.haptic(h, 0.6, 40); return; } return false; }
      const f = (F[h.role] = { it: it, y0: it.y, t: 0, from: V(), q0: new THREE.Quaternion(), s0: 1, geo: m.geometry, sc: V(), c: V(), gun: !!G.WEAPONS[it.kind], T: 0 });
      m.getMatrixAt(it.slot, m1); m1.premultiply(m2.copy(X.root.matrixWorld).invert()); m1.decompose(f.from, f.q0, f.sc); f.s0 = f.sc.x;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); m.geometry.boundingBox.getCenter(f.c); if (f.gun) f.c.set(0, -0.05, 0.015);      // 총은 손잡이를, 나머지는 가운데를 쥔다
      const br = m.geometry.boundingBox.getSize(t1).length() * 0.5; f.s1 = f.gun ? 1 : Math.min(1, 0.105 / br); f.off = f.gun ? 0 : br * f.s1 * 0.62;      // 큰 것은 손에 들 만하게 줄어든다
      f.T = clamp(0.1 + f.from.distanceTo(h.palm) * 0.055, 0.12, 0.26);
      it.y = -500; h.loot = null; X.haptic(h, 0.45, 30); G.audio.clink(0, 0);
    },
    tick: function (h, dt) {
      const f = F[h.role]; if (!f) return false;
      const w = f.t; f.t += dt; if (w < f.T && f.t >= f.T) X.haptic(h, 0.65, 40);
      if (G.items.indexOf(f.it) < 0 || f.it.alive === false) { F[h.role] = null; X.say(h, '다른 사람이 가져갔다'); return false; }
      if (!X.live || P.vehicle) return false;
      const s = where(h, f.it); if (s !== f.s) { f.s = s; if (s) { X.haptic(h, 0.35, 22); X.say(h, s === 'gun' ? '놓으면 총에 달기' : s === 'wear' ? (WEAR[f.it.kind] === 'helm' ? '놓으면 쓰기' : '놓으면 입기') : '놓으면 챙기기'); } }
      return true;
    },
    end: function (h, dropped) {
      const f = F[h.role]; if (!f) return; F[h.role] = null;
      const it = f.it, s = where(h, it), x = it.x, z = it.z;
      it.y = f.y0;
      if (G.items.indexOf(it) < 0) return;
      if (s && !dropped) {
        it.x = P.x; it.z = P.z; it.y = P.y;                    // 손에 있으니 내 자리에서 줍는 것이다
        const k = it.kind;
        if (G.pickItem(it.id)) { if (s === 'gun' && P.spare && P.spare.indexOf(k) >= 0 && G.attFit) G.attFit(k, X.cur()); X.haptic(h, 0.7, 45); X.hush(); return; }
        X.say(h, note(it) || '지금은 챙길 수 없다'); X.haptic(h, 0.3, 60);
      }
      /* 몸에서 떨어진 데서 놓았다: 그 자리 바닥에 내려놓는다 */
      X.throwVel(h, t1); const sp = Math.min(1, 3.2 / (t1.length() || 1)), px = h.wp.x + t1.x * sp * 0.4, pz = h.wp.z + t1.z * sp * 0.4;
      const far = Math.hypot(px - P.x, pz - P.z) > 4 || (G.rayWorld && G.rayWorld(P.hx, P.hy - 0.4, P.hz, (px - P.hx), 0, (pz - P.hz), 1) < 1), gx = far ? P.x : px, gz = far ? P.z : pz, gy = G.standAt ? G.standAt(gx, gz, P.y + 0.5) : G.floorAt(gx, gz);
      if (dropped) { it.x = x; it.z = z; it.y = f.y0; return; }
      if (solo() || !G.dropItem) { it.x = gx; it.z = gz; it.y = gy; it.hold = true; } else { G.net.send({ t: 'pick', i: it.id }); G.hideItem(it.id); G.dropItem(it.kind, gx, gz, { y: gy, hold: true, n: it.n, hp: it.hp, rounds: it.rounds, att: it.att }); }
      G.audio.clink(1.5, 0);
    }
  });
  /* 지금 놓으면 어떻게 되는가: 'gun' 총에 단다, 'wear' 입는다, 'body' 챙긴다, '' 내려놓는다 */
  function where(h, it) {
    const w = WEAR[it.kind], e = T.eye;
    if (G.ATT && G.ATT[it.kind] && h === L && X.gunShown() && G.ATT[it.kind].fits.indexOf(X.cur()) >= 0) {
      t1.copy(h.palm).sub(X.gp).applyQuaternion(q1.copy(X.gq).invert()); const z = clamp(t1.z, (G.muzzleZ || -0.4) - 0.03, 0.1);
      if (Math.hypot(t1.x, t1.y - 0.03, t1.z - z) < 0.13) return 'gun';
    }
    if (w === 'helm' && h.palm.distanceTo(t1.set(e.x, e.y + 0.08, e.z)) < 0.3) return 'wear';
    if (w === 'vest' && h.palm.distanceTo(T.at(0, -0.36, -0.12, t1)) < 0.3) return 'wear';
    return Math.hypot(h.palm.x - T.neck.x, h.palm.z - T.neck.z) < (F[h.role] && F[h.role].s ? 0.54 : 0.47) && h.palm.y < e.y + 0.2 ? 'body' : '';
  }

  /* ───── 그리기 ───── */
  const gm = { L: null, R: null };
  X.lates.push(function (dt, first) {
    const h = L, id = h.hold && h.hold.id;
    if (first) {
      if (id === 'throw') h.pose = holdOf(N.kind, h.left).p; else if (id === 'heal') h.pose = holdOf(Hl.kind, h.left).p;
      for (const q of LR) if (q.hold && q.hold.id === 'loot') { const f = F[q.role]; q.pose = f && f.gun ? (X.kitOf(f.it.kind).r.p) : A.POSES.cup; }
      return;
    }
    const m = mesh.L; if (id === 'throw') showProp(h, N.kind); else if (id === 'heal') showProp(h, Hl.kind); else if (m) m.visible = false;
    ringTick();
    /* 손에 쥔 물자 */
    for (const q of LR) {
      const f = F[q.role]; let g = gm[q.role];
      if (!f || !q.shown) { if (g) g.visible = false; continue; }
      if (!g) { g = gm[q.role] = new THREE.Mesh(f.geo, X.mat); g.matrixAutoUpdate = false; g.frustumCulled = false; X.root.add(g); }
      if (g.geometry !== f.geo) g.geometry = f.geo;
      const k = G.smooth(clamp(f.t / f.T, 0, 1)), s = f.s0 + (f.s1 - f.s0) * k;
      q1.copy(q.q); t1.copy(q.palm); if (!f.gun) t1.add(t2.set(0, 0.35, -1).normalize().multiplyScalar(f.off).applyQuaternion(q.q));
      q1.copy(f.q0).slerp(q.q, k); t2.copy(f.from).lerp(t1, k); t2.y += Math.sin(Math.PI * k) * 0.12;
      t3.copy(f.c).multiplyScalar(-s * k).applyQuaternion(q1).add(t2);
      g.matrix.compose(t3, q1, t2.set(s, s, s)); g.visible = true;
    }
    /* 가리킨 물자의 테 */
    const it = L.loot || R.loot; let on = false;
    if (it && G.items.indexOf(it) >= 0) {
      const im = instOf(it);
      if (im && im.count > it.slot) { if (!line) outline(); if (line.geometry !== im.geometry) line.geometry = im.geometry; im.getMatrixAt(it.slot, line.matrix); line.matrixWorldNeedsUpdate = true; on = Math.abs(line.matrix.elements[12] - it.x) < 0.05; }
    }
    if (line) line.visible = on;
  });

  /* ───── 휘둘러 치기 ───── 총 끝이나 주먹이 빠르게 지나가는 자리에 적이 있으면 맞는다. 손도끼는 arsenal.js가 맡는다 */
  let cd = 0; const tip = { L: V(), R: V(), lo: false, ro: false };
  function swing(dt) {
    if (cd > 0) cd -= dt;
    if (P.vehicle || P.swim || !(dt > 0)) { tip.lo = tip.ro = false; return; }
    for (const h of LR) {
      const armed = h === R && X.gunShown(), key = h === R ? 'ro' : 'lo', old = tip[h.role];
      if (!h.on || (armed && X.melee()) || (h === L && h.hold)) { tip[key] = false; continue; }
      if (armed) X.onGun(t1.set(0, 0.02, Math.max(-0.42, (G.muzzleZ || -0.3) * 0.75)), t2); else t2.copy(h.palm);
      const sp = tip[key] ? t2.distanceTo(old) / dt : 0; old.copy(t2); tip[key] = true;
      if (sp < (armed ? 2.7 : 2.5) || sp > 16 || cd > 0 || (!armed && h.grip < 0.5)) continue;                              // 주먹은 그립을 쥐었을 때만
      t1.copy(t2).applyMatrix4(X.root.matrixWorld);
      const room = G.state === 'room', lists = [room ? G.dummies : G.bots, room ? null : G.others];
      for (const l of lists) if (l && cd <= 0) for (const b of l) {
        if (!b || !b.alive || b.hide || (l === G.others && !b.seen) || (!room && G.mate(b, P))) continue;
        const tall = b.down ? 0.95 : b.prone ? 0.6 : b.crouch ? 1.32 : 1.8, y = t1.y - b.y;
        if (Math.hypot(b.x - t1.x, b.z - t1.z) > 0.42 || y < -0.1 || y > tall + 0.12) continue;
        const tp = G.touchPart ? G.touchPart(b, t1.x, t1.y, t1.z, 0.14) : undefined;
        if (tp === null) continue;
        const zone = tp || (!b.down && !b.prone && y > (b.crouch ? 0.98 : 1.46) ? 'head' : 'body'), dmg = (armed ? 24 : 15) * (G.fromBack && G.fromBack(b) ? G.BACK : 1) * clamp(0.75 + (sp - 3) * 0.09, 0.75, 1.3) * (zone === 'head' ? 0.72 : 1), w = X.cur();
        if (G.landHit) G.landHit(b, zone, dmg, 1, w, t1.x, t1.y, t1.z); else { G.hitW = w; G.hitDist = 1; G.applyHit(b, dmg, zone); G.hitW = null; const H = G.hitInfo; if (H && H.dmg > 0) { G.damageNumber(t1.x, t1.y, t1.z, H.dmg, zone === 'head'); G.emitHit(b, H.dmg, zone, 1, H.kill, H.broke); } }
        if (G.audio.melee) G.audio.melee(true, 0, 0); else G.audio.clink(0, 0);
        X.haptic(h, 1, 90); cd = 0.55; if (armed) { P.fireCd = Math.max(P.fireCd || 0, 0.25); X.rec.vx += 2.2; }
        break;
      }
    }
  }
  G.on('match', () => { F.L = F.R = null; N.pin = false; });
  void QI;
})();
