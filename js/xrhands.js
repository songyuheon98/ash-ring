/* 잿빛 고리 · xrhands — VR의 두 손과 총: 보이는 손, 두 손으로 겨누기와 총의 무게·반동, 몸의 자리(어깨·허리·가슴)에서 꺼내고 넣기.
   여기의 좌표는 모두 컨트롤러가 놓인 틀(G.rig, 앉은키 보정이 있으면 G.vrLift) 기준이다: 걷거나 끊어 돌아도 손과 총이 끌리지 않는다.
   G.vrh(X)가 손 꾸러미의 속이다. X.grabs에 { id, busy, roles, score(h), start(h, I), tick(h, dt, I), end(h, dropped) }를 넣으면 그립을 쥔 순간 가장 가까운 것이 잡힌다(xrload.js 장전, xrprops.js 투척·회복·줍기).
   손의 역할: L 지도 든 손, R 총 든 손. 왼손잡이는 실제 좌우가 바뀌고 모든 자리가 거울처럼 뒤집힌다 */
(function () {
  'use strict';
  const G = window.G, A = G.glove, P = G.player;
  if (!G.xrTake || !A || !G.vrTorso) return;
  const V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), Qt = () => new THREE.Quaternion(), clamp = G.clamp, ex = (r, dt) => 1 - Math.exp(-r * dt);
  const T = G.vrTorso, HOME = V(0, -0.03, 0.05), ONE = V(1, 1, 1), PALM = V(0, -0.024, 0.056);
  const hand = (role) => ({
    role: role, key: role === 'L' ? 'lg' : 'rg', hap: role === 'L' ? 'left' : 'right', on: false, busy: '', hold: null, zone: null, zoneT: 0, lost: 0,
    p: V(), q: Qt(), palm: V(), v: V(), wp: V(), last: V(), fresh: true, H: null, hn: 0,       // 자리, 돌림, 손바닥, 빠르기(몸 기준), 월드 손바닥
    glove: null, left: false, grip: 0, trig: 0, spread: 0.3, point: false, tp: V(), tq: Qt(), op: V(), oq: Qt(), src: '', want: new Float32Array(25), shown: false, elbow: V()
  });
  const X = (G.vrh = { on: false, live: false, L: hand('L'), R: hand('R'), root: new THREE.Group(), gunOut: true, kit: null, fore: 0, foreOn: false, two: 0, grabs: [], steps: [], lates: [], nadeKind: '', I: null, mat: null,
    THROWS: ['nade', 'smoke', 'flash', 'fire'], holder: new THREE.Group(), rec: { x: 0, y: 0, vx: 0, vy: 0 }, block: false, quiet: false, aimW: 0 });
  const L = X.L, R = X.R, root = X.root, holder = X.holder;
  X.opt = (k, d) => (G.opt[k] === undefined ? d : G.opt[k]);
  const LR = [L, R];                                           // 매 프레임 도는 목록(새로 만들지 않는다)
  for (const h of LR) { h.H = []; for (let i = 0; i < 8; i++) h.H.push({ x: 0, y: 0, z: 0, t: -1 }); }
  const t1 = V(), t2 = V(), t3 = V(), t4 = V(), q1 = Qt(), q2 = Qt(), q3 = Qt(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), eu = new THREE.Euler();

  /* ───── 무기의 칸 ───── 1·2 긴 총, 3 허리춤의 총, 4 근접 무기 */
  const slotName = (id) => { const W = G.WEAPONS[id]; return (W && W.slot) || (id === 'pistol' ? 'side' : 'long'); };
  X.cur = () => P.weapons[P.cur];
  X.slotWeapon = function (n) {
    if (G.slotWeapon) return G.slotWeapon(n) || '';
    let k = 0;
    for (const w of P.weapons) { const s = slotName(w); if (n === 3 ? s === 'side' : n === 4 ? s === 'melee' : s === 'long' && ++k === n) return w; }
    return '';
  };
  X.melee = () => slotName(X.cur()) === 'melee';
  X.throwCount = (k) => { const D = G.THROW && G.THROW[k]; return P[D ? D.cnt : { nade: 'nades', smoke: 'smokes', flash: 'flashes', fire: 'fires' }[k]] || 0; };
  X.throwOn = (k) => k === 'nade' || !!G.THROW;

  /* ───── 총마다의 손 자리 ───── gunvis의 자료(G.gunKit)가 있으면 그대로 쓰고, 없으면 총 모양에서 같은 방법으로 셈한다 */
  const T_GRIP = [0.42, -0.72, 0.5, -0.1, -0.35, 0.95], T_HOLD = [0.8, -0.1, 0.6, -0.15, -0.75, 0.6];
  const gripF = (at, s, pr) => { const c = Math.cos(0.14), n = Math.sin(0.14), a = Math.cos(0.42), b = Math.sin(0.42); return A.frame(at, [s * b, -n * a, -c * a], [s * a, n * b, c * b], 0.06, s < 0, pr, -0.001); };
  const inBox = (parts, y, z0, z1) => parts.filter((t) => t[0] !== 'bone' && t[3] < y && t[4] > z0 && t[4] < z1);
  function plain(id) {                                         // 옛 총 모형: 갈래·탄창·손 자리를 어림한다
    const E = G.GUN_MODELS[id] || G.GUN_MODELS.rifle, side = slotName(id) === 'side', all = E.parts.concat((G.GUN_DETAIL && G.GUN_DETAIL[id]) || [], (G.GUN_PUMP && G.GUN_PUMP[id]) || []), pr = A.prims(all), g = {};
    const cls = slotName(id) === 'melee' ? 'melee' : id === 'shotgun' ? 'pump' : id === 'sniper' ? 'bolt' : side ? 'pistol' : 'auto';
    const mg = cls === 'pump' || cls === 'melee' ? null : side ? [['by', 0x38383c, 0, -0.058, 0.0125, 0.02, 0.095, 0.03, 0.28]] : inBox(E.parts, -0.045, -0.34, -0.06), fz = { smg: -0.2, rifle: -0.38, shotgun: -0.36, sniper: -0.43 }[id] || -0.34;
    g.r = gripF([0, -0.047, 0.015], 1, pr);
    if (cls !== 'melee') g.l = side ? A.frame([0, -0.066, 0.014], [-0.52, -0.1, -0.85], [-0.86, -0.12, 0.5], 0.064, true, pr.concat([{ k: 1, a: V(0.02, -0.03, 0.01), b: V(0.02, -0.09, 0.03), r: 0.02 }]), -0.002) : A.frame([0, -0.02, fz], [0.7, 0.1, -0.7], [-0.42, -0.9, -0.08], 0.066, true, pr, -0.001);
    const mc = V(0, -0.12, -0.17); if (mg && mg.length) { let y = 0; for (const t of mg) if (t[3] < y) { y = t[3]; mc.set(0, y, t[4]); } }
    if (mg && mg.length) g.m = side ? A.frame([0, -0.118, 0.032], [0.35, 0.55, -0.76], [-0.5, -0.8, -0.3], 0.07, true, A.prims(mg), 0) : A.frame([0, mc.y + 0.03, mc.z + 0.004], [0.22, 0.52, -0.82], [-0.93, -0.32, -0.12], 0.066, true, A.prims(mg), -0.001);
    return { id: id, cls: cls, side: side, melee: cls === 'melee', prims: pr, g: g, f: { mag: mg, sdz: 0.045 }, mc: mc, mdir: V(0, -1, side ? 0.28 : -0.12).normalize(), mag: mg && mg.length ? G.assemble(mg) : null, plain: true };
  }
  const KITS = {};
  const flip = (F) => (F ? A.mirror(F) : null), palmOf = (F, out) => out.set((F.mir ? -1 : 1) * PALM.x, PALM.y, PALM.z).applyQuaternion(F.q).add(F.p);
  /* 자리 하나: F 손목의 틀, p 손 모양, c 손바닥의 자리(총 좌표) */
  const spot = (F, pose) => { const o = { F: F, p: pose, c: V() }; palmOf(F, o.c); return o; };
  X.kitOf = function (id) {
    const lefty = !!G.opt.lefty, key = id + (lefty ? '-' : '');
    if (KITS[key]) return KITS[key];
    const K = G.gunKit ? G.gunKit(id) : plain(id), g = Object.assign({}, K.g), pr = K.prims, Z = (KITS[key] = { id: id, K: K, cls: K.cls, side: K.side, melee: K.melee, sdz: K.f.sdz || 0.045, mc: K.mc, mdir: K.mdir, wheel: !!K.f.wheel, magGeo: K.mag || null, bigGeo: K.big || K.mag || null });
    const M = (F) => (lefty ? flip(F) : F), side = (F) => { if (!lefty || !F) return F; const o = flip(F); o.p.x += 2 * F.p.x; return o; };
    const gp = A.grasp(g.r, pr, { t: K.melee ? [0.6, -0.55, 0.55, -0.1, -0.5, 0.8] : T_GRIP, core: !K.melee });
    if (!K.melee) gp.set(A.wrap(g.r, pr, { thumb: true, t: T_GRIP, in: 0.02 }).subarray(16), 16);      // 엄지는 총 몸통 옆에 얹는다
    Z.r = spot(M(g.r), gp); Z.rt = gp;
    if (!K.melee) { Z.r.p = A.reach(g.r, [K.side ? 0.0265 : 0.031, 0.002, -0.078], gp); Z.rt = A.reach(g.r, [0.003, -0.021, -0.052], gp); }
    /* 처음부터 앞손잡이가 달린 총(기관권총)은 총열 밑이 아니라 그 손잡이를 쥔다 */
    const post = !K.side && !K.melee && K.E && K.E.parts.find((t) => (t[0] === 'by' || t[0] === 'bz') && t[4] < -0.14 && t[6] > 0.065 && t[5] < 0.045 && t[7] < 0.05 && t[3] < -0.02 && !(K.f.mag && K.f.mag.indexOf(t) >= 0));
    if (post && g.l) g.l = gripF([0, post[3] - 0.004, post[4] + 0.008], -1, A.prims([post]));
    if (g.l) Z.l = spot(M(g.l), K.side ? A.grasp(g.l, pr.concat(wrapped(g.r, gp)), { t: [0.6, -0.35, 0.7, 0.1, -0.2, 0.98], from: 0.1 }) 
      : post ? A.wrap(g.l, A.prims([post]).concat(pr), { t: T_GRIP }) : A.wrap(g.l, pr, { t: T_HOLD }));
    if (g.lg) { const u = K.at.under, vg = A.prims(G.gunatt.GRIP.map((t) => { const o = t.slice(); o[3] += u[0]; o[4] += u[1]; return o; })); Z.mkV = () => { Z.v = spot(M(g.lg), A.wrap(g.lg, vg.concat(pr), { t: T_GRIP })); Z.lineV = Z.v.c.clone().sub(Z.r.c).normalize(); return Z.v; }; }      // 앞손잡이를 단 총을 처음 쥘 때 셈한다
    if (g.m && K.mag) Z.m = spot(M(g.m), A.grasp(g.m, A.prims(K.f.mag), K.side ? { t: T_HOLD, max: [0.9, 1.1, 0.7] } : { t: [0.75, -0.45, 0.45, -0.2, -0.8, 0.5] }));
    /* 움직이는 조각을 쥐는 자리: 장전 손잡이(b), 슬라이드(rk), 노리쇠(k), 장전구(p) */
    const kn = K.f.knob || [-0.03, 0.05, -0.12], hook = A.POSES.hook;
    Z.b = spot(side(g.b || A.frame([kn[0], kn[1] + 0.018, kn[2] - 0.006], [0.5, -0.05, -0.86], [-0.35, 0.93, 0.05], 0.108, true)), hook);
    Z.rk = spot(M(g.rk || A.frame([0, 0.058, -0.02], [0.72, -0.12, -0.68], [-0.1, 0.99, 0.05], 0.085, true)), hook);
    const kk = A.frame([0.064, 0.027, 0.01], [-0.42, 0.1, -0.9], [0.45, 0.88, 0.12], 0.104, true);      // 노리쇠는 늘 총의 오른쪽에 있다: 왼손은 총 위로 넘어가 쥔다
    Z.k = spot(lefty ? g.k || A.frame([0.064, 0.027, 0.01], [-0.42, 0.1, -0.9], [0.45, 0.88, 0.12], 0.104, false) : kk, A.POSES.pinch);
    const po = K.f.port || [0, -0.014, -0.03];
    Z.p = spot(M(g.p || A.frame([po[0], po[1] - 0.012, po[2] + 0.016], [0.12, 0.62, -0.78], [-0.45, -0.72, -0.52], 0.142, true)), A.POSES.pinch);
    Z.port = V(po[0], po[1], po[2]);
    /* 겨누는 줄: 손잡이의 손바닥에서 받친 손의 손바닥으로 */
    if (Z.l) { Z.line = Z.l.c.clone().sub(Z.r.c); Z.len = Z.line.length(); Z.line.normalize(); }
    return Z;
  };
  const wrapped = (F, p) => { void p; const at = (x, y, z) => V(x, y, z).applyQuaternion(F.q).add(F.p), o = []; for (const x of [0.02, 0.004, -0.012, -0.026]) o.push({ k: 1, a: at(x, -0.028, 0.105), b: at(x, -0.05, 0.075), r: 0.011 }); o.push({ k: 1, a: at(0.012, -0.004, 0.02), b: at(-0.012, -0.004, 0.08), r: 0.018 }); return o; };      // 권총을 감싸는 손은 먼저 쥔 손의 손가락 위에 얹힌다
  /* 받친 손의 자리: 앞손잡이를 달았으면 그것을 쥔다 */
  X.foreSpot = function () { const Z = X.kit, a = Z && P.att && P.att[Z.id]; return Z ? (a && a.grip && Z.mkV ? Z.v || Z.mkV() : Z.l) : null; };

  /* 총의 갈래마다 무게: lag 한 손일 때 늦게 따라오는 정도(초), two 두 손일 때, droop 한 손으로 들면 처지는 각, sway 흔들림(도), rec 반동 */
  const HEFT = { pistol: [0.012, 0.03, 0, 0.12, 1], side: [0.016, 0.035, 0.3, 0.16, 1.05], auto: [0.032, 0.05, 1.8, 0.42, 0.85], light: [0.022, 0.04, 0.9, 0.3, 0.8], pump: [0.045, 0.06, 2.8, 0.6, 1.25], bolt: [0.055, 0.085, 3.6, 0.85, 1.35], heavy: [0.075, 0.09, 4.5, 1.1, 0.8], melee: [0.012, 0.02, 0, 0, 0] };
  const heft = (Z) => (Z.melee ? HEFT.melee : Z.cls === 'pistol' ? (Z.id === 'pistol' ? HEFT.pistol : HEFT.side) : Z.cls === 'bolt' || Z.id === 'dmr' ? HEFT.bolt : Z.cls === 'pump' || Z.id === 'autoshot' ? HEFT.pump : Z.id === 'lmg' ? HEFT.heavy : Z.id === 'smg' || Z.id === 'pdw' ? HEFT.light : HEFT.auto);

  /* ───── 손의 자리와 빠르기 ───── */
  let ownHands = false;
  function role(c) { const s = c && c.userData.hand; return !s ? '' : (s === 'left') === !!G.opt.lefty ? 'R' : 'L'; }
  function hands(dt) {
    const N = G.xrHand;
    if (ownHands) for (let i = 0; i < 2; i++) { const c = G.renderer.xr.getController(i), k = role(c); if (k) N[k].obj = c; }
    root.updateWorldMatrix(true, false);
    for (const h of LR) {
      const x = N[h.role], o = x && x.obj;
      const mine = !!o && role(o) === h.role, seen = mine && o.visible !== false; h.busy = x ? x.busy : '';
      /* 손이 카메라 밖(머리 뒤, 등)으로 나가 잠깐 자리를 놓쳐도 쥔 것은 그대로 쥐고 있다 */
      if (seen) h.lost = 0; else if (mine && h.on && (h.lost += dt) < 0.35) { h.v.multiplyScalar(0.8); continue; }
      h.on = seen;
      if (!h.on) { h.fresh = true; h.v.set(0, 0, 0); continue; }
      h.p.copy(o.position); h.q.copy(o.quaternion);
      const F = h.rest; t1.set(F.mir ? -PALM.x : PALM.x, PALM.y, PALM.z).applyQuaternion(F.q).add(F.p); h.palm.copy(t1).applyQuaternion(h.q).add(h.p);
      if (h.fresh || h.palm.distanceToSquared(h.last) > 0.5) { h.fresh = false; h.v.set(0, 0, 0); for (const e of h.H) e.t = -1; }
      else if (dt > 0) h.v.lerp(t1.subVectors(h.palm, h.last).multiplyScalar(1 / dt), ex(28, dt));
      h.last.copy(h.palm);
      const e = h.H[(h.hn = (h.hn + 1) & 7)]; e.x = h.palm.x; e.y = h.palm.y; e.z = h.palm.z; e.t = G.now;
      h.wp.copy(h.palm).applyMatrix4(root.matrixWorld);
      if (ownHands) { x.pos.setFromMatrixPosition(o.matrixWorld); o.getWorldQuaternion(x.quat); x.vel.copy(h.v).applyQuaternion(q1.setFromRotationMatrix(m1.extractRotation(root.matrixWorld))); }
    }
  }
  /* 놓는 순간의 빠르기(월드): 지난 0.07초를 곧은 줄로 맞춘 값 */
  X.throwVel = function (h, out) {
    let n = 0, st = 0, sx = 0, sy = 0, sz = 0;
    for (const e of h.H) if (e.t >= 0 && G.now - e.t < 0.075) { n++; st += e.t; sx += e.x; sy += e.y; sz += e.z; }
    out.set(0, 0, 0);
    if (n < 3) return out.copy(h.v).applyQuaternion(q1.setFromRotationMatrix(m1.extractRotation(root.matrixWorld)));
    st /= n; sx /= n; sy /= n; sz /= n; let d = 0;
    for (const e of h.H) if (e.t >= 0 && G.now - e.t < 0.075) { const t = e.t - st; d += t * t; out.x += t * (e.x - sx); out.y += t * (e.y - sy); out.z += t * (e.z - sz); }
    return out.multiplyScalar(1 / (d || 1)).applyQuaternion(q1.setFromRotationMatrix(m1.extractRotation(root.matrixWorld)));
  };
  X.free = (h) => h.on && !h.hold && (h.busy === '' || (h.role === 'R' && h.busy === 'gun' && !gunShown()));
  const setBusy = (h, w) => { h.busy = w; const x = G.xrHand && G.xrHand[h.role]; if (x) x.busy = w; };
  X.setBusy = setBusy;
  X.haptic = (h, p, ms) => G.haptic(h.hap, p, ms);

  /* ───── 몸의 자리 ───── [이름, 쥐는 손, x(총 든 손 쪽 +), 눈높이에서 y, z(앞 -), 닿는 거리] */
  const ZONES = [
    { id: 'long1', slot: 1, role: 'R', x: 0.2, y: -0.1, z: 0.1, r: 0.17 }, { id: 'long2', slot: 2, role: 'R', x: -0.2, y: -0.1, z: 0.08, r: 0.17 },
    { id: 'side', slot: 3, role: 'R', x: 0.24, y: -0.64, z: 0.0, r: 0.15 }, { id: 'melee', slot: 4, role: 'R', x: 0.13, y: -0.38, z: -0.15, r: 0.1 },
    { id: 'mag', role: 'L', x: -0.22, y: -0.64, z: -0.05, r: 0.15 }, { id: 'heal', role: 'L', x: 0.07, y: -0.65, z: -0.18, r: 0.12 }
  ];
  X.THROWS.forEach((k, i) => ZONES.push({ id: 'throw', kind: k, role: 'L', x: -0.155 + i * 0.085, y: -0.37, z: -0.17, r: 0.075 }));
  X.zones = ZONES; for (const z of ZONES) { z.c = V(); z.d = 9; }
  const nameOf = (id) => (G.WEAPONS[id] && G.WEAPONS[id].name) || '';
  /* 그 자리에 지금 무엇이 있는가: 빈 글이면 없는 자리 */
  function holds(z) {
    if (z.slot) {
      const w = X.slotWeapon(z.slot);
      if (!w || (X.gunOut && w === X.cur())) return X.gunOut && ((z.slot < 3 && slotName(X.cur()) === 'long') || (w && w === X.cur())) ? '넣기 · ' + nameOf(X.cur()) : '';
      const W = G.wstat(w) || G.WEAPONS[w];
      return nameOf(w) + (slotName(w) === 'melee' ? '' : ' ' + (P.mags[w] | 0) + '/' + W.mag);
    }
    if (z.id === 'mag') return X.magLabel ? X.magLabel() : '';
    if (z.id === 'heal') return X.healLabel && !X.magBusy() ? X.healLabel() : '';
    const n = X.throwCount(z.kind) - (X.nadeKind === z.kind ? 1 : 0);
    return n > 0 && X.throwOn(z.kind) ? ((G.THROW && G.THROW[z.kind] && G.THROW[z.kind].name) || (G.lootName ? G.lootName(z.kind) : '수류탄')) + ' ' + n : '';
  }
  X.magBusy = () => false;                                     // 탄창을 갈고 있는가(xrload.js가 바꾼다)
  let ticker = 0;
  function zonesTick(dt) {
    const act = X.live && !P.vehicle, m = X.magBusy();
    let near = 9;
    ticker = (ticker + 1) % 6;
    for (const z of ZONES) T.at(z.x, z.y, z.z, z.c);
    for (const h of LR) {
      let best = null, bd = 1;
      if (act && h.on && (h.role === 'R' || !h.hold || h.hold.zone)) for (const z of ZONES) {
        if (z.role !== h.role) continue;
        let r = z.r;
        if (z.id === 'mag' && m) r = 0.24;                     // 탄창을 가는 중이면 허리춤 어디든 탄창집이다
        if (m && z.id === 'heal') continue;
        t1.subVectors(h.palm, z.c);
        if (z.id === 'mag' && m) t1.x *= 0.7;
        const d = t1.length() / r;
        near = Math.min(near, d);
        if (d < bd * (z === h.zone ? 1.12 : 1)) { bd = d; best = z; }
      }
      if (best && best !== h.zone) { best.text = holds(best); if (!best.text) best = null; }
      if (best !== h.zone) {
        h.zone = best; h.zoneT = 0;
        if (best) { X.haptic(h, 0.32, 18); sayT = 0; label(h, best); }
      } else if (best) { h.zoneT += dt; if (!ticker) { const s = holds(best); if (s !== best.text) { best.text = s; if (s) label(h, best); else h.zone = null; } } }
    }
    T.freeze = near < 1.5;
  }

  /* ───── 이름표 ───── 손이 닿은 자리에 무엇이 몇 개 있는지. 한 장을 두 손이 같이 쓰고, 글이 바뀔 때만 다시 그린다 */
  let lab = null, labT = '', labH = null, labK = 0, labOut = false;
  function mkLabel() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    lab = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.0319), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    lab.renderOrder = 30; lab.visible = false; lab.frustumCulled = false; lab.userData = { g: g, tex: tex }; root.add(lab);
  }
  function label(h, z) {
    labH = h; labK = 0;
    if (labT === z.text) return;
    labT = z.text;
    const g = lab.userData.g, F = G.FB || 'sans-serif';
    g.clearRect(0, 0, 512, 96); g.font = '700 50px ' + F;
    const w = Math.min(500, g.measureText(labT).width + 48), x = 256 - w / 2;
    g.fillStyle = 'rgba(15,20,23,0.92)'; g.beginPath(); g.moveTo(x + 22, 6); g.arcTo(x + w, 6, x + w, 90, 22); g.arcTo(x + w, 90, x, 90, 22); g.arcTo(x, 90, x, 6, 22); g.arcTo(x, 6, x + w, 6, 22); g.fill();
    g.strokeStyle = 'rgba(255,200,97,0.85)'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#f3ead7'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(labT, 256, 50, 470);
    lab.userData.tex.needsUpdate = true;
  }
  X.say = function (h, text) { sayZ.text = text; label(h, sayZ); sayT = G.now + 1.6; };
  X.hush = function () { sayT = 0; };
  const sayZ = { text: '', c: V() }; let sayT = 0;
  function labelTick(dt) {
    const h = labH, z = h && h.zone, say = G.now < sayT;
    labK += ((h && (say || (z && !h.hold)) && X.live ? 1 : 0) - labK) * ex(14, dt);
    lab.visible = labK > 0.03; if (!lab.visible) return;
    t1.copy(h.palm); t1.y += h === R && G.XU ? 0.19 : 0.105;
    /* 손이 눈길 밖(어깨 뒤, 보지 않고 더듬는 허리춤)에 있으면 이름표는 몸 앞 아래쪽에 뜬다: 고개를 숙이지 않아도 무엇을 쥐는지 안다 */
    t2.subVectors(t1, T.eye).normalize(); t3.set(0, 0, -1).applyQuaternion(G.camera.quaternion); const seen = t2.dot(t3), was = labOut; labOut = z && z.slot && z.slot < 3 ? true : seen < (labOut ? 0.82 : 0.75);
    if (labOut) T.at((z && z.slot && z.slot < 3 ? (z.x > 0 ? 0.24 : -0.24) : (h === R ? 0.17 : -0.17)), z && z.slot && z.slot < 3 ? -0.16 : -0.25, -0.52, t1);
    if (labK < 0.1 || (was !== labOut && labK < 0.5)) lab.position.copy(t1); else lab.position.lerp(t1, labOut || was !== labOut ? ex(12, dt) : 1);
    lab.material.opacity = labK; lab.quaternion.copy(G.camera.quaternion);      // 고개를 숙여 허리춤을 볼 때도 글자가 바로 선다
  }

  /* ───── 총 든 손: 꺼내고 넣기 ───── 총은 쥐고 있지 않아도 손에 붙어 있다. 그립은 자리에서 꺼내고 넣을 때만 쓴다 */
  const onLine = () => !!(G.slides && G.slides.on);        // 줄을 타는 동안은 두 손이 손잡이에 있다: 총도 손목 지도도 치운다(wild5.js)
  const gunShown = () => X.gunOut && !P.down && P.alive && !P.swim && !onLine() && !X.R.point && (R.busy === '' || R.busy === 'gun');
  X.gunShown = gunShown;
  const heldSlot = () => { const c = X.cur(); for (let n = 1; n < 5; n++) if (X.slotWeapon(n) === c) return n; return slotName(c) === 'long' ? 1 : 3; };
  X.draw = function (n) {
    const id = n ? X.slotWeapon(n) : X.cur(), was = X.gunOut;
    if (!id) return false;
    X.gunOut = true;
    if (id !== X.cur()) { if (G.selectSlot && P.weapons.length < 6) G.selectSlot(n); else G.setWeapon(P.weapons.indexOf(id)); if (X.cur() !== id) { X.gunOut = was; return false; } }
    else if (!was) { const W = G.WEAPONS[id]; P.fireCd = Math.max(P.fireCd || 0, W.draw || 0.25); G.audio.reload(true); }
    X.haptic(R, 0.55, 35); drawT = 0;
    return true;
  };
  X.stow = function () {
    if (!X.gunOut) return;
    X.gunOut = false; X.haptic(R, 0.4, 30); G.audio.clink(0, 0);
    if (X.foreOn && L.hold) X.drop(L, true);
    G.emit('vrstow', true);
  };
  let gz = null, gm = '', gt = 0, drawT = 9;
  function gunHand(dt, I) {
    const z = R.zone;
    if (I.hit('rg')) {
      gz = null; gm = 'out'; gt = 0;
      if (z && z.slot && !R.hold && (R.busy === '' || R.busy === 'gun')) {
        const w = X.slotWeapon(z.slot); I.use.rg = true; gz = z;
        if (X.gunOut && (w === X.cur() || (!w && slotName(X.cur()) === 'long'))) gm = 'put';
        else if (w && X.draw(z.slot)) gm = 'take'; else gm = '';
      }
    }
    if (I.now.rg) gt += dt;
    if (I.up('rg')) {                                          // 놓은 자리가 제 칸이면 도로 들어간다. 꺼내자마자 짧게 눌렀다 뗀 것은 꺼낸 것으로 친다
      const mine = z && z.slot && X.gunOut && (X.slotWeapon(z.slot) === X.cur() || (z.slot < 3 && slotName(X.cur()) === 'long'));
      if (mine && !R.hold && (gm === 'put' || gm === 'out' || (gm === 'take' && gt > 0.35))) X.stow();
      gm = ''; gz = null;
    }
    if (!X.gunOut && !R.hold && X.live && I.hit('rt') && !P.vehicle && !pointing()) { X.draw(0); I.use.rt = true; }      // 빈손으로 방아쇠를 당기면 든 총을 도로 꺼낸다
  }
  const pointing = () => (G.vrPointing ? G.vrPointing() : false);

  /* ───── 그립으로 쥐기 ───── */
  X.drop = function (h, dropped) { const g = h.hold; if (!g) return; h.hold = null; setBusy(h, ''); g.end(h, !!dropped); };
  function grip(h, dt, I) {
    if (h.hold) {
      if (!h.on || (h.busy && h.busy !== h.hold.busy)) { X.drop(h, true); return; }
      if (!I.now[h.key]) { X.drop(h, false); return; }
      I.use[h.key] = true;
      if (h.hold.tick && h.hold.tick(h, dt, I) === false && h.hold) X.drop(h, true);
      return;
    }
    if (!I.hit(h.key) || I.use[h.key] || !X.free(h)) return;
    if (h === R && gunShown()) return;
    let best = null, bs = 1;
    const rev = h === L && G.state === 'play' && G.sq && G.sq.revTarget;
    for (const g of X.grabs) { if (g.roles.indexOf(h.role) < 0) continue; const s = g.score(h); if (s >= 0 && s < bs) { bs = s; best = g; } }
    if (!best || (rev && bs > 0.55)) return;                   // 쓰러진 동료 곁에서는 일으키기가 먼저다
    if (best.start(h, I) === false) return;
    h.hold = best; setBusy(h, best.busy); I.use[h.key] = true;
  }

  /* 앞손잡이: 0.18 m 안에서 쥐면 놓거나 0.4 m 멀어질 때까지 붙어 있다 */
  const foreAt = V();
  X.onGun = (v, out) => out.copy(v).applyQuaternion(X.gq).add(X.gp);      // 총 좌표 → 틀 좌표
  X.gp = V(); X.gq = Qt();
  X.grabs.push({
    id: 'fore', busy: 'fore', roles: 'L',
    score: function (h) { const s = X.foreSpot(); if (!s || !gunShown() || P.vehicle && P.vehicle.driver === P) return -1; const d = h.palm.distanceTo(X.onGun(s.c, foreAt)); return d < 0.18 ? (d / 0.18) * 0.8 : -1; },
    start: function (h) { X.foreOn = true; X.anchor.copy(R.palm).sub(T.neck); X.haptic(h, 0.5, 30); X.haptic(R, 0.2, 20); G.audio.clink(0, 0); },
    tick: function (h) { const s = X.foreSpot(); return !!s && gunShown() && !(P.vehicle && P.vehicle.driver === P) && h.palm.distanceTo(X.onGun(s.c, foreAt)) < 0.4; },
    end: function (h) { X.foreOn = false; X.haptic(h, 0.18, 18); }
  });

  /* ───── 겨누기 ───── 한 손: 컨트롤러를 따라가되 무거울수록 늦고, 긴 총은 처지고 흔들린다. 두 손: 두 손바닥을 잇는 줄. 개머리판을 어깨에 대면(설정) 총 든 손의 떨림이 사라진다 */
  const hq = Qt(); X.anchor = V();
  let aimed = false, swayT = 0;
  function aim(dt) {
    const Z = X.kit;
    if (!Z || !R.on) return;
    const H = heft(Z), s = X.foreSpot();
    /* 한 손의 목표 */
    swayT += dt; drawT += dt;
    X.fore += ((X.foreOn ? 1 : 0) - X.fore) * ex(X.foreOn ? 16 : 12, dt); if (X.fore < 0.004) X.fore = 0;
    const one = 1 - X.fore, sw = H[3] * one * 0.01745, st = Math.min(1, P.speed / 4) * 0.6 + 0.7;
    eu.set(-H[2] * 0.01745 * one + sw * st * (0.62 * Math.sin(swayT * 1.7) + 0.38 * Math.sin(swayT * 3.13 + 1.2)), sw * st * (0.6 * Math.sin(swayT * 1.23 + 0.7) + 0.4 * Math.sin(swayT * 2.71)), 0, 'YXZ');
    q1.copy(R.q).multiply(q2.setFromEuler(eu));
    const a = t1.copy(R.palm);
    if (X.fore > 0 && s && L.on) {
      const len = Z.len, w = X.fore * G.smooth(clamp((len - 0.1) / 0.12, 0, 1));
      if (w > 0.001) {
        const u = t3.copy(s === Z.v ? Z.lineV : Z.line).applyQuaternion(q1);
        if (X.opt('vrStock', 0) && !Z.side) {                  // 어깨에 댄 개머리판: 총 든 손의 잔떨림을 목에 견준 자리로 걸러 낸다(5 cm 넘게 옮기면 따라간다)
          t2.subVectors(R.palm, T.neck); const d = t2.distanceTo(X.anchor);
          X.anchor.lerp(t2, ex(1.5 + 26 * G.smooth(clamp((d - 0.012) / 0.05, 0, 1)), dt)); a.copy(X.anchor).add(T.neck);
        }
        t2.subVectors(L.palm, a).normalize();
        if (u.dot(t2) > 0.2) { q2.setFromUnitVectors(u, t2).multiply(q1); q1.slerp(q2, w); }
      }
    }
    /* 따라가기: 두 손일 때는 작은 떨림일수록 세게 눌러 준다 */
    if (!aimed) { hq.copy(q1); aimed = true; }
    const ang = hq.angleTo(q1), t0 = H[0] * one + H[1] * (X.opt('vrStock', 0) ? 1.25 : 1) * X.fore, tau = t0 / (1 + ang * (X.fore > 0.5 ? 26 : 9));
    hq.slerp(q1, ex(1 / Math.max(0.004, tau), dt));
    const lag = hq.angleTo(q1); if (lag > 0.11) hq.slerp(q1, 1 - 0.11 / lag);
    /* 반동 용수철 */
    const r = X.rec, n = Math.max(1, Math.ceil(dt / 0.008)), hh = dt / n;
    for (let i = 0; i < n; i++) { r.vx += (-484 * r.x - 30 * r.vx) * hh; r.vy += (-484 * r.y - 30 * r.vy) * hh; r.x += r.vx * hh; r.y += r.vy * hh; }
    q3.setFromEuler(eu.set(r.x, r.y, 0, 'YXZ'));
    /* 꺼낼 때: 아래에서 들려 올라온다 */
    holder.quaternion.copy(hq).multiply(q3);
    if (drawT < 0.22) holder.quaternion.multiply(q3.setFromEuler(eu.set(-0.7 * (1 - G.smooth(drawT / 0.22)), 0, 0)));
    t2.copy(Z.r.c).add(HOME).applyQuaternion(holder.quaternion);
    holder.position.subVectors(R.palm, t2);                    // 총은 늘 쥔 손바닥에 붙어 있다
    X.gq.copy(holder.quaternion); X.gp.copy(HOME).applyQuaternion(holder.quaternion).add(holder.position);
  }
  G.on('fire', function (id, W) {
    if (!X.on || !X.kit) return;
    const k = heft(X.kit)[4], c = X.foreOn ? (X.opt('vrStock', 0) ? 0.3 : 0.42) : 1, a = (0.35 + 1.05 * Math.pow(W.kick || 0.4, 0.8)) * k * c * 0.01745 * 1.7;      // 한 손 소총 약 1.6도, 두 손 0.7도
    X.rec.vx += a * 60; X.rec.vy += (Math.random() - 0.5) * a * 34;
  });

  /* ───── 매 프레임(조작) ───── */
  let lastId = '', took = false;
  function frame(dt, I) {
    const st = G.state;
    took = true; X.I = I;
    X.live = (st === 'play' || st === 'room') && P.alive && !P.down && !G.spec && !G.paused;
    hands(dt);
    if (L.on && R.on) { t1.addVectors(L.palm, R.palm).multiplyScalar(0.5).sub(T.neck); const f = -(t1.x * -Math.sin(T.yaw) + t1.z * -Math.cos(T.yaw)); T.update(dt, f > 0.1 ? t1.x : 0, f > 0.1 ? t1.z : 0); } else T.update(dt, 0, 0);
    const id = X.cur();
    if (id !== lastId || !X.kit || X.kit.lefty !== !!G.opt.lefty) {
      if (id !== lastId && lastId && !X.gunOut && st !== 'title') { X.gunOut = true; drawT = 0; }      // 단추로 바꾸면 새 총이 손에 들린다
      else if (id !== lastId) drawT = 0;
      lastId = id; X.kit = X.kitOf(id); X.kit.lefty = !!G.opt.lefty;
      if (X.foreOn && !X.foreSpot()) X.drop(L, true);
    }
    if (st === 'title') X.gunOut = true;
    if (I) { h1(L, I.lgv, I.lv, I.now.lg, I.now.lt, dt); h1(R, I.rgv, I.rv, I.now.rg, I.now.rt, dt); }
    if (I && X.live) {
      zonesTick(dt);
      gunHand(dt, I);
      grip(L, dt, I); grip(R, dt, I);
      X.block = false;
      for (const f of X.steps) f(dt, I);
      if ((!gunShown() || X.block) && !pointing()) { if (I.now.rt) I.use.rt = true; }
    } else {
      L.zone = R.zone = null; T.freeze = false;
      if (L.hold) X.drop(L, true); if (R.hold) X.drop(R, true);
      for (const f of X.steps) f(dt, null);
    }
    aim(dt);
    if (R.on && !R.hold && (R.busy === '' || R.busy === 'gun')) setBusy(R, gunShown() ? 'gun' : '');
  }
  const h1 = (h, gv, tv, g, t, dt) => { const k = ex(30, dt); h.grip += (Math.max(gv || 0, g ? 0.85 : 0) - h.grip) * k; h.trig += (Math.max(tv || 0, t ? 0.7 : 0) - h.trig) * k; };

  /* ───── 매 프레임(그리기 바로 앞) ───── 총이 이번 프레임에 놓인 자리에 손을 얹는다 */
  const gm4 = (X.gm = new THREE.Matrix4()), NO = V(0, 0, 0);
  /* 손을 놓을 곳을 정한다: src가 바뀌면 있던 자리에서 새 자리로 0.1초쯤에 옮겨 간다 */
  X.put = function (h, src, p, q, pose) { h.nsrc = src; h.np.copy(p); h.nq.copy(q); h.pose = pose; };
  X.putGun = function (h, src, s, off) {                       // 총 좌표의 자리 s에. off: 총 좌표로 밀린 만큼(슬라이드·펌프)
    t1.copy(s.F.p); if (off) t1.add(off);
    X.put(h, src, t1.applyMatrix4(gm4), q1.setFromRotationMatrix(gm4).multiply(s.F.q), s.p);
  };
  for (const h of [L, R]) { h.np = V(); h.nq = Qt(); h.nsrc = ''; h.pose = null; h.tmp = new Float32Array(25); }
  function late(h, dt) {
    const g = h.glove;
    if (!h.on || !g) { if (g) g.show(false); h.shown = false; return; }
    if (h.nsrc !== h.src || !h.shown) {
      if (h.shown) { h.op.subVectors(g.mesh.position, h.np); h.oq.copy(h.nq).invert().premultiply(g.mesh.quaternion); if (h.op.length() > 0.7) { h.op.set(0, 0, 0); h.oq.identity(); } } else { h.op.set(0, 0, 0); h.oq.identity(); }
      h.src = h.nsrc; h.shown = true;
    }
    const k = Math.exp(-(h.nsrc === 'free' ? 26 : 20) * dt); h.op.multiplyScalar(k); h.oq.slerp(q1.identity(), 1 - k);
    t1.addVectors(h.np, h.op); q2.multiplyQuaternions(h.oq, h.nq);
    const sd = h === R ? 1 : -1; T.at(sd * 0.36, -0.9, 0.16, h.elbow); const js = T.sh && T.sh[sd * T.m > 0 ? 0 : 1]; if (js && js.on) T.at(js.x * T.m, js.y, js.z, t2); else T.at(sd * 0.165, -0.265, 0.045, t2);      // 어깨는 내려다보이는 내 몸(vrbody.js)의 그 관절이다
    g.place(t1, q2, h.elbow, t2); h.elbow.copy(g.upper.position); g.pose(h.pose, ex(26, dt)); g.show(true);
    h.gp.copy(t1); h.gq.copy(q2);                              // 손에 쥔 물건이 따라갈 자리
  }
  L.gp = V(); L.gq = Qt(); R.gp = V(); R.gq = Qt();
  let tabT = 1, near = 0, still = 0, reads = false, step0 = '', stepT = 9;
  /* 치운 동안은 멀리 내려 둔다: 판을 맡은 파일이 '보고 있다'고 여겨 도로 꺼내지 않게 한다 */
  function tabOff(off) {
    if (G.finale && G.finale.on) off = true;                   // 우승 장면에서는 손목판이 사람들을 가리지 않는다(finale.js)
    const m = G.tablet, u = m && m.userData; if (!m) return;
    if (u.vrhY !== undefined && Math.abs(m.position.y - (u.vrhY - 9)) > 0.01) u.vrhY = undefined;      // 그사이 누가 자리를 새로 잡았다
    if (off) { if (u.vrhY === undefined) { u.vrhY = m.position.y; m.position.y -= 9; } m.visible = false; } else if (u.vrhY !== undefined) { m.position.y = u.vrhY; u.vrhY = undefined; m.visible = true; }
  }
  /* 총마다의 손 모양을 경기 전에 하나씩 미리 셈해 둔다: 새 총을 처음 쥐는 순간 멈칫하지 않는다 */
  let ahead = 0;
  function fetchKit() { const e = G.opt.lefty ? '-' : ''; for (const id in G.WEAPONS) if (!KITS[id + e] && G.GUN_MODELS[id]) { X.kitOf(id); return; } }
  X.late = function (dt) {
    const st = G.state, on = X.on && G.inVR && (st === 'play' || st === 'room' || st === 'title' || st === 'lobby' || st === 'over') && !G.spec;
    if (G.offGlove && X.on) { G.offGlove.visible = false; if (G.offFist) G.offFist.visible = false; }
    if (G.arms && G.arms.group && X.on) G.arms.group.visible = false;
    if (on && (st === 'title' || st === 'lobby') && !(ahead = (ahead + 1) % 45)) fetchKit();
    if (!on) { root.visible = false; tabT = 1; near = 0; tabOff(false); return; }      // 구경하거나 창을 벗어나면 손목 지도를 돌려준다
    root.visible = true;
    const gun = G.gun, show = (gun.visible = gunShown() && R.on);
    holder.updateMatrix(); gun.updateMatrix(); gm4.multiplyMatrices(holder.matrix, gun.matrix);
    /* 기본 자리: 빈손은 컨트롤러에 */
    for (const h of LR) {
      if (!h.on) continue;
      const F = h.rest, cl = h.busy === 'climb' && G.xrGrab && G.xrGrab[h.role];
      t1.copy(F.p).applyQuaternion(h.q).add(h.p); q1.copy(h.q).multiply(F.q);
      const wh = h.busy === 'steer' && G.xrWheel && G.xrWheel[h.role] && G.xrWheel.at ? G.xrWheel.at[h.role] : null;      // 핸들을 쥔 손은 테에 붙어 있다
      if (wh) { t2.copy(wh); root.worldToLocal(t2); t1.add(t2.sub(h.palm)); }
      const bar = onLine() && h.grip > 0.5 && G.slides.bar && G.slides.bar(h.wp, t2); if (bar) { root.worldToLocal(t2); t1.add(t2.sub(h.palm)); }      // 줄의 손잡이를 쥔 손은 손잡이에 붙어 있다
      if (cl && cl.on) { t2.copy(cl.at); root.worldToLocal(t2); t1.add(t2.sub(h.p)); }                      // 벽을 붙잡은 손은 붙잡은 점에 박혀 있다
      X.put(h, cl ? 'climb' : 'free', t1, q1, cl ? A.POSES.hook : h.point && !bar ? A.POSES.point : bar || h.busy === 'steer' || h.busy === 'wheel' || h.busy === 'door' ? A.POSES.fist : A.freePose(h.grip, h.trig, h.spread, h.tmp));
    }
    if (show && X.kit) {
      X.putGun(R, 'gun' + X.kit.id, X.kit.r);
      R.pose = A.lerpPose(X.kit.r.p, X.kit.rt, clamp(R.trig * 1.6, 0, 1), R.tmp);
    }
    if (X.foreOn && show && X.foreSpot()) X.putGun(L, 'fore', X.foreSpot(), X.pumpOff || NO);
    for (const f of X.lates) f(dt, true);
    late(L, dt); late(R, dt);
    for (const f of X.lates) f(dt, false);
    if (G.gun.children.length && X.kit && X.kit.K.plain && show) R.glove.show(false);      // 옛 총 모형에는 쥔 손이 함께 빚어져 있다
    labelTick(dt);
    /* 손목 지도: 손이 바쁘거나 주머니·총을 잡으러 가면 치웠다가, 손이 비고 잠깐 뒤에 돌아온다.
       지도를 보지 않으면서 두 손이 가까워질 때 지도 든 손이 더 빨리 다가왔으면 총을 잡으려는 것이고, 총 든 손이 다가왔으면 지도를 누르려는 것이다 */
    let gd = 9;
    if (show && L.on && X.kit) {
      const s = X.foreSpot(), z = s ? s.c.z : -0.12; t1.set(0, 0, 0).applyMatrix4(gm4); t2.set(0, 0, z).applyMatrix4(gm4).sub(t1); t3.subVectors(L.palm, t1);
      gd = t3.addScaledVector(t2, -clamp(t3.dot(t2) / (t2.lengthSq() || 1), 0, 1)).length();
    }
    t1.set(0, 0.125, 0.05).applyQuaternion(L.q).add(L.p).sub(T.eye).normalize(); t2.set(0, 0, -1).applyQuaternion(G.camera.quaternion);
    const seen = t1.dot(t2); reads = seen > (reads ? 0.93 : 0.955);               // 지도를 바로 보고 있다: 총 곁에 들고 있어도 치우지 않는다(총을 정말 잡을 만큼 가까우면 치운다)
    if (G.vrReloadStep !== step0) { step0 = G.vrReloadStep; stepT = step0 ? 0 : 9; } else stepT += dt;      // 장전 차례가 바뀐 바로 뒤에는 지도를 치워 둔다. 장전을 미루고 지도를 보려는 사람을 막지는 않는다
    const lim = reads ? 0.1 : 0.29, vl = L.v.length(), vr = R.v.length(), poke = G.XU && G.XU.ptr.R.near < 0.16;      // poke: 총 든 손의 손끝이 판 앞에 와 있다
    if (gd > lim + 0.04) near = 0; else if (!near && gd < lim) near = vl > vr && !poke ? 1 : 2;
    else if (near === 2 && gd < 0.1 && !poke && vl > vr + 0.15) near = 1;                  // 지도를 보다가 정말로 총을 잡으러 간다
    still = vl < 0.15 ? still + dt : 0; if (near === 1 && gd > 0.16 && still > 0.35 && seen > 0.86 && !(G.XU && G.now - G.XU.aimAt < 0.4)) near = 2;      // 총에서 떨어져 멈춘 손을 보고 있다: 잡으려는 것이 아니라 지도를 읽으려는 것이다(겨누는 중이거나 앞만 보면 꺼내지 않는다: 방아쇠를 지도가 가로챈다)
    tabT = X.live && (L.zone || near === 1 || stepT < 2.5 || G.vrReloadStep === 'in') || L.busy || L.point || L.loot || P.swim || onLine() || !L.on ? 0 : tabT + dt;
    tabOff(tabT < 0.4 || (st === 'over' && !!G.XU && G.XU.menu.open));      // 결과판이 서 있는 동안은 그 글과 단추를 덮지 않게 치운다
    if (X.foreOn && G.updateScopeVR && G.gun.parent === holder) holder.updateMatrixWorld(true);
  };

  /* ───── 잇기 ───── */
  G.vrBusyHands = () => X.on && !!(L.busy || (R.busy && R.busy !== 'gun'));
  G.vrReloadStep = '';
  G.vrPointPose = function (h, near) { const q = h === 'L' ? L : R; q.point = !!near; };
  function rests() {                                           // 빈손이 놓이는 자리: 권총 손잡이를 쥐었을 때의 손목
    const Z = X.kitOf('pistol'), lefty = !!G.opt.lefty, add = (F) => ({ p: F.p.clone().add(HOME), q: F.q.clone(), mir: F.mir }), r = Z.r.F;
    R.rest = add(r); L.rest = add(A.mirror(r));
    for (const h of LR) {
      const left = (h === L) !== lefty;
      if (h.glove && h.left === left) continue;
      const o = h.glove; h.left = left; h.glove = left ? GL : GR; void o; h.shown = false;
    }
  }
  let GL = null, GR = null;
  const NR = { value: 0 };
  G.on('init', function () {
    if (!G.xrHand) { ownHands = true; const e = () => ({ obj: null, on: true, pos: V(), quat: Qt(), vel: V(), busy: '' }); G.xrHand = { L: e(), R: e() }; }
    X.mat = G.arms && G.arms.material ? G.arms.material({ shin: 50, spec: 0x343434, gloss: 0.7 }) : new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 34, specular: 0x2c2c2c });
    if (G.isQuest) { const w = new THREE.Mesh(new THREE.BufferGeometry(), X.mat); w.visible = false; G.scene.add(w); if (X.warmLoot) X.warmLoot(); }      // 손에 쥔 탄창·수류탄의 셰이더를 시작할 때 함께 만든다(처음 쥐는 순간 끊기지 않게)
    mkLabel();
    /* 겨눌 때 눈앞 10~15 cm까지 온 개머리판은 가까운 절단면에 잘려 속이 빈 상자로 보인다: 그 전에 점점이 옅어지며 사라지게 한다(PC에서는 uNr이 0이라 그대로다) */
    let gm = null; if (G.gun) G.gun.traverse((m) => { if (!gm && m.isMesh && m.material.isMeshPhongMaterial) gm = m.material; });
    if (gm && !gm.userData.nr) {
      const prev = gm.onBeforeCompile, key = gm.customProgramCacheKey(); gm.userData.nr = true;
      gm.onBeforeCompile = function (s, r) {
        prev.call(gm, s, r); s.uniforms.uNr = NR;
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uNr;\nvoid main() {\n  if (uNr > 0.0) { float nd = length(vViewPosition); if (nd < 0.15 && (nd - 0.1) * 20.0 < fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))) discard; }');
      };
      gm.customProgramCacheKey = () => key + '|nr';
    }
    root.name = 'vrhands'; root.add(holder); root.add(T.group);
    /* 손은 처음 VR에 들어갈 때 만든다(PC에서는 아무것도 만들지 않는다) */
    const start = function () {
      if (!GL) { GR = new A.Hand(false); GL = new A.Hand(true); root.add(GR.mesh, GR.fore, GR.upper, GL.mesh, GL.fore, GL.upper); G.onProfile(() => { GL.dress(); GR.dress(); }); }
      rests(); X.kit = null; lastId = ''; aimed = false; L.shown = R.shown = false; T.fresh = true;
    };
    const mg = G.mountGun;
    G.mountGun = function (ctrl) {
      if (!ctrl) { mg(null); X.on = false; NR.value = 0; if (root.parent) root.parent.remove(root); if (L.hold) X.drop(L, true); if (R.hold) X.drop(R, true); return; }
      ctrl.parent.add(root); start(); X.on = true; NR.value = 1; mg(holder);
    };
    /* xr.js가 단추를 나눠 주는 동안인지 안다(장전 단추와 저절로 부르는 장전을 가르려고) */
    const ux = G.updateXR;
    G.updateXR = function (dt) {
      took = false; X.inXR = true;
      ux(dt); X.inXR = false;
      if (!X.on) return;
      if (!took) frame(dt, null);
      P.steady = X.live && X.foreOn && gunShown();
      if (G.tablet && tabT < 0.4) G.tablet.visible = false; else if (G.tablet && !G.XU) G.tablet.visible = true;
    };
    G.xrTake.push(frame);
    /* 총 그림은 프레임마다 총을 도로 켠다: 빈손일 때는 바로 꺼서, 뒤이어 그리는 탄약 판과 조준 선이 빈손에 뜨지 않게 한다 */
    const ug = G.updateGun;
    G.updateGun = function (dt) { ug(dt); if (X.on && G.inVR && !G.spec && G.gun && !(gunShown() && R.on)) G.gun.visible = false; };
    const ng = G.nadeGrab, nh = G.nadeHeld, sw = G.swapWeapon;
    G.nadeGrab = (c) => (X.on ? false : ng(c));                // 가슴께의 투척물은 이쪽이 맡는다
    G.nadeHeld = () => !!X.nadeKind || nh();
    G.swapWeapon = function (d) { if (X.on && X.inXR && !X.gunOut && X.live) { X.draw(0); return; } sw(d); };
  });
  const reset = () => { X.gunOut = true; for (const h of [L, R]) if (h.hold) X.drop(h, true); X.nadeKind = ''; };
  G.on('match', reset); G.on('title', reset); G.on('over', reset);
  G.on('xr', (on) => { if (!on) { tabOff(false); for (const h of [L, R]) { h.busy = ''; h.point = false; } if (G.xrHand) G.xrHand.L.busy = G.xrHand.R.busy = ''; } });
})();
