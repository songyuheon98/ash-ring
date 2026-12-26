/* 잿빛 고리 · gunfp — 총을 빚는 도구: 옆모습 윤곽을 밀어 낸 판, 단면을 밀어 낸 몸통, 돌려 깎은 관, 자리마다 굵기가 달라지는 손잡이.
   모서리는 모두 얇게 깎고 법선을 이어서 빛이 모서리를 타고 흐르고, 깎인 자리에만 칠이 벗겨진다. 꼭짓점마다 재질(쇠·플라스틱·나무·고무)을 적어 한 재질로 그린다.
   G.gunModel[id] = (b) => …  총 하나를 짓는 함수(gunset1.js·gunset2.js), G.gunBuild(id, q) → 짓는다. q 2 PC의 1인칭, 1 헤드셋의 1인칭, 0 남이 든 총·바닥의 총 */
(function () {
  'use strict';
  const G = window.G, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0);

  /* ───── 재질 ───── [종류, 색]. 종류: 1 칠한 쇠, 2 무거운 강철, 3 맨 강철, 4 플라스틱, 5 고무, 6 나무, 7 놋쇠, 8 스스로 빛나는 칠, 9 빛이 들지 않는 구멍, 10 천·끈 */
  const MT = {
    al: [1, 0x33363b], ag: [1, 0x4b4f53], st: [2, 0x3c3f43], br: [3, 0x9da1a4], sv: [3, 0x7f8488], pk: [4, 0x26282b], pg: [4, 0x3a3e42], tan: [4, 0x776a50], olv: [4, 0x4a5140], blu: [4, 0x46515b], rub: [5, 0x17181a],
    wd: [6, 0x6c4529], wk: [6, 0x4c3020], bs: [7, 0xb98f3c], cu: [7, 0xa8623a], tip: [8, 0xffb21e], dk: [9, 0x08090a], red: [4, 0x9a3324], clo: [10, 0x3d4238], blu2: [2, 0x2b333d], gls: [3, 0x5a6a74]
  };
  const PAT = { stip: 1, chk: 2, rib: 3, knurl: 4, brush: 5, rib2: 6, white: 14, dark: 15 };

  /* ───── 새긴 글씨 ───── 쓰는 글씨만 한 장에 모은다. 총마다 지어낸 공방 이름·일련번호·조정간 그림 */
  const ink = (G.gunInk = { c: null, g: null, tex: null, at: {}, x: 4, y: 4, h: 0 });
  function inkBoard() { const c = (ink.c = document.createElement('canvas')); c.width = 1024; c.height = 256; ink.g = c.getContext('2d', { willReadFrequently: false }); ink.g.fillStyle = '#000'; ink.g.fillRect(0, 0, 1024, 256); ink.tex = new THREE.CanvasTexture(c); ink.tex.anisotropy = 4; if (G.arms) G.arms.U.ink.value = ink.tex; }
  function glyph(s, bold) {
    const key = s + (bold || ''); if (ink.at[key]) return ink.at[key];
    if (!ink.c) inkBoard();
    const g = ink.g, H = 30; g.font = (bold || 700) + " 24px 'Pretendard','Noto Sans KR','Malgun Gothic',sans-serif";
    const w = Math.ceil(s[0] === '@' ? H : g.measureText(s).width) + 4;
    if (ink.x + w > 1020) { ink.x = 4; ink.y += H + 3; }
    g.fillStyle = g.strokeStyle = '#fff'; g.textBaseline = 'middle'; g.lineWidth = 3;
    const x = ink.x, y = ink.y, cx = x + 15, cy = y + 15;
    if (s === '@1') { g.fillRect(cx - 3, cy - 9, 6, 18); } else if (s === '@3') { for (const k of [-8, 0, 8]) g.fillRect(cx + k - 2.5, cy - 9, 5, 18); } else if (s === '@0') { g.beginPath(); g.moveTo(cx - 8, cy - 8); g.lineTo(cx + 8, cy + 8); g.moveTo(cx + 8, cy - 8); g.lineTo(cx - 8, cy + 8); g.stroke(); }
    else if (s === '@A') { for (const k of [-10, -5, 0, 5, 10]) g.fillRect(cx + k - 1.5, cy - 9, 3, 18); } else if (s === '@v') { g.beginPath(); g.moveTo(cx, cy - 11); g.lineTo(cx + 11, cy + 8); g.lineTo(cx - 11, cy + 8); g.closePath(); g.stroke(); g.fillRect(cx - 1.5, cy - 4, 3, 7); }      // 산(섬의 봉우리) 표식
    else if (s === '@o') { g.beginPath(); g.arc(cx, cy, 10, 0.6, 6); g.stroke(); g.beginPath(); g.moveTo(cx - 5, cy + 5); g.lineTo(cx, cy - 6); g.lineTo(cx + 5, cy + 5); g.stroke(); }      // 고리 안의 봉우리
    else if (s === '@>') { g.beginPath(); g.moveTo(cx - 8, cy - 8); g.lineTo(cx + 8, cy); g.lineTo(cx - 8, cy + 8); g.closePath(); g.fill(); }
    else g.fillText(s, x + 2, y + H / 2 + 1);
    ink.x += w + 3; ink.tex.needsUpdate = true;
    return (ink.at[key] = [x / 1024, 1 - (y + H) / 256, (x + w) / 1024, 1 - y / 256, w / H]);
  }

  /* ───── 윤곽선 ───── 모서리를 깎고(점의 셋째 값이 반지름), 변마다 두 끝의 법선을 정한다. 완만하게 꺾이는 자리는 이어지고 날카로운 자리는 갈린다. 긴 변의 법선을 더 따라서 넓은 면은 평평하게 남는다 */
  function outline(pts, r0, closed, q) {
    const n = pts.length, o = [];
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[(i + n - 1) % n], c = pts[(i + 1) % n];
      if (!closed && (i === 0 || i === n - 1)) { o.push([p[0], p[1]]); continue; }
      const l1 = hyp(p[0] - a[0], p[1] - a[1]) || 1e-9, l2 = hyp(c[0] - p[0], c[1] - p[1]) || 1e-9, d1 = [(p[0] - a[0]) / l1, (p[1] - a[1]) / l1], d2 = [(c[0] - p[0]) / l2, (c[1] - p[1]) / l2];
      const turn = Math.abs(Math.atan2(d1[0] * d2[1] - d1[1] * d2[0], d1[0] * d2[0] + d1[1] * d2[1])), r = Math.min(p[2] === undefined ? r0 : p[2], l1 * 0.46, l2 * 0.46);
      if (turn < 0.45 || r < 1e-5 || (q === 0 && r < 0.004)) { o.push([p[0], p[1]]); continue; }
      const k = q > 1 ? (r > 0.009 ? 4 : r > 0.004 ? 3 : r > 0.0022 ? 2 : 1) : q ? (r > 0.006 ? 2 : 1) : 1, s = [p[0] - d1[0] * r, p[1] - d1[1] * r], e = [p[0] + d2[0] * r, p[1] + d2[1] * r];
      for (let j = 0; j <= k; j++) { const t = j / k, u = 1 - t; o.push([s[0] * u * u + 2 * p[0] * u * t + e[0] * t * t, s[1] * u * u + 2 * p[1] * u * t + e[1] * t * t]); }
    }
    const m = o.length, E = [];
    for (let i = 0; i < (closed ? m : m - 1); i++) { const a = o[i], b = o[(i + 1) % m], l = hyp(b[0] - a[0], b[1] - a[1]) || 1e-9; E.push({ a: a, b: b, l: l, n: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], na: null, nb: null }); }
    const k = E.length;
    for (let i = 0; i < k; i++) {
      const e = E[i], f = closed || i < k - 1 ? E[(i + 1) % k] : null;
      if (!f) { e.nb = e.n; if (!e.na) e.na = e.n; continue; }
      const c = e.n[0] * f.n[0] + e.n[1] * f.n[1];
      if (c < 0.45) { e.nb = e.n; f.na = f.n; }
      else { const w1 = Math.min(1, e.l * e.l * 2e4 + 1e-4), w2 = Math.min(1, f.l * f.l * 2e4 + 1e-4), x = e.n[0] * w1 + f.n[0] * w2, y = e.n[1] * w1 + f.n[1] * w2, l = hyp(x, y) || 1; e.nb = f.na = [x / l, y / l]; }
      if (!closed && i === 0) e.na = e.n;
    }
    return E;
  }
  const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; };
  /* 윤곽을 안쪽으로 b만큼 줄인 점 */
  const inset = (E, b) => E.map((e, i) => { const p = E[(i + E.length - 1) % E.length], x = p.n[0] + e.n[0], y = p.n[1] + e.n[1], l = hyp(x, y) || 1, h = Math.max(0.45, (p.n[0] * e.n[0] + p.n[1] * e.n[1] + 1) / 2), k = b / Math.sqrt(h) / l; return [e.a[0] - x * k, e.a[1] - y * k]; });
  const mirror = (h) => h.concat(h.slice().reverse().filter((p) => Math.abs(p[0]) > 1e-6).map((p) => [-p[0], p[1], p[2]]));      // 오른쪽 반(아래에서 위로) → 좌우가 같은 단면

  /* ───── 짓는 손 ───── */
  function Builder(q) {
    const bare = q < 0; if (bare) q = 0;                       // q -1: 먼 것. 잔부품을 모두 뺀다
    const P = [], N = [], C = [], A = [], prims = [], T = [];
    const b = { q: q, hi: q > 0, P: P, N: N, C: C, A: A, prims: prims, part: 0, tris: 0 };
    let kind = 1, rgb = [0.05, 0.05, 0.05], M = null, NM = new THREE.Matrix3(), solid = true;
    const t0 = V(), t1 = V();
    /* 손이 닿는 겉모습: 옛 총 조각의 말(상자·원기둥·막대)로 어림해 둔다. PC의 손과 VR의 손이 같은 것을 쥔다 */
    const shape = (t) => { if (solid && !M) prims.push([b.part, t]); };
    const put = (p, n, w, u, v, pt) => {
      let x = p[0], y = p[1], z = p[2], a = n[0], c = n[1], d = n[2];
      if (M) { t0.set(x, y, z).applyMatrix4(M); t1.set(a, c, d).applyMatrix3(NM).normalize(); x = t0.x; y = t0.y; z = t0.z; a = t1.x; c = t1.y; d = t1.z; }
      P.push(x, y, z); N.push(a, c, d); const k = 1 - 0.1 * (1 - c) * 0.5; C.push(rgb[0] * k, rgb[1] * k, rgb[2] * k); A.push(kind + 16 * (pt || 0) + 256 * b.part, w, u || 0, v || 0);
    };
    /* 세 점. 감는 방향은 법선에 맞춰 스스로 고친다 */
    const tri = (a, c, d, na, nc, nd, w, ua, uc, ud, pt) => {
      const x1 = c[0] - a[0], y1 = c[1] - a[1], z1 = c[2] - a[2], x2 = d[0] - a[0], y2 = d[1] - a[1], z2 = d[2] - a[2], gx = y1 * z2 - z1 * y2, gy = z1 * x2 - x1 * z2, gz = x1 * y2 - y1 * x2;
      if (gx * gx + gy * gy + gz * gz < 1e-18) return;
      const f = gx * (na[0] + nc[0] + nd[0]) + gy * (na[1] + nc[1] + nd[1]) + gz * (na[2] + nc[2] + nd[2]) < 0; ua = ua || Z2; uc = uc || Z2; ud = ud || Z2;
      put(a, na, w, ua[0], ua[1], pt); if (f) { put(d, nd, w, ud[0], ud[1], pt); put(c, nc, w, uc[0], uc[1], pt); } else { put(c, nc, w, uc[0], uc[1], pt); put(d, nd, w, ud[0], ud[1], pt); } b.tris++;
    };
    const Z2 = [0, 0], quad = (a, c, d, e, na, nc, nd, ne, w, ua, uc, ud, ue, pt) => { tri(a, c, d, na, nc, nd, w, ua, uc, ud, pt); tri(a, d, e, na, nd, ne, w, ua, ud, ue, pt); };

    b.mat = (m, c) => { const t = MT[m]; kind = t[0]; rgb = G.hexRGB(c === undefined ? t[1] : c); return b; };
    b.keep = (f) => { const k = kind, c = rgb; f(); kind = k; rgb = c; };      // 재질을 잠깐 바꿔 쓴다
    /* 뒤에 오는 조각을 통째로 옮기고 돌린다(잔부품용) */
    b.at = (x, y, z, rx, ry, rz, f) => { const k = M; M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z); if (k) M.premultiply(k); NM.getNormalMatrix(M); f(); M = k; if (M) NM.getNormalMatrix(M); };
    b.free = (f) => { if (bare) return; const s = solid; solid = false; f(); solid = s; };      // 손이 피하지 않아도 되는 잔부품

    /* 윤곽 pts를 t0에서 t1까지 민다. ax: 'x' 옆모습 [z, y], 'z' 단면 [x, y], 'y' 위에서 본 모양 [x, z] */
    function ext(ax, pts, a, c, o) {
      o = o || {};
      if (a > c) { const s = a; a = c; c = s; }
      const map = ax === 'x' ? (u, v, t) => [t, v, u] : ax === 'z' ? (u, v, t) => [u, v, t] : (u, v, t) => [u, t, v], q2 = q;
      let bv = q ? Math.min(o.b === undefined ? 0.0016 : o.b, (c - a) * 0.42) : 0;
      const loops = [pts].concat(q ? o.holes || [] : []).map((p, i) => { p = p.slice(); if ((area(p) < 0) !== (i > 0)) p.reverse(); return outline(p, o.r === undefined ? 0.0016 : o.r, true, q2); });
      const pt = PAT[o.pat] || 0, cell = o.cell || 0.004, uv = (u, v) => [u / cell, v / cell], k = o.w === undefined ? 1 : o.w;
      const ins = loops.map((E) => (bv ? inset(E, bv) : E.map((e) => e.a)));
      loops.forEach((E, li) => {
        let s = 0;
        E.forEach((e, i) => {
          const A0 = ins[li][i], B0 = ins[li][(i + 1) % E.length], na = map(e.na[0], e.na[1], 0), nb = map(e.nb[0], e.nb[1], 0), s1 = s + e.l;
          quad(map(e.a[0], e.a[1], a + bv), map(e.b[0], e.b[1], a + bv), map(e.b[0], e.b[1], c - bv), map(e.a[0], e.a[1], c - bv), na, nb, nb, na, 0, [s / cell, a / cell], [s1 / cell, a / cell], [s1 / cell, c / cell], [s / cell, c / cell], o.ringPat === undefined ? 0 : pt);
          if (bv) for (const S of [[a + bv, a, -1], [c - bv, c, 1]]) {
            if ((S[2] < 0 && o.no0) || (S[2] > 0 && o.no1)) continue;
            const f = map(0, 0, S[2]); quad(map(e.a[0], e.a[1], S[0]), map(e.b[0], e.b[1], S[0]), map(B0[0], B0[1], S[1]), map(A0[0], A0[1], S[1]), na, nb, f, f, k);
          }
          s = s1;
        });
      });
      const V2 = (l) => l.map((p) => new THREE.Vector2(p[0], p[1])), C0 = V2(ins[0]), H0 = ins.slice(1).map(V2), fc = THREE.ShapeUtils.triangulateShape(C0, H0), all = [].concat.apply(ins[0], ins.slice(1));
      for (const S of [[a, -1, o.no0], [c, 1, o.no1]]) if (!S[2]) { const f = map(0, 0, S[1]); for (const t of fc) { const x = all[t[0]], y = all[t[1]], z = all[t[2]]; tri(map(x[0], x[1], S[0]), map(y[0], y[1], S[0]), map(z[0], z[1], S[0]), f, f, f, 0, uv(x[0], x[1]), uv(y[0], y[1]), uv(z[0], z[1]), pt); } }
      let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (const p of pts) { u0 = Math.min(u0, p[0]); u1 = Math.max(u1, p[0]); v0 = Math.min(v0, p[1]); v1 = Math.max(v1, p[1]); }
      if (ax === 'z') shape(['box', 0, (u0 + u1) / 2, (v0 + v1) / 2, (a + c) / 2, u1 - u0, v1 - v0, c - a]);
      else if (ax === 'y') shape(['box', 0, (u0 + u1) / 2, (a + c) / 2, (v0 + v1) / 2, u1 - u0, c - a, v1 - v0]);
      else if (solid && !M) {                                  // 옆모습은 z를 따라 얇게 썰어 높이를 잰다
        const m = Math.max(1, Math.ceil((u1 - u0) / 0.017)), d = (u1 - u0) / m;
        for (let i = 0; i < m; i++) {
          const s0 = u0 + d * i, s1 = s0 + d; let lo = 9, hi = -9;
          for (let j = 0; j < pts.length; j++) { const p = pts[j], q3 = pts[(j + 1) % pts.length], z0 = Math.min(p[0], q3[0]), z1 = Math.max(p[0], q3[0]), l = Math.max(z0, s0 + d * 0.25), h = Math.min(z1, s1 - d * 0.25); if (l > h) continue; for (const z of [l, h]) { const t = z1 - z0 < 1e-7 ? 0 : (z - p[0]) / (q3[0] - p[0]), y = p[1] + (q3[1] - p[1]) * t; lo = Math.min(lo, y); hi = Math.max(hi, y); } if (z1 - z0 < 1e-7) { lo = Math.min(lo, p[1], q3[1]); hi = Math.max(hi, p[1], q3[1]); } }
          if (hi > lo) shape(['box', 0, (a + c) / 2, (lo + hi) / 2, (s0 + s1) / 2, c - a, hi - lo, d]);
        }
      }
    }
    /* 옆모습 판: hw 반두께, o.x 가운데의 x, o.both 좌우 두 장(x만큼 벌린다) */
    b.X = (pts, hw, o) => { o = o || {}; const x = o.x || 0; ext('x', pts, x - hw, x + hw, o); if (o.both) ext('x', pts, -x - hw, -x + hw, o.no0 ? Object.assign({}, o, { no0: false, no1: true }) : o); };
    b.Z = (pts, z0, z1, o) => ext('z', pts, z0, z1, o);
    b.S = (half, z0, z1, o) => ext('z', mirror(half), z0, z1, o);      // 오른쪽 반만 적은 단면
    b.Y = (pts, y0, y1, o) => ext('y', pts, y0, y1, o);
    /* 여섯 면의 모서리를 모두 깎은 토막 */
    b.box = (x, y, z, sx, sy, sz, o) => {
      o = o || {}; const f = () => { const h = sx / 2, v = sy / 2, r = Math.min(o.r === undefined ? 0.0016 : o.r, h * 0.8, v * 0.8); ext('z', [[-h, -v], [h, -v], [h, v], [-h, v]], -sz / 2, sz / 2, Object.assign({ b: r }, o, { r: r })); };
      if (o.rx || o.ry || o.rz || M) { b.at(x, y, z, o.rx, o.ry, o.rz, f); shape(['box', 0, x, y, z, sx, sy, sz, o.rx || 0, o.ry || 0, o.rz || 0]); }
      else { const h = sx / 2, v = sy / 2, r = Math.min(o.r === undefined ? 0.0016 : o.r, h * 0.8, v * 0.8); ext('z', [[x - h, y - v], [x + h, y - v], [x + h, y + v], [x - h, y + v]], z - sz / 2, z + sz / 2, Object.assign({ b: r }, o, { r: r })); }
    };

    /* 돌려 깎은 것: prof [[z, 반지름], …] 앞쪽 가운데에서 바깥으로, 뒤로, 다시 가운데로. o.x o.y 축의 자리, o.n 칸 수 */
    const segs = (r) => (q > 1 ? (r < 0.005 ? 9 : r < 0.01 ? 14 : r < 0.02 ? 20 : r < 0.035 ? 28 : 34) : q ? (r < 0.005 ? 6 : r < 0.012 ? 8 : r < 0.02 ? 11 : 15) : r < 0.008 ? 4 : r < 0.03 ? 7 : 10);
    b.T = (prof, o) => {
      o = o || {}; let R = 0; for (const p of prof) R = Math.max(R, p[1]);
      const n = o.n ? (q > 1 ? o.n : q ? Math.max(6, Math.round(o.n * 0.55)) : Math.max(4, Math.min(8, Math.round(o.n * 0.35)))) : segs(R), cx = o.x || 0, cy = o.y || 0, E = outline(prof.map((p) => [p[0], p[1], p[2]]), o.b === undefined ? (b.lite ? 0 : 0.0009) : o.b, false, q > 1 ? 2 : q), pt = PAT[o.pat] || 0, cell = o.cell || 0.004, a0 = o.a0 || 0;
      let s = 0;
      for (const e of E) {
        const wr = e.l < 0.0022 && e.a[1] > 0.002 && Math.abs(e.n[0]) < 0.97 && Math.abs(e.n[1]) < 0.97 ? (o.w === undefined ? 1 : o.w) : 0, s1 = s + e.l;
        for (let j = 0; j < n; j++) {
          const t = a0 + (j / n) * TAU, u = a0 + ((j + 1) / n) * TAU, ct = Math.cos(t), st = Math.sin(t), cu = Math.cos(u), su = Math.sin(u);
          /* outline의 바깥 법선은 (dv, -du): [z, r] 차례에서는 밖을 보게 뒤집는다 */
          const pos = (c, d, p) => [cx + c * p[1], cy + d * p[1], p[0]], nor = (c, d, m) => [-c * m[1], -d * m[1], -m[0]];
          quad(pos(ct, st, e.a), pos(cu, su, e.a), pos(cu, su, e.b), pos(ct, st, e.b), nor(ct, st, e.na), nor(cu, su, e.na), nor(cu, su, e.nb), nor(ct, st, e.nb), wr, pt ? [(t * R) / cell, s / cell] : null, pt ? [(u * R) / cell, s / cell] : null, pt ? [(u * R) / cell, s1 / cell] : null, pt ? [(t * R) / cell, s1 / cell] : null, pt);
        }
        s = s1;
      }
      for (let i = 0; i < prof.length - 1; i++) { const p = prof[i], e = prof[i + 1], d = Math.abs(e[0] - p[0]); if (d > 0.004) shape(['cyl', 0, cx, cy, (p[0] + e[0]) / 2, Math.max(p[1], e[1]), d, Math.max(p[1], e[1]), PI / 2]); }
    };
    /* x축·y축으로 누운 원통(나사·핀·조절 손잡이): 자리, 축, 반지름, 길이 */
    b.pin = (x, y, z, ax, r, l, o) => { o = o || {}; const h = l / 2, bb = Math.min(o.b === undefined ? 0.0006 : o.b, r * 0.4, l * 0.4); b.at(x, y, z, ax === 'y' ? PI / 2 : 0, ax === 'x' ? PI / 2 : 0, 0, () => b.T(o.prof || [[-h, 0], [-h, r], [h, r], [h, 0]], Object.assign({ b: bb }, o))); };
    /* 나사: 납작한 머리와 육각 홈 */
    b.screw = (x, y, z, r, side) => { if (!q) return; const s = side || 1, k = kind, c = rgb; b.at(x, y, z, 0, (s * PI) / 2, 0, () => { b.T([[-0.0006, r], [0.0012, r], [0.0012, r * 0.5]], { n: q > 1 ? 12 : 6, b: q > 1 ? 0.0004 : 0 }); if (q < 2) return; b.mat('dk'); b.T([[0.0004, r * 0.52], [0.0004, 0]].map((p) => p), { n: 6, b: 0 }); }); kind = k; rgb = c; };

    /* 이어 붙인 단면: secs [[x, y, z, 반너비, 앞(아래) 반두께, 뒤(위) 반두께, 모서리 반지름], …]. 길을 따라 돈다. o.cap 끝을 막는 깎임 */
    b.L = (secs, o) => {
      o = o || {}; const m = secs.length, cs = q > 1 ? o.cs || 3 : q ? Math.min(2, o.cs || 2) : 1, n = 4 * (cs + 1), pt = PAT[o.pat] || 0, cell = o.cell || 0.004, rings = [], X = o.ax ? V(o.ax[0], o.ax[1], o.ax[2]) : V(1, 0, 0), Tn = V(), F = V(), Xx = V();
      const frame = (i) => { const a = secs[Math.max(0, i - 1)], c = secs[Math.min(m - 1, i + 1)]; if (o.dir) Tn.set(o.dir[0], o.dir[1], o.dir[2]); else Tn.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); Tn.normalize(); F.crossVectors(Tn, X).normalize(); Xx.crossVectors(F, Tn); };
      const ring = (i, d, e) => {
        frame(i); const s = secs[i], a = Math.max(0.0003, s[3] - d), f = Math.max(0.0003, s[4] - d), bk = Math.max(0.0003, s[5] - d), r = Math.min(Math.max(0.0002, (s[6] === undefined ? 0.004 : s[6]) - d * 0.5), a * 0.999, Math.min(f, bk) * 0.999), out = { p: [], n2: [], T: [Tn.x, Tn.y, Tn.z], s: [] };
        let pr = 0;
        for (let c = 0; c < 4; c++) for (let j = 0; j <= cs; j++) {
          const an = (c + j / cs) * (PI / 2), ca = Math.cos(an), sa = Math.sin(an), sx = c === 0 || c === 3 ? 1 : -1, sy = c < 2 ? 1 : -1, x = sx * (a - r) + ca * r, y = (sy > 0 ? bk - r : -(f - r)) + sa * r;
          const cx = s[0] + Tn.x * e, cy = s[1] + Tn.y * e, cz = s[2] + Tn.z * e, p = [cx + Xx.x * x + F.x * y, cy + Xx.y * x + F.y * y, cz + Xx.z * x + F.z * y], l = out.p[out.p.length - 1];
          if (l) pr += hyp(p[0] - l[0], p[1] - l[1], p[2] - l[2]);
          out.p.push(p); out.s.push(pr); out.n2.push([Xx.x * ca + F.x * sa, Xx.y * ca + F.y * sa, Xx.z * ca + F.z * sa]);
        }
        return out;
      };
      for (let i = 0; i < m; i++) rings.push(ring(i, 0, 0));
      /* 길이 쪽으로 굵기가 변하는 만큼 법선을 눕힌다 */
      const nor = rings.map((r, i) => r.p.map((p, j) => { const a = rings[Math.max(0, i - 1)].p[j], c = rings[Math.min(m - 1, i + 1)].p[j], d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w = r.n2[j], T0 = r.T, dn = d[0] * w[0] + d[1] * w[1] + d[2] * w[2], dt = d[0] * T0[0] + d[1] * T0[1] + d[2] * T0[2], k = Math.abs(dt) > 1e-6 ? Math.max(-1.5, Math.min(1.5, dn / dt)) : 0, x = w[0] - T0[0] * k, y = w[1] - T0[1] * k, z = w[2] - T0[2] * k, l = hyp(x, y, z) || 1; return [x / l, y / l, z / l]; }));
      let s = 0;
      for (let i = 0; i < m - 1; i++) {
        const A0 = rings[i], B0 = rings[i + 1], L0 = hyp(secs[i + 1][0] - secs[i][0], secs[i + 1][1] - secs[i][1], secs[i + 1][2] - secs[i][2]), s1 = s + L0;
        for (let j = 0; j < n; j++) { const k = (j + 1) % n, u0 = A0.s[j] / cell, u1 = (k ? A0.s[k] : A0.s[n - 1] + 0.004) / cell; quad(A0.p[j], A0.p[k], B0.p[k], B0.p[j], nor[i][j], nor[i][k], nor[i + 1][k], nor[i + 1][j], 0, pt ? [u0, s / cell] : null, pt ? [u1, s / cell] : null, pt ? [u1, s1 / cell] : null, pt ? [u0, s1 / cell] : null, pt); }
        s = s1;
      }
      const cp = q ? (o.cap === undefined ? 0.0016 : o.cap) : 0;
      for (const S of [[0, -1, o.no0], [m - 1, 1, o.no1]]) {
        if (S[2]) continue;
        const r = rings[S[0]], f = [r.T[0] * S[1], r.T[1] * S[1], r.T[2] * S[1]], e = cp ? ring(S[0], cp, cp * S[1]) : r, c = [0, 0, 0];
        for (const p of e.p) { c[0] += p[0] / n; c[1] += p[1] / n; c[2] += p[2] / n; }
        for (let j = 0; j < n; j++) { const k = (j + 1) % n; if (cp) quad(r.p[j], r.p[k], e.p[k], e.p[j], nor[S[0]][j], nor[S[0]][k], f, f, o.w === undefined ? 1 : o.w); tri(c, e.p[j], e.p[k], f, f, f, 0); }
      }
      if (solid && !M) for (let i = 0; i < m - 1; i++) {      // 납작한 단면은 앞뒤로 나란한 막대 둘로
        frame(i); const A1 = secs[i], B1 = secs[i + 1], w = Math.max(A1[3], B1[3]), f = Math.max(A1[4], B1[4]), k = Math.max(A1[5], B1[5]), r = Math.min(w, (f + k) / 2);
        const bar = (g, h) => shape(['bone', 0, A1[0] + F.x * g + Xx.x * h, A1[1] + F.y * g + Xx.y * h, A1[2] + F.z * g + Xx.z * h, B1[0] + F.x * g + Xx.x * h, B1[1] + F.y * g + Xx.y * h, B1[2] + F.z * g + Xx.z * h, r, r]);
        if (w > (f + k) / 2 * 1.2) { bar((k - f) / 2, w - r); bar((k - f) / 2, r - w); } else if (f + k > 2.2 * r) { bar(k - r, 0); bar(r - f, 0); if (f + k > 4 * r) bar((k - f) / 2, 0); } else bar((k - f) / 2, 0);
      }
    };
    /* 휜 막대: 점을 지나는 둥근 관(방아쇠울·철사 개머리판·장전 손잡이). bend: 꺾인 자리를 둥글리는 거리 */
    b.W = (pts, r, o) => {
      o = o || {}; const bend = o.bend || 0, l = [];
      pts.forEach((p, i) => {
        if (!bend || i === 0 || i === pts.length - 1) { l.push(p); return; }
        const a = pts[i - 1], c = pts[i + 1], u = V(a[0] - p[0], a[1] - p[1], a[2] - p[2]), v = V(c[0] - p[0], c[1] - p[1], c[2] - p[2]), k = Math.min(bend, u.length() * 0.45, v.length() * 0.45), m = q > 1 ? 4 : q ? 2 : 1; u.setLength(k); v.setLength(k);
        for (let j = 0; j <= m; j++) { const t = j / m, w = 1 - t; l.push([p[0] + u.x * w * w + v.x * t * t, p[1] + u.y * w * w + v.y * t * t, p[2] + u.z * w * w + v.z * t * t]); }
      });
      const fl = o.flat, R = (i) => (typeof r === 'function' ? r(i / (l.length - 1)) : r);
      b.L(l.map((p, i) => (fl ? [p[0], p[1], p[2], fl[0], fl[1], fl[1], fl[2] || Math.min(fl[0], fl[1]) * 0.6] : [p[0], p[1], p[2], R(i), R(i), R(i), R(i)])), Object.assign({ cs: fl ? 1 : r > 0.006 ? 3 : 2, cap: fl ? 0.0008 : R(0) * 0.35 }, o, { bend: 0 }));
    };
    /* 레일: 톱니마다 마름모꼴 단면. 헤드셋에서는 톱니를 성기게, 멀리서는 통짜로 */
    b.rail = (y, z0, z1, o) => {
      o = o || {}; const w = o.hw || 0.0105, h = o.h || 0.0055, pitch = q > 1 ? 0.01 : 0.021, L0 = Math.abs(z1 - z0), n = Math.max(1, Math.round(L0 / pitch)), a = Math.min(z0, z1);
      b.S([[w * 0.72, y - 0.002], [w * 0.72, y + h * 0.42]], a, a + L0, { b: 0.0005, r: 0 });
      if (!q) { b.S([[w, y + h * 0.35], [w * 0.8, y + h]], a, a + L0); return; }
      for (let i = 0; i < n; i++) { const z = a + (L0 * (i + 0.5)) / n, d = (L0 / n) * 0.29; b.S(q > 1 ? [[w * 0.75, y], [w, y + h * 0.4], [w, y + h * 0.62], [w * 0.8, y + h]] : [[w, y + h * 0.2], [w * 0.8, y + h]], z - d, z + d, { b: q > 1 ? 0.0006 : 0, r: 0 }); }
    };
    /* 글씨: s 글, h 글씨 높이(m), side 1 오른쪽 면·-1 왼쪽 면·2 윗면, w 흰 칠(true)·새김(false). 자리는 글의 가운데 */
    b.txt = (s, x, y, z, h, side, white, rx) => {
      if (q < 1 || (q < 2 && h < 0.004)) return;
      const g = glyph(s), w = (h * g[4]) / 2, v = h / 2, pt = white ? PAT.white : PAT.dark, c = Math.cos(rx || 0), sn = Math.sin(rx || 0), H = [w, v], put4 = (f, nn) => { const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((e) => f(e[0] * H[0], e[1] * H[1])), U = [[g[0], g[1]], [g[2], g[1]], [g[2], g[3]], [g[0], g[3]]]; quad(p[0], p[1], p[2], p[3], nn, nn, nn, nn, 0, U[0], U[1], U[2], U[3], pt); };
      if (side === 2) put4((a, e) => [x + a, y, z - e], [0, 1, 0]);
      else if (side === 3) put4((a, e) => [x + a, y + e * c, z + e * sn], [0, -sn, c]);      // 뒤를 보는 면
      else { const d = side > 0 ? -1 : 1; put4((a, e) => [x, y + e * c + a * d * sn, z + a * d * c - e * sn], [side, 0, 0]); }
    };
    b.done = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(A, 4)); return g; };
    /* 조각 번호 하나만 떼어 낸 모델(떨어지는 탄창, VR에서 손에 든 탄창) */
    b.only = (ids) => {
      const p = [], n = [], c = [], a = [], S = new Set(ids);
      for (let i = 0; i < A.length / 4; i++) { const k = Math.floor(A[i * 4] / 256); if (!S.has(k)) continue; p.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); n.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); c.push(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]); a.push(A[i * 4] - 256 * k, A[i * 4 + 1], A[i * 4 + 2], A[i * 4 + 3]); }
      if (!p.length) return null;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(a, 4)); return g;
    };
    return b;
  }
  G.gunBuilder = Builder;

  /* ───── 자주 쓰는 부품 ───── */
  const K = (G.gunBits = {});
  /* 방아쇠울: 얇은 띠 */
  K.guard = (b, z0, z1, y, y0, y1) => b.W([[0, y0 === undefined ? -0.008 : y0, z0], [0, y + 0.004, z0 + 0.002], [0, y, z0 + 0.012], [0, y, z1 - 0.016], [0, y + 0.006, z1 - 0.004], [0, y1 === undefined ? -0.01 : y1, z1]], 0.004, { flat: [0.0052, 0.0014, 0.0008], bend: 0.009 });
  /* 휜 방아쇠(조각 5, 축은 위쪽) */
  K.trig = (b, z, y) => b.keep(() => { const p = b.part; b.part = 5; b.mat('sv'); b.L([[0, y || -0.006, z + 0.001, 0.0032, 0.0032, 0.0032, 0.001], [0, (y || -0.006) - 0.008, z + 0.0035, 0.0032, 0.0026, 0.0026, 0.001], [0, (y || -0.006) - 0.016, z + 0.0032, 0.0032, 0.0022, 0.0024, 0.001], [0, (y || -0.006) - 0.024, z - 0.0005, 0.0032, 0.0019, 0.0022, 0.001]], { cs: 2, cap: 0.0008 }); b.part = p; });
  /* 권총 손잡이: 위 앞쪽 가운데 [y, z]에서 아래로, 뒤로 tilt만큼 기운다. 앞은 손가락 골, 뒤는 손바닥 볼록이. m 겉 재질, in 옆면 무늬판 */
  K.grip = (b, o) => {
    const y0 = o.y === undefined ? -0.006 : o.y, z0 = o.z || 0, t = o.tilt === undefined ? 0.28 : o.tilt, L = o.len || 0.1, a = o.a || 0.0148, f = o.f || 0.021, c = Math.cos(t), s = Math.sin(t), at = (d, w, fr, bk, r) => [0, y0 - c * d, z0 + s * d, w, fr, bk, r];
    b.mat(o.m || 'pk');
    b.L([at(0, a * 0.93, f * 1.02, f * 1.12, 0.007), at(L * 0.1, a * 0.93, f * 0.94, f * 0.98, 0.008), at(L * 0.24, a * 1.02, f * 0.86, f * 0.98, 0.0095), at(L * 0.42, a * 1.08, f * 0.9, f * 1.1, 0.0105), at(L * 0.6, a * 1.06, f * 0.9, f * 1.1, 0.0105), at(L * 0.78, a * 1.02, f * 0.93, f * 1.02, 0.01), at(L * 0.92, a * 1.08, f * 1.0, f * 1.1, 0.0095), at(L, a * 1.12, f * 1.06, f * 1.18, 0.0095)], { pat: o.pat, cell: o.cell || 0.0024, cs: 3, cap: 0.002 });
    if (o.sole) { b.mat(o.sole); b.L([at(L + 0.0005, a * 1.05, f * 1.0, f * 1.1, 0.009), at(L + 0.006, a * 1.08, f * 1.02, f * 1.14, 0.009)], { cap: 0.0018 }); }
  };
  /* 휜 탄창: 길을 따라 놓은 단면. at(d) → [y, z, 각] */
  K.mag = (b, o) => {
    const n = o.n || 6, S = [], y0 = o.y, z0 = o.z, L = o.len, a = o.a || 0.0135, f = o.f, k0 = o.t0 || 0, k1 = o.t1 === undefined ? k0 : o.t1;
    let y = y0, z = z0;
    for (let i = 0; i <= n; i++) { const t = k0 + ((k1 - k0) * i) / n; S.push([0, y, z, a, f, f, o.r || 0.003]); const h = L / n, u = k0 + ((k1 - k0) * (i + 0.5)) / n; y -= Math.cos(u) * h; z -= Math.sin(u) * h; }
    b.mat(o.m || 'st'); b.L(S, { cap: 0.001 });
    const e = S[n], u = k1, c = Math.cos(u), s = Math.sin(u);
    o.end = [e[1], e[2], u]; if (b.part === 1 && !b.mag) b.mag = { t: k0, y: e[1], z: e[2] };
    if (o.sole !== false) { b.mat(o.sole || 'pk'); b.L([[0, e[1] + c * 0.003, e[2] + s * 0.003, a + 0.0018, f + 0.0022, f + 0.0032, 0.0035], [0, e[1] - c * 0.008, e[2] - s * 0.008, a + 0.0022, f + 0.0026, f + 0.0038, 0.0035]], { cap: 0.0018 }); }
    /* 옆면의 눌러 만든 골 */
    if (b.hi && o.ribs) { b.mat(o.m || 'st'); for (let i = 0; i < o.ribs.length; i++) for (const sd of [-1, 1]) { const w = o.ribs[i], P0 = S.map((q, j) => (j >= (o.r0 || 1) && j <= n - (o.r1 === undefined ? 1 : o.r1) ? [sd * (a + 0.0002), q[1], q[2] + w] : null)).filter(Boolean); b.free(() => b.W(P0, 0.0012, { cs: 1, cap: 0.0004 })); } }
    return o;
  };
  /* 잔탄 창 */
  K.window = (b, x, pts, w) => { b.mat('dk'); b.free(() => { for (const s of [-1, 1]) b.W(pts.map((p) => [s * x, p[0], p[1]]), w || 0.0016, { cs: 1, cap: 0.0004 }); }); };
  /* 노리쇠가 보이는 배출구: 오른쪽 면 x, [y0, y1], [z0, z1] */
  K.port = (b, x, y0, y1, z0, z1) => b.keep(() => b.free(() => { b.mat('dk'); b.box(x - 0.0008, (y0 + y1) / 2, (z0 + z1) / 2, 0.003, y1 - y0, z1 - z0, { r: 0.0008 }); }));
  /* 총구: 어두운 구멍 */
  K.bore = (b, y, z, r) => b.keep(() => { b.mat('dk'); b.free(() => b.T([[z, 0], [z, r]], { y: y, b: 0, n: 16 })); });

  /* ───── 부르는 곳 ───── */
  G.gunModel = G.gunModel || {};
  const RAW = {};
  /* 조각이 나뉜 모델. 조각 번호: 0 몸통, 1 탄창, 2 쏠 때 물러나는 것(슬라이드·장전 손잡이·노리쇠), 3 펌프·노리쇠 손잡이, 4 가늠자·가늠쇠, 5 방아쇠, 6 조정간, 7 뚜껑·돌림통, 8 대용량 탄창의 덧댄 토막, 9 조준경 */
  G.gunBuild = function (id, q) {
    const key = id + q; if (RAW[key]) return RAW[key];
    const F = G.gunModel[id]; if (!F) return null;
    const b = Builder(q); b.info = F(b) || {}; return (RAW[key] = b);
  };
  /* 손이 닿는 조각들(옛 말). ids: 조각 번호를 고른다 */
  G.gunShapes = (b, ids) => b.prims.filter((p) => !ids || ids.indexOf(p[0]) >= 0).map((p) => p[1]);
  /* 남이 든 총·등에 멘 총·바닥의 총: 부착물까지 한 모델로(먼 것은 성기게). flip: 캐릭터 쪽 좌표(+z가 총구) */
  const FAR = {};
  G.gunFar = function (id, att, flip, q, aG) {
    if (!G.gunModel[id]) return null;
    const a = att || {}, key = id + '|' + (a.sight || '') + '|' + (a.muzzle || '') + '|' + (a.grip || '') + '|' + (a.mag || '') + '|' + (flip ? 1 : 0) + '|' + (q || 0) + (aG ? 'g' : '');
    if (FAR[key]) return FAR[key];
    const b = G.gunBuild(id, q || 0), I = b.info, opt = !!(a.sight || I.own), P = [], N = [], C = [], A = [], cnt = b.A.length / 4, late = [];
    const put = (i, k) => {
      P.push(b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2]); N.push(b.N[i * 3], b.N[i * 3 + 1], b.N[i * 3 + 2]); C.push(b.C[i * 3], b.C[i * 3 + 1], b.C[i * 3 + 2]); A.push(b.A[i * 4] - 256 * k, b.A[i * 4 + 1], b.A[i * 4 + 2], b.A[i * 4 + 3]);
    };
    for (let i = 0; i < cnt; i++) { const k = Math.floor(b.A[i * 4] / 256); if ((k === 4 && opt) || (k === 8 && a.mag !== 'mag')) continue; if (k === 1 || k === 8) late.push(i); else put(i, k); }
    if (G.gunatt && G.gunatt.farParts) G.gunatt.farParts(id, a, { P: P, N: N, C: C, A: A }, q || 0);
    const from = P.length / 3; for (const i of late) put(i, Math.floor(b.A[i * 4] / 256));      // 탄창 조각은 맨 뒤에: 장전하는 동안 그 앞까지만 그려 총에서 탄창을 뺀다(magOff)
    if (flip) for (let i = 0; i < P.length; i += 3) { P[i] = -P[i]; P[i + 2] = -P[i + 2]; N[i] = -N[i]; N[i + 2] = -N[i + 2]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); if (q > 0 || aG) g.setAttribute('aG', new THREE.Float32BufferAttribute(A, 4));
    let z = 0; for (let i = 2; i < P.length; i += 3) z = flip ? Math.min(z, P[i]) : Math.max(z, P[i]);
    g.userData.stock = Math.abs(z); g.userData.key = key;
    if (flip) {                                                 // 겨눌 때 어깨에 댈 개머리판 끝의 높이(butt), 빼낼 탄창의 자리와 시작점(mag)
      let lo = 1e9, hi = -1e9; for (let i = 0; i < from * 3; i += 3) if (P[i + 2] < z + 0.04) { lo = Math.min(lo, P[i + 1]); hi = Math.max(hi, P[i + 1]); }
      g.userData.butt = (lo + hi) / 2;
      if (late.length) { const u = [1e9, 1e9, 1e9], v = [-1e9, -1e9, -1e9]; for (let i = from * 3; i < P.length; i++) { u[i % 3] = Math.min(u[i % 3], P[i]); v[i % 3] = Math.max(v[i % 3], P[i]); } g.userData.mag = { from: from, x: (u[0] + v[0]) / 2, y: (u[1] + v[1]) / 2, z: (u[2] + v[2]) / 2 }; }
    }
    return (FAR[key] = g);
  };
})();
