/* 잿빛 고리 · places16d — 섬을 잇는 것: 발전소에서 송신탑·장터를 거쳐 항구까지 가는 전깃줄, 갈림길 안내판, 거리 돌, 밭과 울타리, 징검다리와 널다리, 부표와 어살.
   글씨는 모두 그림판 한 장(1024×1024)에 모아 메시 하나로, 전깃줄도 메시 하나로 그린다 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, K = G.wild, C = K.C, sh = K.shade;
  const FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';

  /* ── 밭 ── [x, z, 너비, 깊이, 종류, 울타리(n s w e 가운데 두르는 쪽), 허수아비, 산울타리, 돌담]. plow 갈아 놓은 밭, crop 작물이 선 밭, hay 베어 낸 건초밭 */
  const FIELDS = (K.fields = [
    [-298, 497, 24, 18, 'crop', 'se', 1, 'w', ''], [-14, 134, 16, 22, 'plow', 'w', 0, 'n', ''], [10, 117, 24, 14, 'crop', 's', 1, '', 'e'], [826, 34, 20, 20, 'plow', 'w', 0, 'n', 's'], [361, -616, 18, 22, 'crop', 'e', 0, 's', ''],
    [-453, -36, 24, 18, 'plow', 's', 1, 'e', 'w'], [400, 230, 18, 22, 'crop', 'e', 0, 's', 'n'], [182, 608, 24, 18, 'plow', 's', 0, 'w', 'e'], [188, -135, 24, 18, 'crop', 'n', 1, 'e', 'w'], [-404, 196, 34, 26, 'hay', '', 0, 'n', 'e'], [370, -76, 24, 22, 'hay', '', 0, 'w', 's'], [-172, 75, 18, 22, 'plow', 'w', 0, 'e', 'n']
  ]);
  const flat0 = G.flatW;                                     // 밭에는 나무도 풀도 서지 않는다
  G.flatW = function (x, z) { const w = flat0(x, z); if (w >= 0.95) return w; for (let i = 0; i < FIELDS.length; i++) { const f = FIELDS[i]; if (Math.abs(x - f[0]) < f[2] / 2 + 0.6 && Math.abs(z - f[1]) < f[3] / 2 + 0.6) return 0.95; } return w; };
  G.on('groundmask', (g, P, k) => {
    for (const f of FIELDS) {
      const x = P(f[0] - f[2] / 2), z = P(f[1] - f[3] / 2), w = f[2] * k, d = f[3] * k;
      g.filter = 'blur(' + (0.9 * k).toFixed(1) + 'px)';
      if (f[4] === 'hay') { for (let i = 0; i < f[2] / 5; i++) { g.fillStyle = i % 2 ? 'rgb(64,0,0)' : 'rgb(18,0,0)'; g.fillRect(x + i * 5 * k, z, 5 * k, d); } } else { g.fillStyle = f[4] === 'plow' ? 'rgb(30,0,92)' : 'rgb(10,0,72)'; g.fillRect(x, z, w, d); }
      g.filter = 'none';
    }
  });
  function fields() {
    for (const f of FIELDS) {
      const x0 = f[0] - f[2] / 2 - 0.8, x1 = f[0] + f[2] / 2 + 0.8, z0 = f[1] - f[3] / 2 - 0.8, z1 = f[1] + f[3] / 2 + 0.8, r = G.mulberry((f[0] * 131 + f[1] * 17) | 0), e = f[5];
      if (e.indexOf('n') >= 0) K.fence(x0, z0, x1 - 3, z0); if (e.indexOf('s') >= 0) K.fence(x0 + 3, z1, x1, z1); if (e.indexOf('w') >= 0) K.fence(x0, z0 + 3, x0, z1); if (e.indexOf('e') >= 0) K.fence(x1, z0, x1, z1 - 3);
      const clear = (x, z) => G.pathD(x, z) > 2.4 && G.riverD(x, z) > 5 && G.heightAt(x, z) > 1.3 && !G.nearBoxes(x - 1.2, x + 1.2, z - 1.2, z + 1.2).length;
      for (const c of f[7] || '') { const ns = c === 'n' || c === 's', q = c === 'n' ? z0 - 0.7 : c === 's' ? z1 + 0.7 : c === 'w' ? x0 - 0.7 : x1 + 0.7, a0 = ns ? x0 : z0, a1 = ns ? x1 : z1, gap = a0 + (a1 - a0) * (0.35 + r() * 0.3); for (let a = a0 + 1; a < a1; a += 2.4) if (Math.abs(a - gap) > 1.9 && clear(ns ? a : q, ns ? q : a)) G.plant('hedge', ns ? a : q, ns ? q : a, 1); }
      for (const c of f[8] || '') { const ns = c === 'n' || c === 's', q = c === 'n' ? z0 - 1 : c === 's' ? z1 + 1 : c === 'w' ? x0 - 1 : x1 + 1, a0 = ns ? x0 : z0, L = ns ? x1 - x0 : z1 - z0, F = K.frame({ x: ns ? a0 : q, z: ns ? q : a0, q: 0 }); for (const w of [[0.5, L * 0.55 - 1.4], [L * 0.55 + 1.2, L * 0.45 - 1.6]]) { let ok = true; for (let t = w[0]; t <= w[0] + w[1]; t += 1.5) if (!clear(ns ? a0 + t : q, ns ? q : a0 + t)) ok = false; if (ok) F.wall(ns ? w[0] : 0, ns ? 0 : w[0], w[1], ns, 1.05); } }
      if (f[4] === 'crop') for (let b = z0 + 2.2; b < z1 - 1.6; b += 2.4) for (let a = x0 + 2; a < x1 - 1.6; a += 2.1) if (r() < 0.62) G.plant('crop', a + (r() - 0.5) * 0.3, b, 0.85 + r() * 0.3);
      if (f[6]) {                                            // 허수아비
        const x = f[0] + 3, z = f[1] + 1, y = G.heightAt(x, z), p = G.tex(T.wood); G.box(x, y + 0.95, z, 0.09, 2.1, 0.09, C.dark, false); G.box(x, y + 1.42, z, 1.5, 0.07, 0.07, C.dark, false);
        G.tex(T.plaster); const c = [0x4b6d86, 0x9a7a3a, 0x6a5a6e][(r() * 3) | 0]; G.quad([x - 0.72, y + 1.52, z + 0.06], [x - 0.34, y + 0.72, z + 0.08], [x + 0.34, y + 0.72, z + 0.08], [x + 0.72, y + 1.52, z + 0.06], c, true); G.quad([x - 0.72, y + 1.52, z - 0.06], [x - 0.34, y + 0.72, z - 0.08], [x + 0.34, y + 0.72, z - 0.08], [x + 0.72, y + 1.52, z - 0.06], sh(c, 0.85), true);
        G.box(x, y + 1.72, z, 0.26, 0.28, 0.26, 0xb7a271, false); G.cyl(x, y + 1.84, z, 0.4, 0.06, 0.26, 7, 0x8a7440); G.tex(p);
      }
    }
  }

  /* ── 전깃줄 ── 꺾이는 점을 잇는 줄을 따라 90 m쯤마다 철탑을 세운다. 길·물·장소·마당을 피해 앞뒤로 조금씩 옮긴다 */
  const LINES = [[[-524, -588], [-330, -566], [-150, -568], [60, -572], [222, -550]], [[252, -484], [214, -400], [62, -304], [40, -184], [12, -134]], [[-84, 0], [-128, 92], [-206, 212], [-262, 306], [-352, 428], [-432, 548]]];
  const wires = [], TOWERS = (G.PYLONS16 = []);
  function pylons() {
    const good = (x, z) => G.pathD(x, z) > 5 && G.riverD(x, z) > 8 && G.heightAt(x, z) > 1.5 && G.flatW(x, z) === 0 && !G.under(x, z, 4);
    LINES.forEach((L, li) => {
      const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
      const at = (s) => { let i = 1; while (i < L.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1]); return [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * t, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * t]; };
      const total = S[S.length - 1], n = Math.round(total / 92), P = [];
      for (let k = 0; k <= n; k++) { const s0 = (total * k) / n; let q = null; for (let j = 0; j < 40 && !q; j++) { const a = at(G.clamp(s0 + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 1.6, 0, total)); for (const o of [0, 3, -3, 6, -6]) if (!q && good(a[0] + o, a[1] - o)) q = [a[0] + o, a[1] - o]; } if (q) P.push({ x: Math.round(q[0] * 2) / 2, z: Math.round(q[1] * 2) / 2 }); }
      P.forEach((p, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z); p.nx = -(b.z - a.z) / l; p.nz = (b.x - a.x) / l;      // 줄에 직각인 쪽으로 팔을 뻗는다
        p.y = Math.min(G.heightAt(p.x - 1.3, p.z - 1.3), G.heightAt(p.x + 1.3, p.z - 1.3), G.heightAt(p.x - 1.3, p.z + 1.3), G.heightAt(p.x + 1.3, p.z + 1.3)); p.h = 19 + ((i * 7) % 3) * 1.5; p.down = li === 2 && i === 3; G.PYLONS16.push([p.x, p.z]); one(p);
      });
      for (let i = 1; i < P.length; i++) span(P[i - 1], P[i]);
      yard(P[0], P[1], li === 0 ? '제1 변압 자리' : li === 1 ? '송신탑 변압 자리' : '장터 변압 자리'); if (li) yard(P[P.length - 1], P[P.length - 2], li === 1 ? '장터 변압 자리' : '항구 변압 자리');
    });
  }
  const ARMS = [[0.72, 2.9], [0.9, 2.3]];                    // 팔 높이(철탑 높이의 몇 배), 길이
  function one(p) {
    const c = 0x868c8c, prev = G.tex(T.concrete), h = p.h, W0 = 2.6, W1 = 0.6;
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = p.x + (a * W0) / 2, z = p.z + (b * W0) / 2, g = G.heightAt(x, z); G.box(x, (g + p.y) / 2 + 0.05, z, 0.72, g - p.y + 1.1, 0.72, 0x8d8f86); }
    if (p.down) {                                            // 재해 때 쓰러진 철탑: 다리는 꺾이고 몸은 +x 쪽으로 누웠다
      const g = (d) => G.heightAt(p.x + d, p.z), y0 = p.y + 0.4;
      G.tex(T.plaster); const N = 5; for (let i = 0; i < N; i++) { const a0 = 0.8 + (i * h) / N, a1 = 0.8 + ((i + 1) * h) / N, w0 = 1.15 - i * 0.17, w1 = w0 - 0.17, u0 = i ? g(a0) + w0 * 0.9 : y0 + 1.1, u1 = g(a1) + w1 * 0.9; for (const s of [-1, 1]) for (const t of [-1, 1]) G.quad([p.x + a0, u0 + t * w0 * 0.8 - 0.08, p.z + s * w0], [p.x + a1, u1 + t * w1 * 0.8 - 0.08, p.z + s * w1], [p.x + a1, u1 + t * w1 * 0.8 + 0.08, p.z + s * w1], [p.x + a0, u0 + t * w0 * 0.8 + 0.08, p.z + s * w0], t > 0 ? c : 0x6f5a4a, true);
        for (const s of [-1, 1]) G.quad([p.x + a0, u0 - s * w0 * 0.8, p.z + s * w0], [p.x + a0, u0 - s * w0 * 0.8 + 0.14, p.z + s * w0], [p.x + a1, u1 + s * w1 * 0.8, p.z + s * w1], [p.x + a1, u1 + s * w1 * 0.8 - 0.14, p.z + s * w1], c, true);
        G.quad([p.x + a0, u0 + w0 * 0.8, p.z - w0], [p.x + a0 + 0.14, u0 + w0 * 0.8, p.z - w0], [p.x + a1, u1 + w1 * 0.8, p.z + w1], [p.x + a1 - 0.14, u1 + w1 * 0.8, p.z + w1], c, true);
        G.solid(p.x + a0, p.x + a1, Math.min(g(a0), g(a1)) - 0.2, Math.max(u0, u1) + w0 * 0.75, p.z - w0, p.z + w0); }
      for (const A of ARMS) { const d = 0.8 + h * A[0]; G.quad([p.x + d - 0.3, g(d) + 0.35, p.z], [p.x + d + 0.3, g(d) + 0.35, p.z], [p.x + d + 0.5, g(d) + 0.2, p.z + A[1]], [p.x + d + 0.4, g(d) + 0.2, p.z + A[1]], c, true); G.quad([p.x + d, g(d) + 0.3, p.z - 0.1], [p.x + d, g(d) + 0.7, p.z - 0.1], [p.x + d, g(d) + 1.6, p.z - A[1]], [p.x + d, g(d) + 1.5, p.z - A[1]], c, true); }
      p.tip = ARMS.map((A) => [-1, 1].map((s) => [p.x + 0.8 + h * A[0], g(0.8 + h * A[0]) + 0.15, p.z + s * A[1]])); G.lootSpots.push({ x: p.x + 7, z: p.z + 3 }); G.tex(prev); return;
    }
    K.mast(p.x, p.z, p.y + 0.6, W0, W1, h, 4, c, 0.17);
    for (const a of [-1, 1]) for (const b of [-1, 1]) G.solid(p.x + a * 1.2 - 0.13, p.x + a * 1.2 + 0.13, p.y, p.y + 3, p.z + b * 1.2 - 0.13, p.z + b * 1.2 + 0.13);
    G.tex(T.plaster);
    p.tip = ARMS.map((A) => [-1, 1].map((s) => {
      const y = p.y + 0.6 + h * A[0], x = p.x + p.nx * s * A[1], z = p.z + p.nz * s * A[1], w = 0.45, tx = p.nz * w, tz = -p.nx * w;
      G.quad([p.x + tx, y, p.z + tz], [p.x - tx, y, p.z - tz], [x, y + 0.1, z], [x, y + 0.2, z], c, true); G.quad([p.x, y - 0.1, p.z], [p.x, y + 0.95, p.z], [x, y + 0.24, z], [x, y + 0.08, z], sh(c, 0.85), true);
      K.fine(() => { G.cyl(x, y - 0.7, z, 0.13, 0.07, 0.62, 5, 0x6a4a3c); });      // 애자
      G.quad([x - p.nz * 0.09, y + 0.1, z + p.nx * 0.09], [x + p.nz * 0.09, y + 0.1, z - p.nx * 0.09], [x + p.nz * 0.09, y - 0.8, z - p.nx * 0.09], [x - p.nz * 0.09, y - 0.8, z + p.nx * 0.09], 0x5a4034, true);
      return [x, y - 0.8, z];
    }));
    G.tex(prev);
  }
  function wire(a, b, sag) { const n = 6, L = []; for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; L.push([x, Math.max(G.heightAt(x, z) + 0.12, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t)), z]); } wires.push(L); }
  function span(p, q) { const d = Math.hypot(p.x - q.x, p.z - q.z), sag = p.down || q.down ? 6 : 1.2 + d * 0.028; for (let k = 0; k < 2; k++) for (let s = 0; s < 2; s++) wire(p.tip[k][s], q.tip[k][s], sag); }
  /* 줄 끝의 변압 자리: 콘크리트 받침 위 변압기 둘과 애자, 낮은 울타리 */
  function yard(p, q, name) {
    const l = Math.hypot(p.x - q.x, p.z - q.z), dx = (p.x - q.x) / l, dz = (p.z - q.z) / l; let x = 0, z = 0, ok = false;
    for (let d = 9; d < 16 && !ok; d += 1) for (const o of [0, 4, -4, 7, -7]) if (!ok) { x = p.x + dx * d - dz * o; z = p.z + dz * d + dx * o; ok = G.pathD(x, z) > 5.5 && G.riverD(x, z) > 8 && G.heightAt(x, z) > 1.4 && !G.nearBoxes(x - 3, x + 3, z - 3, z + 3).length; }
    if (!ok) return;
    const F = K.frame({ x: x, z: z, q: 0 }), pr = G.tex(T.concrete), t = F.top(0, 0, 5, 3.4) + 0.12; F.box(0, 0, F.low(0, 0, 5, 3.4) - 0.2, 5, t - F.low(0, 0, 5, 3.4) + 0.2, 3.4, 0x93908a);
    G.tex(T.ribbed); for (const u of [-1.3, 1.3]) { F.box(u, 0, t, 1.5, 1.7, 1.3, 0x6d7a76); G.tex(T.steel); for (const v of [-0.35, 0.35]) F.cyl(u, v, t + 1.7, 0.13, 0.07, 0.7, 5, 0x5a4034); G.tex(T.ribbed); }
    K.fence(x - 4, z - 3.2, x + 4, z - 3.2, 0x6d7478, 1.4); K.fence(x - 4, z + 3.2, x + 1.2, z + 3.2, 0x6d7478, 1.4); K.fence(x - 4, z - 3.2, x - 4, z + 3.2, 0x6d7478, 1.4);
    F.box(-2.4, 3.26, F.h(-2.4, 3.2) + 0.8, 1.3, 0.5, 0.05, C.iron, false); F.sign(-2.4, 3.3, F.h(-2.4, 3.2) + 1.05, 1.26, 0.46, 's', '고압 위험', 'warn'); F.loot(2.9, 2.5, null); void name; G.tex(pr);
    for (let k = 0; k < 2; k++) wire(p.tip[0][k], [F.X(k ? 1.3 : -1.3, 0), t + 2.4, F.Z(0, 0)], 0.4);
  }
  /* 전깃줄 메시: 멀리서도 끊기지 않게 화면에서 한 줄(픽셀)보다 가늘어지면 넓히고 그만큼 옅게 한다 */
  function wireMesh() {
    if (!wires.length) return;
    const pos = [], tan = [], sd = [], idx = [];
    for (const L of wires) for (let i = 0; i < L.length; i++) {
      const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, v = pos.length / 3;
      for (const s of [-1, 1]) { pos.push(L[i][0], L[i][1], L[i][2]); tan.push((b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l); sd.push(s); }
      if (i) idx.push(v - 2, v - 1, v, v - 1, v + 1, v);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('wdir', new THREE.Float32BufferAttribute(tan, 3)); g.setAttribute('wsd', new THREE.Float32BufferAttribute(sd, 1)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new THREE.MeshBasicMaterial({ color: 0x171b1e, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wdir;\nattribute float wsd;\nvarying float vThin;')
        .replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);\nvec3 wt = mat3(modelViewMatrix) * wdir, wv = cross(wt, normalize(mvPosition.xyz));\nfloat ww = max(0.02, -mvPosition.z * 0.00075);\nvThin = clamp(0.028 / ww, 0.16, 1.0);\nmvPosition.xyz += wv / max(length(wv), 0.05) * wsd * ww;\ngl_Position = projectionMatrix * mvPosition;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vThin;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vThin;');
    };
    const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 3; mesh.matrixAutoUpdate = false; mesh.name = 'wires16'; G.scene.add(mesh); K.wireMesh = mesh;
  }

  /* ── 갈림길 안내판 ── [x, z, 가리키는 장소들]. 판은 그 장소로 가는 길이 뻗은 쪽을 가리킨다 */
  const POSTS = [[-570, -221, ['salt', 'geo', 'village']], [-500, -274, ['geo', 'quarry', 'salt']], [-244, 338, ['village', 'farm', 'port']], [-54, -4, ['town', 'village', 'farm']], [682, 316, ['green', 'ranch', 'camp']], [550, 457, ['camp', 'inn', 'mill']], [372, -276, ['cabin', 'tanks', 'apt']], [388, -3, ['cabin', 'depot', 'lodge']],
    [-304, 416, ['wind', 'farm', 'port']], [-406, 621, ['battery', 'port', 'farm']], [-418, -8, ['dive', 'village', 'quarry']], [-667, 510, ['fort', 'scrap', 'port']], [607, -238, ['dome', 'tanks', 'air']], [60, 317, ['station', 'school', 'farm']], [-562, -354, ['post', 'geo', 'quarry']], [14, 645, ['grove', 'dock', 'school']], [130, -495, ['mast', 'mine', 'crater', 'radar']]];
  const fingers = [], stones = [];
  function posts() {
    for (const q of POSTS) {
      let x = 0, z = 0, bd = 1e9;                            // 갈림길 곁, 길 밖의 가장 가까운 자리
      for (let r = 3; r < 16; r += 1) for (let a = 0; a < 24; a++) { const X = q[0] + Math.cos(a * 0.2618) * r, Z = q[1] + Math.sin(a * 0.2618) * r, d = r + (G.pathD(X, Z) < 2.6 ? 99 : 0) + Math.abs(G.heightAt(X, Z) - G.heightAt(q[0], q[1])) * 2 + (G.nearBoxes(X - 1, X + 1, Z - 1, Z + 1).length ? 99 : 0); if (d < bd) { bd = d; x = X; z = Z; } }
      if (bd > 90) continue;
      const y = G.heightAt(x, z), n = q[2].length, p = G.tex(T.wood); G.box(x, y + 1.35, z, 0.16, 3.0, 0.16, C.dark); G.tex(T.stone); G.box(x, y + 0.12, z, 0.62, 0.42, 0.62, 0x8b867c, false); G.tex(p);
      q[2].forEach((id, i) => {
        const P = G.poiById[id], R = P && G.roadRoute(q[0], q[1], P.x, P.z); if (!P) return;
        let tx = P.x, tz = P.z; if (R) for (const s of R) if (Math.hypot(s.x - q[0], s.z - q[1]) > 20) { tx = s.x; tz = s.z; break; }
        const l = Math.hypot(tx - q[0], tz - q[1]) || 1; fingers.push({ x: x, y: y + 2.62 - i * 0.42 + (n > 3 ? 0.2 : 0), z: z, dx: (tx - q[0]) / l, dz: (tz - q[1]) / l, text: P.name });
      });
    }
    /* 거리 돌: 큰길을 따라 300 m마다 */
    G.PATHS.forEach((P, pi) => {
      if (P.w < 2) return;
      let acc = 150, km = 0.3;
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); acc += l;
        if (acc < 300 || l < 1) continue;
        const s = pi % 2 ? 1 : -1, x = (a[0] + b[0]) / 2 - ((b[1] - a[1]) / l) * 4.7 * s, z = (a[1] + b[1]) / 2 + ((b[0] - a[0]) / l) * 4.7 * s;
        if (G.pathD(x, z) < 2.1 || G.flatW(x, z) > 0 || G.riverD(x, z) < 4 || G.nearBoxes(x - 1, x + 1, z - 1, z + 1).length) continue;
        acc = 0; const y = G.heightAt(x, z), p = G.tex(T.concrete); G.box(x, y + 0.32, z, 0.34, 0.95, 0.34, 0xb4b1a6); G.tex(p);
        for (const n of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if ((n[0] * (b[0] - a[0]) + n[1] * (b[1] - a[1])) / l > 0.7 || (n[0] * (b[0] - a[0]) + n[1] * (b[1] - a[1])) / l < -0.7) K.signs.push({ x: x + n[0] * 0.176, y: y + 0.56, z: z + n[1] * 0.176, nx: n[0], nz: n[1], w: 0.3, h: 0.4, text: km.toFixed(1) + '|km', st: 'km' });
        km += 0.3; stones.push([x, z]);
      }
    });
  }

  /* ── 그림판 ── */
  function drawCell(g, x, y, w, h, o) {
    const S = { shop: ['#1f3f55', '#efe6cd'], plate: ['#d3cfc0', '#22313c'], wood: ['#5a4128', '#e6d7b0'], warn: ['#c29a24', '#1d1b18'], stop: ['#1f4a68', '#efe9d6'], price: ['#1f3f55', '#efe6cd'], stele: ['#77736b', '#25231f'], km: ['#b9b6aa', '#26313a'], finger: ['#1f4358', '#f1e9d2'] }[o.st] || ['#d3cfc0', '#222'], T1 = String(o.text).split('|');
    const fit = (t, mw, s, wt) => { G.fitFont(g, t, mw, s, wt || 700, FONT); };
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = S[0]; g.fillRect(x, y, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = S[1];
    const cx = x + w / 2, cy = y + h / 2;
    if (o.st === 'warn') { g.fillStyle = S[1]; for (let i = -h; i < w + h; i += 22) { g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i + 11, y); g.lineTo(x + i + 11 - h * 0.14, y + h * 0.14); g.lineTo(x + i - h * 0.14, y + h * 0.14); g.fill(); g.beginPath(); g.moveTo(x + i, y + h * 0.86); g.lineTo(x + i + 11, y + h * 0.86); g.lineTo(x + i + 11 - h * 0.14, y + h); g.lineTo(x + i - h * 0.14, y + h); g.fill(); } fit(T1[0], w * 0.88, h * 0.5, 800); g.fillText(T1[0], cx, cy + 1); }
    else if (o.st === 'price') { T1.forEach((t, i) => { const yy = y + (h * (i + 0.5)) / T1.length; if (i) { g.fillStyle = i % 2 ? '#d8d2bf' : '#c4beac'; g.fillRect(x + 6, yy - h / 9, w - 12, h / 4.8); g.fillStyle = '#23303a'; } fit(t, w * 0.8, h / (i ? 7.4 : 5.6), 800); g.fillText(t, cx, yy); }); }
    else if (o.st === 'stop') { g.fillStyle = S[1]; g.beginPath(); g.roundRect ? g.roundRect(cx - w * 0.24, y + h * 0.16, w * 0.48, h * 0.34, 5) : g.rect(cx - w * 0.24, y + h * 0.16, w * 0.48, h * 0.34); g.fill(); g.fillStyle = S[0]; for (let i = 0; i < 3; i++) g.fillRect(cx - w * 0.2 + i * w * 0.145, y + h * 0.21, w * 0.11, h * 0.12); g.beginPath(); g.arc(cx - w * 0.12, y + h * 0.5, w * 0.05, 0, 6.3); g.arc(cx + w * 0.12, y + h * 0.5, w * 0.05, 0, 6.3); g.fill(); g.fillStyle = S[1]; fit(T1[0], w * 0.9, h * 0.24, 800); g.fillText(T1[0], cx, y + h * 0.76); }
    else if (o.st === 'stele' || o.st === 'km') { T1.forEach((t, i) => { fit(t, w * 0.84, o.st === 'km' ? h * (i ? 0.26 : 0.42) : h * 0.4, 800); g.fillText(t, cx, y + (h * (i + 0.55)) / T1.length); }); }
    else if (o.st === 'finger') { fit(T1[0], w * 0.9, h * 0.62, 700); g.fillText(T1[0], cx, cy + 1); g.strokeStyle = 'rgba(241,233,210,0.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x + w, y + 3); g.moveTo(x, y + h - 3); g.lineTo(x + w, y + h - 3); g.stroke(); }
    else { const two = T1.length > 1; if (o.st !== 'wood') { g.strokeStyle = S[1]; g.globalAlpha = 0.6; g.lineWidth = 2; g.strokeRect(x + 4, y + 4, w - 8, h - 8); g.globalAlpha = 1; } else { g.strokeStyle = 'rgba(30,18,8,0.5)'; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x, y + (h * i) / 4); g.lineTo(x + w, y + (h * i) / 4 + 2); g.stroke(); } } fit(T1[0], w * 0.86, h * (two ? 0.46 : 0.6), 800); g.fillText(T1[0], cx, two ? y + h * 0.38 : cy + 1); if (two) { fit(T1[1], w * 0.8, h * 0.22, 600); g.fillText(T1[1], cx, y + h * 0.77); } }
    /* 빗물에 바랜 자국 */
    const r = G.mulberry((x * 31 + y * 17 + 5) | 0); for (let i = 0; i < 4 + w / 50; i++) { const a = x + r() * w, L = h * (0.2 + r() * 0.7), gr = g.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, 'rgba(70,46,28,0.4)'); gr.addColorStop(1, 'rgba(70,46,28,0)'); g.fillStyle = gr; g.fillRect(a, y, 1 + r() * 4, L); } g.fillStyle = 'rgba(235,230,215,0.35)'; for (let i = 0; i < 5; i++) g.fillRect(x + r() * w, y + r() * h, 1 + r() * 7, 1 + r() * 1.5);
    g.restore();
  }
  function signMesh() {
    const RES = 1024, cv = document.createElement('canvas'), g = cv.getContext('2d'), cells = new Map(), L = []; cv.width = cv.height = RES; g.clearRect(0, 0, RES, RES);
    const want = (o, w, h) => { const k = o.st + '|' + o.text + '|' + w + '|' + h; if (!cells.has(k)) { const c = { o: o, w: w, h: h }; cells.set(k, c); L.push(c); } return cells.get(k); };
    const A = { w: 24, h: 36, arrow: true }; L.push(A);
    for (const f of fingers) f.c = want({ st: 'finger', text: f.text }, 168, 36);
    for (const s of K.signs) { const m = s.st === 'km' ? 100 : s.st === 'price' ? 88 : 84; s.c = want(s, Math.round(s.w * m), Math.round(s.h * m)); }
    L.sort((a, b) => b.h - a.h); let x = 2, y = 2, row = 0;
    for (const c of L) { if (x + c.w + 2 > RES) { x = 2; y += row + 3; row = 0; } c.x = x; c.y = y; x += c.w + 3; row = Math.max(row, c.h); }
    K.atlasUse = (y + row) / RES;
    for (const c of L) { if (c.y + c.h > RES) continue; if (c.arrow) { g.fillStyle = '#1f4358'; g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(c.x + c.w, c.y + c.h / 2); g.lineTo(c.x, c.y + c.h); g.fill(); g.strokeStyle = 'rgba(241,233,210,0.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(c.x, c.y + 3); g.lineTo(c.x + c.w - 4, c.y + c.h / 2); g.lineTo(c.x, c.y + c.h - 3); g.stroke(); } else drawCell(g, c.x, c.y, c.w, c.h, c.o); }
    const pos = [], uv = [], nor = [];
    /* 판: 가운데, 보는 사람의 오른쪽 방향(rx, rz), 너비, 높이, 그림 칸. flip이면 그림을 좌우로 뒤집는다 */
    const put = (X, Y, Z, rx, rz, w, h, c, flip) => { const u0 = (c.x + 0.5) / RES, u1 = (c.x + c.w - 0.5) / RES, v1 = 1 - (c.y + 0.5) / RES, v0 = 1 - (c.y + c.h - 0.5) / RES, a = flip ? u1 : u0, b = flip ? u0 : u1, P = [[-1, -1, a, v0], [1, -1, b, v0], [1, 1, b, v1], [-1, -1, a, v0], [1, 1, b, v1], [-1, 1, a, v1]]; for (const p of P) { pos.push(X + (rx * p[0] * w) / 2, Y + (p[1] * h) / 2, Z + (rz * p[0] * w) / 2); uv.push(p[2], p[3]); nor.push(-rz, 0, rx); } };
    for (const s of K.signs) put(s.x, s.y, s.z, s.nz, -s.nx, s.w, s.h, s.c);
    for (const f of fingers) for (const e of [1, -1]) { const w = 1.55, t = 0.24, o = 0.1, ox = -f.dz * -0.018 * e, oz = f.dx * -0.018 * e; put(f.x + f.dx * (o + w / 2) + ox, f.y, f.z + f.dz * (o + w / 2) + oz, f.dx * e, f.dz * e, w, 0.34, f.c); put(f.x + f.dx * (o + w + t / 2) + ox, f.y, f.z + f.dz * (o + w + t / 2) + oz, f.dx * e, f.dz * e, t, 0.34, A, e < 0); }
    const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = G.isQuest ? 4 : 8;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.computeBoundingSphere();
    const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5 }); G.cloudify(mat);
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'signs16'; G.scene.add(m); K.signMesh = m; K.atlas = cv;
  }

  /* ── 물을 건너는 것 ── 샛강의 징검다리와 널다리(널다리는 G.BRIDGES에 넣으면 places9가 짓고, 지도와 길 찾기가 함께 안다) */
  (function footbridge() {
    const z = 612; let x0 = null, x1 = null;
    for (let x = 340; x < 460; x += 0.5) if (G.heightAt(x, z) < 0.45) { if (x0 === null) x0 = x; x1 = x; } else if (x0 !== null && x - x1 > 6) break;
    if (x0 === null) return;
    const y = 1.35; G.BRIDGES.push({ x: (x0 + x1) / 2, z: z, half: (x1 - x0) / 2, y: y, w: 2.6, x0: x0, x1: x1 });
    const N = G.cfg.SEG + 1, cell = G.cfg.SIZE / G.cfg.SEG, H = G.cfg.SIZE / 2, hg = G.hgrid;      // 양 끝 땅을 상판 높이에 맞춘다
    for (const e of [x0 - 3, x1 + 3]) for (let iz = Math.round((z - 9 + H) / cell); iz <= (z + 9 + H) / cell; iz++) for (let ix = Math.round((e - 9 + H) / cell); ix <= (e + 9 + H) / cell; ix++) { const x = -H + ix * cell, zz = -H + iz * cell, d = Math.hypot(x - e, zz - z), k = d < 3.4 ? 1 : G.smooth(G.clamp(1 - (d - 3.4) / 5.5, 0, 1)), i = iz * N + ix; if (x > x0 + 0.6 && x < x1 - 0.6) continue; hg[i] = G.lerp(hg[i], y - 0.06, k); }
  })();
  function water() {
    const z = 284, p = G.tex(T.rock); let a = null, b = null; for (let x = 240; x < 330; x += 0.5) if (G.heightAt(x, z) < 0.25) { if (a === null) a = x; b = x; } else if (a !== null && x - b > 4) break;
    if (a !== null) { const n = Math.round((b - a) / 1.85), r = G.mulberry(284); for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n, zz = z + (r() - 0.5) * 0.5, g = Math.min(0, G.heightAt(x, zz)) - 0.3, t = 0.3 + r() * 0.1, s = 1.32 + r() * 0.2; const c = [0x8d877d, 0x9a948a, 0x7f7a71][i % 3], q = r() * 6.28; G.cyl(x, g, zz, s * 0.76, s * 0.6, t - g, 9, c, q); G.solid(x - s * 0.52, x + s * 0.52, g, t, zz - s * 0.56, zz + s * 0.56); } K.ford = [a, b, z]; }
    /* 부표 줄과 어살: 얕은 바다에 세운 말뚝이 물고기를 몬다 */
    G.tex(T.plaster); const r = G.mulberry(77);
    /* 섬 가운데에서 본 방향(도)으로 바깥에서 들어오며 그 깊이가 되는 자리를 찾는다 */
    const shore = (deg, depth) => { const c = Math.cos(deg * 0.017453), s = Math.sin(deg * 0.017453); for (let R = 1195; R > 300; R -= 1.5) if (G.heightAt(c * R, s * R) > -depth) return [c * R, s * R, c, s]; return null; };
    for (const a of [118, 47, -4, 168, -62]) { const q = shore(a, 3.2); if (q) for (let i = 0; i < 4; i++) { const x = q[0] - q[3] * (i - 1.5) * 8 + q[2] * (i % 2) * 3, w = q[1] + q[2] * (i - 1.5) * 8 + q[3] * (i % 2) * 3; if (G.heightAt(x, w) > -0.9) continue; G.cyl(x, -0.18, w, 0.34, 0.12, 0.62, 6, i % 2 ? 0xd2cdbd : 0xb0602c); G.box(x, 0.62, w, 0.05, 0.5, 0.05, C.black, false); } }
    G.tex(T.wood);
    for (const a of [184, 12, 137, 74, -100]) { const q = shore(a, 2.6); if (q) for (const s of [-1, 1]) { let px = null; for (let i = 0; i < 9; i++) { const d = i * 1.9, x = q[0] - q[2] * d * 0.45 - q[3] * s * d * 0.85 + (r() - 0.5) * 0.3, w = q[1] - q[3] * d * 0.45 + q[2] * s * d * 0.85 + (r() - 0.5) * 0.3, g = G.heightAt(x, w), t = 0.75 + r() * 0.35; if (g > 0.05 || g < -4.5) { px = null; continue; } G.cyl(x, g - 0.3, w, 0.08, 0.06, t - g + 0.3, 4, 0x4a3b2c); if (px) G.quad([px[0], 0.42, px[1]], [x, 0.42, w], [x, -0.25, w], [px[0], -0.25, px[1]], 0x3d4a44, true); px = [x, w]; } } (K.stakes = K.stakes || []).push(q && [Math.round(q[0]), Math.round(q[1])]); }
    G.tex(p);
  }

  /* ── 들판의 엄폐물 ── 자리와 자리 사이 빈 들에 어디서든 몇십 걸음 안에 몸을 가릴 데가 있게 한다. 물자는 두지 않는다.
     셋을 섞는다: 땅을 길쭉하게 판 구덩이(폭 8 m, 깊이 1.3 m, 한쪽에 파낸 흙 둔덕. 그리는 값이 들지 않는다), 허물어진 밭담, 바위와 쓰러진 나무 */
  const edge = (p, x, z) => (p.hx ? Math.hypot(Math.max(0, Math.abs(x - p.x) - p.hx), Math.max(0, Math.abs(z - p.z) - p.hz)) : Math.hypot(x - p.x, z - p.z) - (p.r || 14));
  const L = (K.cover = []), HOLLOWS = (K.hollows = []), open = (x, z, poi, site) => !K.sites.some((s) => Math.hypot(s.x - x, s.z - z) < site) && !G.POI.some((p) => edge(p, x, z) < Math.max(poi, (p.r || 0) * 0.45 + 12)) && !FIELDS.some((f) => Math.abs(f[0] - x) < f[2] / 2 + 13 && Math.abs(f[1] - z) < f[3] / 2 + 13);
  (function dig() {
    const N = G.cfg.SEG + 1, cell = G.cfg.SIZE / G.cfg.SEG, H = G.cfg.SIZE / 2, hg = G.hgrid;
    for (let gz = -1064; gz < 1080; gz += 32) for (let gx = -1064; gx < 1080; gx += 32) {
      const r = G.mulberry((gx * 151 + gz * 67 + 4243) | 0), x = Math.round(gx + r() * 22), z = Math.round(gz + r() * 22), h = G.heightAt(x, z), b = G.biome(x, z);
      if (h < 3.2 || b === 'beach' || b === 'ash' || b === 'marsh' || G.pathD(x, z) < 15 || G.riverD(x, z) < 26 || HOLLOWS.some((q) => Math.hypot(q[0] - x, q[1] - z) < 70) || !open(x, z, 26, 34)) continue;
      const dx = G.heightAt(x + 9, z) - G.heightAt(x - 9, z), dz = G.heightAt(x, z + 9) - G.heightAt(x, z - 9); if (Math.hypot(dx, dz) > 3.6) continue;
      const t = Math.hypot(dx, dz) > 0.8 ? Math.atan2(dz, dx) + Math.PI / 2 : r() * 3.14, c = Math.cos(t), s = Math.sin(t), len = 5 + r() * 5, dn = dx * -s + dz * c > 0 ? -1 : 1, bend = (r() - 0.5) * 0.05, P = []; let ok = true;
      for (let iz = Math.floor((z - 18 + H) / cell); iz <= (z + 18 + H) / cell && ok; iz++) for (let ix = Math.floor((x - 18 + H) / cell); ix <= (x + 18 + H) / cell; ix++) {
        const X = -H + ix * cell - x, Z = -H + iz * cell - z, a = X * c + Z * s, w = -X * s + Z * c - bend * a * a * 0.4, e = Math.max(0, Math.abs(a) - len), d = Math.hypot(e, w) / 4.4, m = Math.hypot(e * 1.2, w - dn * 6) / 3.6, v = (d < 1 ? -1.5 * G.smooth(1 - d) : 0) + (m < 1 && d >= 0.62 ? 0.85 * G.smooth(1 - m) : 0);
        if (v) { if (G.pathD(x + X, z + Z) < 5 || G.flatW(x + X, z + Z) > 0) { ok = false; break; } P.push([iz * N + ix, v]); }
      }
      if (!ok) continue;
      for (const q of P) hg[q[0]] += q[1]; HOLLOWS.push([x, z, t, len, dn]); L.push([x, z, 'dig']);
    }
  })();
  G.on('groundmask', (g, P, k) => { g.filter = 'blur(' + (1.5 * k).toFixed(1) + 'px)'; for (const q of HOLLOWS) { g.save(); g.translate(P(q[0]), P(q[1])); g.rotate(q[2]); g.fillStyle = 'rgb(74,0,0)'; g.fillRect(-q[3] * k, -1.5 * k, q[3] * 2 * k, 3 * k); g.fillStyle = 'rgb(46,0,0)'; g.fillRect(-q[3] * 0.8 * k, (q[4] * 6 - 1.4) * k, q[3] * 1.6 * k, 2.8 * k); g.restore(); } g.filter = 'none'; });

  /* 길가 밭담: 길과 나란한 쪽이 뚜렷한 곳에 두 토막씩. 길을 따라 뛸 때 몸을 붙일 데가 된다 */
  function roadWalls() {
    const R = (K.roadWalls = []); let i0 = 0;
    for (const P of G.PATHS) {
      i0++; let acc = 30;
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = Math.abs(b[0] - a[0]), dz = Math.abs(b[1] - a[1]); acc += l; if (acc < 84 || l < 5 || Math.min(dx, dz) > Math.max(dx, dz) * 0.42) continue;
        const r = G.mulberry((a[0] * 57 + a[1] * 113 + i0) | 0), ax = dx > dz;
        for (const e of r() < 0.5 ? [1, -1] : [-1, 1]) {
          const off = (P.w > 2 ? 3 : 1.3) + 3 + r() * 1.5, x = Math.round((a[0] + b[0]) / 2 + (ax ? 0 : e * off)), z = Math.round((a[1] + b[1]) / 2 + (ax ? e * off : 0)), len = 7 + r() * 5, bm = G.biome(x, z);
          if (bm === 'beach' || bm === 'ash' || !open(x, z, 22, 26) || L.some((q) => Math.hypot(q[0] - x, q[1] - z) < 24) || R.some((q) => Math.hypot(q[0] - x, q[1] - z) < 84)) continue;
          let ok = true; const h0 = G.heightAt(x, z); for (let t = -len - 1.5; t <= len + 1.5 && ok; t += 1.5) { const X = ax ? x + t : x, Z = ax ? z : z + t; if (G.pathD(X, Z) < 2.3 || G.pathD(X, Z) > 13 || G.riverD(X, Z) < 7 || G.flatW(X, Z) > 0 || Math.abs(G.heightAt(X, Z) - h0) > 1.7 || G.heightAt(X, Z) < 1.5 || G.nearBoxes(X - 1.4, X + 1.4, Z - 1.4, Z + 1.4).length) ok = false; }
          if (!ok) continue;
          const F = K.frame({ x: x, z: z, q: 0 }), g = 1.1 + r() * 0.8, m = (r() - 0.5) * len * 0.5; if (ax) { F.wall(-len, 0, len + m - g, true, 1.05); F.wall(m + g, 0, len - m - g, true, 1.1); if (r() < 0.6) F.wall(-len, e * 0.3 + (e < 0 ? -3.2 : 0), 3.2, false, 1.0); } else { F.wall(0, -len, len + m - g, false, 1.05); F.wall(0, m + g, len - m - g, false, 1.1); if (r() < 0.6) F.wall(e * 0.3 + (e < 0 ? -3.2 : 0), -len, 3.2, true, 1.0); }
          if (r() < 0.4) F.rock(ax ? m : e * 1.6, ax ? e * 1.6 : m, 0.7, 0.7);
          acc = 0; R.push([x, z]); L.push([x, z, 'wall']); break;
        }
      }
    }
  }
  function cover() {
    for (let gz = -1080; gz < 1080; gz += 36) for (let gx = -1080; gx < 1080; gx += 36) {
      const r = G.mulberry((gx * 73 + gz * 179 + 991) | 0), x = Math.round(gx + r() * 24), z = Math.round(gz + r() * 24), h = G.heightAt(x, z);
      if (h < 1.5 || G.pathD(x, z) < 4 || G.riverD(x, z) < 7) continue;
      const dx = G.heightAt(x + 4, z) - G.heightAt(x - 4, z), dz = G.heightAt(x, z + 4) - G.heightAt(x, z - 4); if (Math.abs(dx) > 2.4 || Math.abs(dz) > 2.4) continue;
      if (L.some((s) => Math.hypot(s[0] - x, s[1] - z) < (s[2] ? 44 : 54)) || !open(x, z, 24, 40) || TOWERS.some((p) => Math.hypot(p[0] - x, p[1] - z) < 12) || G.nearBoxes(x - 5, x + 5, z - 5, z + 5).length) continue;
      const b = G.biome(x, z), F = K.frame({ x: x, z: z, q: Math.abs(dx) > Math.abs(dz) ? 1 : 0, m: r() < 0.5 ? 1 : 0 }), k = r(), p = G.tex(T.wood); L.push([x, z]);
      if (b === 'pine' && k < 0.45 && Math.min(Math.abs(dx), Math.abs(dz)) < 0.9) {               // 쓰러진 나무와 그루터기
        const len = 5 + r() * 2.5, g = F.low(0, 0, len, 0.8), lie = (d) => Math.abs(G.heightAt(x + d, z) - h) < 0.28;
        if (G.floraFree && lie(2.4) && lie(-2.4)) { G.plant('log', x, z, 1.45); G.plant('stump', x - 4.1, z + 0.4, 1.3); G.tex(p); continue; }      // 나무 꾸러미가 있으면 껍질과 이끼가 있는 통나무로 눕힌다
        G.tex(T.dirt); F.log(0, 0, g - 0.06, len, 0.42, true, 0x6d5842, 0xa88a5e); F.solid(0, 0, g - 0.1, g + 0.76, len, 0.74); F.cyl(-len / 2 - 1.1, 0.3, F.h(-len / 2 - 1.1, 0.3) - 0.2, 0.46, 0.38, 0.75, 7, 0x5a4632);
      } else if (b === 'ash' || b === 'beach' || b === 'pine' ? k < 0.9 : k > 0.6) {       // 바위 두엇
        const c = b === 'ash' ? 0x4d4a48 : 0x67625b, u2 = 2 + r() * 0.8, v2 = (r() - 0.5) * 2; if (G.floraFree) { G.plant('rock', F.X(0, 0), F.Z(0, 0), 1.7 + r() * 0.4); G.plant('rock', F.X(u2, v2), F.Z(u2, v2), 0.95 + r() * 0.3); } else { F.rock(0, 0, 1.35, 1.65, c); F.rock(u2, v2, 0.85, 1.0, c); } K.fine(() => { for (let i = 0; i < 3; i++) F.rock(-1.6 - r(), (r() - 0.5) * 3, 0.2 + r() * 0.16, 0.2, c, true); });
      } else if (b !== 'ash' && b !== 'beach' && k < 0.24) {      // 끊긴 산울타리 한 줄과 밑동 돌
        const X = F.q & 1 ? 0 : 2.4, Z = F.q & 1 ? 2.4 : 0; for (let i = -2; i < 2; i++) if (G.pathD(x + X * i, z + Z * i) > 2.6) G.plant('hedge', x + X * i, z + Z * i, 1); F.wall(4.2, 0, 2.4, true, 0.95);
      } else { const a = 2.2 + r() * 1.8, w = r() < 0.35; F.wall(-a - 0.9, 0, a, true, 1.1); F.wall(0.9, 0, a, true, 1.15); if (w) F.wall(0.9 + a, 0.25, 2.6, false, 1.05); }      // 허물어진 밭담
      G.tex(p);
    }
  }

  K.parts = { fields: fields, posts: posts, pylons: pylons, water: water, walls: roadWalls, cover: cover };
  /* 안내판·길가 밭담·엄폐물은 다른 장소의 건물을 비켜야 하므로, 나중에 실린 장소 파일까지 다 지은 뒤에 놓는다(목록 끝에 다시 붙인다) */
  const LATE = { posts: 1, walls: 1, cover: 1 }, run = (late) => { const p = G.tex(T.plaster); for (const k in K.parts) if (!!LATE[k] === late) K.parts[k](); G.tex(p); };
  G.place(function () { run(false); if (G.placeFns) G.placeFns.push(() => run(true)); else run(true); });
  G.on('init', () => { signMesh(); wireMesh(); });
  /* 지도: 밭은 옅은 이랑 무늬, 전깃줄은 가는 줄에 철탑 점 */
  G.on('chart', (g, M, k) => {
    for (const f of FIELDS) { const x = M(f[0] - f[2] / 2), z = M(f[1] - f[3] / 2), w = f[2] * k, d = f[3] * k; g.fillStyle = f[4] === 'hay' ? 'rgba(196,172,96,0.5)' : 'rgba(126,92,58,0.5)'; g.fillRect(x, z, w, d); g.strokeStyle = 'rgba(70,50,32,0.55)'; g.lineWidth = 0.8; for (let i = 1; i < f[3] / 4; i++) { g.beginPath(); g.moveTo(x, z + i * 4 * k); g.lineTo(x + w, z + i * 4 * k); g.stroke(); } }
    g.strokeStyle = 'rgba(24,30,36,0.5)'; g.lineWidth = Math.max(0.8, 0.9 * k); let q = null; for (const p of G.PYLONS16) { if (q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 130) { g.beginPath(); g.moveTo(M(q[0]), M(q[1])); g.lineTo(M(p[0]), M(p[1])); g.stroke(); } q = p; } g.fillStyle = 'rgba(24,30,36,0.85)'; for (const p of G.PYLONS16) g.fillRect(M(p[0]) - 1.2, M(p[1]) - 1.2, 2.4, 2.4);
    if (K.ford) { g.fillStyle = '#d8cdb0'; for (let x = K.ford[0]; x <= K.ford[1]; x += 5) g.fillRect(M(x) - 1, M(K.ford[2]) - 1, 2, 2); }
  });
})();
