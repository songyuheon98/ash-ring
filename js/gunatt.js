/* 잿빛 고리 · gunatt — 총에 다는 부품의 모양과 자리: 점·2배·4배·저격총 조준경, 소음기, 반동 제어기, 앞손잡이, 대용량 탄창, 그리고 렌즈.
   모양은 gunfp.js의 도구로 빚는다. 배율이 있는 조준경의 렌즈에는 scope.js가 따로 그린 확대 그림이 비친다 */
(function () {
  'use strict';
  const G = window.G, LOW = !!G.isQuest, TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const A = (G.gunatt = {});

  /* 돌려 깎은 관(옛 모양): profile [[z, 반지름, 색]…]. 손에 드는 물건(붕대·병)이 쓴다 */
  A.lathe = function (profile, n, cx, cy) {
    const P = [], N = [], C = [], m = profile.length;
    for (let i = 0; i < m - 1; i++) {
      const a = profile[i], b = profile[i + 1], dz = b[0] - a[0], dr = b[1] - a[1], l = Math.hypot(dz, dr) || 1, nz = -dr / l, nr = dz / l, c = G.hexRGB(a[2] === undefined ? 0x2b2b2e : a[2]);
      for (let j = 0; j < n; j++) {
        const t0 = (j / n) * TAU, t1 = ((j + 1) / n) * TAU, put = (q, t) => { const x = cos(t), y = sin(t), k = 0.86 + 0.14 * y; P.push((cx || 0) + x * q[1], (cy || 0) + y * q[1], q[0]); N.push(x * nr, y * nr, nz); C.push(c[0] * k, c[1] * k, c[2] * k); };
        put(a, t0); put(a, t1); put(b, t0); put(a, t1); put(b, t1); put(b, t0);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return g;
  };
  A.join = (l) => G.arms.join(l);

  /* ───── 부품의 모양 ───── */
  /* 레일을 무는 받침: 양옆 물림쇠와 조이는 나사·지렛대 */
  const clamp = (b, z0, z1, w) => {
    const m = (z0 + z1) / 2, L = z1 - z0, h = w || 0.0135; b.mat('al'); b.S([[h - 0.003, -0.0052], [h + 0.0015, -0.0015], [h + 0.0015, 0.0045], [h - 0.002, 0.0072]], z0, z1, { r: 0.0012, b: 0.0014 });
    b.free(() => { b.mat('sv'); b.pin(h + 0.0032, 0.0012, z0 + L * 0.24, 'x', 0.0036, 0.004, { n: 6 }); b.mat('st'); b.box(h + 0.0034, 0.0008, m + L * 0.2, 0.0034, 0.0062, L * 0.36, { r: 0.0012 }); });
  };
  /* 조절 손잡이: 축 'y' 위로 선 것, 'x' 오른쪽으로 누운 것 */
  const turret = (b, x, y, z, ax, r, h) => {
    b.mat('st'); b.pin(x, y, z, ax, r * 0.86, h * 0.5); const o = h * 0.42, px = ax === 'x' ? x + o : x, py = ax === 'y' ? y + o : y; b.mat('al'); b.pin(px, py, z, ax, r, h * 0.62, { pat: 'rib', cell: 0.0021, b: 0.0012 });
    b.free(() => { b.mat('br'); b.pin(ax === 'x' ? px + h * 0.33 : px, ax === 'y' ? py + h * 0.33 : py, z, ax, r * 0.42, 0.0016, { n: 6 }); b.mat('tip'); if (ax === 'y') b.box(px, py - h * 0.26, z + r * 0.99, 0.0009, h * 0.12, 0.0008); });
  };
  const ringPair = (b, z, y, r, base) => { b.mat('al'); b.T([[z - 0.0065, r], [z - 0.0065, r + 0.0032], [z + 0.0065, r + 0.0032], [z + 0.0065, r], [z - 0.0065, r]], { y: y, n: 26, b: 0.0008 }); b.S([[0.0095, base], [0.0095, base + 0.004], [0.0125, y - r * 0.55], [0.0125, y - r * 0.2]], z - 0.0065, z + 0.0065, { r: 0.001 }); b.free(() => { b.box(0, y, z, (r + 0.0062) * 2, 0.0085, 0.013, { r: 0.0014 }); b.mat('sv'); for (const s of [-1, 1]) b.pin(s * (r + 0.0044), y + 0.0046, z, 'y', 0.0021, 0.0022, { n: 6 }); }); };

  const PART = (A.PART = {
    /* 점 조준경: 앞창 하나를 세운 틀. 뒤쪽 작은 등이 창에 점을 비춘다 */
    dot: (b) => {
      clamp(b, -0.026, 0.026); b.mat('ag', 0x3a3e42); b.X([[-0.027, 0.0065, 0.002], [0.027, 0.0065, 0.002], [0.026, 0.0165, 0.003], [0.008, 0.0195, 0.003], [-0.027, 0.0165, 0.002]], 0.0165, { b: 0.0026 });
      const f = (w, h, r) => [[-w, 0.031 - h, r], [w, 0.031 - h, r], [w, 0.031 + h, r * 1.9], [-w, 0.031 + h, r * 1.9]];
      if (b.hi) b.Z(f(0.0212, 0.0198, 0.0042), -0.0235, -0.0015, { b: 0.0022, holes: [f(0.0168, 0.0152, 0.0028)] }); else { for (const s of [-1, 1]) b.box(s * 0.019, 0.031, -0.0125, 0.0044, 0.038, 0.02); b.box(0, 0.0488, -0.0125, 0.042, 0.0044, 0.02); }
      b.mat('pk'); b.X([[0.0075, 0.0165], [0.025, 0.0165], [0.024, 0.0232, 0.003], [0.0115, 0.0242, 0.002]], 0.0098, { b: 0.0018 });
      b.free(() => { b.mat('dk'); b.box(0, 0.0212, 0.0085, 0.0062, 0.0038, 0.003); b.mat('tip'); b.box(0, 0.0212, 0.0072, 0.0018, 0.0014, 0.0012); b.mat('al'); b.pin(0.0192, 0.0125, 0.01, 'x', 0.0062, 0.0062, { pat: 'rib', cell: 0.0018 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(s * 0.0214, 0.0265 + i * 0.0062, -0.0125, 0.0012, 0.0024, 0.013, { r: 0.0005 }); b.txt('해무공방', -0.0168, 0.0118, 0.004, 0.0048, -1, true); });
    },
    /* 2배 조준경: 짧고 굵은 통 */
    x2: (b) => {
      const y = 0.036; clamp(b, -0.03, 0.026); b.mat('ag', 0x3a3e42); b.S([[0.0115, 0.006], [0.0098, 0.0125], [0.0148, 0.0215]], -0.026, 0.02, { b: 0.0022 });
      b.mat('al'); b.T([[-0.03, 0.0244], [-0.042, 0.0254], [-0.042, 0.0284], [-0.036, 0.0298], [-0.02, 0.0298], [-0.014, 0.0262], [0.012, 0.0258], [0.0135, 0.0272], [0.024, 0.0272], [0.0255, 0.0262], [0.034, 0.0258], [0.036, 0.0238], [0.0345, 0.0214], [0.026, 0.0206]], { y: y, n: 44 });
      b.mat('pk'); b.T([[0.014, 0.0271], [0.014, 0.0284], [0.0235, 0.0284], [0.0235, 0.0271]], { y: y, n: b.q > 1 ? 68 : 40, pat: 'rib', cell: 0.0034 }); b.mat('dk'); b.T([[0.03, 0.0212], [-0.01, 0.0206]], { y: y, n: 30, b: 0 });
      turret(b, 0, 0.0625, -0.002, 'y', 0.0078, 0.0105); turret(b, 0.0268, y, -0.002, 'x', 0.0078, 0.0105); b.free(() => { b.txt('2×', -0.0258, y + 0.001, 0.0, 0.0085, -1, true); b.mat('al'); b.T([[-0.0425, 0.0268], [-0.0445, 0.0275], [-0.0445, 0.0292], [-0.036, 0.0299]], { y: y, n: 30, b: 0.0004 }); });
    },
    /* 4배 조준경: 앞이 넓은 통, 위와 오른쪽의 조절 손잡이, 고리 둘 */
    x4: (b) => {
      b.lite = b.q === 1; const y = 0.04; clamp(b, -0.058, 0.024); b.mat('st'); b.T([[-0.114, 0.0232], [-0.122, 0.0238], [-0.122, 0.0266], [-0.114, 0.0272], [-0.106, 0.0262], [-0.082, 0.0255], [-0.058, 0.0168], [0.02, 0.0168], [0.032, 0.0212], [0.036, 0.0212]], { y: y, n: 36 });
      b.mat('al'); b.T([[0.036, 0.0205], [0.036, 0.0238], [0.05, 0.0238], [0.05, 0.0215]], { y: y, n: 36, pat: 'rib', cell: 0.003 }); b.mat('st'); b.T([[0.05, 0.0222], [0.062, 0.0226], [0.0625, 0.0242], [0.082, 0.0242], [0.084, 0.0226], [0.0825, 0.0202], [0.074, 0.0194]], { y: y, n: b.q > 1 ? 68 : 40 }); b.mat('rub'); b.T([[0.066, 0.0241], [0.066, 0.0252], [0.081, 0.0252], [0.0845, 0.0238], [0.0838, 0.0218]], { y: y, n: b.q > 1 ? 68 : 40 });
      b.mat('st'); b.box(0, y, -0.018, 0.038, 0.034, 0.028, { r: 0.006 }); turret(b, 0, 0.0625, -0.018, 'y', 0.0106, 0.0145); turret(b, 0.0235, y, -0.018, 'x', 0.0098, 0.0125); ringPair(b, -0.045, y, 0.0168, 0.005); ringPair(b, 0.011, y, 0.0168, 0.005);
      b.free(() => { b.txt('4×32', -0.0192, y, -0.018, 0.0082, -1, true); b.mat('tip'); b.box(0, 0.0642, 0.043, 0.0012, 0.0008, 0.007); });
    },
    /* 저격총에 처음부터 달린 큰 조준경 */
    x6: (b) => {
      b.lite = b.q === 1; const y = 0.043; b.mat('st'); b.T([[-0.178, 0.0282], [-0.188, 0.029], [-0.188, 0.0322], [-0.178, 0.0328], [-0.17, 0.0315], [-0.124, 0.0305], [-0.094, 0.018], [0.024, 0.018], [0.038, 0.0232], [0.044, 0.0232]], { y: y, n: 38 });
      b.mat('al'); b.T([[0.044, 0.0222], [0.044, 0.0262], [0.06, 0.0262], [0.06, 0.0235]], { y: y, n: 38, pat: 'rib', cell: 0.0032 }); b.mat('st'); b.T([[0.06, 0.0242], [0.078, 0.0248], [0.079, 0.0268], [0.1, 0.0268], [0.102, 0.0248], [0.1005, 0.0222], [0.0915, 0.0214]], { y: y, n: b.q > 1 ? 68 : 42 }); b.mat('rub'); b.T([[0.083, 0.0267], [0.083, 0.0279], [0.0985, 0.0279], [0.1025, 0.0262], [0.1018, 0.024]], { y: y, n: b.q > 1 ? 68 : 42 });
      b.mat('st'); b.box(0, y, -0.03, 0.041, 0.037, 0.032, { r: 0.007 }); turret(b, 0, 0.0675, -0.03, 'y', 0.0118, 0.0185); turret(b, 0.0258, y, -0.03, 'x', 0.0108, 0.0145); turret(b, -0.0258, y, -0.03, 'x', 0.0092, 0.0075);
      for (const z of [-0.074, 0.01]) { ringPair(b, z, y, 0.018, 0.005); clamp(b, z - 0.01, z + 0.01, 0.0128); }
      b.free(() => { b.mat('al'); b.T([[-0.1875, 0.0322], [-0.21, 0.0325], [-0.21, 0.0305], [-0.1875, 0.0302]], { y: y, n: 34, b: 0.0006 }); b.txt('6×44', -0.0207, y + 0.007, -0.03, 0.0075, -1, true); b.mat('tip'); b.box(0, 0.0695, 0.052, 0.0012, 0.0008, 0.008); });
    },
    /* 총구: 소음기와 반동 제어기는 총구가 원점, 앞손잡이는 총열 덮개 밑면이 원점 */
    sup: (b) => {
      b.mat('pk', 0x24262a); b.T([[-0.1535, 0.0], [-0.1535, 0.0062], [-0.158, 0.0085], [-0.158, 0.0172], [-0.154, 0.0192], [-0.012, 0.0192], [-0.008, 0.0178]], { n: 26, b: 0.0014 }); b.mat('al'); b.T([[-0.008, 0.0182], [0.006, 0.0182], [0.008, 0.0165], [0.026, 0.0165], [0.027, 0.0095]], { n: 26, pat: 'knurl', cell: 0.0028 });
      b.free(() => { b.mat('dk'); b.T([[-0.1538, 0.0], [-0.1537, 0.0062]], { n: 14, b: 0 }); b.mat('al'); for (const z of [-0.118, -0.108, -0.098]) b.T([[z - 0.0022, 0.0191], [z - 0.0022, 0.0201], [z + 0.0022, 0.0201], [z + 0.0022, 0.0191]], { n: 26, b: 0.0005 }); b.txt('고요히', -0.0194, 0.001, -0.055, 0.0085, -1, true); });
    },
    comp: (b) => {
      b.mat('st'); b.T([[-0.05, 0.0], [-0.05, 0.0068], [-0.054, 0.0075], [-0.054, 0.0148], [-0.049, 0.0172], [-0.008, 0.0172], [-0.005, 0.0158], [0.022, 0.0155], [0.022, 0.009]], { n: 24 });
      b.free(() => { b.mat('dk'); b.T([[-0.0503, 0.0], [-0.0502, 0.0068]], { n: 14, b: 0 }); for (let i = 0; i < 2; i++) { const z = -0.037 + i * 0.0165; b.box(0, 0.0154, z, 0.0125, 0.0048, 0.0085, { r: 0.0018 }); for (const s of [-1, 1]) b.box(s * 0.0154, 0.0022, z, 0.0048, 0.0135, 0.0085, { r: 0.0018 }); } b.mat('sv'); for (const s of [-1, 1]) b.pin(s * 0.0155, 0.0, 0.012, 'x', 0.0026, 0.002); });
    },
    grip: (b) => {
      b.mat('al'); b.S([[0.013, -0.0065], [0.0165, -0.002], [0.0165, 0.0035], [0.0135, 0.0055]], -0.03, 0.03, { b: 0.0018 }); b.mat('pk');
      b.L([[0, -0.004, 0.0, 0.0148, 0.021, 0.021, 0.008], [0, -0.016, 0.0012, 0.0136, 0.0162, 0.0162, 0.009], [0, -0.034, 0.003, 0.0148, 0.0172, 0.0172, 0.0098], [0, -0.054, 0.005, 0.0144, 0.0164, 0.0164, 0.0098], [0, -0.074, 0.007, 0.0154, 0.0182, 0.0182, 0.0098], [0, -0.084, 0.008, 0.0162, 0.0194, 0.0194, 0.0098]], { pat: 'rib2', cell: 0.0076, cs: 3, cap: 0.0026 });
      b.free(() => { b.mat('sv'); b.screw(0.0166, 0.0, 0.016, 0.0036, 1); b.screw(-0.0166, 0.0, 0.016, 0.0036, -1); });
    }
  });
  /* 손이 앞손잡이를 쥘 때 재는 겉모습(VR의 손도 읽는다) */
  A.GRIP = [['bz', 0, 0, -0.001, 0, 0.032, 0.012, 0.058], ['by', 0, 0, -0.043, 0.004, 0.029, 0.078, 0.034, 0.1], ['by', 0, 0, -0.081, 0.0078, 0.032, 0.012, 0.038, 0.1]];

  /* 조준경의 값. 레일 윗면이 y 0, 총구 쪽이 -z. h 눈을 맞출 높이, eye 조준할 때 눈에서 접안 렌즈까지, vm 조준할 때 총을 그리는 화각, z·r 접안 렌즈의 자리와 크기, fz·fr 앞 렌즈,
     mode 0 비치는 창, 2 확대 그림. zoom: 확대 배율. fov: VR에서 렌즈에 담는 화각 */
  const OPT = (A.OPT = {
    dot: { h: 0.031, eye: 0.21, vm: 46, mode: 0, w: 0.0168, t: 0.0152, z: -0.0125 },
    x2: { h: 0.036, eye: 0.135, vm: 35, mode: 2, r: 0.0206, z: 0.03, fr: 0.0254, fz: -0.0355, zoom: 2, fov: 10 },
    x4: { h: 0.04, eye: 0.105, vm: 29, mode: 2, r: 0.0196, z: 0.0755, fr: 0.0232, fz: -0.1125, zoom: 4, scope: true, fov: 7 },
    x6: { h: 0.043, eye: 0.108, vm: 29, mode: 2, r: 0.0217, z: 0.093, fr: 0.0282, fz: -0.1765, zoom: 6, scope: true, fov: 5.5 }
  });
  const LEN = { sup: 0.158, comp: 0.054 };

  /* ───── 자리 ───── 총마다 적어 둔 값(G.GUN_FP의 rail·under·bore). 새로 더해진 총에 값이 없으면 겉면을 재서 정한다 */
  A.mount = function (id, pr, muzzle, fp) {
    const v = new THREE.Vector3(), dn = new THREE.Vector3(0, -1, 0), up = new THREE.Vector3(0, 1, 0), at = {};
    if (fp.rail) at.rail = fp.rail; else { const t = G.arms.cast(pr, v.set(0, 0.3, -0.1), dn, 0.3); at.rail = [t >= 0 ? 0.3 - t : 0.07, -0.1]; }
    if (fp.under) at.under = fp.under; else { const z = Math.max(-0.42, muzzle * 0.55), t = G.arms.cast(pr, v.set(0, -0.3, z), up, 0.4); at.under = [t >= 0 ? -0.3 + t : -0.01, z]; }
    at.bore = fp.bore !== undefined ? fp.bore : 0.034;
    return at;
  };
  const made = {};
  /* 부품 하나를 빚는다(정밀도마다 한 벌) */
  const build = (A.build = (name, q) => { const k = name + q; if (!made[k]) { const b = (made[k] = G.gunBuilder(q)); PART[name](b); } return made[k]; });
  /* 빚은 것을 out {P, N, C, A}에 옮겨 붙인다: 자리 (x, y, z), 크기 s, 조각 번호 part */
  A.put = function (out, b, x, y, z, s, part) {
    for (let i = 0; i < b.P.length; i += 3) { out.P.push(b.P[i] * s + x, b.P[i + 1] * s + y, b.P[i + 2] * s + z); out.N.push(b.N[i], b.N[i + 1], b.N[i + 2]); out.C.push(b.C[i], b.C[i + 1], b.C[i + 2]); }
    for (let i = 0; i < b.A.length; i += 4) out.A.push((b.A[i] % 256) + 256 * part, b.A[i + 1], b.A[i + 2], b.A[i + 3]);
  };
  /* 총에 단 부품을 정리한다: opt 조준경의 값, k 크기(권총은 작게), y·z 레일의 자리, muz 총구가 길어진 만큼 */
  A.fit = function (at, a, own, muzzle, small) {
    const s = a.sight && OPT[a.sight] ? a.sight : own || '', O = (s && OPT[s]) || null, mz = a.muzzle && LEN[a.muzzle], k = small ? 0.82 : 1;
    return { opt: O, name: s, k: k, y: at.rail[0], z: at.rail[1], muz: mz ? mz * k : 0, sup: a.muzzle === 'sup', comp: a.muzzle === 'comp', mz: mz ? a.muzzle : '', grip: !!a.grip, big: a.mag === 'mag' };
  };
  /* 부품을 총 모델에 붙인다. out의 조각 번호: 조준경 9, 나머지 0 */
  A.attach = function (out, f, at, muzzle, q) {
    if (f.opt) A.put(out, build(f.name, q), 0, f.y, f.z, f.k, 9);
    if (f.mz) A.put(out, build(f.mz, q), 0, at.bore, muzzle, f.k, 0);
    if (f.grip) A.put(out, build('grip', q), 0, at.under[0], at.under[1], 1, 0);
  };
  /* 남이 든 총에 붙일 때(gunfp.js의 G.gunFar) */
  A.farParts = function (id, a, out, q) {
    const F = (G.GUN_FP && G.GUN_FP[id]) || {}, W = G.WEAPONS[id] || {}, M = G.GUN_MODELS[id]; if (!F.rail || !M) return;
    const at = { rail: F.rail, bore: F.bore === undefined ? 0.034 : F.bore, under: F.under || [0, -0.3] }; A.attach(out, A.fit(at, a, F.own, M.muzzle, W.slot === 'side'), at, M.muzzle, q);
  };

  /* ───── 렌즈 ─────
     mode 0: 비치는 창. 점은 유리가 아니라 먼 곳에 맺힌다: 눈에서 창을 지나는 각도로 그려서, 눈이 어디에 있든 총알이 가는 곳을 가리킨다.
     mode 2: 확대 그림. uPip 0이면 닫힌 유리(코팅 비침), 1이면 scope.js가 그린 그림과 조준 무늬. 눈이 축에서 벗어나면(uSh) 가장자리에 초승달 그늘이 진다 */
  let lens = null;
  A.lensMesh = function () {
    if (lens) return lens;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
      uniforms: { uMode: { value: 0 }, uCen: { value: new THREE.Vector2() }, uOn: { value: 1 }, uHz: G.arms.U.hz, uPip: { value: 0 }, uT: { value: 0.2 }, uSh: { value: new THREE.Vector2() }, uFlat: { value: 0 }, tPic: { value: null }, tRet: { value: null }, uZz: { value: -9 }, uDark: { value: 0 } },
      vertexShader: 'uniform float uZz; varying vec3 vDir; varying vec2 vUv2; varying vec3 vN, vW; varying float vF;\nvoid main(){ vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; vDir = position - eye; vUv2 = uv; vF = step(position.z, uZz); vN = normalize(mat3(modelMatrix) * normal); vW = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform int uMode; uniform vec2 uCen, uSh; uniform float uOn, uPip, uT, uFlat, uDark; uniform vec3 uHz; uniform sampler2D tPic, tRet; varying vec3 vDir, vN, vW; varying vec2 vUv2; varying float vF;',
        'const vec3 AMB = vec3(1.0, 0.74, 0.18);',
        'void main(){',
        '  vec2 e = vUv2 * 2.0 - 1.0; float rim = uMode == 0 ? max(abs(e.x), abs(e.y)) : length(e);',
        '  if (uMode > 0 && rim > 1.0) discard;',
        '  vec3 r = reflect(normalize(vW), normalize(vN)); float sky = smoothstep(-0.1, 0.5, r.y);',
        '  if (uMode == 2) {',
        '    vec3 c = vec3(0.004, 0.006, 0.01) + mix(vec3(0.10, 0.16, 0.32), vec3(0.32, 0.22, 0.08), smoothstep(-0.7, 0.8, e.y + r.x * 0.8)) * (0.12 + 0.55 * sky) * uHz * smoothstep(1.0, 0.25, length(e - vec2(0.18, 0.28)));',
        '    c += uHz * 0.35 * smoothstep(0.08, 0.0, abs(length(e + vec2(0.1, 0.16)) - 0.86)) * sky;',
        '    if (uPip > 0.001 && vF < 0.5) {',
        '      vec2 p = mix((vDir.xy / -vDir.z - uCen) / uT, e, uFlat); float d = length(p);',
        '      vec2 q = p * (0.985 + 0.03 * d * d) * 0.5 + 0.5;',                                                        // 가장자리에서 아주 조금 휜다
        '      vec3 v = texture2D(tPic, q).rgb; float ca = 0.0016 * d * d; v.r = texture2D(tPic, q + p * ca).r; v.b = texture2D(tPic, q - p * ca).b;',
        '      vec4 t = texture2D(tRet, q); float glow = t.r - min(t.g, t.b); v = mix(v, t.rgb, t.a) + vec3(0.3, 0.2, 0.0) * t.a * step(0.4, glow); v = v * (v * (v * 0.305306 + 0.682171) + 0.012523);',      // 그림은 화면 밝기로 적혀 있다
        '      float sh = smoothstep(1.03, 0.84, length(p)) * smoothstep(1.02, 0.7, length(e * 0.93 + uSh)) * smoothstep(1.0, 0.95, rim);',
        '      v *= sh * (1.0 - 0.16 * d * d); v += uHz * vec3(0.35, 0.5, 0.75) * 0.05 * smoothstep(0.86, 1.0, rim) * sky; c = mix(c, v * (1.0 - uDark), uPip); }',
        '    gl_FragColor = vec4(c, 1.0);',
        '    #include <encodings_fragment>',
        '    return; }',
        '  vec2 a = vDir.xy / -vDir.z - uCen; float px = max(fwidth(a.y), 1e-5), d = length(a), k = 0.0, dark = 0.0;',
        '  k = 1.0 - smoothstep(max(0.0024, px * 2.0), max(0.0024, px * 2.0) + px * 1.2, d);',
        '  float an = atan(a.y, a.x), w = max(0.0009, px * 1.0), s = 0.0; for (int i = 0; i < 3; i++) { float c = -1.5708 + float(i) * 2.0944; s = max(s, smoothstep(0.93, 0.945, cos(an - c))); }',
        '  k = max(k, 0.95 * s * (1.0 - smoothstep(w, w + px, abs(d - 0.0185))));',
        '  dark = max((1.0 - smoothstep(max(0.0024, px * 2.0), max(0.006, px * 5.4), d)) * 0.8, 0.75 * s * (1.0 - smoothstep(w + px, w + px * 3.4, abs(d - 0.0185))));',
        '  k *= uOn; float edge = smoothstep(0.78, 1.0, rim);',
        '  vec3 c = uHz * vec3(0.55, 0.75, 1.0) * (0.10 + 0.5 * sky * edge); float al = 0.03 + 0.14 * edge * edge + 0.10 * smoothstep(0.5, 1.0, e.x * 0.4 + e.y * 0.8);',
        '  c = mix(c, vec3(0.01, 0.012, 0.014), dark); al = max(al, dark); c = mix(c, mix(AMB, vec3(1.0, 0.86, 0.36), smoothstep(0.6, 1.0, k) * 0.4) * 1.1, k); al = max(al, k);',
        '  gl_FragColor = vec4(c, al);',
        '  #include <encodings_fragment>',
        '}'].join('\n') });
    lens = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
    lens.renderOrder = 6; lens.frustumCulled = false; lens.visible = false;
    return lens;
  };
  /* 조준경에 맞는 렌즈 모양(총 좌표) */
  const LG = {};
  A.lensFor = function (fit) {
    const O = fit.opt, key = fit.name + '|' + fit.k + '|' + fit.y.toFixed(4) + '|' + fit.z.toFixed(3);
    if (!O) return null;
    if (LG[key]) return LG[key];
    const k = fit.k, disc = (r, z, back) => { const g = new THREE.CircleGeometry(r * k, LOW ? 28 : 44); if (back) g.rotateY(PI); g.translate(0, fit.y + O.h * k, fit.z + z * k); return g; };
    let g;
    if (O.mode === 0) { g = new THREE.PlaneGeometry(O.w * 2 * k, O.t * 2 * k); g.rotateX(-0.06); g.translate(0, fit.y + O.h * k, fit.z + O.z * k); }
    else {                                                     // 앞 렌즈와 뒤 렌즈를 한 모델로. 먼 앞 렌즈를 먼저 적는다: 양면 재질도 한 번에 그리므로(fastdraw.js) 적힌 차례대로 덮인다
      const a = disc(O.r, O.z).toNonIndexed(), b = disc(O.fr, O.fz, true).toNonIndexed();
      g = new THREE.BufferGeometry();
      for (const n of ['position', 'normal', 'uv']) { const u = a.attributes[n], w = b.attributes[n], f = new Float32Array(u.array.length + w.array.length); f.set(w.array); f.set(u.array, w.array.length); g.setAttribute(n, new THREE.BufferAttribute(f, u.itemSize)); }
      g.userData.zz = fit.z + ((O.z + O.fz) / 2) * k;          // 이보다 앞이면 앞 렌즈다
    }
    return (LG[key] = g);
  };
})();
