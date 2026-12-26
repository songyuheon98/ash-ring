/* 잿빛 고리 · places1t — 처음부터 있던 아홉 곳(마을·폐창고·선착장·등대·바람 언덕·관측소·산장·초소·분화구)이 같이 쓰는 연장.
   G.o1('village', 씨앗)이 그 장소 한가운데를 (0, 0)으로 하는 연장 묶음을 준다: 땅에 붙는 상자, 비스듬한 각재와 관, 글씨 간판, 전봇대와 전선, 부두·창고·마당의 살림 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, PAINT = T.plaster;      // PAINT: 칠한 쇠(골 무늬 없음). T.steel은 골판 무늬라 컨테이너·층계·바닥판에만 쓴다
  const C = (G.O1C = { RUST: 0x7a4a30, STEEL: 0x8b9294, DARK: 0x33383b, RUBBER: 0x1d1e20, WOOD: 0x86684a, PLANK: 0x9a7a52, CONC: 0x8f9088, YEL: 0xc9922a, WHITE: 0xdcdcd2, BLUE: 0x2f5d8a, TEAL: 0x2f6f73, OLIVE: 0x59633f, BASALT: 0x837c75, RED: 0xa5432e, SAND: 0xa39a7c });
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const shade = (c, k) => (Math.min(255, ((c >> 16) & 255) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k);
  C.shade = shade;

  /* ── 간판 ── 글씨를 캔버스 한 장에 모아 그리고, 장소마다 메시 하나로 붙인다. bg가 null이면 글씨만(바탕은 투명) */
  const signs = [];
  G.on('init', function () {
    if (!signs.length || G.signsO1) return;
    const W = G.isQuest ? 1024 : 2048, H = W, K = G.isQuest ? 38 : 76, cv = document.createElement('canvas'), g = cv.getContext('2d'), done = new Map(), sets = new Map(), draw = [];
    cv.width = W; cv.height = H;
    let cx = 3, cy = 3, row = 0;
    const FONT = "'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',sans-serif";
    const fit = (txt, px, wt, room) => { g.font = wt + ' ' + px + 'px ' + FONT; const m = g.measureText(txt).width; if (m > room) { px *= room / m; g.font = wt + ' ' + px + 'px ' + FONT; } };
    const cell = (s) => {
      const id = [s.t, s.sub, s.bg, s.fg, (s.w / s.h).toFixed(2)].join('|');
      if (done.has(id)) return done.get(id);
      const L = s.t.split('\n'), h = Math.round(K * G.clamp(s.h * (L.length > 1 ? 1.2 : 1), 0.55, 2.2)), w = Math.min(W - 6, Math.round((h * s.w) / s.h));
      if (cx + w + 3 > W) { cx = 3; cy += row + 4; row = 0; }
      const q = { x: cx, y: cy, w: w, h: h }, r = G.mulberry(id.length * 131 + w);
      cx += w + 4; row = Math.max(row, h); done.set(id, q);
      draw.push(() => {
      if (s.bg) { g.fillStyle = s.bg; g.fillRect(q.x - 1, q.y - 1, w + 2, h + 2); }
      if (s.edge) { g.strokeStyle = s.edge; g.lineWidth = Math.max(2, h * 0.045); g.strokeRect(q.x + h * 0.06, q.y + h * 0.06, w - h * 0.12, h - h * 0.12); }
      g.fillStyle = s.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      const main = s.sub ? 0.62 : 0.94;
      L.forEach((t, i) => { fit(t, (h * main * 0.78) / L.length, 800, w * 0.9); g.fillText(t, q.x + w / 2, q.y + h * 0.04 + (h * main * (i + 0.5)) / L.length); });
      if (s.sub) { fit(s.sub, h * 0.24, 700, w * 0.9); g.fillText(s.sub, q.x + w / 2, q.y + h * 0.8); }
      if (s.bg) {                                              // 빗물에 흘러내린 녹, 벗겨진 칠, 위쪽에 앉은 재
        g.fillStyle = '#4a3420'; for (let i = 0; i < 10; i++) { g.globalAlpha = 0.1 + r() * 0.14; g.fillRect(q.x + r() * w, q.y + r() * h * 0.4, 1 + r() * 2.5, h * (0.2 + r() * 0.6)); }
        g.fillStyle = '#8d8678'; g.globalAlpha = 0.35; for (let i = 0; i < 12; i++) g.fillRect(q.x + r() * w, q.y + r() * h, 1 + r() * h * 0.12, 1 + r() * h * 0.05);
        g.globalAlpha = 1;
      }
      });
      return q;
    };
    for (const s of signs) {
      const q = cell(s), a = sets.get(s.key) || { p: [], u: [], n: [] }, ns = s.f === 'n' || s.f === 's', up = s.f === 'u', d = s.f === 's' || s.f === 'e' ? 1 : -1;
      sets.set(s.key, a);
      const rx = ns ? d : 0, rz = ns ? 0 : -d, hw = s.w / 2, hh = s.h / 2, u0 = q.x / W, u1 = (q.x + q.w) / W, v0 = 1 - (q.y + q.h) / H, v1 = 1 - q.y / H;
      const P = (k, v) => (up ? [s.x + k * hw, s.y, s.z - v * hh] : [s.x + rx * k * hw, s.y + v * hh, s.z + rz * k * hw]);
      for (const c of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, -1, u0, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { a.p.push.apply(a.p, P(c[0], c[1])); a.u.push(c[2], c[3]); a.n.push(up || ns ? 0 : d, up ? 1 : 0, ns ? d : 0); }
    }
    const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = G.isQuest ? 2 : 8;
    G.late(function* () { for (const f of draw) { f(); yield; } tex.needsUpdate = true; });
    const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.4, color: 0xbdbdbd, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    if (G.cloudify) G.cloudify(mat);
    G.signsO1 = []; G.signsO1.used = +((cy + row) / H).toFixed(2);
    sets.forEach((a) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(a.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(a.u, 2));
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; G.scene.add(m); G.signsO1.push(m);
    });
  });

  G.o1 = function (id, seed) {
    const P = G.poiById[id], ox = P.x, oz = P.z, r = G.mulberry(seed), U = { P: P, r: r, C: C, T: T, shade: shade };
    const withT = (t, fn) => { const p = G.tex(t); fn(); G.tex(p); };
    const gy = (U.gy = (x, z) => G.heightAt(ox + x, oz + z));
    /* 풀 심기: 담·집·짐 곁의 빈 땅에 갈대와 꽃 무더기를 흩는다. L = [[종류, 수, 크기]], R 안에서. 문 앞과 층계, 차 자리는 비운다 */
    U.weeds = (seed, R, L) => {
      const q = G.mulberry(seed), BX = G.boxes.slice(B0).filter((e) => e.y1 - e.y0 > 0.5), KEEP = [];
      for (const f of U.doorsAt) KEEP.push([f[0], f[1], 2.4]); for (const f of G.carSpots) KEEP.push([f.x - ox, f.z - oz, 3]); for (const f of G.lootSpots) if (Math.abs(f.x - ox) < 90 && Math.abs(f.z - oz) < 90) KEEP.push([f.x - ox, f.z - oz, 1]);
      for (const [k, n, sc] of L) for (let i = 0, t = 0; i < n && t < 900; t++) {
        const x = (q() * 2 - 1) * R, z = (q() * 2 - 1) * R, e = q(), px = ox + x, pz = oz + z, y = gy(x, z); if (x * x + z * z > R * R || y < 1.3 || fy(x, z) > y + 0.02 || KEEP.some((p) => Math.hypot(p[0] - x, p[1] - z) < p[2])) continue;
        let d = 9; for (const w of BX) { if (w.y0 > y + 1 || w.y1 < y + 0.4) continue; const dx = Math.max(w.x0 - px, 0, px - w.x1), dz = Math.max(w.z0 - pz, 0, pz - w.z1), m = Math.hypot(dx, dz); if (m < d) d = m; }
        if (d < 0.35 || d > 1.1) continue; U.plant(k, x, z, sc * (0.75 + e * 0.4)); KEEP.push([x, z, 1.6]); i++;
      }
    };
    /* 다 지은 뒤에 부른다: 얇은 벽(문·창 구멍이 난 벽)의 상자를 같은 모양 그대로 더 적은 수로 다시 나눈다.
       층 사이의 틈은 바닥판이 메우고 있으면 이어 붙인다. 막히는 자리는 달라지지 않고 상자 수만 준다 */
    const B0 = G.boxes.length; U.doorsAt = [];
    U.done = () => {
      const all = G.boxes.splice(B0), out = [], M = new Map(), E = 0.004;
      for (const q of all) {
        const ax = q.x1 - q.x0 < 0.36 ? 'x' : q.z1 - q.z0 < 0.36 ? 'z' : '', plain = Object.keys(q).every((k) => 'x0,x1,y0,y1,z0,z1,sf,col'.includes(k));      // 'col'(색)과 'sf'(재질)는 fx가 붙인 것. 다른 표가 붙은 상자(유리, 문)는 건드리지 않는다
        if (!ax || !plain || q.y1 - q.y0 < 0.02) { out.push(q); continue; }
        const k = ax + Math.round(q[ax + '0'] * 200) + ':' + Math.round(q[ax + '1'] * 200) + ':' + q.sf; if (!M.has(k)) M.set(k, []); M.get(k).push(q);
      }
      for (const [k, L] of M) {
        const ax = k[0], u = ax === 'x' ? 'z' : 'x', u0 = u + '0', u1 = u + '1', t0 = L[0][ax + '0'], t1 = L[0][ax + '1'];
        while (L.length) {
          const S = [L.pop()]; for (let i = 0; i < S.length; i++) for (let j = L.length - 1; j >= 0; j--) { const p = S[i], q = L[j]; if (q[u0] < p[u1] + 0.02 && q[u1] > p[u0] - 0.02 && q.y0 < p.y1 + 0.3 && q.y1 > p.y0 - 0.3) { S.push(q); L.splice(j, 1); } }
          if (S.length < 3) { out.push.apply(out, S); continue; }
          const cut = (a, b) => { const v = []; for (const q of S) v.push(q[a], q[b]); v.sort((m, n) => m - n); return v.filter((m, i) => !i || m - v[i - 1] > E); }, X = cut(u0, u1), Y = cut('y0', 'y1'), nx = X.length - 1, ny = Y.length - 1, C = [];
          let left = 0;
          for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
            const a = (X[i] + X[i + 1]) / 2, y = (Y[j] + Y[j + 1]) / 2; let c = S.some((q) => a > q[u0] && a < q[u1] && y > q.y0 && y < q.y1) ? 1 : 0; if (c) left++;
            else if (all.some((q) => q[u0] <= X[i] + 0.05 && q[u1] >= X[i + 1] - 0.05 && q.y0 <= Y[j] + 0.02 && q.y1 >= Y[j + 1] - 0.02 && q[ax + '0'] <= t0 + 0.05 && q[ax + '1'] >= t1 - 0.05)) c = 2;
            C.push(c);
          }
          const R = [];
          while (left) {                                     // 아직 안 덮인 칸을 가장 많이 덮는 네모부터 고른다
            let best = 0, w = null;
            for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { let hi = ny; for (let m = i; m < nx && hi > j; m++) { let n = j; while (n < hi && C[n * nx + m]) n++; hi = n; if (hi <= j) break; let s = 0; for (let a = i; a <= m; a++) for (let n2 = j; n2 < hi; n2++) if (C[n2 * nx + a] === 1) s++; if (s > best) { best = s; w = [i, m + 1, j, hi]; } } }
            for (let a = w[0]; a < w[1]; a++) for (let n = w[2]; n < w[3]; n++) if (C[n * nx + a] === 1) { C[n * nx + a] = 3; left--; }
            R.push(w);
          }
          if (R.length >= S.length) { out.push.apply(out, S); continue; }
          for (const w of R) { const q = { x0: t0, x1: t1, y0: Y[w[2]], y1: Y[w[3]], z0: t0, z1: t1 }; q[u0] = X[w[0]]; q[u1] = X[w[1]]; let m = -1; for (const p of S) { const a = (Math.min(p[u1], q[u1]) - Math.max(p[u0], q[u0])) * Math.max(0, Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0)); if (a > m && p.col !== undefined) { m = a; q.col = p.col; } } if (S[0].sf !== undefined) q.sf = S[0].sf; out.push(q); }
        }
      }
      for (const q of out) G.boxes.push(q);
    };
    /* 발 디디는 바닥: 이 장소에서 만든 판(안벽, 잔교, 창고 바닥)이 땅보다 높으면 그 윗면. 물건은 모두 여기에 놓는다 */
    const D0 = G.decks.length, fy = (U.fy = (x, z) => { let h = gy(x, z); const px = ox + x, pz = oz + z; for (let i = D0; i < G.decks.length; i++) { const d = G.decks[i]; if (d.y > h && px >= d.x0 && px <= d.x1 && pz >= d.z0 && pz <= d.z1) h = d.y; } return h; });
    const W = (p) => [ox + p[0], p[1], oz + p[2]];
    /* 상자: b는 밑면 높이 y를 주고, g는 땅에서 lift만큼 띄운다. t는 무늬(없으면 지금 무늬) */
    const b = (U.b = (x, y, z, sx, sy, sz, c, s, t) => { const p = t === undefined ? -1 : G.tex(t); G.box(ox + x, y + sy / 2, oz + z, sx, sy, sz, c, s); if (p >= 0) G.tex(p); });
    const g = (U.g = (x, lift, z, sx, sy, sz, c, s, t) => b(x, fy(x, z) + lift, z, sx, sy, sz, c, s, t));
    U.solid = (x0, x1, y0, y1, z0, z1) => G.solid(ox + x0, ox + x1, y0, y1, oz + z0, oz + z1);
    U.deck = (x0, x1, z0, z1, y) => G.decks.push({ x0: ox + x0, x1: ox + x1, z0: oz + z0, z1: oz + z1, y: y });
    U.foot = (x0, x1, z0, z1) => G.footprints.push({ x0: ox + x0, x1: ox + x1, z0: oz + z0, z1: oz + z1 });
    /* 마당: 나무와 풀이 나지 않는 자리. 나무를 다 심고 나면(finishStatic) 건물 자리 목록에서 빠진다 */
    U.yard = (x0, x1, z0, z1) => G.footprints.push({ x0: ox + x0, x1: ox + x1, z0: oz + z0, z1: oz + z1, yard: true });
    U.loot = (x, z, y, t) => { const s = { x: ox + x, z: oz + z }; if (y !== undefined && y !== null) s.y = y; if (t) s.t = t; G.lootSpots.push(s); };
    U.car = (x, z, a) => G.carSpots.push({ x: ox + x, z: oz + z, a: a || 0 });
    U.plant = (k, x, z, s) => G.plant(k, ox + x, oz + z, s);
    U.bld = (o) => { const B = G.bld(Object.assign({}, o, { x: ox + o.x, z: oz + o.z })); U.stoop(B); for (const q of B.doors || []) { const ns = q.s === 'n' || q.s === 's'; U.doorsAt.push([ns ? o.x + q.c : q.s === 'w' ? B.x0 - ox - 0.8 : B.x1 - ox + 0.8, ns ? (q.s === 'n' ? B.z0 - oz - 0.8 : B.z1 - oz + 0.8) : o.z + q.c]); } return B; };
    /* 높은 판의 가장자리 (x, z)에서 s 쪽('n' 's' 'w' 'e')으로 땅에 닿을 때까지 내려가는 층계 */
    U.down = (x, z, s, Y, w, c, t) => { const dx = s === 'e' ? 1 : s === 'w' ? -1 : 0, dz = s === 's' ? 1 : s === 'n' ? -1 : 0, at = (v) => gy(x + dx * v, z + dz * v); let n = 1; while (n < 18 && Y - at(n * 0.34) > n * 0.26) n++; U.steps(x + dx * n * 0.34, z + dz * n * 0.34, { n: 's', s: 'n', w: 'e', e: 'w' }[s], Y - n * 0.26 + 0.002, Y - 0.012, w, c || 0x8a857c, t); };
    /* 문 앞 층계: 비탈에 선 집에서 땅이 문턱보다 많이 낮은 문마다 땅에 닿을 때까지 층계를 놓는다 */
    U.stoop = (B, only, c) => { for (const q of B.doors) { if (q.f || (only && !only.includes(q.s))) continue; const ns = q.s === 'n' || q.s === 's', k = q.s === 'n' || q.s === 'w' ? -1 : 1, ed = (q.s === 'n' ? B.z0 : q.s === 's' ? B.z1 : q.s === 'w' ? B.x0 : B.x1) - (ns ? oz : ox) + k * 0.06, m = (ns ? (B.x0 + B.x1) / 2 - ox : (B.z0 + B.z1) / 2 - oz) + q.c, at = (v) => (ns ? gy(m, ed + k * v) : gy(ed + k * v, m)), Y = B.y; if (Y - at(0.9) < 0.5) continue; U.down(ns ? m : ed, ns ? ed : m, q.s, Y, q.w + 0.8, c, T.stone); } };
    U.house = (x, z, w, d, h, door, wc, rc, dw, dh, tx) => G.house(ox + x, oz + z, w, d, h, door, wc, rc, dw, dh, tx);
    U.crate = (x, z, s, l) => { const y = fy(x, z), k = s || 1.05; if (y - gy(x, z) < 0.05) { G.crate(ox + x, oz + z, s, l); return; } b(x, y, z, k, k, k, 0xa8834f, true, T.wood); if (l) U.loot(x + k / 2 + 0.7, z + 0.2); };
    U.container = (x, z, ax, lv) => G.container(ox + x, oz + z, ax, lv);
    U.plat = (x, z, w, d, y, c, t) => G.plat(ox + x, oz + z, w, d, y, c, t);
    U.steps = (x, z, dir, y0, y1, w, c, t) => { const p = G.tex(t === undefined ? T.concrete : t), q = G.steps(ox + x, oz + z, dir, y0, y1, w, c); G.tex(p); return { x: q.x - ox, z: q.z - oz }; };
    U.cyl = (x, y, z, r0, r1, h, n, c, t, rot) => { const p = t === undefined ? -1 : G.tex(t); G.cyl(ox + x, y, oz + z, r0, r1, h, n, c, rot); if (p >= 0) G.tex(p); };
    U.ceil = (x, y, z, sx, sz, c) => G.ceil(ox + x, y, oz + z, sx, sz, c);
    /* 면 하나: out 쪽에서 보이게 도는 방향을 맞춘다(out이 없으면 앞뒤 다) */
    const face = (U.face = (p, q, u, v, c, out) => {
      const A = W(p), B = W(q), D = W(u), E = W(v);
      if (!out) { G.quad(A, B, D, E, c, true); return; }
      let n = cross(sub(B, A), sub(D, A)); if (Math.hypot(n[0], n[1], n[2]) < 1e-9) n = cross(sub(D, A), sub(E, A));
      if (dot(n, out) >= 0) G.quad(A, B, D, E, c); else G.quad(A, E, D, B, c);
    });
    const basis = (a, e) => { const d = norm(sub(e, a)), up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = norm(cross(d, up)); return [s, cross(s, d)]; };
    const off = (a, s, k, u, m) => [a[0] + s[0] * k + u[0] * m, a[1] + s[1] * k + u[1] * m, a[2] + s[2] * k + u[2] * m];
    /* 비스듬한 각재: a에서 e까지, 너비 w, 두께 h(없으면 w) */
    U.beam = (a, e, w, c, h) => {
      const q = basis(a, e), s = q[0], u = q[1], K = [[1, 1], [-1, 1], [-1, -1], [1, -1]], hw = w / 2, hh = (h || w) / 2;
      for (let i = 0; i < 4; i++) { const m = K[i], n = K[(i + 1) % 4]; face(off(a, s, m[0] * hw, u, m[1] * hh), off(e, s, m[0] * hw, u, m[1] * hh), off(e, s, n[0] * hw, u, n[1] * hh), off(a, s, n[0] * hw, u, n[1] * hh), c, off([0, 0, 0], s, m[0] + n[0], u, m[1] + n[1])); }
    };
    /* 관·통: a에서 e까지 반지름 r0 → r1. cap이면 양 끝을 막는다 */
    U.tube = (a, e, r0, r1, n, c, cap) => {
      const q = basis(a, e), s = q[0], u = q[1], d = sub(e, a);
      for (let i = 0; i < n; i++) {
        const t0 = (i / n) * 6.28319, t1 = ((i + 1) / n) * 6.28319, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1), o = off([0, 0, 0], s, c0 + c1, u, s0 + s1);
        face(off(a, s, c0 * r0, u, s0 * r0), off(e, s, c0 * r1, u, s0 * r1), off(e, s, c1 * r1, u, s1 * r1), off(a, s, c1 * r0, u, s1 * r0), c, o);
        if (cap && i % 2 === 0) { const t2 = ((i + 2) / n) * 6.28319, c2 = Math.cos(t2), s2 = Math.sin(t2); face(a, off(a, s, c0 * r0, u, s0 * r0), off(a, s, c1 * r0, u, s1 * r0), off(a, s, c2 * r0, u, s2 * r0), shade(c, 0.9), [-d[0], -d[1], -d[2]]); face(e, off(e, s, c0 * r1, u, s0 * r1), off(e, s, c1 * r1, u, s1 * r1), off(e, s, c2 * r1, u, s2 * r1), shade(c, 0.9), d); }
      }
    };
    /* 늘어진 줄: 토막 둘 */
    U.rope = (a, e, sag, w, c) => { const m = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2 - sag, (a[2] + e[2]) / 2]; for (const q of [[a, m], [m, e]]) { face([q[0][0], q[0][1] - w, q[0][2]], [q[1][0], q[1][1] - w, q[1][2]], [q[1][0], q[1][1] + w, q[1][2]], [q[0][0], q[0][1] + w, q[0][2]], c || 0x1f2225); } };
    /* 울퉁불퉁한 덩어리(나뭇잎 뭉치·바위) */
    U.blob = (x, y, z, rx, ry, rz, c, rough, n) => {
      const N = n || 8, M = 4, k = rough === undefined ? 0.16 : rough, pts = [];
      for (let j = 0; j <= M; j++) { const v = -Math.PI / 2 + (Math.PI * j) / M, row = []; for (let i = 0; i < N; i++) { const a = ((i + (j % 2) * 0.5) / N) * 6.28319, q = j === 0 || j === M ? 1 : 1 + (r() - 0.5) * 2 * k; row.push([x + Math.cos(a) * Math.cos(v) * rx * q, y + Math.sin(v) * ry * (j === 0 || j === M ? 1 : q), z + Math.sin(a) * Math.cos(v) * rz * q]); } pts.push(row); }
      for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const i1 = (i + 1) % N, A = pts[j][i], B = pts[j][i1], D = pts[j + 1][i1], E = pts[j + 1][i], o = sub([(A[0] + D[0] + B[0] + E[0]) / 4, (A[1] + D[1] + B[1] + E[1]) / 4, (A[2] + D[2] + B[2] + E[2]) / 4], [x, y, z]), cc = shade(c, 0.86 + 0.2 * (j / M) + r() * 0.1); if (j === 0) face(A, D, E, E, cc, o); else if (j === M - 1) face(A, B, D, D, cc, o); else face(A, B, D, E, cc, o); }
    };
    /* 간판: 벽에서 살짝 띄운다. f = 'n' 's' 'w' 'e'(바라보는 쪽), 'u'는 바닥 글씨. o.board면 두께 있는 판을 뒤에 댄다 */
    U.sign = (x, y, z, f, w, h, t, o) => {
      o = o || {}; signs.push({ key: id, x: ox + x, y: y, z: oz + z, f: f, w: w, h: h, t: t, bg: o.bg === undefined ? '#1f3a4d' : o.bg, fg: o.fg || '#f1efe4', sub: o.sub || '', edge: o.edge });
      if (o.board) { const ns = f === 'n' || f === 's', d = f === 's' || f === 'e' ? -0.05 : 0.05; b(x + (ns ? 0 : d), y - h / 2 - 0.04, z + (ns ? d : 0), ns ? w + 0.1 : 0.08, h + 0.08, ns ? 0.08 : w + 0.1, o.board === true ? 0x4a4f50 : o.board, false, PAINT); }
    };
    /* 두 기둥에 세운 간판 */
    U.post = (x, z, f, w, h, t, o) => {
      const y = fy(x, z), ns = f === 'n' || f === 's', H = (o && o.up) || 1.7;
      for (const k of [-1, 1]) g(x + (ns ? k * (w / 2 - 0.12) : 0), 0, z + (ns ? 0 : k * (w / 2 - 0.12)), 0.09, H + h * 0.5, 0.09, 0x5a4a38, false, T.wood);
      U.sign(x + (ns ? 0 : f === 'e' ? 0.1 : -0.1), y + H, z + (ns ? (f === 's' ? 0.1 : -0.1) : 0), f, w, h, t, Object.assign({ board: 0x5a4a38 }, o));
      U.solid(x - (ns ? w / 2 : 0.08), x + (ns ? w / 2 : 0.08), y, y + H + h / 2, z - (ns ? 0.08 : w / 2), z + (ns ? 0.08 : w / 2));
    };

    /* ── 담과 울타리 ── */
    /* 돌담: st m 토막마다 땅을 따라간다. 위에 얹힌 돌이 들쭉날쭉하다 */
    U.wall = (x, z, len, ax, h, c, st) => {
      const n = Math.max(1, Math.round(len / (st || 3.6))), s = len / n;
      const run = []; withT(T.stone, () => { for (let i = 0; i < n; i++) { const px = ax ? x + (i + 0.5) * s : x, pz = ax ? z : z + (i + 0.5) * s, q = ax ? [gy(px - s / 2, pz), gy(px + s / 2, pz)] : [gy(px, pz - s / 2), gy(px, pz + s / 2)], lo = Math.min(q[0], q[1]), hh = (h || 1.15) + (r() - 0.5) * 0.16 + (Math.max(q[0], q[1]) - lo); b(px, lo - 0.25, pz, ax ? s : 0.5, hh + 0.25, ax ? 0.5 : s, shade(c || C.BASALT, 0.9 + r() * 0.2), false); const u0 = (ax ? px : pz) - s / 2, last = run[run.length - 1], tp = lo + hh; if (last && Math.abs(last[2] - lo) < 0.16 && Math.abs(last[3] - tp) < 0.22 && u0 + s - last[0] < 12) { last[1] = u0 + s; last[2] = Math.min(last[2], lo); last[3] = Math.max(last[3], tp); } else run.push([u0, u0 + s, lo, tp]); if (r() < 0.55) b(px + (ax ? (r() - 0.5) * s * 0.6 : 0), lo + hh - 0.02, pz + (ax ? 0 : (r() - 0.5) * s * 0.6), 0.36 + r() * 0.3, 0.14, 0.34 + r() * 0.2, shade(c || C.BASALT, 1.05), false); } });
      for (const q of run) U.solid(ax ? q[0] : x - 0.25, ax ? q[1] : x + 0.25, q[2] - 0.25, q[3], ax ? z - 0.25 : q[0], ax ? z + 0.25 : q[1]);
    };
    /* 울타리: kind 'wood' 말뚝과 가로대, 'mesh' 쇠기둥과 철망(성긴 가로줄), 'rail' 관 난간. 몸은 막고 총알은 아래 반만 막는다 */
    U.fence = (x, z, len, ax, kind, h) => {
      const K = kind || 'wood', n = Math.max(1, Math.round(len / (K === 'mesh' ? 3 : 2.2))), s = len / n, H = h || (K === 'mesh' ? 2.1 : 1.05), c = K === 'wood' ? 0x6a5238 : K === 'mesh' ? 0x7d8486 : 0xb8b8ae, t = K === 'wood' ? T.wood : PAINT;
      withT(t, () => {
        for (let i = 0; i <= n; i++) { const px = ax ? x + i * s : x, pz = ax ? z : z + i * s; g(px, -0.15, pz, 0.08, H + 0.15, 0.08, c, false); }
        for (let i = 0; i < n; i++) {
          const a = ax ? [x + i * s, 0, z] : [x, 0, z + i * s], e = ax ? [x + (i + 1) * s, 0, z] : [x, 0, z + (i + 1) * s], ya = gy(a[0], a[2]), ye = gy(e[0], e[2]), y = (ya + ye) / 2, mx = (a[0] + e[0]) / 2, mz = (a[2] + e[2]) / 2, flat = Math.abs(ya - ye) < 0.12;
          for (const q of K === 'mesh' ? [H - 0.05, H * 0.5, 0.12] : [H * 0.45, H - 0.08]) { if (flat) b(mx, y + q, mz, ax ? s : 0.05, 0.06, ax ? 0.05 : s, c, false); else U.beam([a[0], ya + q, a[2]], [e[0], ye + q, e[2]], 0.05, c); }
          if (K === 'mesh') { const k = 0x6d7577; for (let j = 1; j < 4; j++) { const f = j / 4; const wx = ax ? a[0] + s * f : x, wz = ax ? z : a[2] + s * f, dx = ax ? 0.013 : 0, dz = ax ? 0 : 0.013, wy = Math.min(ya, ye) + 0.1; face([wx - dx, wy, wz - dz], [wx + dx, wy, wz + dz], [wx + dx, wy + H - 0.15, wz + dz], [wx - dx, wy + H - 0.15, wz - dz], k); } }
          U.solid(Math.min(a[0], e[0]) - 0.04, Math.max(a[0], e[0]) + 0.04, Math.min(ya, ye), Math.min(ya, ye) + (K === 'mesh' ? H : Math.min(H, 1.1)), Math.min(a[2], e[2]) - 0.04, Math.max(a[2], e[2]) + 0.04);
        }
      });
    };
    /* 모래주머니 줄: 세 단으로 엇갈려 쌓는다 */
    U.bags = (x, z, len, ax, rows) => {
      const n = Math.max(1, Math.round(len / 0.62)), s = len / n, R = rows || 3;
      withT(T.dirt, () => { for (let k = 0; k < R; k++) for (let i = 0; i < n - (k % 2); i++) { const q = (i + 0.5 + (k % 2) * 0.5) * s, px = ax ? x + q : x, pz = ax ? z : z + q; g(px, k * 0.28 - 0.04, pz, ax ? s * 0.97 : 0.44, 0.27, ax ? 0.44 : s * 0.97, shade(C.SAND, 0.82 + r() * 0.3), false); } });
      const cx = ax ? x + len / 2 : x, cz = ax ? z : z + len / 2, y = fy(cx, cz); U.solid(ax ? x : x - 0.22, ax ? x + len : x + 0.22, y - 0.3, y + R * 0.28, ax ? z - 0.22 : z, ax ? z + 0.22 : z + len);
    };

    /* ── 전기 ── */
    U.pole = (x, z, h, lamp) => {
      const y = gy(x, z), H = h || 7.4;
      U.cyl(x, y, z, 0.15, 0.1, H, 6, 0x918d84, T.concrete); U.solid(x - 0.13, x + 0.13, y, y + H, z - 0.13, z + 0.13);
      b(x, y + H - 0.6, z, 1.7, 0.1, 0.1, 0x5a4632, false, T.wood);
      for (const o of [-0.7, 0.7]) b(x + o, y + H - 0.5, z, 0.08, 0.16, 0.08, 0xd9dbd6, false, T.plaster);
      if (lamp) { const dx = lamp === 'e' ? 1 : lamp === 'w' ? -1 : 0, dz = lamp === 's' ? 1 : lamp === 'n' ? -1 : 0; b(x + dx * 0.6, y + H - 1.7, z + dz * 0.6, dx ? 1.2 : 0.06, 0.06, dz ? 1.2 : 0.06, 0x6d7478, false, PAINT); b(x + dx * 1.15, y + H - 1.8, z + dz * 1.15, dx ? 0.42 : 0.2, 0.1, dz ? 0.42 : 0.2, 0xfff2c0, false, T.plaster); }
      return [x, y + H - 0.36, z];
    };
    U.wires = (L, sag) => { for (let i = 0; i < L.length - 1; i++) for (const o of [-0.7, 0.7]) U.rope([L[i][0] + o, L[i][1], L[i][2]], [L[i + 1][0] + o, L[i + 1][1], L[i + 1][2]], sag || 0.5, 0.018); };
    /* 가로등: 쇠기둥에 갓 */
    U.lamp = (x, z, dir, h) => { const y = fy(x, z), H = h || 4.6, dx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, dz = dir === 's' ? 1 : dir === 'n' ? -1 : 0; U.cyl(x, y, z, 0.09, 0.06, H, 6, 0x5d6668, PAINT); U.solid(x - 0.08, x + 0.08, y, y + H, z - 0.08, z + 0.08); b(x + dx * 0.45, y + H - 0.05, z + dz * 0.45, dx ? 1.0 : 0.07, 0.06, dz ? 1.0 : 0.07, 0x5d6668, false, PAINT); b(x + dx * 0.85, y + H - 0.12, z + dz * 0.85, dx ? 0.5 : 0.26, 0.09, dz ? 0.5 : 0.26, 0xfff2c0, false, T.plaster); };

    /* ── 살림과 짐 ── */
    U.drum = (x, z, c, lift) => { const y = fy(x, z) + (lift || 0); U.cyl(x, y, z, 0.29, 0.29, 0.88, 8, c || C.BLUE, PAINT); U.cyl(x, y + 0.4, z, 0.305, 0.305, 0.05, 8, shade(c || C.BLUE, 0.7), PAINT); U.solid(x - 0.27, x + 0.27, y, y + 0.88, z - 0.27, z + 0.27); };
    U.lying = (x, z, ax, c) => { const y = fy(x, z) + 0.29; withT(PAINT, () => U.tube(ax ? [x - 0.44, y, z] : [x, y, z - 0.44], ax ? [x + 0.44, y, z] : [x, y, z + 0.44], 0.29, 0.29, 8, c || C.RUST, true)); U.solid(x - (ax ? 0.44 : 0.26), x + (ax ? 0.44 : 0.26), y - 0.29, y + 0.27, z - (ax ? 0.26 : 0.44), z + (ax ? 0.26 : 0.44)); };
    U.pallets = (x, z, n, ax, c) => { const y = fy(x, z), w = ax ? 1.2 : 1.0, d = ax ? 1.0 : 1.2; for (let k = 0; k < n; k++) { const ex = (r() - 0.5) * 0.1, ez = (r() - 0.5) * 0.1; b(x + ex, y + k * 0.15 + 0.09, z + ez, w, 0.035, d, shade(c || 0xa9875c, 0.85 + r() * 0.25), false, T.wood); if (k < n - 2) b(x + ex, y + k * 0.15, z + ez, w - 0.14, 0.09, d - 0.14, 0x3a2c1c, false, T.wood); else for (const o of [-0.42, 0, 0.42]) b(x + ex + (ax ? 0 : o), y + k * 0.15, z + ez + (ax ? o : 0), ax ? w : 0.1, 0.09, ax ? 0.1 : d, 0x7a5f3f, false, T.wood); } U.solid(x - w / 2, x + w / 2, y, y + n * 0.15, z - d / 2, z + d / 2); };
    U.tyres = (x, z, n) => { const y = fy(x, z); for (let k = 0; k < n; k++) U.cyl(x + (r() - 0.5) * 0.08, y + k * 0.24, z + (r() - 0.5) * 0.08, 0.4, 0.4, 0.23, 9, k % 2 ? 0x232426 : C.RUBBER, T.roof); U.solid(x - 0.36, x + 0.36, y, y + n * 0.24, z - 0.36, z + 0.36); };
    /* 짐 꾸러미: 덮개를 씌운 더미 */
    U.tarp = (x, z, w, d, h, c) => { const y = fy(x, z); b(x, y - 0.1, z, w, h + 0.1, d, c || 0x3f5d7a, true, T.dirt); b(x, y + h - 0.02, z, w * 0.72, 0.16, d * 0.7, shade(c || 0x3f5d7a, 1.08), false, T.dirt); for (const k of [-0.28, 0.28]) b(x + w * k, y, z, 0.05, h + 0.02, d + 0.03, 0x2a2c2e, false, T.dirt); };
    U.bench = (x, z, ax, l) => { const L = l || 1.8; g(x, 0.4, z, ax ? L : 0.4, 0.07, ax ? 0.4 : L, 0x8a6a45, false, T.wood); for (const k of [-1, 1]) g(x + (ax ? k * (L / 2 - 0.2) : 0), 0, z + (ax ? 0 : k * (L / 2 - 0.2)), ax ? 0.1 : 0.34, 0.4, ax ? 0.34 : 0.1, 0x5a4632, false, T.wood); const y = fy(x, z); U.solid(x - (ax ? L / 2 : 0.2), x + (ax ? L / 2 : 0.2), y, y + 0.46, z - (ax ? 0.2 : L / 2), z + (ax ? 0.2 : L / 2)); };
    U.table = (x, z, w, d, h, c) => { const y = fy(x, z), H = h || 0.76; b(x, y + H - 0.06, z, w, 0.06, d, c || 0x8a6a45, false, T.wood); for (const i of [-1, 1]) for (const j of [-1, 1]) b(x + i * (w / 2 - 0.08), y, z + j * (d / 2 - 0.08), 0.07, H - 0.06, 0.07, 0x5a4632, false, T.wood); U.solid(x - w / 2, x + w / 2, y, y + H, z - d / 2, z + d / 2); };
    /* 옹기 독 */
    U.jar = (x, y, z, s) => { U.cyl(x, y, z, 0.17 * s, 0.28 * s, 0.3 * s, 5, 0x5a3424, T.roof); U.cyl(x, y + 0.3 * s, z, 0.28 * s, 0.18 * s, 0.2 * s, 5, 0x4d2c1f, T.roof); U.cyl(x, y + 0.5 * s, z, 0.21 * s, 0.17 * s, 0.06 * s, 5, 0x3f2519, T.roof); };
    /* 장독대: 돌로 쌓은 단 위에 독 두 줄 */
    U.jars = (x, z, w, d) => { const y = fy(x, z), n = Math.max(2, Math.round(w / 0.75)); b(x, y - 0.1, z, w, 0.4, d, 0x6a655e, false, T.stone); for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) U.jar(x - w / 2 + 0.4 + (i * (w - 0.8)) / (n - 1), y + 0.3, z + (k ? 0.24 : -0.24) * d, [1.2, 0.95, 0.8][(i + k) % 3]); U.solid(x - w / 2, x + w / 2, y, y + 0.95, z - d / 2, z + d / 2); };
    /* 빨랫줄 */
    U.laundry = (x, z, len, ax) => {
      const CL = [0x3f6fa6, 0xd8d4ca, 0xc09030, 0x6a7a4a, 0x8a4038, 0x5c5c66, 0xd8d4ca], y = Math.max(gy(x, z), gy(ax ? x + len : x, ax ? z : z + len));
      for (const k of [0, len]) g(ax ? x + k : x, 0, ax ? z : z + k, 0.08, 1.95, 0.08, 0x6a5238, false, T.wood);
      b(ax ? x + len / 2 : x, y + 1.84, ax ? z : z + len / 2, ax ? len : 0.015, 0.015, ax ? 0.015 : len, 0x2a2c2e, false, PAINT);
      for (let q = 0.4, k = (r() * 7) | 0; q < len - 0.7; k++) { const w = [0.55, 0.42, 0.7][k % 3], h = [0.62, 0.8, 0.95][k % 3], c = CL[(k * 3) % 7]; b(ax ? x + q + w / 2 : x, y + 1.84 - h, ax ? z : z + q + w / 2, ax ? w : 0.02, h, ax ? 0.02 : w, c, false, T.plaster); q += w + 0.16 + r() * 0.2; }
    };
    U.gas = (x, z) => { const y = fy(x, z); U.cyl(x, y, z, 0.17, 0.17, 0.9, 6, 0x8f9598, PAINT); U.cyl(x, y + 0.9, z, 0.17, 0.08, 0.14, 6, 0x7d8386, PAINT); U.cyl(x, y + 1.04, z, 0.04, 0.04, 0.08, 5, 0x2e2f31, PAINT); U.solid(x - 0.17, x + 0.17, y, y + 1.1, z - 0.17, z + 0.17); };
    U.pot = (x, z, c) => { const y = fy(x, z); U.cyl(x, y, z, 0.15, 0.2, 0.3, 7, c || 0x9a5538, T.plaster); U.cyl(x, y + 0.3, z, 0.24, 0.05, 0.36, 6, 0x4a6e30, T.grass); U.solid(x - 0.18, x + 0.18, y, y + 0.55, z - 0.18, z + 0.18); };
    const veg = (U.veg = (x, y, z, R, h, c, n, a0) => withT(T.grass, () => { for (let i = 0; i < n; i++) { const a = a0 * 1.7 + (i / n) * 6.28319, u = Math.cos(a), v = Math.sin(a), w = R * 0.55, m = h * (h > 0.35 ? 0.6 : 0.85), k = h > 0.35 ? 0.35 : 0.62; G.quad(W([x, y, z]), W([x + u * R * k - v * w * 0.5, y + m, z + v * R * k + u * w * 0.5]), W([x + u * R, y + h * (h > 0.35 ? 1 : 0.8), z + v * R]), W([x + u * R * k + v * w * 0.5, y + m, z + v * R * k - u * w * 0.5]), shade(c, 0.85 + (i % 3) * 0.13), true); } }));      // 밭과 화단의 풀: 밖으로 벌어진 잎 몇 장
    /* 텃밭: 흙 이랑과 채소 */
    U.garden = (x, z, w, d, k) => { const n = Math.max(2, Math.round(d / 0.95)); for (let i = 0; i < n; i++) { const pz = z - d / 2 + ((i + 0.5) * d) / n, y = Math.max(gy(x - w / 2, pz), gy(x + w / 2, pz)); b(x, y - 0.12, pz, w, 0.24, 0.5, 0x4a3a2c, false, T.dirt); const m = Math.round(w / 0.7), kd = (i + (k || 0)) % 3; for (let j = 0; j < m; j++) { if (r() < 0.12) continue; const px = x - w / 2 + ((j + 0.5) * w) / m; veg(px, y + 0.1, pz, [0.3, 0.17, 0.26][kd] * (0.85 + r() * 0.3), [0.26, 0.5, 0.22][kd] * (0.8 + r() * 0.4), [0x54803a, 0x5f8040, 0x7f9a55][kd], kd === 1 ? 3 : 4, j + i); } } };
    /* 장작더미: 통나무를 눕혀 쌓고 기둥 넷과 함석 지붕 */
    U.wood = (x, z, len, ax, roofed) => {
      const y = fy(x, z), h = 1.25, w = 0.7, n = Math.round(len / 0.3);
      b(x, y - 0.1, z, ax ? len : w * 0.86, h + 0.05, ax ? w * 0.86 : len, 0x4a3828, true, T.wood);
      withT(T.wood, () => { for (let k = 0; k < 4; k++) for (let i = 0; i < n; i += 1) { if (r() < 0.08) continue; const q = -len / 2 + ((i + 0.5 + (k % 2) * 0.4) * len) / (n + 0.4), rr = 0.145 + r() * 0.035, yy = y + 0.15 + k * 0.29; for (const s of [-1, 1]) { const e = s * (w / 2 + 0.01); U.cyl2(ax ? x + q : x + e, yy, ax ? z + e : z + q, rr, ax ? 'z' : 'x', s, shade(0xb08a5c, 0.8 + r() * 0.35)); } } });
      if (roofed) { for (const i of [-1, 1]) for (const j of [-1, 1]) b(x + i * ((ax ? len : w) / 2 + 0.12), y, z + j * ((ax ? w : len) / 2 + 0.12), 0.09, 1.75, 0.09, 0x5a4632, false, T.wood); b(x, y + 1.72, z, (ax ? len : w) + 0.7, 0.06, (ax ? w : len) + 0.7, 0x6d6a62, false, T.ribbed); }
    };
    /* 통나무 마구리: 여섯모 원판 하나(s 쪽을 바라본다) */
    U.cyl2 = (x, y, z, rr, axis, s, c) => { const p = (a) => (axis === 'z' ? [x + Math.cos(a) * rr, y + Math.sin(a) * rr, z] : [x, y + Math.sin(a) * rr, z + Math.cos(a) * rr]), o = axis === 'z' ? [0, 0, s] : [s, 0, 0]; for (const k of [0, 3]) face(p(k * 1.0472), p((k + 1) * 1.0472), p((k + 2) * 1.0472), p((k + 3) * 1.0472), c, o); };
    /* 물고기 상자 더미 */
    U.bins = (x, z, n, c) => { const y = fy(x, z), K = [0x2f6fb0, 0xc9a23a, 0x8f9a9c, 0x2f6f73]; for (let k = 0; k < n; k++) { const cc = c || K[(r() * 4) | 0]; b(x + (r() - 0.5) * 0.06, y + k * 0.32, z + (r() - 0.5) * 0.06, 0.66, 0.3, 0.44, cc, false, T.plaster); } b(x, y + n * 0.32 - 0.03, z, 0.56, 0.04, 0.34, 0x22282c, false, T.plaster); U.solid(x - 0.33, x + 0.33, y, y + n * 0.32, z - 0.22, z + 0.22); };
    U.buoy = (x, z, c, s, y0) => { const y = y0 === undefined ? fy(x, z) : y0, k = s || 1; U.cyl(x, y, z, 0.2 * k, 0.3 * k, 0.22 * k, 7, c || 0xc8602a, T.plaster); U.cyl(x, y + 0.22 * k, z, 0.3 * k, 0.16 * k, 0.26 * k, 7, c || 0xc8602a, T.plaster); };
    U.net = (x, z, w, d, h, c) => { const y = fy(x, z); b(x, y - 0.1, z, w, h + 0.1, d, c || 0x2f4a3a, h > 0.55, T.rock); b(x + w * 0.08, y + h - 0.05, z - d * 0.06, w * 0.66, 0.2, d * 0.62, shade(c || 0x2f4a3a, 1.18), false, T.rock); for (let i = 0; i < 3; i++) U.buoy(x + (r() - 0.5) * w * 0.7, z + (r() - 0.5) * d * 0.7, 0xc8902a, 0.45, y + h); };
    /* 난간(판 위): 기둥과 가로대, 얇은 벽을 같이 세운다 */
    U.rail = (x0, z0, x1, z1, y, c, h) => { const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = ax ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.max(1, Math.round(L / 1.9)), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, H = h || 1.0, cc = c || 0xb8b8ae; for (let i = 0; i <= n; i++) b(x0 + ((x1 - x0) * i) / n, y, z0 + ((z1 - z0) * i) / n, 0.06, H, 0.06, cc, false, PAINT); for (const q of [H * 0.5, H - 0.03]) b(mx, y + q, mz, ax ? L : 0.05, 0.05, ax ? 0.05 : L, cc, false, PAINT); U.solid(mx - (ax ? L / 2 : 0.05), mx + (ax ? L / 2 : 0.05), y, y + H, mz - (ax ? 0.05 : L / 2), mz + (ax ? 0.05 : L / 2)); };
    /* 떠 있는 바닥판(밑에서도 보인다). 봇은 올라가지 않는다: deck은 따로 */
    U.slab = (x, z, w, d, y, t, c, tx, under) => { b(x, y - t, z, w, t, d, c, true, tx === undefined ? T.concrete : tx); const p = G.tex(tx === undefined ? T.concrete : tx); U.ceil(x, y - t, z, w, d, under || shade(c, 0.7)); G.tex(p); };
    /* 덮개 지붕: 기둥 넷 위에 박공(rh 용마루 높이). ax면 용마루가 x축 */
    U.gable = (x, z, w, d, y, rh, ax, c, tx, over) => {
      const o = over === undefined ? 0.4 : over, X0 = x - w / 2 - o, X1 = x + w / 2 + o, Z0 = z - d / 2 - o, Z1 = z + d / 2 + o, p = (u, v, h) => (ax ? [u, h, v] : [v, h, u]), U0 = ax ? X0 : Z0, U1 = ax ? X1 : Z1, V0 = ax ? Z0 : X0, V1 = ax ? Z1 : X1, vm = (V0 + V1) / 2;
      withT(tx === undefined ? T.roof : tx, () => { for (const v of [V0, V1]) { face(p(U0, v, y), p(U1, v, y), p(U1, vm, y + rh), p(U0, vm, y + rh), c); face(p(U0, v, y + 0.1), p(U1, v, y + 0.1), p(U1, vm, y + rh + 0.1), p(U0, vm, y + rh + 0.1), c, [0, 1, 0]); face(p(U0, v, y), p(U1, v, y), p(U1, v, y + 0.1), p(U0, v, y + 0.1), shade(c, 0.7)); for (const u of [U0, U1]) face(p(u, v, y), p(u, v, y + 0.1), p(u, vm, y + rh + 0.1), p(u, vm, y + rh), shade(c, 0.7)); } });
      const m = Math.max(2, Math.ceil(rh / 0.42)); for (let i = 0; i < m; i++) { const t = i / m, a = V0 + (vm - V0) * t, e = V1 - (V1 - vm) * t, q = p(U0, a, 0), s = p(U1, e, 0); U.solid(Math.min(q[0], s[0]), Math.max(q[0], s[0]), y + rh * t, y + rh * ((i + 0.6) / m) + 0.1, Math.min(q[2], s[2]), Math.max(q[2], s[2])); }
    };
    /* 차: kind 'cargo' 짐차(짐칸 짐 load), 'pick' 작은 짐차, 'van' 승합차. dir은 앞이 보는 쪽 */
    U.truck = (x, z, dir, kind, c, load) => {
      const y = Math.min(fy(x, z), fy(x + 1, z + 1)), fx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, fz = dir === 's' ? 1 : dir === 'n' ? -1 : 0, big = kind === 'cargo', van = kind === 'van', L = big ? 6.6 : 4.5, Wd = big ? 2.25 : 1.75, R = big ? 0.46 : 0.34, H = Wd / 2;
      const P = (a, h, s) => [x + fx * a + (fz ? s : 0), y + h, z + fz * a + (fx ? s : 0)], N = (a, h, s) => [fx * a + (fz ? s : 0), h, fz * a + (fx ? s : 0)];      // a 앞뒤, h 높이, s 옆
      const q = (a, s, yb, la, h, ls, col, so, t) => b(x + fx * a + (fz ? s : 0), y + yb, z + fz * a + (fx ? s : 0), fx ? la : ls, h, fx ? ls : la, col, so, t === undefined ? PAINT : t);
      const sol = (a, yb, la, h, ls) => U.solid(x + fx * a - (fx ? la : ls) / 2, x + fx * a + (fx ? la : ls) / 2, y + yb, y + yb + h, z + fz * a - (fx ? ls : la) / 2, z + fz * a + (fx ? ls : la) / 2);
      const GL = 0x24323c, DK = 0x24262a, ST = 0x8b9294, base = big ? 0.55 : 0.42;
      /* 옆모습을 따라 이은 몸통: S = [앞뒤 자리, 밑, 위, 밑 반너비, 위 반너비] */
      const hull = (S, col) => { for (let i = 0; i < S.length - 1; i++) { const p = S[i], e = S[i + 1]; for (const s of [-1, 1]) face(P(p[0], p[1], s * p[3]), P(e[0], e[1], s * e[3]), P(e[0], e[2], s * e[4]), P(p[0], p[2], s * p[4]), col, N(0, 0.1, s)); face(P(p[0], p[2], -p[4]), P(e[0], e[2], -e[4]), P(e[0], e[2], e[4]), P(p[0], p[2], p[4]), shade(col, 1.06), N(e[2] < p[2] ? 0.4 : e[2] > p[2] ? -0.4 : 0, 1, 0)); }
        for (const [e, k] of [[S[0], -1], [S[S.length - 1], 1]]) if (e[2] - e[1] > 0.05) face(P(e[0], e[1], -e[3]), P(e[0], e[1], e[3]), P(e[0], e[2], e[4]), P(e[0], e[2], -e[4]), shade(col, 0.94), N(k, 0, 0)); };
      const pane = (A, B, D, E, n, col) => face(A, B, D, E, col === undefined ? GL : col, n), side = (a0, a1, h0, h1, a2, a3, w0, w1, col) => { for (const s of [-1, 1]) pane(P(a0, h0, s * (w0 + 0.008)), P(a1, h0, s * (w0 + 0.008)), P(a3, h1, s * (w1 + 0.008)), P(a2, h1, s * (w1 + 0.008)), N(0, 0, s), col); };      // 옆면에 붙는 창과 틈
      withT(PAINT, () => {
        q(0, 0, base - 0.14, L - 0.3, 0.18, Wd * 0.6, DK, false);
        if (van) {
          hull([[-2.2, base, 1.95, H, H - 0.1], [1.0, base, 1.98, H, H - 0.1], [1.55, base, 1.2, H, H - 0.03], [2.2, base, 1.0, H - 0.05, H - 0.1]], c); sol(-0.35, base, 3.5, 1.5, Wd); sol(1.8, base, 0.9, 0.62, Wd);
          pane(P(1.05, 1.9, -H + 0.2), P(1.05, 1.9, H - 0.2), P(1.52, 1.26, H - 0.12), P(1.52, 1.26, -H + 0.12), N(1, 0.6, 0)); side(0.35, 1.28, 1.22, 1.74, 0.35, 0.92, H - 0.05, H - 0.08); side(-1.0, 0.2, 1.22, 1.74, -1.0, 0.2, H - 0.05, H - 0.08); side(-2.0, -1.12, 1.22, 1.74, -2.0, -1.12, H - 0.05, H - 0.08);
          side(-2.19, 2.0, 0.78, 0.88, -2.19, 2.0, H - 0.005, H - 0.01, shade(c, 0.62)); for (const a of [0.28, -1.06]) side(a - 0.012, a + 0.012, base + 0.06, 1.2, a - 0.012, a + 0.012, H, H - 0.04, DK); pane(P(-2.21, 1.24, -0.55), P(-2.21, 1.24, 0.55), P(-2.21, 1.74, 0.55), P(-2.21, 1.74, -0.55), N(-1, 0, 0));
          for (const s of [-0.5, 0.5]) q(-0.6, s, 1.97, 2.4, 0.06, 0.05, DK, false);
        } else if (big) {
          const a0 = L / 2 - 1.7, a1 = L / 2; hull([[a0, base, 2.3, H, H - 0.08], [a1 - 0.3, base, 2.32, H, H - 0.08], [a1 - 0.03, base, 1.3, H, H - 0.02], [a1, base, base + 0.1, H, H]], c); sol(L / 2 - 0.85, base, 1.7, 1.75, Wd);
          pane(P(a1 - 0.26, 2.2, -H + 0.2), P(a1 - 0.26, 2.2, H - 0.2), P(a1 - 0.035, 1.38, H - 0.12), P(a1 - 0.035, 1.38, -H + 0.12), N(1, 0.2, 0)); side(a0 + 0.42, a1 - 0.18, 1.38, 2.08, a0 + 0.42, a1 - 0.36, H - 0.03, H - 0.06); side(a0 + 0.33, a0 + 0.36, base + 0.1, 2.1, a0 + 0.33, a0 + 0.36, H, H - 0.06, DK); side(a0 + 0.44, a0 + 0.66, 1.2, 1.25, a0 + 0.44, a0 + 0.66, H, H, ST);
          pane(P(a1 + 0.006, 0.78, -0.62), P(a1 + 0.006, 0.78, 0.62), P(a1 - 0.012, 1.16, 0.62), P(a1 - 0.012, 1.16, -0.62), N(1, 0, 0), DK); q(a1 - 0.05, 0, base - 0.16, 0.24, 0.26, Wd + 0.04, ST, false); q(a0 + 0.1, 0, 2.32, 0.5, 0.18, 1.2, shade(c, 0.85), false);
          const bl = a0 + L / 2 - 0.1, ba = -L / 2 + bl / 2, hh = 0.55; q(ba, 0, base + 0.08, bl, 0.16, Wd, 0x6d7478); for (const s of [-1, 1]) { q(ba, s * (H - 0.03), base + 0.24, bl, hh, 0.06, shade(c, 0.8)); for (let i = 0; i < 5; i++) { const a = ba - bl / 2 + 0.06 + ((bl - 0.12) * i) / 4; pane(P(a - 0.05, base + 0.1, s * (H + 0.012)), P(a + 0.05, base + 0.1, s * (H + 0.012)), P(a + 0.05, base + 0.8, s * (H + 0.012)), P(a - 0.05, base + 0.8, s * (H + 0.012)), N(0, 0, s), shade(c, 0.55)); } q(-0.1, s * (H - 0.28), base - 0.24, 1.1, 0.36, 0.42, s > 0 ? ST : 0x4a5052, false); }
          q(-L / 2 + 0.03, 0, base + 0.24, 0.06, hh, Wd, shade(c, 0.8));
        } else {
          hull([[-0.72, base, 0.98, H, H - 0.02], [1.08, base, 1.0, H, H - 0.02], [2.12, base, 0.9, H - 0.03, H - 0.08], [2.24, base + 0.04, 0.78, H - 0.08, H - 0.12]], c); hull([[-0.7, 0.98, 1.54, H - 0.03, H - 0.16], [0.5, 1.0, 1.57, H - 0.03, H - 0.16], [1.08, 1.0, 1.0, H - 0.03, H - 0.03]], c);
          sol(0, base, 1.5, 1.15, Wd); sol(1.5, base, 1.5, 0.5, Wd); pane(P(0.57, 1.54, -H + 0.24), P(0.57, 1.54, H - 0.24), P(1.05, 1.07, H - 0.14), P(1.05, 1.07, -H + 0.14), N(1, 0.8, 0)); side(-0.5, 0.86, 1.05, 1.45, -0.5, 0.52, H - 0.045, H - 0.135); pane(P(-0.708, 1.06, -0.6), P(-0.708, 1.06, 0.6), P(-0.708, 1.46, 0.55), P(-0.708, 1.46, -0.55), N(-1, 0, 0));
          for (const a of [-0.56, 0.72]) side(a - 0.012, a + 0.012, base + 0.06, 0.97, a - 0.012, a + 0.012, H, H - 0.015, DK); side(-0.44, -0.24, 0.86, 0.9, -0.44, -0.24, H, H, ST);
          const bl = 1.5, ba = -1.49; q(ba, 0, base + 0.08, bl, 0.16, Wd - 0.06, 0x6d7478); for (const s of [-1, 1]) q(ba, s * (H - 0.03), base, bl, 0.56, 0.06, shade(c, 0.92)); q(-L / 2 + 0.03, 0, base + 0.02, 0.06, 0.52, Wd, shade(c, 0.86)); q(-0.78, 0, 0.98, 0.06, 0.62, Wd * 0.86, DK, false);
        }
        if (!big) { pane(P(L / 2 - (van ? 0.045 : 0.0) + 0.004, base + 0.14, -0.42), P(L / 2 - (van ? 0.045 : 0.0) + 0.004, base + 0.14, 0.42), P(L / 2 - (van ? 0.045 : 0.0) + 0.004, base + 0.34, 0.42), P(L / 2 - (van ? 0.045 : 0.0) + 0.004, base + 0.34, -0.42), N(1, 0, 0), DK); q(L / 2 - 0.02, 0, base - 0.1, 0.16, 0.18, Wd - 0.04, ST, false); q(-L / 2 + (van ? 0.03 : -0.02), 0, base - 0.1, 0.14, 0.18, Wd - 0.04, ST, false); }
        if (load && !van) for (let i = 0; i < load; i++) { const s = big ? 0.9 : 0.6; q(-L / 2 + 0.7 + i * (s + 0.12), (i % 2 ? 0.3 : -0.3) * Wd * 0.5, base + 0.24, s, s * (0.8 + r() * 0.3), s, [0xa8834f, 0x5f7d4a, 0x7a6a50][i % 3], true, T.wood); }
        const ma = big ? L / 2 - 0.2 : van ? 1.25 : 0.86, mh = big ? 1.5 : van ? 1.2 : 1.02;
        for (const s of [-1, 1]) {
          q(ma, s * (H + 0.13), mh, 0.07, big ? 0.42 : 0.17, 0.2, DK, false); const la = L / 2 + (big ? 0.0 : van ? -0.045 : 0), e = la + 0.012, lh = base + (big ? 0.24 : 0.16);
          pane(P(e, lh, s * (H - 0.42)), P(e, lh, s * (H - 0.13)), P(e, lh + 0.18, s * (H - 0.13)), P(e, lh + 0.18, s * (H - 0.42)), N(1, 0, 0), 0xf0e6c4); const te = -L / 2 + (van ? 0.045 : 0) - 0.012; pane(P(te, base + 0.12, s * (H - 0.26)), P(te, base + 0.12, s * (H - 0.08)), P(te, base + 0.4, s * (H - 0.08)), P(te, base + 0.4, s * (H - 0.26)), N(-1, 0, 0), 0x9a3a2a);
          for (const a of big ? [-L / 2 + 0.9, -L / 2 + 1.95, L / 2 - 0.95] : [-L / 2 + 0.85, L / 2 - 0.8]) {
            const m = P(a, R, s * (H - 0.1)), o = 0.14, hex = (rr, d, col) => { const p = (k) => P(a + Math.cos(k * 1.0472 + 0.5236) * rr, R + Math.sin(k * 1.0472 + 0.5236) * rr, s * (H - 0.1 + d)); face(p(0), p(1), p(2), p(3), col, N(0, 0, s)); face(p(3), p(4), p(5), p(0), col, N(0, 0, s)); };
            withT(T.roof, () => U.tube([m[0] - (fz ? o : 0), m[1], m[2] - (fx ? o : 0)], [m[0] + (fz ? o : 0), m[1], m[2] + (fx ? o : 0)], R, R, 10, C.RUBBER, true)); hex(R * 0.56, o + 0.008, 0x9a9c96); hex(R * 0.2, o + 0.016, 0x3a3c3e);
            if (!big || a > 0) { const w = R * 1.24, k = H + 0.004; for (const u of [[-w, 0.02, -w * 0.72, 0.8], [-w * 0.72, 0.8, w * 0.72, 0.8], [w * 0.72, 0.8, w, 0.02]]) face(P(a + u[0], R + R * u[1] * 1.3, s * k), P(a + u[2], R + R * u[3] * 1.3, s * k), P(a + u[2] * 0.6, R, s * k), P(a + u[0] * 0.6, R, s * k), DK, N(0, 0, s)); }      // 바퀴집 그늘
          }
        }
      });
      U.solid(x - (fx ? L / 2 : Wd / 2), x + (fx ? L / 2 : Wd / 2), y, y + base + 0.24, z - (fz ? L / 2 : Wd / 2), z + (fz ? L / 2 : Wd / 2));
    };
    /* 접시 안테나: 받침 기둥 위에 az(도, 0 = +x) 쪽으로 el(도)만큼 치켜든 접시 */
    U.dish = (x, z, R, az, el, h, y0) => {
      const y = y0 === undefined ? gy(x, z) : y0, a = az * 0.017453, e = el * 0.017453, d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], H = h || R * 1.1, m = [x, y + H, z];
      U.cyl(x, y, z, R * 0.2, R * 0.13, H, 8, 0x7d8486, PAINT); U.solid(x - R * 0.18, x + R * 0.18, y, y + H, z - R * 0.18, z + R * 0.18);
      const rim = [m[0] + d[0] * R * 0.55, m[1] + d[1] * R * 0.55, m[2] + d[2] * R * 0.55], n = 14, q = basis(m, rim), s = q[0], u = q[1], c = 0xd4d2c8, mid = [m[0] + d[0] * R * 0.2, m[1] + d[1] * R * 0.2, m[2] + d[2] * R * 0.2];
      withT(T.plaster, () => { for (let i = 0; i < n; i++) { const t0 = (i / n) * 6.28319, t1 = ((i + 1) / n) * 6.28319, A = off(mid, s, Math.cos(t0) * R * 0.62, u, Math.sin(t0) * R * 0.62), B = off(mid, s, Math.cos(t1) * R * 0.62, u, Math.sin(t1) * R * 0.62), D = off(rim, s, Math.cos(t1) * R, u, Math.sin(t1) * R), E = off(rim, s, Math.cos(t0) * R, u, Math.sin(t0) * R); face(A, B, D, E, c); face(off(m, s, Math.cos(t0) * 0.1, u, Math.sin(t0) * 0.1), off(m, s, Math.cos(t1) * 0.1, u, Math.sin(t1) * 0.1), B, A, shade(c, 0.94)); } });
      const f = [m[0] + d[0] * R * 1.15, m[1] + d[1] * R * 1.15, m[2] + d[2] * R * 1.15]; withT(PAINT, () => { for (let i = 0; i < 3; i++) U.beam(off(rim, s, Math.cos(i * 2.094) * R * 0.85, u, Math.sin(i * 2.094) * R * 0.85), f, 0.05 + R * 0.01, 0x7d8486); U.tube(f, [f[0] - d[0] * R * 0.2, f[1] - d[1] * R * 0.2, f[2] - d[2] * R * 0.2], R * 0.07, R * 0.09, 6, 0x5d6668, true); });
    };
    /* 태양광판 한 줄: 남쪽(+z)으로 기울었다 */
    U.solar = (x, z, n) => { for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 2.15, y = gy(px, z), a = [px - 1, y + 1.35, z - 0.62], e = [px + 1, y + 1.35, z - 0.62], c = [px + 1, y + 0.6, z + 0.62], d = [px - 1, y + 0.6, z + 0.62]; withT(PAINT, () => { face(a, e, c, d, 0x1c3150, [0, 1, 0]); face(a, e, c, d, 0x9aa3a6, [0, -1, 0]); }); for (const k of [0.33, 0.66]) U.beam([px - 1, y + 1.36 - 0.75 * k, z - 0.62 + 1.24 * k], [px + 1, y + 1.36 - 0.75 * k, z - 0.62 + 1.24 * k], 0.03, 0x9aa6ac); for (const s of [-0.85, 0.85]) { b(px + s, y - 0.1, z - 0.55, 0.07, 1.4, 0.07, C.STEEL, false, PAINT); b(px + s, y - 0.1, z + 0.55, 0.07, 0.72, 0.07, C.STEEL, false, PAINT); } U.solid(px - 1, px + 1, y + 0.55, y + 1.3, z - 0.6, z + 0.55); } };
    /* 깃대 */
    U.flag = (x, z, h, c) => { const y = fy(x, z); b(x, y, z, 0.07, h, 0.07, 0xd0d0c6, false, PAINT); b(x + 0.55, y + h - 0.8, z, 1.0, 0.62, 0.02, c || C.BLUE, false, T.plaster); b(x, y - 0.1, z, 0.7, 0.35, 0.7, 0x8a857c, true, T.stone); };
    /* 모닥불 자리: 돌 여덟과 재 */
    U.fire = (x, z, R) => { for (let i = 0; i < 9; i++) { const a = i * 0.698; g(x + Math.cos(a) * R, -0.08, z + Math.sin(a) * R, 0.34, 0.3 + r() * 0.08, 0.32, 0x4a4846, false, T.rock); } g(x, 0, z, R * 1.2, 0.05, R * 1.2, 0x1c1a18, false, T.dirt); withT(T.wood, () => { const y = fy(x, z); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; U.beam([x + Math.cos(a) * R * 0.62, y + 0.06, z + Math.sin(a) * R * 0.62], [x + Math.cos(a) * 0.06, y + 0.42, z + Math.sin(a) * 0.06], 0.1, 0x2a211a); } }); const y = fy(x, z); U.solid(x - R * 0.9, x + R * 0.9, y, y + 0.24, z - R * 0.9, z + R * 0.9); };
    /* ── 큰 건물의 뼈대 ── */
    /* 떠 있는 층계(밑으로 지나갈 수 있다. 봇은 오르지 않는다): (x, z)에서 dir 쪽으로 y0 → y1. 다 오른 자리를 돌려준다 */
    U.flight = (x, z, dir, y0, y1, w, c, tx) => {
      const m = Math.max(1, Math.ceil((y1 - y0) / 0.27)), dx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, dz = dir === 's' ? 1 : dir === 'n' ? -1 : 0, h = (y1 - y0) / m, R = 0.3, L = m * R, cc = c || 0x6d7478;
      withT(tx === undefined ? T.steel : tx, () => {
        for (let i = 0; i < m; i++) b(x + dx * R * (i + 0.5), Math.max(y0, y0 + h * (i + 1) - 0.3), z + dz * R * (i + 0.5), dx ? R + 0.02 : w, Math.min(0.3, h * (i + 1)), dx ? w : R + 0.02, i % 2 ? cc : shade(cc, 1.08));
        const s = (k, a, y) => [x + dx * a + (dz ? k * w / 2 : 0), y, z + dz * a + (dx ? k * w / 2 : 0)];
        face(s(-1, 0, y0 - 0.02), s(1, 0, y0 - 0.02), s(1, L, y1 - 0.32), s(-1, L, y1 - 0.32), shade(cc, 0.6), [-dx * 0.4, -1, -dz * 0.4]);
        for (const k of [-1, 1]) { U.beam(s(k, 0, y0 + 0.95), s(k, L, y1 + 0.95), 0.05, 0xb8b8ae); for (const a of [0.1, L / 2, L - 0.1]) b(s(k, a, 0)[0], y0 + (y1 - y0) * (a / L), s(k, a, 0)[2], 0.05, 0.98, 0.05, 0xb8b8ae, false); }
      });
      return { x: x + dx * L, z: z + dz * L };
    };
    /* 창고: 벽(문·창은 open = { n: [{c, w, y0, y1, bar}], … }), 쇠기둥과 지붕틀, 박공지붕(ax면 용마루가 x축, gone은 뚫린 칸 번호).
       y를 주면 그 높이로 바닥을 돋운다(없으면 땅에 맞춘다) */
    U.hall = (o) => {
      const w = o.w, d = o.d, x0 = o.x - w / 2, x1 = o.x + w / 2, z0 = o.z - d / 2, z1 = o.z + d / 2, H = o.h, TH = 0.24, ax = o.ax === undefined ? w >= d : o.ax, tx = o.tex === undefined ? T.ribbed : o.tex, c = o.wall, trim = o.trim || 0x5d6668;
      let lo = 1e9, hi = -1e9; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) { const q = gy(o.x + (i / 12 - 0.5) * w, o.z + (j / 12 - 0.5) * d); lo = Math.min(lo, q); hi = Math.max(hi, q); }
      const Y = o.y === undefined ? hi + 0.04 : o.y, F = Y + 0.06;
      b(o.x, lo - 0.5, o.z, w + 0.2, Y - lo + 0.5, d + 0.2, 0x7d7a72, true, T.concrete); b(o.x, Y, o.z, w - 0.1, 0.06, d - 0.1, o.floor || 0x83817a, false, T.concrete); U.deck(x0, x1, z0, z1, F);
      const side = (s) => {
        const ns = s === 'n' || s === 's', f = s === 'n' ? z0 + TH / 2 : s === 's' ? z1 - TH / 2 : s === 'w' ? x0 + TH / 2 : x1 - TH / 2, a = ns ? x0 : z0 + TH, e = ns ? x1 : z1 - TH, m = ns ? o.x : o.z, L = ((o.open && o.open[s]) || []).slice();
        const put = (p, q, y0, y1) => { if (q - p < 0.03 || y1 - y0 < 0.03) return; const g2 = o.base && y0 < 0.01 ? Math.min(o.baseH || 1.1, y1) : 0; if (g2) { if (ns) b((p + q) / 2, Y + y0, f, q - p, g2 - y0, TH + 0.08, o.base, y1 <= g2, T.concrete); else b(f, Y + y0, (p + q) / 2, TH + 0.08, g2 - y0, q - p, o.base, y1 <= g2, T.concrete); } if (y1 > g2 + 0.03) { if (ns) b((p + q) / 2, Y + y0 + (g2 ? g2 - y0 : 0), f, q - p, y1 - Math.max(g2, y0), TH, c, true, tx); else b(f, Y + y0 + (g2 ? g2 - y0 : 0), (p + q) / 2, TH, y1 - Math.max(g2, y0), q - p, c, true, tx); if (g2) { if (ns) U.solid(p, q, Y + y0, Y + g2, f - TH / 2, f + TH / 2); else U.solid(f - TH / 2, f + TH / 2, Y + y0, Y + g2, p, q); } } };
        /* 세로로 나눈 띠마다, 그 띠에 걸친 구멍을 위아래로 비운다 */
        const X = [a, e]; for (const q of L) X.push(Math.max(a, m + q.c - q.w / 2), Math.min(e, m + q.c + q.w / 2));
        const xs = [...new Set(X.map((v) => +v.toFixed(3)))].sort((p, q) => p - q); let run = null;
        const flush = () => { if (run) { let y = 0; for (const q of run.h) { put(run.a, run.b, y, q[0]); y = q[1]; } put(run.a, run.b, y, H); run = null; } };
        for (let i = 0; i < xs.length - 1; i++) { const mid = (xs[i] + xs[i + 1]) / 2 - m, h = L.filter((q) => Math.abs(mid - q.c) < q.w / 2).map((q) => [q.y0 || 0, q.y1]).sort((p, q) => p[0] - q[0]), k = JSON.stringify(h); if (run && run.k === k) run.b = xs[i + 1]; else { flush(); run = { a: xs[i], b: xs[i + 1], h: h, k: k }; } }
        flush();
        for (const q of L) {                                   // 문틀과 창살, 말려 올라간 셔터
          const at = (off, y, len, h, dep, col, out) => (ns ? b(m + off, Y + y, f + (s === 'n' ? -1 : 1) * (out || 0), len, h, dep, col, false, PAINT) : b(f + (s === 'w' ? -1 : 1) * (out || 0), Y + y, m + off, dep, h, len, col, false, PAINT)), y0 = q.y0 || 0;
          for (const k of [-1, 1]) at(q.c + k * (q.w / 2 + 0.04), y0, 0.12, q.y1 - y0, TH + 0.1, trim); at(q.c, q.y1, q.w + 0.2, 0.12, TH + 0.1, trim); if (y0) at(q.c, y0 - 0.085, q.w + 0.2, 0.1, TH + 0.14, trim);
          if (q.bar) { const n = q.bar === true ? Math.max(1, Math.round(q.w / 1.1) - 1) : q.bar; for (let i = 1; i <= n; i++) at(q.c - q.w / 2 + (q.w * i) / (n + 1), y0, 0.05, q.y1 - y0, 0.05, trim); }
          if (q.roll) at(q.c, q.y1 + 0.1, q.w + 0.3, 0.5, 0.45, 0x8a9092, 0.2);
          if (!y0 && o.y === undefined && q.y1 > 1.8) {         // 바닥이 땅보다 높은 문에는 층계를 놓는다
            const k = s === 'n' || s === 'w' ? -1 : 1, ed = (s === 'n' ? z0 : s === 's' ? z1 : s === 'w' ? x0 : x1) + k * 0.1, G2 = (v) => (ns ? gy(m + q.c, ed + k * v) : gy(ed + k * v, m + q.c)), d0 = F - G2(0.5);
            if (d0 > 0.34) { let n = Math.ceil(d0 / 0.26); for (let k = 0; k < 14 && Math.ceil((F - G2(n * 0.34)) / 0.26) > n; k++) n++; const v = ed + k * n * 0.34; U.steps(ns ? m + q.c : v, ns ? v : m + q.c, { n: 's', s: 'n', w: 'e', e: 'w' }[s], Math.max(G2(n * 0.34), F - n * 0.26 + 0.001), F, Math.min(q.w, 3), 0x8a857c); }
          }
        }
      };
      for (const s of ['n', 's', 'w', 'e']) side(s);
      /* 지붕: 칸(bay)마다 앞뒤 두 장. 용마루 높이 rh */
      const L = ax ? w : d, S = ax ? d : w, ov = 0.4, nb = o.bays || Math.round(L / 5), rh = o.rh || S * 0.17, e = Y + H, gone = o.gone || [], u0 = (ax ? x0 : z0), v0 = (ax ? z0 : x0) - ov, v1 = (ax ? z1 : x1) + ov, vm = (v0 + v1) / 2, p = (u, v, y) => (ax ? [u, y, v] : [v, y, u]), rc = o.roofC || 0x6d7478;
      withT(o.roofT === undefined ? T.ribbed : o.roofT, () => {
        for (let i = 0; i < nb; i++) { const a = u0 + (L * i) / nb - (i ? 0 : ov), q = u0 + (L * (i + 1)) / nb + (i === nb - 1 ? ov : 0); for (const v of [v0, v1]) { if (gone.includes(i) || gone.includes(i + (v === v0 ? 'a' : 'b'))) continue; const cc = o.sky && i % 3 === 1 ? 0xa9b4ae : shade(rc, 0.94 + r() * 0.12); face(p(a, v, e), p(q, v, e), p(q, vm, e + rh), p(a, vm, e + rh), cc, [0, 1, 0]); face(p(a, v, e - 0.05), p(q, v, e - 0.05), p(q, vm, e + rh - 0.05), p(a, vm, e + rh - 0.05), o.sky && i % 3 === 1 ? 0xf4f6e4 : shade(cc, 1.15), [0, -1, 0]); } }
        for (const v of [v0, v1]) b(ax ? o.x : v, e - 0.16, ax ? v : o.z, ax ? L + ov * 2 : 0.14, 0.18, ax ? 0.14 : L + ov * 2, trim, false, PAINT);
      });
      withT(tx, () => { for (const k of [0, 1]) { const u = ax ? (k ? x1 - 0.03 : x0 + 0.03) : k ? z1 - 0.03 : z0 + 0.03, Va = ax ? z0 : x0, Vb = ax ? z1 : x1; face(p(u, Va, e), p(u, Vb, e), p(u, vm, e + rh), p(u, vm, e + rh), c); } });
      const m = Math.max(2, Math.ceil(rh / 0.42)), runs = []; let st = -1; for (let i = 0; i <= nb; i++) { const ok = i < nb && !gone.includes(i); if (ok && st < 0) st = i; if (!ok && st >= 0) { runs.push([st, i]); st = -1; } }
      for (const q of runs) for (let i = 0; i < m; i++) { const t = i / m, a = p(u0 + (L * q[0]) / nb, v0 + (vm - v0) * t, 0), f = p(u0 + (L * q[1]) / nb, v1 - (v1 - vm) * t, 0); U.solid(a[0], f[0], e + rh * t - (i ? 0.1 : 0), e + rh * ((i + 0.6) / m), a[2], f[2]); }
      /* 쇠기둥과 지붕틀 */
      const pi = G.indoor(true);
      withT(PAINT, () => { for (let i = 1; i < nb; i++) { const u = u0 + (L * i) / nb, Va = (ax ? z0 : x0) + TH + 0.1, Vb = (ax ? z1 : x1) - TH - 0.1; for (const v of [Va, Vb]) { const q = p(u, v, 0); b(q[0], Y, q[2], 0.18, H, 0.18, trim, false); } U.beam(p(u, Va, e - 0.15), p(u, Vb, e - 0.15), 0.14, trim); U.beam(p(u, Va, e), p(u, vm, e + rh - 0.18), 0.12, trim); U.beam(p(u, Vb, e), p(u, vm, e + rh - 0.18), 0.12, trim); U.beam(p(u, vm, e - 0.1), p(u, vm, e + rh - 0.2), 0.09, trim); if (i % 2) { const q = p(u, vm, 0); b(q[0], e - 0.75, q[2], 0.5, 0.22, 0.5, 0xfff2c0, false, T.plaster); } } });
      G.indoor(pi);
      U.foot(x0, x1, z0, z1);
      return { x0: x0, x1: x1, z0: z0, z1: z1, y: F, base: Y, top: e, ridge: e + rh };
    };
    /* 짐 선반: 기둥, 선반 셋, 짐. 한가운데 (x, z), 길이 len. 짐 사이로 건너편이 보인다 */
    U.rack = (x, z, len, ax, y, lv) => {
      const n = lv || 3, D = 1.05, H = 1.35, K = [0xb0915f, 0x8f7a58, 0x8b9578, 0x7c919c, 0x9a9d97], pi = G.indoor(true), m = Math.round(len / 2.4);
      for (let i = 0; i <= m; i++) for (const s of [-1, 1]) { const q = -len / 2 + (len * i) / m; b(x + (ax ? q : (s * D) / 2), y, z + (ax ? (s * D) / 2 : q), 0.09, n * H + 0.2, 0.09, 0x2f5d8a, false, PAINT); }
      for (let k = 0; k < n; k++) {
        const yy = y + 0.12 + k * H; b(x, yy, z, ax ? len : D, 0.08, ax ? D : len, 0xb0622c, true, PAINT);
        for (let q = -len / 2 + 0.7; q < len / 2 - 0.4;) { const s = 0.7 + r() * 0.5, h = 0.5 + r() * 0.6; if (r() < 0.7) b(x + (ax ? q : 0), yy + 0.08, z + (ax ? 0 : q), ax ? s : D * 0.8, h, ax ? D * 0.8 : s, K[(r() * 5) | 0], true, T.wood); q += s + 0.25 + r() * 0.4; }
      }
      G.indoor(pi);
    };
    U.fork = (x, z, dir, y0) => { const y = y0 === undefined ? fy(x, z) : y0, dx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, dz = dir === 's' ? 1 : dir === 'n' ? -1 : 0, q = (a, s, yb, la, h, ls, c, so, t) => b(x + dx * a + (dz ? s : 0), y + yb, z + dz * a + (dx ? s : 0), dx ? la : ls, h, dx ? ls : la, c, so, t === undefined ? PAINT : t); q(-0.25, 0, 0.25, 1.7, 0.75, 1.05, 0xc08a28, true); q(-0.95, 0, 0.35, 0.4, 0.85, 1.0, 0x33383b, false); q(-0.3, 0, 1.0, 0.6, 0.12, 0.55, 0x24262a, false); q(-0.62, 0, 1.05, 0.12, 0.55, 0.5, 0x24262a, false); for (const s of [-1, 1]) { q(-0.7, s * 0.46, 1.0, 0.06, 1.15, 0.06, 0x33383b, false); q(0.42, s * 0.46, 1.0, 0.06, 1.15, 0.06, 0x33383b, false); q(0.72, s * 0.32, 0.1, 0.1, 2.3, 0.1, 0x33383b, false); q(1.3, s * 0.3, 0.12, 1.1, 0.05, 0.13, 0x5d6668, false); for (const a of [-0.8, 0.4]) q(a, s * 0.5, 0, 0.52, 0.52, 0.22, C.RUBBER, false, T.roof); } q(-0.14, 0, 2.12, 1.25, 0.07, 1.05, 0x33383b, false); };
    /* 들어갈 수 있는 컨테이너: end 쪽 끝이 열려 있다 */
    U.opencon = (x, z, end, c) => { const ax = end === 'e' || end === 'w', sx = ax ? 3.05 : 1.22, sz = ax ? 1.22 : 3.05, Q = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => fy(x + i * sx, z + j * sz))), y = Math.max.apply(null, Q) - 0.1, lo = Math.min.apply(null, Q), W2 = 1.22, L2 = 3.05, dx = end === 'e' ? 1 : end === 'w' ? -1 : 0, dz = end === 's' ? 1 : end === 'n' ? -1 : 0, H = 2.6; withT(T.steel, () => { b(x, lo - 0.3, z, ax ? 6.1 : 2.44, y - lo + 0.44, ax ? 2.44 : 6.1, 0x5a4a38); for (const s of [-1, 1]) b(x + (ax ? 0 : s * (W2 - 0.05)), y + 0.1, z + (ax ? s * (W2 - 0.05) : 0), ax ? 6.1 : 0.1, H - 0.1, ax ? 0.1 : 6.1, c); b(x - dx * (L2 - 0.05), y + 0.1, z - dz * (L2 - 0.05), ax ? 0.1 : 2.3, H - 0.1, ax ? 2.3 : 0.1, shade(c, 0.9)); b(x, y + H - 0.06, z, ax ? 6.14 : 2.48, 0.1, ax ? 2.48 : 6.14, shade(c, 0.95)); U.ceil(x, y + H - 0.06, z, ax ? 6.1 : 2.44, ax ? 2.44 : 6.1, shade(c, 0.5)); for (const s of [-1, 1]) { const px = x + dx * (L2 + 0.55) + (ax ? 0 : s * (W2 + 0.05)), pz = z + dz * (L2 + 0.55) + (ax ? s * (W2 + 0.05) : 0); b(px, y + 0.1, pz, ax ? 1.1 : 0.07, H - 0.25, ax ? 0.07 : 1.1, shade(c, 0.8), true); } }); U.deck(x - (ax ? 3 : 1.15), x + (ax ? 3 : 1.15), z - (ax ? 1.15 : 3), z + (ax ? 1.15 : 3), y + 0.14); U.foot(x - (ax ? 3.05 : 1.22), x + (ax ? 3.05 : 1.22), z - (ax ? 1.22 : 3.05), z + (ax ? 1.22 : 3.05)); };
    /* 콘크리트 방호벽(양 옆이 비스듬한 낮은 벽) */
    U.jersey = (x, z, ax, n) => { for (let i = 0; i < (n || 1); i++) { const px = x + (ax ? i * 2.1 : 0), pz = z + (ax ? 0 : i * 2.1); g(px, -0.1, pz, ax ? 2 : 0.6, 0.35, ax ? 0.6 : 2, 0x99968c, false, T.concrete); g(px, 0.2, pz, ax ? 2 : 0.3, 0.72, ax ? 0.3 : 2, 0xa3a096, true, T.concrete); g(px, 0.62, pz, ax ? 0.5 : 0.31, 0.2, ax ? 0.31 : 0.5, 0xc08a28, false, T.plaster); } };
    /* 층계가 네 변을 감고 오르는 탑. R 다리까지의 반폭, H 바닥 높이. core가 있으면 다리 대신 속이 찬 기둥이다. 층계는 남쪽 변에서 시작해 서쪽 모퉁이로 바닥에 닿는다 */
    U.tower = (o) => {
      const x = o.x, z = o.z, R = o.R, H = o.H, S = o.c || 0x6f7f86, tex = o.tex || PAINT, dk = o.tex || T.steel, y = o.y === undefined ? gy(x, z) : o.y, W = o.w || 1.0, F = o.floor || S;
      if (o.core) { const n = o.core.length; for (let i = 0; i < n; i++) b(x, y - (i ? 0 : 0.8) + (H * i) / n, z, R * 2, H / n + (i ? 0 : 0.8) - (i === n - 1 ? 0.05 : 0), R * 2, o.core[i], true, T.concrete); }
      else {
        for (const i of [-1, 1]) for (const j of [-1, 1]) { b(x + i * R, y - 0.6, z + j * R, 0.3, H + 0.55, 0.3, S, true, tex); b(x + i * R, y - 0.6, z + j * R, 0.8, 0.85, 0.8, 0x8f8d84, true, T.concrete); }
        const m = Math.round(H / 4.6) || 1, hh = H / m - 0.3; withT(tex, () => { for (let k = 0; k < m; k++) { const h = 0.2 + (k * H) / m; for (const s of [-1, 1]) { U.beam([x - R, y + h, z + s * R], [x + R, y + h + hh, z + s * R], 0.09, S); U.beam([x + R, y + h, z + s * R], [x - R, y + h + hh, z + s * R], 0.09, S); U.beam([x + s * R, y + h, z - R], [x + s * R, y + h + hh, z + R], 0.09, S); U.beam([x + s * R, y + h, z + R], [x + s * R, y + h + hh, z - R], 0.09, S); } } });
      }
      const e = R + 0.75, q = H / 4, LF = 0.3 * Math.ceil(q / 0.27), at = (k, a, n) => { const m = e + n; return [[x + a, z + m], [x + m, z - a], [x - a, z - m], [x - m, z + a]][k]; }, D = ['e', 'n', 'w', 's'], a0 = e - 0.8 - LF;
      for (let k = 0; k < 4; k++) {
        const y0 = y + k * q, s0 = at(k, a0, 0), c = at(k, e, 0), ax = k % 2 === 0; U.flight(s0[0], s0[1], D[k], y0, y0 + q, W, S, dk);
        if (k < 3) { U.slab(c[0], c[1], 1.6, 1.6, y0 + q, 0.12, S, dk); const p = at(k, e + 0.76, -0.8), p2 = at(k, e + 0.76, 0.76), p3 = at(k, e - 0.8, 0.76); U.rail(p[0], p[1], p2[0], p2[1], y0 + q, o.rc); U.rail(p2[0], p2[1], p3[0], p3[1], y0 + q, o.rc); }
        if (k) { const l = a0 + e - 0.8, m = at(k, -e + 0.8 + l / 2, 0), p = at(k, -e + 0.8, 0.48), p2 = at(k, a0, 0.48); if (l > 0.1) { U.slab(m[0], m[1], ax ? l : 1.0, ax ? 1.0 : l, y0, 0.12, S, dk); U.rail(p[0], p[1], p2[0], p2[1], y0, o.rc); } }
      }
      const top = y + H, E = R + 1.85, w = -R - 0.15, d = R + 1.45, u = -R - 1.5; U.slab(x + (E + w) / 2, z, E - w, d * 2, top, 0.18, F, o.floorTex || dk); U.slab(x + (u + w) / 2, z + d - 0.78, w - u, 1.56, top, 0.18, F, o.floorTex || dk);
      if (o.rail !== false) { U.rail(x + w, z - d, x + E, z - d, top, o.rc); U.rail(x + E, z - d, x + E, z + d, top, o.rc); U.rail(x + u, z + d, x + E, z + d, top, o.rc); U.rail(x + w, z - d, x + w, z + d - 1.56, top, o.rc); U.rail(x + u, z + d - 1.5, x + u, z + d, top, o.rc); }
      U.foot(x - R, x + R, z - R, z + R); return { y: top, x0: x + w, x1: x + E, z0: z - d, z1: z + d, start: at(0, a0, 0) };
    };
    /* 둥근 지붕: 밑동 높이 y, 반지름 R, 바닥이 잘린 공. k는 잘린 정도(0이면 반구, 0.5면 공의 3/4) */
    U.dome = (x, y, z, R, k, c, n) => {
      const N = n || 14, a0 = -Math.asin(k || 0), M = 5, cy = y + R * (k || 0); withT(T.plaster, () => { for (let j = 0; j < M; j++) { const p = a0 + ((1.5708 - a0) * j) / M, q = a0 + ((1.5708 - a0) * (j + 1)) / M; for (let i = 0; i < N; i++) { const t0 = ((i + (j % 2) * 0.5) / N) * 6.28319, t1 = t0 + 6.28319 / N, P3 = (t, a) => [x + Math.cos(t) * Math.cos(a) * R, cy + Math.sin(a) * R, z + Math.sin(t) * Math.cos(a) * R], tm = (t0 + t1) / 2, out = [Math.cos(tm), Math.sin((p + q) / 2) * 1.2, Math.sin(tm)], h = 6.28319 / N / 2; U.face(P3(t0, p), P3(t1, p), P3(tm, q), P3(tm, q), shade(c, 0.96 + ((i * 7 + j * 3) % 5) * 0.02), out); if (j < M - 1) U.face(P3(tm, q), P3(t1, p), P3(tm + 2 * h, q), P3(tm + 2 * h, q), shade(c, 0.9 + ((i * 5 + j) % 4) * 0.02), out); } } });
      for (let i = 0; i < 4; i++) { const h0 = (R * (1 + (k || 0)) * i) / 4, a = Math.min(1, Math.abs((y + h0 - cy) / R)), w = Math.sqrt(1 - a * a) * R * 0.86; U.solid(x - w, x + w, y + h0, y + h0 + (R * (1 + (k || 0))) / 4, z - w, z + w); }
    };
    /* 세모 천막: 입구가 end 쪽('n','s','e','w') */
    U.tent = (x, z, end, c) => {
      const ax = end === 'e' || end === 'w', s = end === 'e' || end === 's' ? 1 : -1, y = gy(x, z), L = 1.35, W = 1.05, H = 1.35, p = (a, v, h) => (ax ? [x + s * a, y + h, z + v] : [x + v, y + h, z + s * a]); withT(T.dirt, () => { for (const k of [-1, 1]) { U.face(p(-L, k * W, -0.1), p(L, k * W, -0.1), p(L * 1.1, 0, H), p(-L, 0, H), c, ax ? [0, 0.5, k] : [k, 0.5, 0]); U.face(p(-L, k * W, -0.1), p(L, k * W, -0.1), p(L * 1.1, 0, H), p(-L, 0, H), shade(c, 0.6), ax ? [0, -0.5, -k] : [-k, -0.5, 0]); } U.face(p(-L, -W, -0.1), p(-L, W, -0.1), p(-L, 0, H), p(-L, 0, H), shade(c, 0.85), ax ? [-s, 0, 0] : [0, 0, -s]); });
      U.withT(T.wood, () => { U.beam(p(L * 1.1, 0, -0.1), p(L * 1.1, 0, H + 0.12), 0.05, 0x7d6446); for (const k of [-1, 1]) U.beam(p(L * 1.1, 0, H), p(L * 1.75, k * 0.5, 0), 0.02, C.ROPE || 0xb9ab8a); }); const q = p(-0.2, 0, 0.01); g(q[0], 0, q[2], ax ? 1.9 : 0.7, 0.12, ax ? 0.7 : 1.9, shade(c, 1.15), false, T.dirt);
      const e = p(-L, 0, 0), f = p(L * 0.6, 0, 0); U.solid(Math.min(e[0], f[0]) - (ax ? 0 : 0.5), Math.max(e[0], f[0]) + (ax ? 0 : 0.5), y, y + 1.0, Math.min(e[2], f[2]) - (ax ? 0.5 : 0), Math.max(e[2], f[2]) + (ax ? 0.5 : 0));
    };
    U.withT = withT;
    return U;
  };
  /* 분기공의 김: 가까이 있을 때만 몇 알씩 피어오른다 */
  let wait = 0;
  G.o1steam = [];
  G.on('tick', function (dt) { if ((wait -= dt) > 0 || !G.dust || !G.player) return; wait = 0.4; for (const s of G.o1steam) if (Math.hypot(G.player.x - s[0], G.player.z - s[2]) < 80) G.dust(s[0] + (Math.random() - 0.5) * 0.5, s[1], s[2] + (Math.random() - 0.5) * 0.5, 0.86, 0.86, 0.82, 1.5, 2.6, 1.3); });

  /* 땅 덧칠 도우미: 장소 기준 좌표로 네모·원·띠를 칠한다. ch 'r' 흙 'g' 자갈 'b' 포장·밭, v 0~255 */
  G.o1paint = function (id, fn) {
    G.on('groundmask', function (g, P, k) {
      const O = G.poiById[id], col = (ch, v) => (ch === 'r' ? 'rgb(' + v + ',0,0)' : ch === 'g' ? 'rgb(0,' + v + ',0)' : 'rgb(0,0,' + v + ')');
      const Q = {
        rect: (x0, x1, z0, z1, ch, v, bl) => { g.fillStyle = col(ch, v); g.filter = bl ? 'blur(' + (bl * k).toFixed(1) + 'px)' : 'none'; g.fillRect(P(O.x + x0), P(O.z + z0), (x1 - x0) * k, (z1 - z0) * k); g.filter = 'none'; },
        disc: (x, z, R, ch, v, bl) => { g.fillStyle = col(ch, v); g.filter = bl ? 'blur(' + (bl * k).toFixed(1) + 'px)' : 'none'; g.beginPath(); g.arc(P(O.x + x), P(O.z + z), R * k, 0, 6.2832); g.fill(); g.filter = 'none'; },
        path: (L, w, ch, v, bl) => { g.strokeStyle = col(ch, v); g.lineWidth = w * k; g.filter = bl ? 'blur(' + (bl * k).toFixed(1) + 'px)' : 'none'; g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(P(O.x + p[0]), P(O.z + p[1])) : g.moveTo(P(O.x + p[0]), P(O.z + p[1])))); g.stroke(); g.filter = 'none'; }
      };
      fn(Q);
    });
  };
})();
