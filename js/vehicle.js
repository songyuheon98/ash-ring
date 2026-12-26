/* 잿빛 고리 · vehicle — 탈것(1/3): 네 가지 차(사륜차·오토바이·짐 트럭·모래 버기)의 모습, 배치, 그리기.
   모델은 +z가 앞, +x가 왼쪽(운전석). 종류마다 차체 메시 하나로 모아 그리고(가까이·멀리), 바퀴는 모든 차가 메시 하나를 함께 쓴다: 차가 몇 대든 그리기 호출은 열두 번쯤을 넘지 않는다 */
(function () {
  'use strict';
  const G = window.G, P2 = Math.PI * 2;
  const DK = 0x24262a, DK2 = 0x33363b, SEAT = 0x4a3a2c, STEEL = 0x8f9a9c, CHR = 0xb8c0c2, LAMP = 0xfff2c0, TAIL = 0x9c2a18, AMBER = 0xc9791f, GLASS = 0x9fc4cf, WHITE = 0xd9d6cc, WOOD = 0x7a5a3a, CAN = 0x3d4a30, W1 = 0xffffff;
  /* 종류별 성질. eng 가속(m/s²), top 최고 속력(m/s), brake 제동, grip 접지, L 앞뒤 바퀴 사이, steer 최대 조향각, mass 무게(사륜차 1.3), hp 단단함(버티는 피해), tank 끝까지 밟고 달릴 수 있는 시간(초)
     wx 바퀴 좌우, wf·wr 앞뒤 바퀴 자리, r 바퀴 반지름, ww 바퀴 너비, half 차 길이의 절반, wide 너비의 절반, circ 부딪힘을 보는 원의 앞뒤 자리, cr 그 반지름
     rim 운전대 반지름(0이면 손잡이), dial 계기판 자리와 기울기
     seats [왼쪽, 눈높이, 앞, 앉은 몸의 높이, PC 눈을 앞뒤로 옮기는 거리]: 0번이 운전석. hull 총알이 맞는 차체 상자(차 기준). axis 핸들이 도는 축 [점, 방향], ratio 핸들이 바퀴보다 더 도는 배율 */
  const KIND = (G.VEHICLES = {
    fourby: { name: '사륜차', eng: 8.4, top: 23, brake: 15, grip: 0.95, L: 2.5, steer: 0.6, mass: 1.3, hp: 620, tank: 330, can: true, soft: 1, chase: 6.2,
      wx: 0.8, wf: 1.25, wr: -1.25, r: 0.38, ww: 0.27, half: 1.95, wide: 0.92, circ: [1.25, 0, -1.25], cr: 0.95,
      seats: [[0.38, 1.4, -0.1, 0.34], [-0.38, 1.4, -0.12, 0.34], [0.36, 1.44, -1.12, 0.36], [-0.36, 1.44, -1.12, 0.36]],
      hull: [[-0.84, 0.36, -1.85, 0.84, 1.03, 1.95]], axis: [[0.38, 1.13, 0.36], [0, 0.42, -0.907]], ratio: 3.2, rim: 0.18, dial: { x: 0.38, y: 1.16, z: 0.46, t: 0.32, r: 0.045 } },
    bike: { name: '오토바이', eng: 11, top: 28, brake: 14, grip: 1.02, L: 1.46, steer: 0.52, mass: 0.35, hp: 260, tank: 300, soft: 0, chase: 4.6,
      wx: 0, wf: 0.76, wr: -0.7, r: 0.34, ww: 0.14, half: 1.1, wide: 0.42, circ: [0.55, -0.5], cr: 0.5,
      seats: [[0, 1.52, -0.14, 0.46, -0.2], [0, 1.6, -0.52, 0.52]],
      hull: [[-0.2, 0.3, -0.75, 0.2, 0.86, 0.72]], axis: [[0, 0.9, 0.5], [0, 0.927, -0.375]], ratio: 1, rim: 0 },
    truck: { name: '짐 트럭', eng: 6.6, top: 21, brake: 13, grip: 0.88, L: 3.1, steer: 0.52, mass: 1.9, hp: 820, tank: 380, can: true, soft: 1.25, chase: 7.4,
      wx: 0.82, wf: 1.5, wr: -1.6, r: 0.42, ww: 0.29, half: 2.4, wide: 0.98, circ: [1.55, 0.5, -0.55, -1.6], cr: 0.98,
      seats: [[0.42, 1.58, 0.1, 0.5], [-0.42, 1.58, 0.1, 0.5], [0.42, 1.62, -1.25, 0.5], [-0.42, 1.62, -1.25, 0.5]],
      hull: [[-0.9, 0.42, -2.35, 0.9, 1.16, 2.35], [-0.84, 1.86, -0.42, 0.84, 1.98, 0.78]], axis: [[0.42, 1.27, 0.58], [0, 0.5, -0.866]], ratio: 3.4, rim: 0.2, dial: { x: 0.42, y: 1.3, z: 0.68, t: 0.3, r: 0.05 } },
    buggy: { name: '모래 버기', eng: 10.4, top: 26, brake: 15, grip: 0.86, L: 2.2, steer: 0.6, mass: 0.8, hp: 380, tank: 270, soft: 1.35, chase: 5.4,
      wx: 0.84, wf: 1.15, wr: -1.05, r: 0.39, ww: 0.32, half: 1.6, wide: 0.95, circ: [0.95, -0.85], cr: 0.95,
      seats: [[0.32, 1.22, -0.1, 0.18], [-0.32, 1.22, -0.1, 0.18]],
      hull: [[-0.64, 0.26, -1.5, 0.64, 0.8, 1.5]], axis: [[0.32, 0.93, 0.36], [0, 0.42, -0.907]], ratio: 3, rim: 0.155, dial: { x: 0.32, y: 0.965, z: 0.46, t: 0.35, r: 0.04 } }
  });
  const KEYS = Object.keys(KIND);
  /* 칠 색(sRGB): 자리에 따라 정해진 순서로 돌려 쓴다. 서로 밝기도 달라 색을 가리기 어려워도 구별된다 */
  const TINTS = [0x6a6f45, 0xb58d4a, 0x35608c, 0xd2ccba, 0x9c5a2e, 0x4a5058, 0x7f97a6, 0xc2a23c];
  G.vehicles = [];

  /* ---- 모델 짜기 ---- vk: (핸들과 함께 돈다, 칠, 등(1 앞, 2 뒤, 3 유리), 윤기) */
  function Builder() { this.pos = []; this.nor = []; this.col = []; this.vk = []; }
  Builder.prototype.tag = function (n, o) { for (let i = 0; i < n; i++) this.vk.push(o.st ? 1 : 0, o.paint ? 1 : 0, o.lamp || 0, o.gl === undefined ? 0.25 : o.gl); };
  /* 조각 목록(model.js 형식) */
  Builder.prototype.add = function (list, o) {
    const g = G.assemble(list), a = g.attributes, n = a.position.count;
    for (let i = 0; i < n * 3; i++) { this.pos.push(a.position.array[i]); this.nor.push(a.normal.array[i]); this.col.push(a.color.array[i]); }
    this.tag(n, o || {}); g.dispose();
    return this;
  };
  const near = (a, b) => Math.abs(a - b) < 1e-4;
  /* 옆모습(z,y 점들)을 x0~x1로 밀어낸 덩어리. b: 바깥 모서리를 깎는 폭, warp(p): 꼭짓점을 옮겨 위가 좁아지게 하는 등 모양을 다듬는다.
     완만하게 꺾인 면은 매끈하게, 급하게 꺾인 모서리는 또렷하게 음영을 준다 */
  Builder.prototype.slab = function (prof, x0, x1, color, o) {
    o = o || {};
    const c = G.hexRGB(color), b = o.b === undefined ? 0.025 : o.b, T = [], n = prof.length;
    let area = 0;
    for (let i = 0; i < n; i++) { const p = prof[i], q = prof[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }
    const pts = area < 0 ? prof.slice().reverse() : prof;                                  // (z,y) 평면에서 반시계
    const inset = pts.map((p, i) => {                                                       // 안으로 b만큼 줄인 옆면
      const a = pts[(i + n - 1) % n], q = pts[(i + 1) % n];
      let e1 = [p[0] - a[0], p[1] - a[1]], e2 = [q[0] - p[0], q[1] - p[1]];
      const l1 = Math.hypot(e1[0], e1[1]) || 1, l2 = Math.hypot(e2[0], e2[1]) || 1;
      const nx = -(e1[1] / l1 + e2[1] / l2), ny = e1[0] / l1 + e2[0] / l2, d = Math.hypot(nx, ny) || 1;
      return [p[0] + (nx / d) * b, p[1] + (ny / d) * b];
    });
    const tri = (A, B, C) => T.push(A, B, C), V = (x, p) => [x, p[1], p[0]];
    const faces = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), []);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, p = pts[i], q = pts[j], pi = inset[i], qi = inset[j], a = x0 + b, e = x1 - b;
      tri(V(a, p), V(a, q), V(e, q)); tri(V(a, p), V(e, q), V(e, p));
      tri(V(e, p), V(e, q), V(x1, qi)); tri(V(e, p), V(x1, qi), V(x1, pi));
      tri(V(x0, pi), V(x0, qi), V(a, q)); tri(V(x0, pi), V(a, q), V(a, p));
    }
    for (const f of faces) { tri(V(x1, inset[f[0]]), V(x1, inset[f[2]]), V(x1, inset[f[1]])); tri(V(x0, inset[f[0]]), V(x0, inset[f[1]]), V(x0, inset[f[2]])); }
    if (o.warp) for (let i = 0; i < T.length; i++) T[i] = o.warp(T[i].slice());
    const fn = [], at = new Map(), u = new THREE.Vector3(), v = new THREE.Vector3();
    /* 면이 바깥을 보게 맞춘다: 덩어리 부피의 부호로 한 번에 판단한다 */
    let vol = 0;
    for (let i = 0; i < T.length; i += 3) { const A = T[i], B = T[i + 1], C = T[i + 2]; vol += A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0]); }
    if (vol < 0) for (let i = 0; i < T.length; i += 3) { const t = T[i + 1]; T[i + 1] = T[i + 2]; T[i + 2] = t; }
    const key = (p) => Math.round(p[0] * 2000) + ',' + Math.round(p[1] * 2000) + ',' + Math.round(p[2] * 2000);
    for (let i = 0; i < T.length; i += 3) {
      const A = T[i], B = T[i + 1], C = T[i + 2];
      u.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).cross(v.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]));
      const w = u.length(), N = w > 1e-9 ? [u.x / w, u.y / w, u.z / w, w] : null;
      fn.push(N);
      if (N) for (let k = 0; k < 3; k++) { const q = key(T[i + k]); if (!at.has(q)) at.set(q, []); at.get(q).push(N); }
    }
    const y0 = o.y0 === undefined ? 0.35 : o.y0;
    let cnt = 0;
    for (let i = 0; i < T.length; i += 3) {
      const F = fn[i / 3];
      if (!F) continue;
      for (let k = 0; k < 3; k++) {
        const p = T[i + k];
        let nx = 0, ny = 0, nz = 0;
        for (const N of at.get(key(p))) if (N[0] * F[0] + N[1] * F[1] + N[2] * F[2] > 0.8) { nx += N[0] * N[3]; ny += N[1] * N[3]; nz += N[2] * N[3]; }
        const l = Math.hypot(nx, ny, nz) || 1, ao = (0.66 + 0.34 * G.clamp((p[1] - y0) / 0.65, 0, 1)) * (F[1] < -0.5 ? 0.5 : 1);
        this.pos.push(p[0], p[1], p[2]); this.nor.push(nx / l, ny / l, nz / l); this.col.push(c[0] * ao, c[1] * ao, c[2] * ao); cnt++;
      }
    }
    this.tag(cnt, o);
    return this;
  };
  /* 좌우 짝 */
  Builder.prototype.pair = function (prof, x0, x1, color, o) { this.slab(prof, x0, x1, color, o); return this.slab(prof, -x1, -x0, color, Object.assign({}, o, o && o.warp ? { warp: (p) => { p[0] = -p[0]; p = o.warp(p); p[0] = -p[0]; return p; } } : {})); };
  Builder.prototype.glass = function (prof, w) { (this.gl = this.gl || new Builder()).slab(prof, -w, w, GLASS, { b: 0, lamp: 3, gl: 1, y0: -9 }); };
  Builder.prototype.geo = function () {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('vk', new THREE.Float32BufferAttribute(this.vk, 4));
    return g;
  };
  /* 바퀴 자리를 둥글게 파낸 옆판의 옆모습. top: 위쪽 선(앞에서 뒤로), yb: 아랫선 높이, arches: [바퀴 z, 반지름, 바퀴 높이] */
  function side(top, yb, arches, n) {
    const p = top.slice(), zEnd = top[0][0], list = arches.slice().sort((a, b) => a[0] - b[0]);
    p.push([top[top.length - 1][0], yb]);
    for (const a of list) {
      const s = Math.min(0.98, Math.max(-0.98, (yb - a[2]) / a[1])), t = Math.asin(s), N = n || 9;
      for (let i = 0; i <= N; i++) { const q = Math.PI - t - ((Math.PI - 2 * t) * i) / N, z = a[0] + Math.cos(q) * a[1]; if (z > top[top.length - 1][0] + 0.01 && z < zEnd - 0.01) p.push([z, a[2] + Math.sin(q) * a[1]]); }
    }
    p.push([zEnd, yb]);
    return p;
  }
  /* 바퀴 위에 얹는 흙받기 띠(반지름 r0~r1, 각 a0~a1: 0이 앞, 90°가 위) */
  function arc(z, y, r0, r1, a0, a1, n) {
    const p = [], D = Math.PI / 180;
    for (let i = 0; i <= n; i++) { const a = (a0 + ((a1 - a0) * i) / n) * D; p.push([z + Math.cos(a) * r1, y + Math.sin(a) * r1]); }
    for (let i = n; i >= 0; i--) { const a = (a0 + ((a1 - a0) * i) / n) * D; p.push([z + Math.cos(a) * r0, y + Math.sin(a) * r0]); }
    return p;
  }
  const PT = { paint: 1, gl: 0.7 }, BLK = { gl: 0.12 };
  /* 멀리서 볼 때 차체에 붙여 그리는 바퀴 */
  function farWheels(B, K) {
    const w = [];
    for (const z of [K.wf, K.wr]) for (const s of K.wx ? [1, -1] : [0]) w.push(['cyl', 0x1a1a1c, s * K.wx, K.r, z, K.r, K.ww, K.r, 0, 0, 1.5708]);
    B.add(w, BLK);
  }

  const MODEL = {
    fourby(B, far) {
      const wheel = [[1.25, 0.5, 0.38], [-1.25, 0.5, 0.38]];
      /* 옆판: 문 자리가 낮게 파여 있고 뒤로 가면 다시 올라간다 */
      B.pair(side([[0.62, 1.04], [0.44, 1.0], [0.34, 0.86], [-0.4, 0.86], [-0.52, 1.0], [-0.62, 1.04], [-1.76, 1.02]], 0.5, [wheel[1]]), 0.7, 0.8, W1, PT);
      B.slab([[-1.7, 1.02], [-1.78, 1.02], [-1.78, 0.52], [-1.7, 0.52]], -0.74, 0.74, W1, PT);                             // 뒷문
      /* 보닛: 앞으로 갈수록 좁고 낮다 */
      B.slab([[0.5, 1.09], [0.95, 1.075], [1.5, 1.03], [1.78, 0.985], [1.86, 0.93], [1.88, 0.58], [0.5, 0.52]], -0.68, 0.68, W1, Object.assign({ b: 0.045, warp: (p) => { const k = G.clamp((p[2] - 0.5) / 1.4, 0, 1); p[0] *= 1 - 0.16 * k; return p; } }, PT));
      B.pair(arc(1.25, 0.38, 0.5, 0.575, 6, 172, far ? 5 : 11), 0.55, 0.95, W1, PT);                                         // 앞 흙받기
      B.pair(arc(-1.25, 0.38, 0.5, 0.57, 14, 166, far ? 5 : 11), 0.72, 0.95, W1, PT);
      B.add([['box', DK, 0, 0.5, 0, 1.36, 0.12, 3.5], ['box', DK2, 0, 0.575, -0.55, 1.42, 0.04, 2.3], ['box', DK, 0, 0.53, 1.98, 1.62, 0.15, 0.13], ['box', DK, 0, 0.55, -1.86, 1.62, 0.13, 0.12]], BLK);
      B.add([['bz', SEAT, 0.38, 0.72, -0.1, 0.5, 0.15, 0.5], ['bz', SEAT, 0.38, 1.0, -0.38, 0.48, 0.55, 0.12, -0.14], ['bz', SEAT, -0.38, 0.72, -0.1, 0.5, 0.15, 0.5], ['bz', SEAT, -0.38, 1.0, -0.38, 0.48, 0.55, 0.12, -0.14],
        ['bz', SEAT, 0, 0.72, -1.15, 1.3, 0.15, 0.45], ['bz', SEAT, 0, 0.99, -1.42, 1.3, 0.48, 0.11, -0.1]], { gl: 0.08 });
      B.add([['bone', DK, 0.74, 0.95, -0.58, 0.72, 1.76, -0.62, 0.032], ['bone', DK, -0.74, 0.95, -0.58, -0.72, 1.76, -0.62, 0.032], ['bone', DK, -0.72, 1.76, -0.62, 0.72, 1.76, -0.62, 0.032],
        ['bone', DK, 0.68, 1.05, 0.55, 0.65, 1.66, 0.36, 0.02], ['bone', DK, -0.68, 1.05, 0.55, -0.65, 1.66, 0.36, 0.02], ['bone', DK, -0.65, 1.66, 0.36, 0.65, 1.66, 0.36, 0.018]], { gl: 0.35 });
      B.add([['cyl', LAMP, 0.47, 0.83, 1.885, 0.105, 0.03, 0.105, 1.5708], ['cyl', LAMP, -0.47, 0.83, 1.885, 0.105, 0.03, 0.105, 1.5708]], { lamp: 1, gl: 0.9 });
      B.add([['bz', TAIL, 0.66, 0.84, -1.795, 0.14, 0.12, 0.03], ['bz', TAIL, -0.66, 0.84, -1.795, 0.14, 0.12, 0.03]], { lamp: 2, gl: 0.8 });
      if (far) { farWheels(B, KIND.fourby); return; }
      /* 앞유리(살짝 뒤로 누웠다), 그릴과 전조등 테, 보닛 이음선·걸쇠·환기구 */
      B.glass([[0.535, 1.09], [0.375, 1.63], [0.365, 1.63], [0.525, 1.09]], 0.63);
      const d = [['bz', DK2, 0, 0.83, 1.868, 1.24, 0.25, 0.035]];                                                             // 전조등까지 한 줄로 이은 앞판과 비스듬한 살
      for (let i = 0; i < 4; i++) d.push(['bone', STEEL, -0.26 + i * 0.13, 0.75, 1.89, -0.13 + i * 0.13, 0.91, 1.89, 0.012]);
      for (const s of [1, -1]) {
        d.push(['cyl', DK, s * 0.47, 0.83, 1.876, 0.122, 0.04, 0.122, 1.5708], ['bz', AMBER, s * 0.47, 0.655, 1.885, 0.13, 0.04, 0.03], ['bz', DK, s * 0.62, 1.02, 1.36, 0.04, 0.035, 0.1], ['box', DK, s * 0.36, 1.082, 0.9, 0.16, 0.012, 0.3],
          ['bone', DK, s * 0.7, 1.08, 0.6, s * 0.93, 1.17, 0.58, 0.012], ['bz', DK, s * 0.97, 1.2, 0.56, 0.17, 0.13, 0.035], ['bone', DK, s * 0.8, 0.48, 0.78, s * 0.98, 0.42, 0.6, 0.02], ['bone', DK, s * 0.98, 0.42, 0.6, s * 0.98, 0.42, -0.6, 0.028], ['bone', DK, s * 0.98, 0.42, -0.6, s * 0.8, 0.48, -0.78, 0.02],
          ['bone', DK, s * 0.72, 1.74, -0.62, s * 0.74, 1.04, -1.62, 0.026], ['box', DK, s * 0.806, 0.7, 0.4, 0.006, 0.34, 0.012], ['box', DK, s * 0.806, 0.7, -0.46, 0.006, 0.34, 0.012], ['bz', DK, s * 0.815, 0.8, -0.34, 0.02, 0.03, 0.12],
          ['bone', DK, s * 0.4, 0.56, 2.04, s * 0.4, 0.98, 2.0, 0.024], ['cyl', STEEL, s * 0.55, 0.45, 2.06, 0.03, 0.08, 0.03, 1.5708], ['bone', DK2, s * 0.6, 0.62, -1.25, s * 0.66, 0.36, -1.25, 0.05], ['bone', DK2, s * 0.6, 0.62, 1.25, s * 0.66, 0.36, 1.25, 0.05]);
      }
      d.push(['bone', DK, -0.4, 0.98, 2.0, 0.4, 0.98, 2.0, 0.024], ['bone', DK, -0.6, 0.4, 1.25, 0.6, 0.4, 1.25, 0.05], ['bone', DK, -0.6, 0.4, -1.25, 0.6, 0.4, -1.25, 0.05], ['bone', DK2, -0.5, 0.42, -0.6, -0.55, 0.42, -1.95, 0.035],
        ['bone', DK, -0.7, 1.03, -1.66, -0.68, 2.35, -1.8, 0.007], ['bone', DK, 0.28, 1.08, 0.535, 0.44, 1.32, 0.46, 0.008], ['bone', DK, -0.42, 1.08, 0.535, -0.24, 1.32, 0.46, 0.008]);
      B.add(d, { gl: 0.3 });
      B.add([['bz', DK2, 0, 1.03, 0.5, 1.34, 0.15, 0.2, 0.2], ['bz', DK, -0.36, 1.03, 0.395, 0.42, 0.09, 0.02, 0.2],
        ['bone', DK, 0, 0.6, 0.12, 0, 0.92, 0.04, 0.014], ['sph', DK, 0, 0.94, 0.035, 0.032, 0.032, 0.032]], { gl: 0.2 });
      B.add([['bone', DK2, 0.38, 1.1, 0.4, 0.38, 0.86, 0.6, 0.028]], BLK);
      dials(B, KIND.fourby); wheelRing(B, KIND.fourby.axis, 0.18);
      B.add([['cyl', 0x1a1a1c, 0, 0.98, -1.9, 0.36, 0.2, 0.36, 1.5708], ['cyl', STEEL, 0, 0.98, -2.0, 0.19, 0.02, 0.19, 1.5708], ['cyl', DK, 0, 0.98, -2.01, 0.06, 0.03, 0.06, 1.5708]], { gl: 0.2 });         // 예비 바퀴
      B.add([['bz', CAN, 0.88, 0.88, -1.0, 0.13, 0.36, 0.28], ['bz', CAN, 0.88, 1.075, -0.95, 0.05, 0.05, 0.14], ['box', DK, 0.95, 0.86, -1.0, 0.012, 0.04, 0.3], ['bone', WOOD, -0.84, 0.94, -1.55, -0.84, 0.94, -0.75, 0.017], ['bz', STEEL, -0.84, 0.94, -0.62, 0.02, 0.17, 0.24],
        ['bz', WHITE, -0.3, 0.7, -1.79, 0.32, 0.12, 0.012]], { gl: 0.3 });
    },

    truck(B, far) {
      const wf = [1.5, 0.55, 0.42], wr = [-1.6, 0.55, 0.42], cab = (p) => { const k = G.clamp((p[1] - 1.12) / 0.85, 0, 1); p[0] *= 1 - 0.1 * k; return p; };
      B.slab([[0.9, 1.2], [1.4, 1.17], [2.1, 1.08], [2.28, 1.0], [2.33, 0.86], [2.33, 0.55], [0.9, 0.55]], -0.72, 0.72, W1, Object.assign({ b: 0.06, warp: (p) => { p[0] *= 1 - 0.08 * G.clamp((p[2] - 1.4) / 0.9, 0, 1); return p; } }, PT));      // 보닛
      B.pair(side([[2.27, 0.98], [2.12, 1.06], [1.5, 1.1], [0.9, 1.13]], 0.55, [wf], far ? 5 : 10), 0.6, 0.97, W1, Object.assign({ b: 0.05 }, PT));                    // 앞 흙받기
      B.pair([[0.92, 1.14], [-0.4, 1.12], [-0.42, 0.52], [0.92, 0.52]], 0.78, 0.9, W1, Object.assign({ b: 0.03 }, PT));                                            // 문
      B.slab([[0.5, 1.98], [-0.32, 1.98], [-0.44, 1.93], [-0.44, 1.87], [0.64, 1.87]], -0.84, 0.84, W1, Object.assign({ b: 0.05 }, PT));                               // 지붕
      const pil = (z0, y0, z1, y1, w) => [[z0 + w, y0], [z1 + w * 0.7, y1], [z1 - w * 0.7, y1], [z0 - w, y0]];
      B.pair(pil(0.92, 1.1, 0.58, 1.92, 0.035), 0.82, 0.885, W1, Object.assign({ b: 0.01, warp: cab }, PT)); B.pair(pil(-0.38, 1.1, -0.4, 1.92, 0.06), 0.8, 0.885, W1, Object.assign({ b: 0.01, warp: cab }, PT));
      B.slab([[-0.36, 1.3], [-0.44, 1.3], [-0.44, 0.52], [-0.36, 0.52]], -0.84, 0.84, W1, PT);                                                              // 뒷벽 아래
      /* 짐칸: 옆판, 뒷문, 바닥 널, 갈빗대 */
      B.pair(side([[-0.48, 1.12], [-2.3, 1.12]], 0.55, [wr], far ? 5 : 10), 0.82, 0.9, W1, Object.assign({ b: 0.02 }, PT)); B.pair(arc(-1.6, 0.42, 0.53, 0.6, 12, 168, far ? 5 : 11), 0.88, 0.98, W1, PT);
      B.slab([[-2.26, 1.12], [-2.33, 1.12], [-2.33, 0.6], [-2.26, 0.6]], -0.82, 0.82, W1, PT);
      B.add([['box', WOOD, 0, 0.66, -1.38, 1.62, 0.05, 1.76], ['box', DK, 0, 0.52, 0, 1.2, 0.14, 4.4], ['bz', DK2, 0, 0.56, 2.38, 1.78, 0.2, 0.14], ['bz', DK2, 0, 0.52, -2.4, 1.7, 0.14, 0.12]], BLK);
      B.add([['bz', SEAT, 0, 0.86, 0.02, 1.5, 0.18, 0.55], ['bz', SEAT, 0, 1.2, -0.28, 1.5, 0.6, 0.13, -0.12]], { gl: 0.08 });
      B.add([['bz', LAMP, 0.63, 0.86, 2.315, 0.24, 0.15, 0.04], ['bz', LAMP, -0.63, 0.86, 2.315, 0.24, 0.15, 0.04]], { lamp: 1, gl: 0.9 });
      B.add([['bz', TAIL, 0.86, 0.88, -2.335, 0.07, 0.24, 0.03], ['bz', TAIL, -0.86, 0.88, -2.335, 0.07, 0.24, 0.03]], { lamp: 2, gl: 0.8 });
      if (far) { farWheels(B, KIND.truck); return; }
      B.glass([[0.94, 1.16], [0.6, 1.89], [0.59, 1.89], [0.93, 1.16]], 0.76); B.glass([[-0.41, 1.32], [-0.41, 1.88], [-0.42, 1.88], [-0.42, 1.32]], 0.74);
      const d = [['bz', DK, 0, 0.84, 2.325, 0.98, 0.3, 0.04]];
      for (let i = 0; i < 4; i++) d.push(['bz', STEEL, 0, 0.745 + i * 0.065, 2.345, 0.94, 0.022, 0.03]);
      for (let i = 0; i < 6; i++) d.push(['box', DK2, 0, 0.688, -0.62 - i * 0.29, 1.6, 0.008, 0.012]);
      for (const s of [1, -1]) {
        for (let i = 0; i < 4; i++) d.push(['bz', DK2, s * 0.808, 0.88, -0.7 - i * 0.42, 0.03, 0.42, 0.06]);
        d.push(['bz', AMBER, s * 0.8, 0.86, 2.24, 0.1, 0.12, 0.04], ['box', DK, s * 0.903, 0.82, 0.885, 0.008, 0.5, 0.012], ['box', DK, s * 0.903, 0.82, -0.36, 0.008, 0.5, 0.012], ['bz', DK, s * 0.915, 0.99, -0.2, 0.025, 0.035, 0.15], ['box', DK, s * 0.903, 0.7, 0.26, 0.006, 0.014, 1.2],
          ['bone', DK, s * 0.86, 1.18, 0.86, s * 1.06, 1.24, 0.84, 0.013], ['bz', DK, s * 1.08, 1.3, 0.83, 0.17, 0.24, 0.05], ['bone', DK, s * 0.92, 0.45, 0.82, s * 0.92, 0.45, -0.66, 0.035], ['bone', DK2, s * 0.6, 0.66, -1.6, s * 0.62, 0.42, -1.6, 0.06],
          ['bone', DK2, s * 0.86, 1.16, -0.52, s * 0.86, 1.16, -2.3, 0.02], ['cyl', STEEL, s * 0.5, 0.5, 2.46, 0.035, 0.08, 0.035, 1.5708]);
      }
      d.push(['bone', DK, -0.62, 0.42, 1.5, 0.62, 0.42, 1.5, 0.055], ['bone', DK, -0.62, 0.42, -1.6, 0.62, 0.42, -1.6, 0.055], ['sph', DK, 0, 0.42, -1.6, 0.14, 0.13, 0.13], ['bone', DK2, -0.6, 0.44, 0.4, -0.62, 0.42, -2.42, 0.04],
        /* 뒷벽 위 짐 받침대와 조명 넷 */
        ['bone', DK, 0.8, 1.12, -0.56, 0.74, 1.98, -0.56, 0.028], ['bone', DK, -0.8, 1.12, -0.56, -0.74, 1.98, -0.56, 0.028], ['bone', DK, -0.74, 2.0, -0.56, 0.74, 2.0, -0.56, 0.028], ['bone', DK, 0.3, 1.14, -0.56, 0.3, 1.98, -0.56, 0.016], ['bone', DK, -0.3, 1.14, -0.56, -0.3, 1.98, -0.56, 0.016]);
      for (const x of [-0.48, -0.16, 0.16, 0.48]) d.push(['cyl', DK, x, 2.09, -0.55, 0.085, 0.07, 0.085, 1.5708], ['cyl', LAMP, x, 2.09, -0.505, 0.07, 0.03, 0.07, 1.5708]);
      B.add(d, { gl: 0.35 });
      B.add([['bz', DK2, 0, 1.13, 0.74, 1.5, 0.2, 0.26, 0.12], ['bz', DK, -0.36, 1.12, 0.612, 0.44, 0.1, 0.02], ['bz', DK, 0, 1.13, 0.6, 0.2, 0.08, 0.02], ['bone', DK, 0.06, 0.62, 0.5, 0.06, 1.0, 0.4, 0.014], ['sph', DK, 0.06, 1.02, 0.395, 0.034, 0.034, 0.034],
        ['bone', DK2, 0.42, 1.24, 0.63, 0.42, 1.0, 0.85, 0.03]], { gl: 0.2 });
      dials(B, KIND.truck); wheelRing(B, KIND.truck.axis, 0.2);
      /* 짐: 묶은 통나무 상자와 연료통, 접은 천막 */
      B.add([['bz', CAN, 0.62, 0.86, -2.05, 0.15, 0.36, 0.28], ['bz', CAN, 0.62, 1.06, -2.02, 0.05, 0.05, 0.14], ['cyl', 0x8a7f63, -0.05, 0.8, -2.1, 0.12, 1.0, 0.12, 0, 0, 1.5708], ['box', DK, 0.25, 0.8, -2.1, 0.03, 0.25, 0.25], ['box', DK, -0.35, 0.8, -2.1, 0.03, 0.25, 0.25], ['bz', WHITE, 0, 0.76, -2.335, 0.34, 0.13, 0.012]], { gl: 0.12 });
    },

    buggy(B, far) {
      /* 뾰족한 코의 좁은 통, 겉에 드러난 관 뼈대, 뒤에 얹은 엔진 */
      B.slab([[1.5, 0.52], [1.46, 0.6], [0.95, 0.76], [0.52, 0.86], [0.42, 0.84], [0.42, 0.34], [1.3, 0.34], [1.48, 0.42]], -0.5, 0.5, W1, Object.assign({ b: 0.05, y0: 0.2, warp: (p) => { p[0] *= 1 - 0.42 * G.clamp((p[2] - 0.4) / 1.1, 0, 1); return p; } }, PT));
      B.pair([[0.5, 0.82], [0.3, 0.7], [-0.45, 0.66], [-0.75, 0.86], [-0.85, 0.84], [-0.85, 0.34], [0.5, 0.34]], 0.54, 0.62, W1, Object.assign({ b: 0.025, y0: 0.2 }, PT));
      B.add([['box', DK2, 0, 0.32, -0.2, 1.12, 0.05, 2.3]], BLK);
      B.add([['bz', SEAT, 0.32, 0.48, -0.08, 0.42, 0.13, 0.5, -0.1], ['bz', SEAT, 0.32, 0.8, -0.42, 0.42, 0.62, 0.11, -0.22], ['bz', SEAT, -0.32, 0.48, -0.08, 0.42, 0.13, 0.5, -0.1], ['bz', SEAT, -0.32, 0.8, -0.42, 0.42, 0.62, 0.11, -0.22]], { gl: 0.1 });
      const T = (a, b, r) => ['bone', DK2, a[0], a[1], a[2], b[0], b[1], b[2], r || 0.027], cage = [];
      for (const s of [1, -1]) {
        cage.push(T([s * 0.58, 0.8, 0.56], [s * 0.5, 1.52, 0.16]), T([s * 0.5, 1.52, 0.16], [s * 0.5, 1.56, -0.5]), T([s * 0.5, 1.56, -0.5], [s * 0.6, 0.7, -0.72]), T([s * 0.5, 1.54, -0.5], [s * 0.42, 0.74, -1.46]), T([s * 0.6, 0.84, 0.54], [s * 0.6, 0.86, -0.7], 0.022));
        if (!far) cage.push(T([s * 0.42, 0.74, -1.46], [s * 0.42, 0.38, -1.42]), T([s * 0.42, 0.38, -1.42], [s * 0.55, 0.36, -0.8]), T([s * 0.55, 1.18, -0.61], [s * 0.45, 0.98, -1.2], 0.018));
      }
      cage.push(T([-0.5, 1.52, 0.16], [0.5, 1.52, 0.16]), T([-0.5, 1.56, -0.5], [0.5, 1.56, -0.5]), T([-0.42, 0.74, -1.46], [0.42, 0.74, -1.46]));
      B.add(cage, { gl: 0.55 });
      B.add([['bz', DK, 0, 0.62, -1.08, 0.56, 0.42, 0.5], ['cyl', STEEL, 0, 0.92, -1.02, 0.17, 0.12, 0.17]], { gl: 0.4 });
      B.pair(arc(-1.05, 0.39, 0.47, 0.52, 40, 160, far ? 4 : 9), 0.66, 1.0, W1, PT); B.pair(arc(1.15, 0.39, 0.46, 0.505, 40, 150, far ? 4 : 9), 0.68, 0.98, W1, PT);
      B.add([['cyl', LAMP, 0.3, 0.83, 0.98, 0.09, 0.035, 0.09, 1.5708], ['cyl', LAMP, -0.3, 0.83, 0.98, 0.09, 0.035, 0.09, 1.5708]], { lamp: 1, gl: 0.9 });
      B.add([['bz', TAIL, 0.42, 0.8, -1.49, 0.1, 0.08, 0.03], ['bz', TAIL, -0.42, 0.8, -1.49, 0.1, 0.08, 0.03]], { lamp: 2, gl: 0.8 });
      if (far) { farWheels(B, KIND.buggy); return; }
      const d = [];
      for (const s of [1, -1]) {
        d.push(['cyl', DK, s * 0.3, 0.83, 0.94, 0.11, 0.08, 0.11, 1.5708], ['bone', DK, s * 0.3, 0.72, 0.94, s * 0.3, 0.8, 0.94, 0.018]);
        /* 팔 모양 현가장치와 완충기 */
        for (const z of [1.15, -1.05]) d.push(['bone', DK2, s * 0.36, 0.42, z + 0.2, s * 0.72, 0.38, z, 0.022], ['bone', DK2, s * 0.36, 0.42, z - 0.2, s * 0.72, 0.38, z, 0.022], ['bone', AMBER, s * 0.4, 0.8, z * 0.94, s * 0.68, 0.42, z, 0.04], ['bone', STEEL, s * 0.38, 0.86, z * 0.94, s * 0.7, 0.4, z, 0.018]);
        d.push(['bone', STEEL, s * 0.2, 0.6, -1.32, s * 0.3, 0.72, -1.62, 0.04, 0.055], ['bone', DK, s * 0.6, 0.98, 0.42, s * 0.76, 1.04, 0.4, 0.01], ['bz', DK, s * 0.8, 1.06, 0.39, 0.13, 0.1, 0.03]);
      }
      for (let i = 0; i < 6; i++) d.push(['bz', DK2, 0, 0.5 + i * 0.05, -1.08, 0.6, 0.018, 0.54]);
      d.push(['cyl', DK, 0, 0.98, -1.02, 0.12, 0.05, 0.12], ['bone', DK2, -0.34, 0.42, 1.52, 0.34, 0.42, 1.52, 0.03], ['bone', DK2, -0.3, 0.62, 1.5, 0.3, 0.62, 1.5, 0.022], ['bone', DK2, 0.3, 0.42, 1.52, 0.3, 0.62, 1.5, 0.022], ['bone', DK2, -0.3, 0.42, 1.52, -0.3, 0.62, 1.5, 0.022], ['bone', DK, 0.46, 1.54, -0.5, 0.42, 2.5, -0.66, 0.006]);
      B.add(d, { gl: 0.45 });
      B.slab([[-0.66, 1.72], [-0.3, 1.86], [-0.3, 1.84], [-0.66, 1.7]].map((p) => [p[0] - 0.12, p[1] - 0.14]), -0.5, 0.5, W1, Object.assign({ b: 0.004 }, PT));                                           // 지붕 그늘판
      B.add([['bz', AMBER, 0.42, 2.4, -0.7, 0.012, 0.13, 0.2], ['bz', DK2, 0, 0.84, 0.46, 1.02, 0.12, 0.1, 0.25], ['bone', DK2, 0.32, 0.92, 0.38, 0.32, 0.7, 0.62, 0.024], ['bone', DK, 0, 0.4, 0.16, 0, 0.68, 0.08, 0.013], ['sph', DK, 0, 0.69, 0.078, 0.03, 0.03, 0.03]], { gl: 0.2 });
      dials(B, KIND.buggy); wheelRing(B, KIND.buggy.axis, 0.155);
    },

    bike(B, far) {
      const ST = (o) => Object.assign({ st: 1 }, o);
      /* 연료통과 옆 덮개, 안장, 꼬리 */
      B.slab([[0.36, 0.86], [0.3, 0.97], [0.12, 1.0], [-0.08, 0.92], [-0.12, 0.8], [0.3, 0.76]], -0.16, 0.16, W1, Object.assign({ b: 0.045, warp: (p) => { p[0] *= 0.72 + 0.28 * G.clamp((p[2] + 0.12) / 0.24, 0, 1); return p; } }, PT));
      B.pair([[0.02, 0.8], [-0.34, 0.76], [-0.36, 0.6], [-0.1, 0.56]], 0.1, 0.15, W1, Object.assign({ b: 0.02 }, PT));
      B.slab([[-0.08, 0.88], [-0.3, 0.84], [-0.62, 0.88], [-0.76, 0.93], [-0.76, 0.86], [-0.6, 0.79], [-0.1, 0.78]], -0.14, 0.14, SEAT, { b: 0.04, gl: 0.12 });
      B.slab([[-0.6, 0.8], [-0.8, 0.88], [-0.98, 0.86], [-0.98, 0.84], [-0.78, 0.84], [-0.6, 0.74]], -0.1, 0.1, W1, Object.assign({ b: 0.01 }, PT));
      B.add([['bz', DK2, 0, 0.44, 0.02, 0.26, 0.24, 0.34], ['cyl', STEEL, 0, 0.66, 0.08, 0.11, 0.22, 0.11, 0.35], ['bone', DK, 0, 0.88, 0.44, 0, 0.34, 0.26, 0.03], ['bone', DK, 0, 0.34, 0.26, 0, 0.32, -0.24, 0.03], ['bone', DK, 0, 0.8, 0.4, 0, 0.72, -0.5, 0.026],
        ['bone', DK2, 0.09, 0.36, -0.22, 0.09, 0.34, -0.7, 0.026], ['bone', DK2, -0.09, 0.36, -0.22, -0.09, 0.34, -0.7, 0.026], ['bone', CHR, -0.13, 0.44, 0.16, -0.17, 0.34, 0.02, 0.028], ['bone', CHR, -0.17, 0.34, 0.02, -0.19, 0.5, -0.86, 0.036, 0.05]], { gl: 0.5 });
      /* 앞: 포크, 흙받기, 손잡이, 전조등(핸들과 함께 돈다) */
      B.add([['bone', CHR, 0.09, 0.9, 0.5, 0.09, 0.34, 0.76, 0.026], ['bone', CHR, -0.09, 0.9, 0.5, -0.09, 0.34, 0.76, 0.026], ['bone', DK, 0, 1.04, 0.44, 0.34, 1.12, 0.34, 0.014], ['bone', DK, 0, 1.04, 0.44, -0.34, 1.12, 0.34, 0.014], ['bz', DK, 0, 0.94, 0.5, 0.24, 0.05, 0.1]], ST({ gl: 0.7 }));
      B.slab(arc(0.76, 0.34, 0.37, 0.395, 30, 150, far ? 4 : 9), -0.075, 0.075, W1, ST({ paint: 1, gl: 0.7, b: 0.008 }));
      B.add([['sph', LAMP, 0, 0.93, 0.645, 0.088, 0.088, 0.05]], ST({ lamp: 1, gl: 0.9 }));
      B.add([['bz', TAIL, 0, 0.86, -0.985, 0.13, 0.06, 0.03]], { lamp: 2, gl: 0.8 });
      if (far) { farWheels(B, KIND.bike); return; }
      B.add([['sph', DK, 0, 0.93, 0.59, 0.1, 0.1, 0.085], ['bone', 0x1a1a1c, 0.24, 1.1, 0.37, 0.36, 1.125, 0.335, 0.022], ['bone', 0x1a1a1c, -0.24, 1.1, 0.37, -0.36, 1.125, 0.335, 0.022], ['bone', STEEL, 0.2, 1.1, 0.42, 0.35, 1.11, 0.4, 0.007], ['bone', STEEL, -0.2, 1.1, 0.42, -0.35, 1.11, 0.4, 0.007],
        ['cyl', DK, 0, 1.06, 0.5, 0.05, 0.04, 0.05, 0.9], ['cyl', WHITE, 0, 1.079, 0.486, 0.04, 0.006, 0.04, 0.9], ['bone', DK, 0.2, 1.08, 0.4, 0.28, 1.27, 0.42, 0.007], ['bone', DK, -0.2, 1.08, 0.4, -0.28, 1.27, 0.42, 0.007], ['bz', DK, 0.3, 1.29, 0.42, 0.12, 0.075, 0.02], ['bz', DK, -0.3, 1.29, 0.42, 0.12, 0.075, 0.02],
        ['cyl', AMBER, 0.17, 0.96, 0.52, 0.03, 0.03, 0.03, 1.5708], ['cyl', AMBER, -0.17, 0.96, 0.52, 0.03, 0.03, 0.03, 1.5708]], ST({ gl: 0.5 }));
      const d = [];
      for (let i = 0; i < 6; i++) d.push(['bz', DK2, 0, 0.59 + i * 0.032, 0.065 + i * 0.012, 0.25, 0.012, 0.25, 0.35]);                          // 냉각 핀
      for (const s of [1, -1]) d.push(['bone', AMBER, s * 0.12, 0.42, -0.62, s * 0.12, 0.74, -0.46, 0.028], ['bone', CHR, s * 0.12, 0.36, -0.66, s * 0.12, 0.8, -0.42, 0.014], ['bone', DK, s * 0.1, 0.32, -0.04, s * 0.27, 0.32, -0.04, 0.016], ['bone', DK, s * 0.09, 0.42, -0.34, s * 0.24, 0.42, -0.36, 0.013],
        ['cyl', STEEL, s * 0.14, 0.44, 0.06, 0.09, 0.03, 0.09, 0, 0, 1.5708], ['bone', DK, s * 0.1, 0.8, -0.56, s * 0.12, 0.9, -0.92, 0.01]);
      d.push(['cyl', DK, 0.07, 0.34, -0.7, 0.1, 0.012, 0.1, 0, 0, 1.5708], ['bone', DK2, 0.075, 0.44, -0.7, 0.075, 0.47, -0.12, 0.008], ['bone', DK2, 0.075, 0.24, -0.7, 0.075, 0.38, -0.12, 0.008], ['bone', DK, 0.12, 0.34, -0.2, 0.26, 0.05, -0.28, 0.012], ['bz', WHITE, 0, 0.74, -0.96, 0.17, 0.11, 0.01, 0.4]);
      B.add(d, { gl: 0.5 });
      B.add([['bz', 0x8a7f63, 0, 0.98, -0.84, 0.3, 0.13, 0.17], ['box', DK, 0.09, 0.98, -0.84, 0.025, 0.137, 0.177], ['box', DK, -0.09, 0.98, -0.84, 0.025, 0.137, 0.177]], { gl: 0.1 });                            // 묶은 짐
    }
  };
  /* 계기: 운전대 너머에 솟은 작은 덮개와 둥근 판 둘(왼쪽 속력, 오른쪽 연료), 눈금. 바늘은 vehicle4.js가 돌린다 */
  function dials(B, K) {
    const D = K.dial, T = 1.5708 + D.t, u = [0, Math.cos(D.t), Math.sin(D.t)], n = [0, Math.sin(D.t), -Math.cos(D.t)], d = [], w = [], at = (x, y, o) => [D.x + x, D.y + u[1] * y + n[1] * o, D.z + u[2] * y + n[2] * o];
    d.push(['bz', DK].concat(at(0, 0, -0.045), [D.r * 4.9, D.r * 2.5, 0.09, D.t]));
    for (const s of [1, -1]) {
      const cx = s * D.r * 1.12;
      d.push(['cyl', STEEL].concat(at(cx, 0, 0.001), [D.r * 1.06, 0.008, D.r * 1.06, T])); w.push(['cyl', 0x15171a].concat(at(cx, 0, 0.003), [D.r * 0.96, 0.008, D.r * 0.96, T]));
      const N = s > 0 ? 9 : 5;
      for (let i = 0; i < N; i++) { const a = (-0.75 + (1.5 * i) / (N - 1)) * Math.PI, q = i % 2 ? 0.8 : 0.76, X = -Math.sin(a), Y = Math.cos(a); w.push(['bone', i === 0 && s < 0 ? AMBER : WHITE].concat(at(cx + X * D.r * q, Y * D.r * q, 0.0085), at(cx + X * D.r * 0.92, Y * D.r * 0.92, 0.0085), [i % 2 ? 0.0012 : 0.002])); }
    }
    B.add(d, { gl: 0.3 }); B.add(w, { gl: 0.05 });
  }
  /* 운전대: 축 둘레의 고리, 살 셋, 가운데 */
  function wheelRing(B, ax, R) {
    const list = [], a = new THREE.Vector3(ax[1][0], ax[1][1], ax[1][2]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), a), v = new THREE.Vector3(), w = new THREE.Vector3(), N = 16;
    const at = (t, r, o) => o.set(Math.cos(t) * r, 0, Math.sin(t) * r).applyQuaternion(q).add(v.set(ax[0][0], ax[0][1], ax[0][2]));
    const pt = (t, r) => at(t, r, w).toArray();
    for (let i = 0; i < N; i++) list.push(['bone', DK].concat(pt((i / N) * P2, R), pt(((i + 1.08) / N) * P2, R), [0.014]));
    for (const t of [0, 2.1, 4.2]) list.push(['bone', DK2].concat(pt(t + 1.5708, 0.02), pt(t + 1.5708, R), [0.011]));
    list.push(['sph', DK2, ax[0][0], ax[0][1], ax[0][2], 0.045, 0.03, 0.045]);
    B.add(list, { st: 1, gl: 0.3 });
  }

  /* 바퀴 하나(반지름 1, 너비 1): 둥근 어깨의 타이어, 무늬 토막 두 줄, 움푹한 휠과 살 다섯. 종류마다 크기만 바꿔 쓴다 */
  function wheelGeo() {
    const B = new Builder(), lathe = (pts, seg, color, o) => {
      const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[1], p[0])), seg).toNonIndexed(), a = g.attributes, c = G.hexRGB(color);
      for (let i = 0; i < a.position.count; i++) { B.pos.push(-a.position.getY(i), a.position.getX(i), a.position.getZ(i)); B.nor.push(-a.normal.getY(i), a.normal.getX(i), a.normal.getZ(i)); B.col.push(c[0], c[1], c[2]); }
      B.tag(a.position.count, o); g.dispose();
    };
    lathe([[-0.5, 0.56], [-0.5, 0.84], [-0.44, 0.94], [-0.3, 0.985], [0.3, 0.985], [0.44, 0.94], [0.5, 0.84], [0.5, 0.56]], 22, 0x1c1c1e, { gl: 0.06 });
    for (const s of [1, -1]) lathe(s > 0 ? [[0.5, 0.58], [0.47, 0.55], [0.36, 0.5], [0.3, 0.2], [0.36, 0.0]] : [[-0.36, 0.0], [-0.3, 0.2], [-0.36, 0.5], [-0.47, 0.55], [-0.5, 0.58]], 16, 0x6f787c, { gl: 0.6 });
    const l = [], hub = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * P2, b = a + P2 / 32; l.push(['box', 0x121214, 0.26, Math.cos(a) * 0.985, Math.sin(a) * 0.985, 0.36, 0.05, 0.2, a], ['box', 0x121214, -0.26, Math.cos(b) * 0.985, Math.sin(b) * 0.985, 0.36, 0.05, 0.2, b]); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * P2, c = Math.cos(a), s = Math.sin(a); for (const k of [1, -1]) hub.push(['bz', CHR, k * 0.38, c * 0.34, s * 0.34, 0.09, 0.4, 0.13, a], ['box', DK, k * 0.43, Math.cos(a + 0.63) * 0.14, Math.sin(a + 0.63) * 0.14, 0.05, 0.05, 0.05, a]); }
    hub.push(['cyl', DK2, 0, 0, 0, 0.09, 0.94, 0.09, 0, 0, 1.5708]);
    B.add(l, { gl: 0.04 }).add(hub, { gl: 0.65 });
    return B.geo();
  }

  /* ---- 재질 ---- 꼭짓점 색 + 칠 색(차마다), 하늘이 비치는 윤기, 전조등·후미등, 그을림. 핸들과 앞바퀴 포크는 셰이더가 돌린다 */
  function material(K, clear) {
    const m = new THREE.MeshLambertMaterial(clear ? { vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false } : { vertexColors: true }), sP = new THREE.Vector3().fromArray(K ? K.axis[0] : [0, 0, 0]), sA = new THREE.Vector3().fromArray(K ? K.axis[1] : [0, 1, 0]).normalize(), fog = { value: G.scene.fog.color };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.sP = { value: sP }; sh.uniforms.sA = { value: sA }; sh.uniforms.skyC = fog;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 vk; attribute vec4 iv; uniform vec3 sP; uniform vec3 sA; varying vec4 vK; varying vec4 vI; varying vec3 vP;\nvec3 rotA(vec3 p, vec3 a, float t) { float c = cos(t), s = sin(t); return p * c + cross(a, p) * s + a * dot(a, p) * (1.0 - c); }')
        .replace('#include <beginnormal_vertex>', 'vK = vk; vI = iv; vP = position;\nvec3 objectNormal = vk.x > 0.5 ? rotA(normal, sA, iv.x) : normal;')
        .replace('#include <begin_vertex>', 'vec3 transformed = vk.x > 0.5 ? sP + rotA(position - sP, sA, iv.x) : position;')
        .replace('#include <color_vertex>', 'vColor = color;\n#ifdef USE_INSTANCING_COLOR\nif (vk.y > 0.5) vColor *= instanceColor;\n#endif');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 skyC; varying vec4 vK; varying vec4 vI; varying vec3 vP; float gDirt = 0.0;' + (K ? '\nfloat vh1(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\nfloat vns(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(vh1(i), vh1(i + vec3(1, 0, 0)), f.x), mix(vh1(i + vec3(0, 1, 0)), vh1(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(vh1(i + vec3(0, 0, 1)), vh1(i + vec3(1, 0, 1)), f.x), mix(vh1(i + vec3(0, 1, 1)), vh1(i + vec3(1, 1, 1)), f.x), f.y), f.z); }' : ''))
        .replace('#include <color_fragment>', ['#include <color_fragment>', 'if (vK.z > 2.5) { if (dot(vViewPosition, vViewPosition) < 7.0 || vI.y > 0.5) discard; }',     // 유리: 운전석에서 볼 때와 불탄 차에는 없다
          /* 흙때: 아래로 갈수록, 바퀴 뒤쪽으로 갈수록 두껍고 얼룩진다. 차체가 상하면(vI.y가 음수) 칠이 벗겨져 어두운 쇠가 드러난다 */
          !K ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.060, 0.045, 0.030), 0.35);' : clear ? '' : ['{ float n1 = vns(vP * 3.1 + 7.0), n2 = vns(vP * vec3(13.0, 9.0, 13.0)), n3 = vns(vP * vec3(34.0, 23.0, 21.0));',
            '  gDirt = smoothstep(0.16, 0.86, (1.04 - vP.y) * 1.05 + (n1 - 0.5) * 0.75 + (n2 - 0.5) * 0.35) * (0.5 + 0.42 * n2) * (vK.z > 0.5 ? 0.3 : 1.0);',
            '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.105, 0.074, 0.046), gDirt);',
            '  float dm = max(-vI.y, 0.0), sc = smoothstep(1.0 - dm * 0.5, 1.03 - dm * 0.5, n1 * 0.4 + n2 * 0.25 + n3 * 0.35) * vK.y; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.030, 0.027, 0.025), sc * 0.9); gDirt = max(gDirt, sc); }'].join('\n'),
          'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.011, 0.010) + diffuseColor.rgb * 0.06, max(vI.y, 0.0));'].join('\n'))
        .replace('#include <output_fragment>', ['{ vec3 vv = normalize(vViewPosition), rr = reflect(-vv, normal), upV = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;', '  float fr = pow(1.0 - clamp(dot(normal, vv), 0.0, 1.0), 4.0), gg = vK.w * (1.0 - max(vI.y, 0.0)) * (1.0 - 0.85 * gDirt);',
          '  outgoingLight += mix(vec3(0.03, 0.028, 0.025), skyC, smoothstep(-0.05, 0.45, dot(rr, upV))) * gg * (0.05 + 0.34 * fr);', '  if (vK.z > 2.5) diffuseColor.a = 0.16 + 0.5 * fr;', '  #if NUM_DIR_LIGHTS > 0', '  outgoingLight += directionalLights[0].color * pow(max(dot(rr, directionalLights[0].direction), 0.0), 50.0) * gg * gg * 0.2;', '  #endif',
          '  if (vK.z > 0.5 && vK.z < 1.5) outgoingLight += vec3(1.0, 0.86, 0.6) * vI.z * 3.0; else if (vK.z > 1.5 && vK.z < 2.5) outgoingLight += vec3(1.0, 0.1, 0.03) * (vI.z * 0.35 + vI.w * 1.8);', '}', '#include <output_fragment>'].join('\n'));
    };
    m.customProgramCacheKey = () => 'vehicle' + (K ? 1 : 0) + (clear ? 1 : 0);
    return m;
  }

  const DRAW = {}, M = new THREE.Matrix4(), MW = new THREE.Matrix4(), ML = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), CD = new THREE.Vector3(), CP = new THREE.Vector3(), COL = new THREE.Color();
  let wheels = null, shade = null, wN = 0, sN = 0;
  function inst(geo, mat, n, shadow) {
    const m = new THREE.InstancedMesh(geo, mat, n), iv = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    iv.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iv', iv); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) m.setColorAt(i, COL.setHex(0xffffff));
    m.frustumCulled = false; m.castShadow = m.receiveShadow = shadow; m.count = 0; m.iv = iv;
    G.scene.add(m);
    return m;
  }
  function meshes(count) {
    for (const k of KEYS) {
      if (!count[k]) continue;
      const mat = material(KIND[k]), a = new Builder(), b = new Builder();
      MODEL[k](a, false); MODEL[k](b, true);
      DRAW[k] = { hi: inst(a.geo(), mat, count[k], true), lo: inst(b.geo(), mat, count[k], false), nh: 0, nl: 0, gl: a.gl ? inst(a.gl.geo(), material(KIND[k], true), count[k], false) : null };
      if (DRAW[k].gl) DRAW[k].gl.renderOrder = 3;
    }
    /* 차 밑의 그늘: 그림자를 끈 때나 멀리 있을 때도 차가 땅에 붙어 보인다 */
    const c = document.createElement('canvas'), g = c.getContext('2d'), im = g.createImageData(c.width = 64, c.height = 64);
    for (let i = 0; i < 4096; i++) { const x = Math.abs((i % 64) / 31.5 - 1), y = Math.abs(((i / 64) | 0) / 31.5 - 1), q = G.smooth(G.clamp((1 - x) / 0.5, 0, 1)) * G.smooth(G.clamp((1 - y) / 0.35, 0, 1)); im.data[i * 4 + 3] = 255 * q; }
    g.putImageData(im, 0, 0);
    const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2);
    shade = inst(pg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0x000000, transparent: true, opacity: 0.86, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), G.vehicles.length, false);
    shade.renderOrder = 1;
    wheels = inst(wheelGeo(), material(null), G.vehicles.length * 4 + 1, true);
  }
  G.vehicleDraw = DRAW;

  /* 차의 자세 행렬(차체는 용수철 위에서 흔들린다: hv 높이, bp 앞뒤, br 좌우) */
  G.vehMatrix = function (v, out, ground) {
    E.set(-(v.pitch + (ground ? 0 : v.bp)), v.yaw, v.roll + (ground ? 0 : v.br));
    return out.compose(V1.set(v.x, v.y + (ground ? 0 : v.hv), v.z), Q.setFromEuler(E), ONE);
  };
  function put(m, n) { m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = m.iv.needsUpdate = m.instanceColor.needsUpdate = true; }
  /* 한 프레임 그리기 준비: 카메라에서 보이는 차만 앞으로 모아 담는다 */
  G.drawVehicles = function () {
    if (!wheels) return;
    const cam = G.camera, hiD = G.isQuest ? 60 : 95, farD = Math.min(G.scene.fog.far * 1.05, 1200), dark = G.vehDark ? G.vehDark() : G.skyIdx !== 0;
    cam.getWorldPosition(CP); cam.getWorldDirection(CD);
    wN = sN = 0;
    for (const k in DRAW) DRAW[k].nh = DRAW[k].nl = 0;
    for (const v of G.vehicles) {
      const dx = v.x - CP.x, dy = v.y - CP.y, dz = v.z - CP.z, d = Math.hypot(dx, dy, dz), D = DRAW[v.kind], K = v.K;
      v.camD = d;
      if (d > farD || (d > 25 && dx * CD.x + dy * CD.y + dz * CD.z < d * 0.15)) continue;
      const hi = d < hiD, m = hi ? D.hi : D.lo, i = hi ? D.nh++ : D.nl++;
      G.vehMatrix(v, M, false);
      M.toArray(m.instanceMatrix.array, i * 16); COL.setHex(v.tint).toArray(m.instanceColor.array, i * 3);
      const on = v.engine && !v.dead, a = m.iv.array, j = i * 4;
      a[j] = v.steer * K.ratio; a[j + 1] = v.burn > 0 ? v.burn : v.hp - 1; a[j + 2] = on && dark ? 1 : on ? 0.12 : 0; a[j + 3] = on && v.braking ? 1 : 0;
      G.vehMatrix(v, MW, true);
      if (!v.air || v.y - v.gy < 0.6) { ML.compose(V1.set(0, 0.035, (K.wf + K.wr) / 2), Q.identity(), V2.set(K.wide * 2.5, 1, K.half * 2.25)).premultiply(MW).toArray(shade.instanceMatrix.array, sN++ * 16); }
      if (!hi) continue;
      if (D.gl) { M.toArray(D.gl.instanceMatrix.array, i * 16); for (let q = 0; q < 4; q++) D.gl.iv.array[j + q] = a[j + q]; }
      if (!K.wx) { E.set(-v.pitch, v.yaw, v.roll + v.br); MW.compose(V1.set(v.x, v.y, v.z), Q.setFromEuler(E), V2.set(1, 1, 1)); }      // 오토바이는 바퀴도 몸체와 함께 눕는다
      const n = K.wx ? 4 : 2, wa = wheels.iv.array;
      for (let w = 0; w < n; w++) {
        const W = v.wheels[w], flat = v.tires & (1 << w) ? 0.86 : 1;
        E.set(W.spin, W.front ? v.steer : 0, 0);
        ML.compose(V1.set(W.x, K.r * flat + W.off, W.z), Q.setFromEuler(E), V2.set(K.ww * (flat < 1 ? 1.12 : 1), K.r * flat, K.r * flat)).premultiply(MW);
        ML.toArray(wheels.instanceMatrix.array, wN * 16);
        wa[wN * 4] = 0; wa[wN * 4 + 1] = v.burn; wa[wN * 4 + 2] = wa[wN * 4 + 3] = 0; wN++;
      }
    }
    for (const k in DRAW) { put(DRAW[k].hi, DRAW[k].nh); put(DRAW[k].lo, DRAW[k].nl); if (DRAW[k].gl) put(DRAW[k].gl, DRAW[k].nh); }
    put(wheels, wN); put(shade, sN);
  };

  /* ---- 배치 ---- 모든 사람이 같은 자리에 같은 차를 본다: 길(G.PATHS)과 장소만 보고 정해진 난수로 고른다. 수는 섬 크기에 맞춘다(2,400 m에 24대, 960 m에 8대) */
  function spots() {
    const R = G.mulberry(77013), S = G.cfg.SIZE, want = Math.max(6, Math.round(24 * Math.pow(S / 2400, 1.2))), cand = [], paths = G.PATHS || [];
    const ok = (x, z) => {
      const h = G.heightAt(x, z);
      if (h < 0.9 || Math.abs(G.heightAt(x + 2, z) - G.heightAt(x - 2, z)) > 1.3 || Math.abs(G.heightAt(x, z + 2) - G.heightAt(x, z - 2)) > 1.3) return false;
      const q = { x: x, z: z };
      return !G.pushOut(q, h, 2.5);
    };
    const put = (p, q, at, road) => {                          // 길가에 비켜 세운다(길 방향으로)
      const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, s = R() < 0.5 ? 1 : -1, off = 2.6 + R() * 0.8, flip = R() < 0.5 ? Math.PI : 0, x = p[0] + dx * at + (dz / l) * s * off, z = p[1] + dz * at - (dx / l) * s * off;
      if (ok(x, z)) cand.push({ x: x, z: z, yaw: Math.atan2(dx, dz) + flip + (R() - 0.5) * 0.25, road: road, d: 1e9 });
    };
    for (const pts of paths) {
      const n = pts.length;
      if (n < 3) continue;
      put(pts[1], pts[2], R(), false); put(pts[n - 2], pts[n - 3], R(), false);
      for (let i = 3; i < n - 3; i += 2) put(pts[i], pts[i + 1], R(), true);
    }
    for (const c of G.carSpots || []) if (ok(c.x, c.z)) cand.push({ x: c.x, z: c.z, yaw: c.a || 0, road: false, d: 1e9 });       // 장소마다 정해 둔 주차 자리
    for (const p of G.POI) for (let k = 0; k < 5; k++) { const a = R() * P2, r = (p.r || 12) * (0.55 + R() * 0.6), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (ok(x, z)) { cand.push({ x: x, z: z, yaw: R() * P2, road: false, d: 1e9 }); break; } }
    const out = [];
    /* 이미 고른 차에서 가장 먼 자리를 차례로: 섬 전체에 고르게 퍼진다(장소 곁과 길 한가운데를 2 대 1로) */
    while (out.length < want && cand.length) {
      let best = -1, bs = -1;
      const road = out.length % 3 === 2;
      for (let i = 0; i < cand.length; i++) { const c = cand[i], s = Math.min(c.d, S * 0.35) * (0.8 + 0.2 * G.noise2(c.x * 0.31, c.z * 0.31)) * (c.road === road ? 1 : 0.55); if (s > bs) { bs = s; best = i; } }
      const c = cand.splice(best, 1)[0];
      out.push(c);
      for (const o of cand) o.d = Math.min(o.d, Math.hypot(o.x - c.x, o.z - c.z));
    }
    const MIXP = ['fourby', 'truck', 'fourby', 'buggy', 'truck', 'bike'], MIXR = ['bike', 'buggy', 'bike', 'fourby'];
    let a = 0, b = 0;
    for (const c of out) c.kind = c.road ? MIXR[b++ % MIXR.length] : MIXP[a++ % MIXP.length];
    return out;
  }

  function make(i, s) {
    const K = KIND[s.kind], w = [], box = { x0: 0, x1: 0, y0: -999, y1: -999, z0: 0, z1: 0 };       // 세워 둔 차는 몸을 가리고 길을 막는다
    for (const z of [K.wf, K.wr]) for (const sd of K.wx ? [1, -1] : [0]) w.push({ x: sd * K.wx, z: z, front: z > 0, off: 0, spin: i + w.length });
    G.boxes.push(box);
    const v = { isVehicle: true, id: i, kind: s.kind, K: K, name: K.name, tint: TINTS[(i * 5 + 2) % TINTS.length], wheels: w, box: box, home: [s.x, s.z, s.yaw], x: s.x, z: s.z, y: 0, yaw: s.yaw, py: s.yaw, driver: null, remote: false, seats: [], camD: 0, near: true };
    return v;
  }
  /* 새것으로 되돌린다(판을 시작할 때) */
  G.freshVehicle = function (v) {
    const K = v.K, n = v.id;
    v.x = v.home[0]; v.z = v.home[1]; v.yaw = v.py = v.home[2];
    Object.assign(v, { speed: 0, lat: 0, rv: 0, steer: 0, pitch: 0, roll: 0, vy: 0, air: false, hv: 0, hvv: 0, bp: 0, bpv: 0, br: 0, brv: 0, thr: 0, braking: false, hand: false, engine: false, driver: null, remote: false, dead: false, burn: 0, fire: 0, hp: 1,
      fuel: 0.55 + 0.45 * G.noise2(n * 7.7, 3.3), tires: 0, can: !!K.can, ownT: -99, relT: -99, gunAt: -9, crashAt: -9, hurtBy: null, hurtAt: -99, trk: null, slip: 0, ai: null, netAt: -99, net: null, stopT: 0, lateT: 0, fillT: 0, deadT: 0, lastYaw: undefined });
    v.y = G.heightAt(v.x, v.z) + 0.3; v.y = G.vehGround(v, 0);
    v.seats = K.seats.map((s, i) => (i === 0 || i === 3 ? 1 : null));                    // 자리 번호 = K.seats 번호. null 빈자리, 1 봇이 스스로 고르지 않는 자리(운전석·넷째 자리)
    for (const w of v.wheels) w.off = 0;
    G.placeVehicle(v, 1);
  };
  /* 바퀴 밑의 땅: 땅 높이, 그리고 차보다 0.9 m 위까지의 판(부두·다리). 높은 판 밑을 지날 때 그 위로 튀어 오르지 않는다 */
  G.vehFloor = function (x, z, y) {
    let h = G.heightAt(x, z);
    const D = G.decks;
    for (let i = 0; i < D.length; i++) { const d = D[i]; if (d.y > h && d.y <= y + 0.9 && x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) h = d.y; }
    return h;
  };
  /* 네 바퀴 자리의 땅 높이로 차가 놓일 평면을 구한다: v.gp 앞뒤 기울기, v.gr 좌우 기울기. 가운데 높이를 돌려준다. dt가 있으면 바퀴마다 땅을 따라 오르내린다 */
  G.vehGround = function (v, dt) {
    const K = v.K, W = v.wheels, sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), n = W.length, y = v.y;
    let f = 0, r = 0, l = 0, g = 0;
    for (let i = 0; i < n; i++) {
      const w = W[i], h = (w.h = G.vehFloor(v.x + cs * w.x + sn * w.z, v.z - sn * w.x + cs * w.z, y));
      if (w.front) f += h; else r += h;
      if (w.x > 0) l += h; else g += h;
    }
    const q = n / 2, len = K.wf - K.wr;
    f /= q; r /= q; l /= q; g /= q;
    v.gp = Math.atan2(f - r, len); v.gr = K.wx ? Math.atan2(l - g, 2 * K.wx) : 0;
    const mid = (v.gy = r + ((f - r) * -K.wr) / len);
    if (dt) for (let i = 0; i < n; i++) {
      const w = W[i], pl = mid + ((f - r) / len) * w.z + (K.wx ? ((l - g) / (2 * K.wx)) * w.x : 0);
      w.off += (G.clamp(v.air ? -0.12 : w.h - pl, -0.13, 0.13) - w.off) * (1 - Math.exp(-18 * dt));
    }
    return mid;
  };

  /* 차를 놓인 자리에 맞춘다: 남이 모는 차(네트워크)와 옮겨 놓은 차. 내 쪽에서 굴리는 차는 높이와 기울기를 주행 계산(vehicle2.js)이 정한다(sim) */
  G.placeVehicle = function (v, dt, sim) {
    if (!sim) {
      const k = 1 - Math.exp(-14 * dt), g = G.vehGround(v, dt);
      v.y += (Math.max(g, -0.7) - v.y) * (Math.abs(g - v.y) > 4 ? 1 : k); v.pitch += (v.gp - v.pitch) * k; v.roll += (v.gr - v.roll) * k; v.air = false;
      if (v.remote && dt > 0 && dt < 0.2) {                    // 남이 모는 차: 도는 정도로 앞바퀴 각과 기울기를 짐작한다
        const r = G.angDiff(v.lastYaw === undefined ? v.yaw : v.lastYaw, v.yaw) / dt;
        v.rv += (r - v.rv) * Math.min(1, dt * 8);
        const st = Math.abs(v.speed) > 1 ? G.clamp(Math.atan((v.rv * v.K.L) / v.speed), -v.K.steer, v.K.steer) : 0;
        v.steer += (st - v.steer) * Math.min(1, dt * 8); v.engine = true;
        v.br += ((v.K.wx ? v.speed * v.rv * 0.01 * v.K.soft : -Math.atan((v.speed * v.rv) / 9.8) * 0.9) - v.br) * Math.min(1, dt * 6);
      }
      v.lastYaw = v.yaw;
    }
    for (const w of v.wheels) if (w.front || !v.hand) w.spin = (w.spin + (v.speed / v.K.r) * dt) % P2;
    if (v.near && G.vehTracks) G.vehTracks(v, dt);
    const b = v.box, K = v.K, sn = Math.abs(Math.sin(v.yaw)), cs = Math.abs(Math.cos(v.yaw)), hx = sn * (K.half - 0.1) + cs * (K.wide - 0.08), hz = cs * (K.half - 0.1) + sn * (K.wide - 0.08);
    if (v.driver || G.vehUsed(v) || Math.abs(v.speed) > 0.3 || v.air) b.y0 = b.y1 = -999;
    else { b.x0 = v.x - hx; b.x1 = v.x + hx; b.z0 = v.z - hz; b.z1 = v.z + hz; b.y0 = v.y + 0.2; b.y1 = v.y + (K.wx ? K.hull[0][4] : 0.8); }
  };
  /* 누군가 타고 있는가 */
  G.vehUsed = function (v) { if (v.driver || G.player.vehicle === v) return true; for (const s of v.seats) if (s && s !== 1) return true; return false; };

  G.initVehicles = function () {
    const list = spots(), count = {};
    list.forEach((s, i) => { count[s.kind] = (count[s.kind] || 0) + 1; G.vehicles.push(make(i, s)); });
    meshes(count);
    G.resetVehicles();
  };
  G.resetVehicles = function () {
    if (G.vehReset) G.vehReset();
    for (const v of G.vehicles) G.freshVehicle(v);
    G.player.vehicle = null; G.player.vehSeat = 0;
  };
})();
