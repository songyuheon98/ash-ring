/* 개발용(page.html에 넣지 않는다): 장소 검사기와 사진 모음. dbg.js를 먼저 불러온다.
   placeTest('port')        → 물자 자리·길 찾기·층계·상자·삼각형 수를 재고 이상한 곳을 알린다
   await sheet('port')      → 여섯 방향 사진을 한 장(1920×1080)에 모아 shots/<접두어>_port.jpg로 저장한다. sheet('port', { n: 'p10', eye: [[x, z, x2, z2], …], inside: true })
   await views('p10_x', [[ex, ey, ez, tx, ty, tz, fov], …]) → 아무 자리에서나 여섯 장까지 한 장에. ey·ty를 null로 주면 그 자리 땅에서 1.6 m */
(function () {
  const G = window.G, r1 = (v) => Math.round(v * 10) / 10;
  const area = (id) => { const P = G.poiById[id], hx = P.hx || P.r || 40, hz = P.hz || P.r || 40; return { P: P, x0: P.x - hx * 1.35 - 12, x1: P.x + hx * 1.35 + 12, z0: P.z - hz * 1.35 - 12, z1: P.z + hz * 1.35 + 12 }; };
  const inA = (A, x, z) => x > A.x0 && x < A.x1 && z > A.z0 && z < A.z1;

  /* 상자 겨냥이 아니라 몸이 설 수 있는지: 발 y에 선 사람(반지름 0.28)이 어떤 상자에도 끼지 않는가 */
  const fits = (x, z, y) => { const q = { x: x, z: z }; return !G.pushOut(q, y, 0.28); };

  window.placeTest = function (id, o) {
    const A = o || area(id), out = { id: id, size: [r1(A.x1 - A.x0), r1(A.z1 - A.z0)] }, bad = [];
    /* 들어오는 길: 이 장소를 지나거나 가장 가까운 길의 점, 없으면 가장자리 네 곳 */
    const P = A.P || { x: (A.x0 + A.x1) / 2, z: (A.z0 + A.z1) / 2 };
    let st = null, best = 1e9;
    for (const p of G.PATHS) for (const q of p) { const d = Math.hypot(q[0] - P.x, q[1] - P.z), e = Math.abs(d - (P.r || 40)); if (d < (P.r || 40) * 1.6 + 30 && e < best && fits(q[0], q[1], G.floorAt(q[0], q[1]))) { best = e; st = { x: q[0], z: q[1] }; } }
    if (!st) for (let a = 0; a < 6.28 && !st; a += 0.4) { const x = P.x + Math.cos(a) * ((P.r || 30) + 10), z = P.z + Math.sin(a) * ((P.r || 30) + 10); if (G.floorAt(x, z) > 0.3 && fits(x, z, G.floorAt(x, z))) st = { x: x, z: z }; }
    out.from = st && [r1(st.x), r1(st.z)];
    /* 물자 자리 */
    const S = G.lootSpots.filter((s) => inA(A, s.x, s.z));
    let up = 0, ok = 0;
    for (const s of S) {
      const g = G.floorAt(s.x, s.z), y = s.y === undefined ? g : s.y, at = [r1(s.x), r1(y), r1(s.z)];
      if (g < -0.2 && s.y === undefined) { bad.push(['물속', at]); continue; }
      if (!fits(s.x, s.z, y)) { bad.push(['상자에 낌', at]); continue; }
      if (Math.abs(G.standAt(s.x, s.z, y + 0.2) - y) > 0.3) { bad.push(['허공 또는 바닥 밑', at, r1(G.standAt(s.x, s.z, y + 0.2) - y)]); continue; }
      if (y > g + 0.5) { up++; const b = (G.blds || []).find((b) => s.x > b.x0 && s.x < b.x1 && s.z > b.z0 && s.z < b.z1); if (b) { const f = Math.round((y - b.y) / b.h), has = G.stairs.filter((q) => G.blds[q.b] === b).length; if (f > has) bad.push(['층계가 닿지 않는 층', at]); } ok++; continue; }
      if (!st) continue;
      const path = G.navPath(st.x, st.z, s.x, s.z), e = path && path.length ? path[path.length - 1] : null, d = e ? Math.hypot((e.x !== undefined ? e.x : e[0]) - s.x, (e.z !== undefined ? e.z : e[1]) - s.z) : 99;
      if (!path || path.part || d > 1.5) bad.push(['봇이 걸어서 못 감', at, r1(d)]); else ok++;
    }
    Object.assign(out, { loot: S.length, upstairs: up, ok: ok, bad: bad.slice(0, 14), nBad: bad.length });
    /* 건물의 문: 문 앞 바깥쪽과 안쪽에 사람이 설 수 있는가 */
    const doors = [];
    for (const b of G.blds || []) {
      if (!inA(A, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)) continue;
      for (const q of b.doors) {
        if (q.f) continue;
        const ns = q.s === 'n' || q.s === 's', k = q.s === 'n' || q.s === 'w' ? -1 : 1, mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2;
        for (const e of [1.0, -0.9]) { const x = ns ? mx + q.c : (k < 0 ? b.x0 : b.x1) + k * e, z = ns ? (k < 0 ? b.z0 : b.z1) + k * e : mz + q.c, y = e > 0 ? G.standAt(x, z, b.y + 0.3) : b.y + 0.06; if (!fits(x, z, y)) doors.push([e > 0 ? '문 앞이 막힘' : '문 안이 막힘', q.s, r1(x), r1(z)]); if (e > 0 && b.y - y > 0.6) doors.push(['문턱이 높음', r1(b.y - y), r1(x), r1(z)]); }
      }
    }
    out.doors = doors;
    /* 들보다: 상자·건물·그리는 양 */
    out.boxes = G.nearBoxes(A.x0, A.x1, A.z0, A.z1, [], true).length;
    out.blds = (G.blds || []).filter((b) => inA(A, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)).length + G.houses.filter((h) => inA(A, h.cx, h.cz)).length;
    const tri = [0, 0, 0];
    G.staticGroup.children.forEach((m) => { const p = m.geometry.attributes.position, c = m.castShadow ? 0 : G.staticReach(m) < 100 ? 2 : 1; const ix = m.geometry.index, n = ix ? ix.count : p.count; for (let i = 0; i < n; i += 3) { const v = ix ? ix.getX(i) : i; if (inA(A, p.getX(v), p.getZ(v))) tri[c]++; } });
    out.tris = { outside: tri[0], small: tri[1], inside: tri[2] };
    out.cars = (G.carSpots || []).filter((c) => inA(A, c.x, c.z)).length;
    return out;
  };

  /* 그림자 영역(110 m 네모)을 보는 자리로 옮긴다 */
  function sunTo(x, z) {
    const s = G.scene.children.find((o) => o.isDirectionalLight), y = Math.max(0, G.heightAt(x, z)), d = s.position.clone().sub(s.target.position);
    s.target.position.set(x, y, z); s.position.copy(s.target.position).add(d); s.target.updateMatrixWorld(true); s.updateMatrixWorld(true); G.renderer.shadowMap.needsUpdate = true;
  }

  /* 사진 여러 장을 한 장에 모은다 */
  window.views = async function (name, list, cols) {
    const n = Math.min(list.length, 6), C = cols || (n > 4 ? 3 : n > 1 ? 2 : 1), R = Math.ceil(n / C), W = Math.floor(1920 / C), H = Math.round((W * 9) / 16), cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = W * C; cv.height = H * R;
    const src = G.renderer.domElement;
    for (let i = 0; i < n; i++) {
      const v = list[i], ey = v[1] === null ? G.standAt(v[0], v[2], 400) * 0 + G.floorAt(v[0], v[2]) + 1.6 : v[1], ty = v[4] === null ? G.floorAt(v[3], v[5]) + 1.4 : v[4];
      window.cam2.fov = v[6] || 60; window.cam2.position.set(v[0], ey, v[2]); window.cam2.lookAt(v[3], ty, v[5]);
      sunTo(v[1] === null ? (v[0] * 2 + v[3]) / 3 : v[3], v[1] === null ? (v[2] * 2 + v[5]) / 3 : v[5]);
      window.shot();
      const k = Math.max(W / src.width, H / src.height), sw = W / k, sh = H / k;
      g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, (i % C) * W, Math.floor(i / C) * H, W, H);
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect((i % C) * W, Math.floor(i / C) * H, 26, 22); g.fillStyle = '#fff'; g.font = '700 16px sans-serif'; g.fillText(String(i + 1), (i % C) * W + 8, Math.floor(i / C) * H + 17);
    }
    const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.86));
    const s = await fetch('/shot?n=' + name, { method: 'POST', body: blob }).then((r) => r.status);
    return [name, s, 'calls ' + G.renderer.info.render.calls, 'tris ' + G.renderer.info.render.triangles];
  };
  window.sheet = async function (id, o) {
    o = o || {};
    const A = area(id), P = A.P, R = Math.max(P.hx || P.r || 30, P.hz || P.r || 30), y = Math.max(P.y || 0, 0.5), d = R * 1.35 + 14, L = [];
    L.push([P.x + d * 0.75, y + R * 0.75 + 9, P.z + d * 0.85, P.x, y + 1, P.z, 58], [P.x - d * 0.85, y + R * 0.6 + 8, P.z - d * 0.75, P.x, y + 1, P.z, 58], [P.x, y + R * 2.0 + 22, P.z + 0.5, P.x, y, P.z, 58]);
    const eye = o.eye || [[P.x + R * 0.95, P.z + R * 0.5, P.x - R * 0.2, P.z - R * 0.1], [P.x - R * 0.9, P.z - R * 0.45, P.x + R * 0.2, P.z + R * 0.1], [P.x + 3, P.z + 4, P.x - R * 0.5, P.z - R * 0.6]];
    for (const e of eye.slice(0, 3)) L.push([e[0], null, e[1], e[2], null, e[3], 72]);
    return window.views((o.n || 'x') + '_' + id, L, 3);
  };
})();
