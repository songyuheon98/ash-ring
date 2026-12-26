/* 잿빛 고리 · lootlod — 바닥 물자 그리기. 종류마다 메시를 하나씩 두지 않고, 가까운 물자의 모양을 꼭짓점 묶음 두 개에 이어 붙여 한꺼번에 그린다.
   세 단계: 코앞의 것은 온전한 모양(손에 드는 총과 같다), 13 m 안은 잔부품을 뺀 모양, 그 밖은 윤곽만 남긴 가벼운 모양, 70 m 밖은 그리지 않는다.
   보이는 것이 달라졌을 때만 바뀐 물자의 꼭짓점을 새로 굽고(한 프레임에 1밀리초 남짓까지), 빠진 자리는 뒤의 것을 당겨 메운다.
   그리기 호출은 많아야 다섯: 가까운 묶음, 먼 묶음, 그 그림자(PC), 바닥의 옅은 그늘, 빛기둥.
   모양의 재료(조각 목록)와 놓인 물자(G.items)는 items.js가 갖고 있다 (items.js 다음에 읽는다) */
(function () {
  'use strict';
  const G = window.G, Q = !!G.isQuest;
  /* r0·r1·r2: 단계가 바뀌는 거리, rs: 탄약·부착물 같은 잔것이 보이는 거리, near·far·cast: 묶음마다 그릴 수 있는 삼각형 수, nb: 빛기둥 수, nk: 그늘 수, ms: 한 프레임에 굽는 데 쓸 시간 */
  const S0 = Q ? { r0: 1.9, r1: 8.5, r2: 46, rs: 28, near: 4600, far: 1900, cast: 0, nb: 90, nk: 40, rk: 16, ms: 1.1, bk: 0.6 }
    : { r0: 3.2, r1: 13, r2: 70, rs: 42, near: 7000, far: 2600, cast: 1000, nb: 150, nk: 64, rk: 28, ms: 0.9, bk: 1 };
  const D = (G.lootDraw = { S: S0, on: true });
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e0 = new THREE.Euler(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), cam = new THREE.Vector3(), tint = new THREE.Color();

  /* ── 단계마다 쓰는 기본 모양 ── 온전한 것은 G.assemble(model.js)이 만들고, 여기서는 삼각형이 적은 것만 둔다 */
  const RAW = (g) => { g = g.index ? g.toNonIndexed() : g; return { p: g.attributes.position.array, n: g.attributes.normal.array, c: g.attributes.position.count }; };
  const cham = (alongY) => {                                     // 네 모서리를 깎은 기둥(삼각형 스물여덟 개)
    const h = 0.5, k = 0.33, P = [[h, -k], [h, k], [k, h], [-k, h], [-h, k], [-h, -k], [-k, -h], [k, -h]], pos = [], nor = [];
    const put = (x, y, z, nx, ny, nz) => { if (alongY) { pos.push(x, z, -y); nor.push(nx, nz, -ny); } else { pos.push(x, y, z); nor.push(nx, ny, nz); } };
    for (let i = 0; i < 8; i++) { const a = P[i], b = P[(i + 1) % 8], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l; put(a[0], a[1], h, nx, ny, 0); put(a[0], a[1], -h, nx, ny, 0); put(b[0], b[1], -h, nx, ny, 0); put(a[0], a[1], h, nx, ny, 0); put(b[0], b[1], -h, nx, ny, 0); put(b[0], b[1], h, nx, ny, 0); }
    for (let i = 1; i < 7; i++) { put(P[0][0], P[0][1], h, 0, 0, 1); put(P[i][0], P[i][1], h, 0, 0, 1); put(P[i + 1][0], P[i + 1][1], h, 0, 0, 1); put(P[0][0], P[0][1], -h, 0, 0, -1); put(P[i + 1][0], P[i + 1][1], -h, 0, 0, -1); put(P[i][0], P[i][1], -h, 0, 0, -1); }
    return { p: new Float32Array(pos), n: new Float32Array(nor), c: pos.length / 3 };
  };
  const BOX = RAW(new THREE.BoxGeometry(1, 1, 1));
  const LOW = [null, {
    box: BOX, bz: cham(false), by: cham(true), cyl: RAW(new THREE.CylinderGeometry(1, 1, 1, 7)), sph: RAW(new THREE.SphereGeometry(1, 7, 5)), dome: RAW(new THREE.SphereGeometry(1, 8, 3, 0, 6.2832, 0, 1.8)), ico: RAW(new THREE.IcosahedronGeometry(1, 0))
  }, {
    box: BOX, bz: BOX, by: BOX, cyl: RAW(new THREE.CylinderGeometry(1.06, 1.06, 1, 4, 1)), sph: RAW(new THREE.OctahedronGeometry(1.15, 0)), dome: RAW(new THREE.SphereGeometry(1.04, 6, 2, 0, 6.2832, 0, 1.7)), ico: RAW(new THREE.OctahedronGeometry(1.1, 0))
  }];
  /* 조각 하나의 자리·크기 행렬. 끝이 가늘어지는 원기둥의 비율을 돌려준다 */
  function poseOf(t) {
    if (t[0] === 'bone') {
      v0.set(t[5] - t[2], t[6] - t[3], t[7] - t[4]); const l = v0.length() || 1e-4;
      q0.setFromUnitVectors(UP, v0.multiplyScalar(1 / l)); m4.compose(v1.set((t[2] + t[5]) / 2, (t[3] + t[6]) / 2, (t[4] + t[7]) / 2), q0, v2.set(t[8], l, t[8]));
      return t[9] !== undefined ? t[9] / t[8] : 1;
    }
    m4.compose(v1.set(t[2], t[3], t[4]), q0.setFromEuler(e0.set(t[8] || 0, t[9] || 0, t[10] || 0)), v2.set(t[5], t[6], t[7]));
    return 1;
  }
  /* 조각이 얼마나 눈에 띄는가: 겉넓이에 가까운 값 */
  function weight(t) {
    if (t[0] === 'bone') { const l = Math.hypot(t[5] - t[2], t[6] - t[3], t[7] - t[4]), r = Math.max(t[8], t[9] || 0) * 2; return l * r * 2 + r * r; }
    const k = t[0] === 'box' || t[0] === 'bz' || t[0] === 'by' ? 1 : 2, a = t[5] * k, b = t[6] * (t[0] === 'cyl' ? 1 : k), c = t[7] * k;
    return a * b + b * c + a * c;
  }
  /* 조각 목록에서 눈에 띄는 것부터 max개의 삼각형까지만 골라 붙인다 */
  function weld(parts, lv, max) {
    const T = LOW[lv], L = parts.map((t, i) => ({ t: t, w: weight(t), i: i })).sort((a, b) => b.w - a.w), pos = [], nor = [], col = [];
    const least = L.length ? L[0].w * (lv === 2 ? 0.03 : 0.0035) : 0;
    let n = 0;
    for (const q of L) {
      const t = q.t, g = lv === 1 && (t[0] === 'by' || t[0] === 'bz') && q.w < L[0].w * 0.22 ? BOX : lv === 1 && (t[0] === 'bone' || t[0] === 'cyl') && q.w < L[0].w * 0.035 ? LOW[2].cyl : T[t[0] === 'bone' ? 'cyl' : t[0]] || BOX;
      if (q.w < least) break;
      if (n + g.c / 3 > max) continue;
      n += g.c / 3;
      const tp = poseOf(t), c = G.hexRGB(t[1]), e = m4.elements, at = pos.length;
      /* 법선에 곱할 행렬(역행렬을 뒤집은 것): 돌린 뒤 크기로 나누면 된다 */
      const sx = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], sy = e[4] * e[4] + e[5] * e[5] + e[6] * e[6], sz = e[8] * e[8] + e[9] * e[9] + e[10] * e[10];
      let y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < g.c; i++) {
        let x = g.p[i * 3], z = g.p[i * 3 + 2]; const y = g.p[i * 3 + 1];
        if (tp !== 1 && y > 0) { x *= tp; z *= tp; }
        const X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
        const a = g.n[i * 3] / sx, b = g.n[i * 3 + 1] / sy, d = g.n[i * 3 + 2] / sz;
        const NX = e[0] * a + e[4] * b + e[8] * d, NY = e[1] * a + e[5] * b + e[9] * d, NZ = e[2] * a + e[6] * b + e[10] * d, l = Math.hypot(NX, NY, NZ) || 1;
        pos.push(X, Y, Z); nor.push(NX / l, NY / l, NZ / l); col.push(c[0], c[1], c[2]);
        if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
      }
      const hh = y1 - y0;                                        // 조각마다 아래쪽을 조금 어둡게(G.assemble과 같은 셈)
      if (hh > 0.02) for (let i = at; i < pos.length; i += 3) { const k = 1 - 0.3 * (1 - (pos[i + 1] - y0) / hh); col[i] *= k; col[i + 1] *= k; col[i + 2] *= k; }
    }
    return { pos: pos, nor: nor, col: col };
  }

  /* ── 종류마다의 모양 ── 놓인 자세로 눕혀 바닥에 붙이고, 바닥에 닿아 보이지 않는 면은 뺀다.
     { geo 손에 들 때 쓰는 원래 모양(가운데가 원점), k 크기 배율, rest 눕힌 자세, hx·hz 바닥에서 차지하는 반너비, h 높이, lv[단계] { p, n, c, t 삼각형 수 }, big 멀리까지 그리는 것 } */
  const SH = {};
  const LIE = { side: [0, 0, Math.PI / 2], back: [-Math.PI / 2, 0, 0], stand: [0, 0, 0] };
  function bakeShape(src, R, k, cx, cy, cz, pair, flat) {
    const n = src.pos.length / 3, P = [], N = [], C = [], keep = [];
    let y0 = 1e9;
    const e = R.elements, tp = new Float32Array(n * 3), tn = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = (src.pos[i * 3] - cx) * k, y = (src.pos[i * 3 + 1] - cy) * k, z = (src.pos[i * 3 + 2] - cz) * k, a = src.nor[i * 3], b = src.nor[i * 3 + 1], c = src.nor[i * 3 + 2];
      tp[i * 3] = e[0] * x + e[4] * y + e[8] * z; tp[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z; tp[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z;
      tp[i * 3 + 1] *= flat;
      tn[i * 3] = e[0] * a + e[4] * b + e[8] * c; tn[i * 3 + 1] = e[1] * a + e[5] * b + e[9] * c; tn[i * 3 + 2] = e[2] * a + e[6] * b + e[10] * c;
      if (tp[i * 3 + 1] < y0) y0 = tp[i * 3 + 1];
    }
    for (let i = 0; i < n; i += 3) if (!(tn[i * 3 + 1] < -0.86 && tn[i * 3 + 4] < -0.86 && tn[i * 3 + 7] < -0.86)) keep.push(i, i + 1, i + 2);
    const one = (dx, dz, a, f) => { const c = Math.cos(a), s = Math.sin(a); for (const i of keep) { const x = tp[i * 3], z = tp[i * 3 + 2], nx = tn[i * 3], nz = tn[i * 3 + 2]; P.push(x * c + z * s + dx, tp[i * 3 + 1] - y0, z * c - x * s + dz); N.push(nx * c + nz * s, tn[i * 3 + 1], nz * c - nx * s); C.push(src.col[i * 3] * f, src.col[i * 3 + 1] * f, src.col[i * 3 + 2] * f); } };
    if (pair) { one(-pair[0], -pair[1], 0.05, 1); one(pair[0], pair[1], pair[2], 0.94); } else one(0, 0, 0, 1);
    const c = P.length / 3, p = new Float32Array(P), nn = new Int8Array(c * 4), cc = new Uint8Array(c * 4);
    for (let i = 0; i < c; i++) {
      for (let j = 0; j < 3; j++) { nn[i * 4 + j] = Math.round(G.clamp(N[i * 3 + j], -1, 1) * 127); cc[i * 4 + j] = Math.round(Math.sqrt(G.clamp(C[i * 3 + j], 0, 1)) * 255); }      // 색은 제곱근으로 적어 어두운 쪽의 결을 살리고 셰이더에서 되돌린다
      cc[i * 4 + 3] = 255;
    }
    return { p: p, n: nn, c: cc, v: c, t: c / 3 };
  }
  /* key: 종류 이름, 끝에 '+'가 붙으면 두 묶음이 나란히 놓인 것 */
  function shape(key) {
    if (SH[key]) return SH[key];
    const two = key.slice(-1) === '+', kind = two ? key.slice(0, -1) : key, I = G.lootInfo(kind), gun = !!G.WEAPONS[kind];
    const geo = two ? shape(kind).geo : (G.gunLoot && G.gunLoot(kind)) || G.assemble(I.parts);
    if (!two) { geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(new THREE.Vector3()); geo.userData.c = c.clone(); geo.translate(-c.x, -c.y, -c.z); geo.computeBoundingBox(); }
    const c = geo.userData.c, lie = LIE[I.lie || 'stand'], R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lie[0], lie[1], lie[2])), sz = geo.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(I.k / 2), a = Math.abs;
    const el = R.elements, hx = a(el[0]) * sz.x + a(el[4]) * sz.y + a(el[8]) * sz.z, fl = I.flat || 1, hy = fl * (a(el[1]) * sz.x + a(el[5]) * sz.y + a(el[9]) * sz.z), hz = a(el[2]) * sz.x + a(el[6]) * sz.y + a(el[10]) * sz.z;
    const pair = two ? (hx > hz ? [0.02, hz + 0.02, 0.32] : [hx + 0.02, 0.02, 0.32]) : null, full = { pos: geo.attributes.position.array, nor: geo.attributes.normal.array, col: geo.attributes.color.array };
    const s = (SH[key] = { key: key, geo: geo, k: I.k, rest: R, hx: hx + (pair ? pair[0] : 0), hz: hz + (pair ? pair[1] : 0), h: hy * 2, big: !!I.big, r2: I.big ? S0.r2 : S0.rs, lv: [] });
    s.lv[0] = bakeShape(full, R, I.k, 0, 0, 0, pair, fl);
    const lim = (gun ? 430 : 300) * (Q ? 0.75 : 1);
    s.lv[1] = s.lv[0].t <= lim * 1.15 ? s.lv[0] : bakeShape(weld(I.parts, 1, two ? lim / 2 : lim), R, I.k, c.x, c.y, c.z, pair, fl);
    s.lv[2] = bakeShape(weld(I.lite || I.parts, 2, (gun || I.big ? 64 : 48) / (two ? 2 : 1)), R, I.k, c.x, c.y, c.z, pair, fl);
    return s;
  }
  D.shape = shape;
  /* 한 자리에 두 묶음 넘게 있으면(탄약) 나란히 놓인 모양 */
  const keyOf = (it) => (it.key !== undefined ? it.key : (it.key = G.lootLook ? G.lootLook(it) : it.kind));

  /* ── 놓인 자세 ── 처음 가까이 갔을 때 한 번 정한다: 눈에 보이는 바닥의 높이, 벽과 가구를 비키는 방향, 비탈의 기울기 */
  /* 건물·가구의 보이는 면 가운데 (x, z)에서 높이 y0~y1 사이의 가장 높은 것(없으면 -1e9) */
  let SP = null;
  D.meshTop = function (x, z, y0, y1) {
    if (!SP || SP.length !== (G.staticGroup ? G.staticGroup.children.length : 0)) { SP = G.staticGroup ? G.staticGroup.children.slice() : []; for (const m of SP) if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); }
    let best = -1e9;
    for (let k = 0; k < SP.length; k++) {
      const g = SP[k].geometry, b = g.boundingBox;
      if (x < b.min.x || x > b.max.x || z < b.min.z || z > b.max.z || y1 < b.min.y || y0 > b.max.y) continue;
      const p = g.attributes.position.array, ix = g.index ? g.index.array : null, n = ix ? ix.length : p.length / 3;
      for (let i = 0; i < n; i += 3) {
        const a = (ix ? ix[i] : i) * 3, c = (ix ? ix[i + 1] : i + 1) * 3, d = (ix ? ix[i + 2] : i + 2) * 3, ax = p[a], bx = p[c], cx = p[d];
        if ((ax > x && bx > x && cx > x) || (ax < x && bx < x && cx < x)) continue;
        const az = p[a + 2], bz = p[c + 2], cz = p[d + 2];
        if ((az > z && bz > z && cz > z) || (az < z && bz < z && cz < z)) continue;
        const w = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
        if (w < 1e-9 && w > -1e-9) continue;
        const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / w, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / w;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const y = u * p[a + 1] + v * p[c + 1] + (1 - u - v) * p[d + 1];
        if (y >= y0 && y <= y1 && y > best) best = y;
      }
    }
    return best;
  };
  const NB = [];
  /* 그 방향으로 놓았을 때 걸리는 것의 수(벽·가구에 박히거나 받침 밖으로 나간 끝) */
  function clash(it, s, yaw, L) {
    const dx = Math.sin(yaw), dz = Math.cos(yaw), long = s.hz >= s.hx, a = long ? s.hz : s.hx, b = long ? s.hx : s.hz, ux = long ? dx : dz, uz = long ? dz : -dx;
    let n = 0;
    for (const k of [-0.95, -0.5, 0.5, 0.95]) for (const w of [-1, 1]) {
      const x = it.x + ux * a * k + uz * b * w * 0.8, z = it.z + uz * a * k - ux * b * w * 0.8;
      let held = false;
      for (let i = 0; i < L.length; i++) { const q = L[i]; if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) continue; if (q.y1 > it.y + 0.05 && q.y0 < it.y + s.h) n += 2; else if (Math.abs(q.y1 - it.y) < 0.06) held = true; }
      if (it.up && !held) n += 1;
    }
    return n;
  }
  const hash = (n) => { let h = Math.imul(n | 0, 374761393) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function settle(it, s, near) {
    const P = it.pose || (it.pose = { x: 0, y: 0, z: 0, yaw: 0, q: new THREE.Quaternion(), n: 0, tilt: false });
    const g = G.heightAt(it.x, it.z), land = it.y - g < 0.06, r = Math.max(s.hx, s.hz) + 0.05, base = hash(it.id) * 6.2832;
    P.x = it.x; P.z = it.z; P.sy = it.y; P.n = near ? 2 : 1;
    it.up = false;
    const L = G.nearBoxes(it.x - r, it.x + r, it.z - r, it.z + r, NB, true);
    if (!land) for (let i = 0; i < L.length; i++) { const b = L[i]; if (Math.abs(b.y1 - it.y) < 0.05 && b.y1 - g > 0.3 && it.x >= b.x0 && it.x <= b.x1 && it.z >= b.z0 && it.z <= b.z1 && b.x1 - b.x0 < 5 && b.z1 - b.z0 < 5) it.up = true; }      // 책상·궤짝 위
    /* 방향: 둘레에 상자가 있으면 벽과 나란하게(조금 비뚤게), 트인 땅이면 아무 쪽이나 */
    let best = base, bn = 1e9;
    if (L.length) for (let k = 0; k < 8 && bn > 0; k++) { const y = Math.floor(base / 1.5708 + k) * 1.5708 + (hash(it.id * 7 + (k >> 2)) - 0.5) * (k < 4 ? 0.7 : 0.16), n = clash(it, s, y, L); if (n < bn) { bn = n; best = y; } }
    P.yaw = best;
    /* 눈에 보이는 바닥: 마루나 깔개가 땅보다 조금 높으면 그 위에 */
    let y = it.y;
    if (near || !land) {
      const t = D.meshTop(it.x, it.z, it.y - 0.24, it.y + 0.2);
      if (t > -1e8) { if (it.up) { if (Math.abs(t - it.y) < 0.05) y = t; } else if (t > y || !land) y = t; }
    }
    if (y < g) y = g;
    P.y = y + 0.004;
    P.q.setFromAxisAngle(UP, P.yaw); P.tilt = false;
    if (y - g < 0.05) { const S = G.slopeAt(it.x, it.z); if (S.g > 0.03) { v0.set(-S.x, 1, -S.z).normalize(); P.q.premultiply(q1.setFromUnitVectors(UP, v0)); P.tilt = true; } }
    return P;
  }
  /* 물자 하나의 자리: 가운데 높이(바닥에서) */
  G.lootMid = (it) => { const s = SH[keyOf(it)] || shape(keyOf(it)); return s.h / 2 + (it.pose && it.pose.sy === it.y ? it.pose.y - it.y : 0); };

  /* ── 꼭짓점 묶음 ── 한 메시의 꼭짓점 자리를 구역으로 나눠 쓴다. 물자마다 이어진 한 토막을 차지하고, 빠지면 뒤를 당긴다 */
  function batch(maxTri, mat, cast) {
    const n = maxTri * 3, g = new THREE.BufferGeometry(), B = { g: g, n: n, lo: 1e9, hi: 0, p: new Float32Array(n * 3), nn: new Int8Array(n * 4), c: new Uint8Array(n * 4) };
    const at = (k, a, s, norm) => { const t = new THREE.BufferAttribute(a, s, norm); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, t); return t; };
    B.at = [at('position', B.p, 3, false), at('normal', B.nn, 4, true), at('color', B.c, 4, true)];
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    g.setDrawRange(0, 0);
    const m = (B.m = new THREE.Mesh(g, mat)); m.frustumCulled = false; m.castShadow = !!cast; m.visible = false; m.matrixAutoUpdate = false;
    m.onBeforeRender = () => { B.lo = 1e9; B.hi = 0; };          // 여기 오기 전에 바뀐 데가 그래픽 칩에 올라갔다
    G.scene.add(m);
    return B;
  }
  const region = (B, start, max) => ({ B: B, s: start, max: max, n: 0, L: [] });
  function flush(B) {
    if (B.hi <= B.lo) return;
    for (const a of B.at) { a.updateRange.offset = B.lo * a.itemSize; a.updateRange.count = (B.hi - B.lo) * a.itemSize; a.needsUpdate = true; }
  }
  /* 남길 것만 앞으로 당겨 모은다. ok(물자, 토막)이 거짓이면 뺀다 */
  function sweep(R, ok) {
    const B = R.B, L = R.L;
    let w = 0, n = 0;
    for (let i = 0; i < L.length; i++) {
      const c = L[i];
      if (!ok(c.it, c)) { c.it = null; POOL.push(c); continue; }
      if (c.o !== n) {
        const a = R.s + c.o, b = R.s + n, e = a + c.v;
        B.p.copyWithin(b * 3, a * 3, e * 3); B.nn.copyWithin(b * 4, a * 4, e * 4); B.c.copyWithin(b * 4, a * 4, e * 4);
        if (b < B.lo) B.lo = b; if (b + c.v > B.hi) B.hi = b + c.v;
        c.o = n;
      }
      n += c.v; L[w++] = c;
    }
    L.length = w; R.n = n;
  }
  const POOL = [];
  /* 물자 하나를 구역 끝에 굽는다 */
  function bake(R, it, s, lv) {
    const g = s.lv[lv], B = R.B, P = it.pose;
    if (R.n + g.v > R.max) return false;
    const o = R.s + R.n, p = B.p, nn = B.nn, sp = g.p, sn = g.n, q = P.q, x = q.x, y = q.y, z = q.z, w = q.w;
    const m0 = 1 - 2 * (y * y + z * z), m1 = 2 * (x * y + z * w), m2 = 2 * (x * z - y * w), m3 = 2 * (x * y - z * w), m4a = 1 - 2 * (x * x + z * z), m5 = 2 * (y * z + x * w), m6 = 2 * (x * z + y * w), m7 = 2 * (y * z - x * w), m8 = 1 - 2 * (x * x + y * y), X = P.x, Y = P.y, Z = P.z;
    for (let i = 0, j = o * 3, k = 0, l = o * 4, e = g.v; i < e; i++, j += 3, k += 3, l += 4) {
      const a = sp[k], b = sp[k + 1], c = sp[k + 2], h = i * 4, na = sn[h], nb = sn[h + 1], nc = sn[h + 2];
      p[j] = m0 * a + m3 * b + m6 * c + X; p[j + 1] = m1 * a + m4a * b + m7 * c + Y; p[j + 2] = m2 * a + m5 * b + m8 * c + Z;
      nn[l] = m0 * na + m3 * nb + m6 * nc; nn[l + 1] = m1 * na + m4a * nb + m7 * nc; nn[l + 2] = m2 * na + m5 * nb + m8 * nc;
    }
    B.c.set(g.c, o * 4);
    const c = POOL.pop() || { it: null, o: 0, v: 0, lv: 0, x: 0, y: 0, z: 0, key: '' };
    c.it = it; c.o = R.n; c.v = g.v; c.lv = lv; c.x = it.x; c.y = it.y; c.z = it.z; c.key = s.key;
    R.L.push(c); R.n += g.v;
    if (o < B.lo) B.lo = o; if (o + g.v > B.hi) B.hi = o + g.v;
    return true;
  }

  /* ── 재질 ── 쇠붙이가 반짝이고, 옅은 빛띠가 물자 위를 천천히 훑고 지나가 어두운 방 안에서도 눈에 들어온다 */
  const uT = { value: 0 };
  function material(raw) {                                       // raw: 색이 제곱근으로 적히지 않은 원래 모양(손에 드는 총의 모양)에 쓴다
    const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 40, specular: 0x3a3a3a });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.lootT = uT;
      sh.vertexShader = 'varying vec3 vLw;\n' + sh.vertexShader.replace('#include <color_vertex>', raw ? '#include <color_vertex>' : '#include <color_vertex>\nvColor.rgb *= vColor.rgb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLw = transformed;');
      sh.fragmentShader = 'varying vec3 vLw;\nuniform float lootT;\n' + sh.fragmentShader.replace('#include <output_fragment>', [
        'float lw = fract(dot(vLw, vec3(0.31, 0.16, 0.27)) - lootT * 0.19);',
        'float lb = smoothstep(0.0, 0.035, lw) * smoothstep(0.075, 0.035, lw), lr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.5);',
        'outgoingLight += diffuseColor.rgb * 0.1 + vec3(0.085, 0.082, 0.07) * lb + vec3(0.035, 0.037, 0.04) * lr;', '#include <output_fragment>'].join('\n'));
    };
    mat.customProgramCacheKey = () => (raw ? 'lootraw' : 'loot');
    return mat;
  }
  D.rawMat = () => D.raw || (D.raw = material(true));

  /* ── 옅은 그늘 ── 물자 밑 바닥의 부드러운 그림자. 방향대로 길쭉하다 */
  let blob, kA = null;
  function initBlob() {
    const S = 32, px = new Uint8Array(S * S * 4);
    for (let i = 0; i < S * S; i++) { const x = ((i % S) + 0.5) / S * 2 - 1, y = (((i / S) | 0) + 0.5) / S * 2 - 1, d = Math.min(1, Math.hypot(x, y)); px[i * 4 + 3] = 255 * Math.pow(1 - d, 1.25); }
    const t = new THREE.DataTexture(px, S, S, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    blob = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), S0.nk);
    blob.frustumCulled = false; blob.count = 0; blob.visible = false; blob.renderOrder = -1; blob.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.scene.add(blob);
  }
  function shade(it, s, n) {
    const P = it.pose;
    m4.compose(v1.set(P.x, P.y + 0.012, P.z), P.q, v2.set(s.hx * 2 + 0.16, 1, s.hz * 2 + 0.16)); m4.toArray(blob.instanceMatrix.array, n * 16);
  }

  /* ── 빛기둥 ── 멀리서도 어디에 무엇이 있는지 알려 준다. 카메라를 보는 얇은 종이 한 장(삼각형 여섯).
     굵기·높이가 종류를 말한다: 무기 가늘고 높게, 회복 굵게, 방탄 가장 굵게. 지붕 밑의 흔한 물자는 방 안 높이까지만 */
  let beam, bA, bS, bC;
  function initBeam() {
    const g = new THREE.InstancedBufferGeometry(), pos = [], idx = [], K = [[0, 0.55], [0.17, 1], [0.6, 0.72], [1, 0]];
    for (const k of K) pos.push(-0.5, k[0], k[1], 0.5, k[0], k[1]);
    for (let i = 0; i < K.length - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const at = (k, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(S0.nb * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    bA = at('aP', 3); bS = at('aS', 3); bC = at('aC', 3); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: ['attribute vec3 aP, aS, aC; varying vec3 vC; varying vec2 vU;', 'void main() {',
        '  vec4 c = modelViewMatrix * vec4(aP, 1.0); float d = length(c.xyz);',
        '  vec3 up = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), sd = normalize(cross(up, c.xyz) + vec3(1e-5));',
        '  float w = max(aS.x * clamp(d / 48.0, 0.28, 1.0), d * 0.0013), k = smoothstep(5.0, 14.0, d) * (1.0 - smoothstep(aS.z * 0.72, aS.z, d));',
        '  vC = aC * position.z * k; vU = vec2(position.x * 2.0, 0.0);',
        '  gl_Position = projectionMatrix * vec4(c.xyz + up * (position.y * aS.y) + sd * (position.x * w * 1.7), 1.0);',
        '  if (k <= 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);', '}'].join('\n'),
      fragmentShader: ['varying vec3 vC; varying vec2 vU;', 'void main() {', '  gl_FragColor = vec4(vC * 0.5 * (1.0 - vU.x * vU.x * 0.85), 1.0);', '  #include <tonemapping_fragment>', '  #include <encodings_fragment>', '}'].join('\n') });
    beam = new THREE.Mesh(g, mat); beam.frustumCulled = false; beam.visible = false; beam.matrixAutoUpdate = false; G.scene.add(beam);
  }
  function setBeam(it, B, n) {
    if (it.roof === undefined) it.roof = G.rayBoxes(it.x, it.y + 0.9, it.z, 0.0007, 1, 0.0007, 7);
    const h = 3 * B.h, c = B.c, low = it.roof < 7 && !B.top ? Math.min(h, it.roof + 0.7) : h, a = bA.array, b = bS.array, d = bC.array, k = n * 3;
    a[k] = it.x; a[k + 1] = it.y + 0.25; a[k + 2] = it.z; b[k] = 0.07 * B.w; b[k + 1] = low; b[k + 2] = B.far * S0.bk; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2];
  }

  /* ── 매 프레임 ── */
  let near, far, RN, RC, RF, ready = false, stale = true, more = false, cullT = 0;
  const C = [], FN = [], byD = (a, b) => a.d2 - b.d2;               // FN: 따로 그리는(마감을 바른) 물자와 그 자리
  D.touch = () => { stale = true; };
  D.stat = { ms: 0, max: 0, bakes: 0, last: 0 };
  D.init = function () {
    const mat = material(), cast = S0.cast > 0;
    near = batch(S0.near, mat, false); far = batch(S0.cast + S0.far, mat, cast);
    RN = region(near, 0, S0.near * 3); RC = region(far, 0, S0.cast * 3); RF = region(far, S0.cast * 3, S0.far * 3);
    if (cast) {                                                  // 그림자를 그릴 때는 가까운 것의 가벼운 모양만, 화면에는 먼 것만 그린다(메시는 하나다)
      const m = far.m, b0 = m.onBeforeRender;
      m.onBeforeRender = () => { b0(); far.g.setDrawRange(RF.s, RF.n); };
      m.onAfterRender = () => { far.g.setDrawRange(0, RC.n); };
    }
    initBlob(); initBeam(); ready = true;
    /* 모양은 미리 만들어 둔다: 한 프레임에 하나씩(대기실에서 다 끝나고, 바로 시작했으면 비행선에 타고 있는 동안 끝난다) */
    const L = G.lootKinds();
    let i = 0;
    G.on('tick', () => { if (i < L.length) { const k = L[i++]; shape(k); if (/^am/.test(k)) shape(k + '+'); } });
  };
  D.clear = function () { if (!ready) return; const no = () => false; sweep(RN, no); sweep(RC, no); sweep(RF, no); stale = true; };

  const want = (lv) => (it, c) => it.w === lv && it.wd === stamp && c.lv === lv && c.x === it.x && c.y === it.y && c.z === it.z && c.key === it.key;
  const okN = (it, c) => (it.w === 0 || it.w === 1) && !it.fin && it.wd === stamp && c.lv === it.w && c.x === it.x && c.y === it.y && c.z === it.z && c.key === it.key;
  const okC = (it, c) => (it.w === 0 || it.w === 1) && it.wd === stamp && c.x === it.x && c.y === it.y && c.z === it.z && c.key === it.key;
  const okF = want(2);
  let stamp = 0;
  function select() {
    const L = G.items, R2 = S0.r2 * S0.r2;
    let nc = 0, nb = 0, nk = 0, nt = 0, ft = 0, ct = 0, made = false, late = false;
    stamp++; more = false;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < L.length; i++) {
      const it = L[i], dx = it.x - cam.x, dy = it.y - cam.y, dz = it.z - cam.z, d2 = dx * dx + dy * dy + dz * dz;
      if (pass === 0) { it.d2 = d2; if (d2 < R2) { let s = SH[keyOf(it)]; if (!s && !made) { s = shape(it.key); made = true; } if (!s) late = true; else if (d2 < s.r2 * s.r2) C[nc++] = it; } }      // 아직 만들지 않은 모양은 한 프레임에 하나만 만든다: 나머지는 다음 프레임에 나타난다
      if ((pass === 0) === (d2 < 6400) && nb < S0.nb && d2 > 20) { const B = G.lootBeam(it.kind), f = B.far * S0.bk; if (d2 < f * f) setBeam(it, B, nb++); }      // 가까운 것의 빛기둥부터 채운다
    }
    C.length = nc; C.sort(byD); FN.length = 0; if (D.finBegin) D.finBegin();
    for (let i = 0; i < nc; i++) {
      const it = C[i], s = SH[it.key], d = Math.sqrt(it.d2), l = s.lv, was = it.wd === stamp - 1 ? it.w : 3;
      let w = 2;
      if (d < S0.r1 + (was < 2 ? 1.2 : 0)) { w = d < S0.r0 + (was === 0 ? 0.6 : 0) && nt + l[0].t < S0.near * 0.86 ? 0 : 1; if (l[0] === l[1]) w = 0; if (nt + l[w].t > S0.near) w = 2; }
      if (w < 2) nt += l[w].t; else { if (ft + l[2].t > S0.far) { it.w = 3; it.wd = stamp; continue; } ft += l[2].t; }
      it.w = w; it.wd = stamp; it.fin = w < 2 && !!it.skin && !!D.fin && D.fin(it);      // 마감을 바른 총은 가까이에서 skins.js가 따로 그린다
      if (it.fin) FN.push(it, it.x, it.y, it.z);
    }
    if (D.finEnd) D.finEnd();
    sweep(RN, okN); sweep(RC, okC); sweep(RF, okF);
    /* 새로 들어온 것을 굽는다: 가까운 것부터, 정해 둔 시간까지만(나머지는 다음 프레임) */
    const t0 = performance.now();
    for (let i = 0; i < RN.L.length; i++) RN.L[i].it.bn = stamp;
    for (let i = 0; i < RC.L.length; i++) RC.L[i].it.bc = stamp;
    for (let i = 0; i < RF.L.length; i++) RF.L[i].it.bf = stamp;
    for (let i = 0; i < nc; i++) {
      const it = C[i], s = SH[it.key], w = it.w;
      if (w > 2) continue;
      if (!it.pose || it.pose.sy !== it.y || it.pose.x !== it.x || it.pose.z !== it.z || (w < 2 && it.pose.n < 2)) settle(it, s, w < 2);
      if (w < 2) {
        if (it.bn !== stamp && !it.fin) { bake(RN, it, s, w); D.stat.bakes++; }
        if (S0.cast && it.bc !== stamp && ct < S0.cast) { bake(RC, it, s, 2); }
        ct += s.lv[2].t;
      } else if (it.bf !== stamp) { bake(RF, it, s, 2); D.stat.bakes++; }
      if (nk < S0.nk && it.d2 < S0.rk * S0.rk) shade(it, s, nk++);
      if (performance.now() - t0 > S0.ms) { more = i < nc - 1; if (more) break; }
    }
    near.g.setDrawRange(0, RN.n); near.m.visible = RN.n > 0;
    if (S0.cast) far.g.setDrawRange(0, RC.n); else far.g.setDrawRange(RF.s, RF.n);
    far.m.visible = RF.n + RC.n > 0;
    flush(near); flush(far);
    if (late) more = true;
    if (!more || nk > blob.count) { blob.count = nk; blob.visible = nk > 0; }
    if (nk) { blob.instanceMatrix.updateRange.count = nk * 16; blob.instanceMatrix.needsUpdate = true; }
    beam.geometry.instanceCount = nb; beam.visible = nb > 0;
    if (nb) for (const a of [bA, bS, bC]) { a.updateRange.count = nb * 3; a.needsUpdate = true; }
  }
  D.tick = function (dt, now) {
    if (!ready) return;
    uT.value = now % 600;
    if (!D.on) { near.m.visible = far.m.visible = blob.visible = beam.visible = false; return; }
    if (!stale && !more && RN.L.length) for (let i = 0; i < RN.L.length; i++) { const c = RN.L[i]; if (!c.it.alive || c.y !== c.it.y || c.x !== c.it.x || c.z !== c.it.z) { stale = true; break; } }      // 손에 쥐어 든 것(VR)은 바로 사라져야 한다
    if (!stale && !more) for (let i = 0; i < FN.length; i += 4) { const f = FN[i]; if (!f.alive || f.x !== FN[i + 1] || f.y !== FN[i + 2] || f.z !== FN[i + 3]) { stale = true; break; } }
    if ((cullT -= dt) > 0 && !stale && !more) return;
    cullT = 0.25; stale = false;
    G.camera.getWorldPosition(cam);
    const t = performance.now(); select(); const ms = performance.now() - t;
    D.stat.last = ms; if (ms > D.stat.max) D.stat.max = ms;
  };
  /* 시험용: 지금 그리고 있는 것 */
  D.stats = () => ({ near: RN.n / 3, far: RF.n / 3, cast: RC.n / 3, items: [RN.L.length, RF.L.length, RC.L.length], beams: beam.geometry.instanceCount, blobs: blob.count, draws: (RN.n > 0) + (RF.n > 0 || RC.n > 0) + (RC.n > 0) + (blob.count > 0) + (beam.geometry.instanceCount > 0), tris: Math.round((RN.n + RF.n + RC.n) / 3 + blob.count * 2 + beam.geometry.instanceCount * 6), last: D.stat.last, max: D.stat.max, bakes: D.stat.bakes, more: more });

  /* 다른 파일이 물자의 모양을 빌려 쓸 때(VR에서 손에 집기, 가리킨 물자의 테): { geometry, count, getMatrixAt } */
  const INST = {};
  G.lootInst = function (it) {
    const s = shape(keyOf(it).replace('+', '')), o = INST[it.kind] || (INST[it.kind] = { geometry: null, count: 1e9, visible: true, it: null, getMatrixAt: function (n, m) {
      const i = this.it, sh = SH[this.key], P = i.pose && i.pose.x === i.x && i.pose.z === i.z ? i.pose : settle(i, sh, true);
      m.copy(sh.rest).premultiply(m4.makeRotationFromQuaternion(P.q)).scale(v2.set(sh.k, sh.k, sh.k)); v0.set(0, sh.h / 2, 0).applyQuaternion(P.q); m.setPosition(P.x + v0.x, P.y + v0.y, P.z + v0.z);
      return m;
    } });
    o.geometry = s.geo; o.it = it; o.key = s.key;
    return o;
  };
})();
