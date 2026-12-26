/* 잿빛 고리 · gunkit — 총마다 한 벌: 빚은 모양, 부착 자리, 움직이는 조각, 두 손이 닿는 자리와 쥔 모양. gun.js와 VR의 손(xrhands.js·xrload.js)이 함께 쓴다 */
(function () {
  'use strict';
  const G = window.G, LOW = !!G.isQuest, V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), sin = Math.sin, cos = Math.cos;
  const MODELS = G.GUN_MODELS, SIGHT = (G.GUN_SIGHT = {}), FP = G.GUN_FP, KIT = {};       // SIGHT: 총의 원점에서 가늠쇠까지의 높이(다른 캐릭터가 겨눌 때 눈높이에 맞춘다)
  const T_GRIP = [0.42, -0.72, 0.5, -0.1, -0.35, 0.95], T_HOLD = [0.8, -0.1, 0.6, -0.15, -0.75, 0.6], T_SIDE = [0.95, 0.1, 0.3, -0.15, -0.3, 0.9];      // T_SIDE: 받친 손의 엄지는 총열 덮개 옆에 눕힌다(조준경 앞을 가리지 않게)
  let AR = null;
  /* gunparts.js·arsenal.js에 따로 적은 총을 합친다(나중에 더해진 총도 처음 꺼낼 때 받아들인다) */
  const adopt = (kit) => { for (const k in G.GUN_EXTRA) MODELS[k] = G.GUN_EXTRA[k]; if (G.gunModel && G.gunModel.autoshot && MODELS.autoshot) MODELS.autoshot.sight = 0.12; for (const k in MODELS) SIGHT[k] = MODELS[k].sight || 0.07; };
  adopt();

  /* 권총 손잡이를 쥔 손의 틀. s: 오른손 1, 왼손 -1, t 손잡이가 기운 각 */
  const gripF = (at, s, prims, t) => {
    const g = 0.14 + ((t === undefined ? 0.28 : t) - 0.28) * 0.75, f = 0.42, c = cos(g), n = sin(g), a = cos(f), b = sin(f);
    return AR.frame(at, [s * b, -n * a, -c * a], [s * a, n * b, c * b], 0.06, s < 0, prims, -0.001);
  };
  /* gunset에 모델이 없는 총(나중에 더해진 것): 상자로 적은 옛 모양을 한 벌로 옮긴다 */
  function boxed(id, E) {
    const P = [], N = [], C = [], A = [], prims = [], add = (parts, k) => { if (!parts || !parts.length) return; const g0 = G.assemble(parts), g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count; for (let i = 0; i < n * 3; i++) { P.push(g.attributes.position.array[i]); N.push(g.attributes.normal.array[i]); C.push(g.attributes.color.array[i]); } for (let i = 0; i < n; i++) A.push(256 * k, 0, 0, 0); for (const t of parts) prims.push([k, t]); };
    add(E.parts.concat((G.GUN_DETAIL && G.GUN_DETAIL[id]) || []), 0); add((G.GUN_PUMP && G.GUN_PUMP[id]) || [], 3); add((G.GUN_MOVE && G.GUN_MOVE[id]) || [], 2);
    const geo = (keep) => { const p = [], n = [], c = [], a = []; for (let i = 0; i < A.length / 4; i++) if (keep(A[i * 4] / 256)) { for (let j = 0; j < 3; j++) { p.push(P[i * 3 + j]); n.push(N[i * 3 + j]); c.push(C[i * 3 + j]); } a.push(0, 0, 0, 0); } const g = new THREE.BufferGeometry(); for (const e of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['aG', a, 4]]) g.setAttribute(e[0], new THREE.Float32BufferAttribute(e[1], e[2])); return g; };
    return { P: P, N: N, C: C, A: A, prims: prims, info: {}, only: (ids) => geo((k) => ids.indexOf(k) >= 0) };
  }
  function kit(id) {
    if (KIT[id]) return KIT[id];
    if (!MODELS[id]) adopt();
    AR = G.arms;
    const E = MODELS[id] || MODELS.rifle, W = G.WEAPONS[id] || {}, b = G.gunBuild(id, LOW ? 1 : 2) || boxed(id, E), I = b.info, f = Object.assign({ cls: E.cls }, E.fp || {}, FP[id] || {}, I);
    const has = {}; for (let i = 0; i < b.A.length; i += 12) has[Math.floor(b.A[i] / 256)] = true;
    const side = f.cls === 'pistol' || W.slot === 'side' || (W.slot === undefined && id === 'pistol'), melee = W.slot === 'melee', shapes = G.gunShapes(b), solid = AR.prims(G.gunShapes(b, [0, 1, 2, 3, 7])), mi = b.mag || I.mag || null;
    if (!f.cls) f.cls = melee ? 'melee' : has[3] ? (W.auto ? 'pump' : 'bolt') : side ? 'pistol' : 'auto';
    if (!f.hip) f.hip = side ? [0.105, -0.17, -0.5, 0.03, 0.06, 0] : melee ? [0.23, -0.25, -0.46, 0, 0.03, 0] : [0.125, -0.175, -0.4, 0.015, 0.05, 0];
    f.w = f.w || (side ? 0.75 : 1); f.sdz = f.sdz || 0.045; f.mag = has[1] ? G.gunShapes(b, [1]) : []; if (Array.isArray(I.grip) === false) f.grip = [-0.047, 0.015, 0.28];
    const k = (KIT[id] = { id: id, E: E, b: b, f: f, info: I, cls: f.cls, side: side, melee: melee, small: side, sight: SIGHT[id] || 0.07, fov: E.fov || 60, muzzle: E.muzzle, g: {}, prims: solid,
      mag: has[1] ? b.only([1]) : null, big: has[1] ? b.only([1, 8]) : null, slide: has[2] ? b.only([2]) : null, pump: has[3] ? b.only([3]) : null, irons: !!has[4], hasBig: !!has[8] });
    k.at = G.gunatt.mount(id, solid, E.muzzle, f);
    const t = mi ? mi.t : 0; k.mdir = V(0, -cos(t), -sin(t)); k.mc = mi ? V(0, mi.y, mi.z) : V(0, -0.12, -0.17);      // 탄창이 빠져나가는 쪽과 탄창의 아래 끝
    hands(k);
    return k;
  }
  /* 두 손의 자리: 손잡이, 총열 덮개, 앞손잡이, 탄창, 장전 손잡이, 장전구, 덮개, 돌림통 */
  function hands(k) {
    const g = k.g, pr = k.prims, f = k.f, I = k.info, set = (H, name, spec) => { H.cache[name] = AR.build(spec, H.side); }, gr = f.grip;
    if (k.melee) {
      g.r = gripF([0, gr[0], gr[1]], 1, pr, gr[2]);
      const p = AR.grasp(g.r, pr, { t: T_GRIP }); set(AR.R, k.id + ':g', p); set(AR.R, k.id + ':t', p); g.l = null; return;
    }
    g.r = gripF([0, gr[0], gr[1]], 1, pr, gr[2]);
    const at0 = V(0, gr[0] - 0.012, gr[1]), core = pr.filter((q) => AR.dist([q], at0) < 0.004), p = AR.grasp(g.r, pr, { t: T_GRIP, core: core }), pt = { f: p.f.slice(), t: p.t }, hw = k.side ? 0.0195 : 0.0275, tr = I.trig || [-0.009, -0.05];
    pt.f[0] = AR.reach(g.r, [0.002, tr[0] - 0.0135, tr[1] - 0.0045]); p.f[0] = AR.reach(g.r, [hw, tr[0] + 0.0125, tr[1] - 0.03]);
    set(AR.R, k.id + ':g', p); set(AR.R, k.id + ':t', pt);
    if (I.sel && AR.thumbTo) set(AR.R, k.id + ':s', { f: p.f, t: AR.thumbTo(g.r, [-0.024, I.sel[0] + 0.002, I.sel[1] + 0.004]) || p.t });      // 엄지가 조정간에 닿은 손
    if (k.side) {                                              // 권총: 왼손이 오른손을 앞에서 감싼다
      const pr2 = AR.handPrims(g.r, pt).concat(pr);
      g.l = AR.frame([0, gr[0] - 0.019, gr[1] - 0.001], [-0.52, -0.1, -0.85], [-0.86, -0.12, 0.5], 0.064, true, pr2, -0.002);
      set(AR.L, k.id + ':h', AR.grasp(g.l, pr2, { t: [0.6, -0.35, 0.7, 0.1, -0.2, 0.98], from: 0.1 }));
    } else {
      const u = k.at.under;
      g.l = AR.frame([0, u[0] - 0.004, u[1]], [0.7, 0.1, -0.7], [-0.42, -0.9, -0.08], 0.066, true, pr, -0.001);
      set(AR.L, k.id + ':h', AR.grasp(g.l, pr, { t: T_SIDE }));
      const gp = AR.prims(G.gunatt.GRIP.map((t) => { const o = t.slice(); o[3] += u[0]; o[4] += u[1]; return o; }));      // 앞손잡이를 쥔 왼손
      g.lg = gripF([0, u[0] - 0.05, u[1] + 0.005], -1, gp);
      set(AR.L, k.id + ':v', AR.grasp(g.lg, gp.concat(pr), { t: T_GRIP }));
    }
    if (k.mag) {
      const c = k.mc, mp = AR.prims(f.mag), rnd = k.id === 'autoshot';
      if (k.side) { g.m = AR.frame([0, c.y + 0.012, c.z - 0.002], [0.35, 0.55, -0.76], [-0.5, -0.8, -0.3], 0.07, true, mp, 0); set(AR.L, k.id + ':m', AR.grasp(g.m, mp, { t: T_HOLD, max: [0.9, 1.1, 0.7] })); }
      else if (rnd) { g.m = AR.frame([0, c.y + 0.012, c.z], [0.55, 0.35, -0.75], [-0.35, -0.92, -0.12], 0.07, true, mp, -0.001); set(AR.L, k.id + ':m', AR.grasp(g.m, mp, { t: [0.9, -0.1, 0.3, -0.1, -0.6, 0.7], max: [0.9, 0.9, 0.6] })); }
      else { g.m = AR.frame([0, c.y + 0.034, c.z + 0.004], [0.22, 0.52, -0.82], [-0.93, -0.32, -0.12], 0.066, true, mp, -0.001); set(AR.L, k.id + ':m', AR.grasp(g.m, mp, { t: [0.75, -0.45, 0.45, -0.2, -0.8, 0.5] })); }
    }
    const kn = f.knob || [-0.03, 0.05, -0.12], F = (at, Z, N, al, m) => AR.frame(at, Z, N, al, m);
    g.b = F([kn[0], kn[1] + 0.018, kn[2] - 0.006], [0.5, -0.05, -0.86], [-0.35, 0.93, 0.05], 0.108, true);                 // 장전 손잡이에 손가락을 건다
    const pt2 = f.port || [0, -0.014, -0.03];
    g.p = F([pt2[0], pt2[1] - 0.012, pt2[2] + 0.016], [0.12, 0.62, -0.78], [-0.45, -0.72, -0.52], 0.142, true);            // 장전구에 탄을 밀어 넣는 손끝
    if (k.cls === 'bolt') g.k = F([0.064, 0.027, 0.01], [-0.42, 0.1, -0.9], [0.45, 0.88, 0.12], 0.104, false);              // 노리쇠를 쥔 오른손
    if (k.cls === 'pump' || k.cls === 'auto') g.q = F([0.056, 0.022, -0.156], [-0.35, 0.05, -0.93], [0.6, 0.8, 0.1], 0.1, false);      // 오른쪽에 달린 장전 손잡이
    g.rk = F([0, 0.058, -0.02], [0.72, -0.12, -0.68], [-0.1, 0.99, 0.05], 0.085, true);                                    // 슬라이드를 위에서 잡은 왼손
    if (I.cover) g.c = F([-0.012, 0.104, 0.0], [0.62, -0.2, -0.75], [-0.25, 0.96, -0.05], 0.09, true);                      // 덮개 뒤끝을 쥔 손
    if (I.cover) g.d = F([-0.03, 0.062, -0.075], [0.74, -0.3, -0.6], [-0.35, 0.9, 0.2], 0.135, true);                       // 띠탄을 얹는 손끝
    if (f.wheel) {
      const dz = I.drum || [0.0265, 0];
      g.w = F([-0.012, dz[0], dz[1] - 0.004], [0.72, 0.25, -0.64], [-0.66, 0.35, -0.66], 0.075, true);                      // 돌림통을 옆에서 민 손
      g.j = F([-0.046, dz[0] - 0.018, dz[1] - 0.066], [0.72, 0.3, 0.32], [-0.35, -0.3, 0.9], 0.13, true);                  // 앞의 밀대를 누르는 손끝
      g.p = F([-0.05, dz[0] - 0.014, dz[1] + 0.052], [0.15, 0.12, -0.98], [-0.62, 0.78, 0.0], 0.152, true);                 // 여섯 발 묶음을 뒤에서 끼우는 손
    }
    const a = k.at; g.F = {};                                  // 부착물을 다는 손: 자리마다
    g.F.sight = F([-0.012, a.rail[0] + 0.034, a.rail[1] + 0.012], [0.72, -0.16, -0.68], [-0.35, 0.92, 0.1], 0.1, true);
    g.F.muzzle = F([-0.004, a.bore, k.muzzle - 0.05], [0.74, 0.12, -0.66], [-0.6, 0.72, 0.3], 0.098, true);
    g.F.grip = k.side ? null : F([0, a.under[0] - 0.045, a.under[1] + 0.004], [0.62, 0.35, -0.7], [-0.7, -0.62, -0.3], 0.085, true);
  }
  G.gunKit = kit; G.gunAdopt = adopt; kit.all = KIT;

  /* ───── 조각이 움직이는 총 하나 ───── 몸통·탄창·부착물까지 한 번에 그리는 모델. 부착물이 같으면 빚은 것을 다시 쓴다 */
  const MESH = {}, order = [];
  G.gunMesh = function (k, fit) {
    const key = k.id + '|' + fit.name + '|' + fit.mz + '|' + (fit.grip ? 'g' : '') + '|' + (fit.big ? 'b' : ''); if (MESH[key]) return MESH[key];
    const b = k.b, O = { P: [], N: [], C: [], A: [] }, n = b.A.length / 4;
    for (let i = 0; i < n; i++) {
      const w = Math.floor(b.A[i * 4] / 256); if ((w === 4 && fit.opt) || (w === 8 && !fit.big)) continue;
      const j = i * 3, a = i * 4; O.P.push(b.P[j], b.P[j + 1], b.P[j + 2]); O.N.push(b.N[j], b.N[j + 1], b.N[j + 2]); O.C.push(b.C[j], b.C[j + 1], b.C[j + 2]); O.A.push(b.A[a], b.A[a + 1], b.A[a + 2], b.A[a + 3]);
    }
    G.gunatt.attach(O, fit, k.at, k.muzzle, LOW ? 1 : 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(O.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(O.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(O.C, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(O.A, 4));
    MESH[key] = g; order.push(key); if (order.length > 16) { const q = order.shift(); MESH[q].dispose(); delete MESH[q]; }
    return g;
  };
  G.gunMesh.has = (k, fit) => !!MESH[k.id + '|' + fit.name + '|' + fit.mz + '|' + (fit.grip ? 'g' : '') + '|' + (fit.big ? 'b' : '')];
})();
