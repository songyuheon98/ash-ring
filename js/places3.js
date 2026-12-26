/* 잿빛 고리 · places3 — 집의 디테일: 창틀, 문틀과 열린 문짝, 디딤돌, 차양, 옥상 난간, 노란 물탱크, 실외기, 안테나 */
(function () {
  'use strict';
  const G = window.G, mr = G.mulberry(5150), T = G.TEX;
  const DOORS = [0x2f6f73, 0x3f7fb0, 0x7a5a3a, 0x8a3b2e, 0x4a5a4a], FRAME = 0xe9e6dc, JAMB = 0x4a4038;

  /* 유리창: 창틀 안에 반투명한 유리 한 장씩(섬 전체를 메시 하나로). 총알은 지나가지만, 지나간 유리는 깨진다(G.glassHit) */
  const glass = [];
  G.panes = [];                                              // 창 하나: 벽 방향(ax: x를 따라 놓임), 벽 자리 f, 가로 a~b, 높이 y0~y1, 꼭짓점 시작 v
  const pane = (alongX, fixed, c, y0, len, hh) => {
    const a = c - len / 2, b = c + len / 2, y1 = y0 + hh;
    G.panes.push({ ax: alongX, f: fixed, a: a, b: b, y0: y0, y1: y1, v: glass.length / 3, broken: false });
    if (alongX) glass.push(a, y0, fixed, b, y0, fixed, b, y1, fixed, a, y0, fixed, b, y1, fixed, a, y1, fixed);
    else glass.push(fixed, y0, a, fixed, y0, b, fixed, y1, b, fixed, y0, a, fixed, y1, b, fixed, y1, a);
  };
  G.glassPane = pane;
  /* 깨지는 유리: 총알(내 총·봇의 탄 궤적)이 지나가거나 수류탄이 가까이 터지면 그 창유리가 깨져 조각이 쏟아지고 창이 뚫린다.
     여럿이 할 때는 깬 사람이 알리고(glass), 판이 새로 열리면 모두 되돌린다 */
  let orig = null;
  function collapse(p) {                                       // 두 삼각형을 한 점으로 접어 지운다
    const pa = G.glassMesh.geometry.attributes.position, arr = pa.array, j0 = p.v * 3;
    for (let k = 1; k < 6; k++) { const j = j0 + k * 3; arr[j] = arr[j0]; arr[j + 1] = arr[j0 + 1]; arr[j + 2] = arr[j0 + 2]; }
    pa.needsUpdate = true;
  }
  /* 늦게 들어온 사람: 이미 깨진 창 번호를 받아 조각·소리 없이 깨진 채로 둔다 */
  G.brokenPanes = () => G.panes.reduce((a, p, i) => { if (p.broken) a.push(i); return a; }, []);
  G.applyBrokenPanes = function (list) {
    if (!G.glassMesh) return;
    for (const i of list || []) { const p = G.panes[i]; if (p && !p.broken) { p.broken = true; collapse(p); } }
  };
  G.breakPane = function (i, quiet, hx, hy, hz, dx, dz) {
    const p = G.panes[i];
    if (!p || p.broken || !G.glassMesh) return;
    p.broken = true;
    collapse(p);
    const cu = (p.a + p.b) / 2, cy = (p.y0 + p.y1) / 2;
    if (hx === undefined) { hx = p.ax ? cu : p.f; hy = cy; hz = p.ax ? p.f : cu; }
    let nx = p.ax ? 0 : 1, nz = p.ax ? 1 : 0;                 // 조각이 튀는 쪽: 총알이 가던 쪽(없으면 바깥쪽 아무 쪽)
    if (dx !== undefined) { const s = p.ax ? Math.sign(dz) || 1 : Math.sign(dx) || 1; nx *= s; nz *= s; }
    if (G.shards) G.shards(p, hx, hy, hz, nx, nz);
    const P = G.player;
    if (G.audio.glass) G.audio.glass(Math.hypot(hx - P.hx, hz - P.hz), G.panTo(hx, hz));
    if (!quiet && G.net && G.net.inGame && G.net.inGame()) G.net.send({ t: 'glass', i: i });
  };
  /* 한 줄의 탄도(o에서 d 방향으로 tmax까지)가 지나는 가장 가까운 유리를 깬다 */
  G.glassHit = function (ox, oy, oz, dx, dy, dz, tmax) {
    let best = -1, bt = tmax;
    for (let i = 0; i < G.panes.length; i++) {
      const p = G.panes[i];
      if (p.broken) continue;
      const dn = p.ax ? dz : dx;
      if (Math.abs(dn) < 1e-5) continue;
      const t = (p.f - (p.ax ? oz : ox)) / dn;
      if (t <= 0.05 || t >= bt) continue;
      const u = p.ax ? ox + dx * t : oz + dz * t, y = oy + dy * t;
      if (u < p.a || u > p.b || y < p.y0 || y > p.y1) continue;
      best = i; bt = t;
    }
    if (best >= 0) G.breakPane(best, false, ox + dx * bt, oy + dy * bt, oz + dz * bt, dx, dz);
    return best >= 0;
  };
  G.blastGlass = function (x, y, z, r, quiet) {
    for (let i = 0; i < G.panes.length; i++) {
      const p = G.panes[i], cu = (p.a + p.b) / 2, px = p.ax ? cu : p.f, pz = p.ax ? p.f : cu;
      if (!p.broken && Math.hypot(px - x, (p.y0 + p.y1) / 2 - y, pz - z) < r) G.breakPane(i, quiet, undefined, undefined, undefined, px - x, pz - z);
    }
  };
  G.resetGlass = function () {
    if (!orig || !G.glassMesh) return;
    G.glassMesh.geometry.attributes.position.array.set(orig); G.glassMesh.geometry.attributes.position.needsUpdate = true;
    for (const p of G.panes) p.broken = false;
  };
  const shade = (c, k) => (((((c >> 16) & 255) * k) | 0) << 16) | (((((c >> 8) & 255) * k) | 0) << 8) | (((c & 255) * k) | 0);

  function extras(H) {
    const x0 = H.cx - H.w / 2, x1 = H.cx + H.w / 2, z0 = H.cz - H.d / 2, z1 = H.cz + H.d / 2, y = H.y, top = y + H.h + 0.26;
    /* 굽도리: 벽 아래 45 cm를 조금 두껍고 어둡게(문 자리는 비운다). 땅에 붙은 느낌이 난다 */
    G.tex(T.concrete);
    const base = shade(H.wallC, 0.76);
    [['n', true, z0, x0, x1, H.cx], ['s', true, z1, x0, x1, H.cx], ['w', false, x0, z0, z1, H.cz], ['e', false, x1, z0, z1, H.cz]].forEach((s) => {
      const segs = s[0] === H.door ? [[s[3] - 0.17, s[5] - H.dw / 2 - 0.08], [s[5] + H.dw / 2 + 0.08, s[4] + 0.17]] : [[s[3] - 0.17, s[4] + 0.17]];
      for (const g of segs) {
        const len = g[1] - g[0], mid = (g[0] + g[1]) / 2;
        if (len < 0.05) continue;
        if (s[1]) G.box(mid, y + 0.225, s[2], len, 0.45, 0.38, base, false); else G.box(s[2], y + 0.225, mid, 0.38, 0.45, len, base, false);
      }
      if (s[0] !== H.door && (s[1] ? H.w : H.d) > 5) pane(s[1], s[2], s[5], y + 1.0, 1.6, 1.0);
    });
    /* 빗물받이(지붕 끝 아래)와 두 모서리의 홈통 */
    if (!H.big) {
      G.tex(T.steel);
      const gc = 0x8a8d88, ex = H.w / 2 + 0.3, ez = H.d / 2 + 0.3;
      G.box(H.cx, y + H.h - 0.04, H.cz - ez, H.w + 0.6, 0.09, 0.1, gc, false); G.box(H.cx, y + H.h - 0.04, H.cz + ez, H.w + 0.6, 0.09, 0.1, gc, false);
      for (const c of [[H.cx - ex, H.cz - ez], [H.cx + ex, H.cz + ez]]) {
        G.cyl(c[0], y + 0.05, c[1], 0.05, 0.05, H.h - 0.05, 6, gc);
        G.box(c[0], y + 0.12, c[1], 0.16, 0.06, 0.16, gc, false);
      }
    }
    /* 창틀: 문이 없는 벽 가운데에 창이 있다(벽이 5 m 넘을 때) */
    G.tex(T.plaster);
    [['n', true, z0, H.w, H.cx], ['s', true, z1, H.w, H.cx], ['w', false, x0, H.d, H.cz], ['e', false, x1, H.d, H.cz]].forEach((s) => {
      if (s[0] === H.door || s[3] <= 5) return;
      const strip = (off, cy, len, hh) => {
        if (s[1]) G.box(s[4] + off, y + cy, s[2], len, hh, 0.36, FRAME, false); else G.box(s[2], y + cy, s[4] + off, 0.36, hh, len, FRAME, false);
      };
      strip(0, 1.0, 1.74, 0.07); strip(0, 2.0, 1.74, 0.07); strip(-0.83, 1.5, 0.07, 1.0); strip(0.83, 1.5, 0.07, 1.0); strip(0, 1.5, 0.05, 1.0);
    });

    /* 문: along은 벽을 따라, across는 벽에서 바깥으로 */
    const alongX = H.door === 'n' || H.door === 's', out = H.door === 'n' || H.door === 'w' ? -1 : 1;
    const dc = alongX ? H.cx : H.cz, df = { n: z0, s: z1, w: x0, e: x1 }[H.door], len = alongX ? H.w : H.d;
    const part = (along, cy, across, la, hh, lc, color, tex) => {
      G.tex(tex);
      if (alongX) G.box(dc + along, y + cy, df + across, la, hh, lc, color, false); else G.box(df + across, y + cy, dc + along, lc, hh, la, color, false);
    };
    part(-H.dw / 2 - 0.04, H.dh / 2, 0, 0.08, H.dh, 0.36, JAMB, T.wood); part(H.dw / 2 + 0.04, H.dh / 2, 0, 0.08, H.dh, 0.36, JAMB, T.wood);
    part(0, H.dh + 0.04, 0, H.dw + 0.16, 0.08, 0.36, JAMB, T.wood);
    if (H.dw < 3) {
      const lc = DOORS[(mr() * DOORS.length) | 0]; if (!G.doors) part(-H.dw / 2 + 0.03, H.dh / 2, out * (H.dw / 2), 0.05, H.dh - 0.06, H.dw - 0.12, lc, T.ribbed);   // 활짝 열린 문짝
      part(0, 0.05, out * 0.5, H.dw + 0.4, 0.1, 0.7, 0x9a9a92, T.concrete);                                                             // 디딤돌
      if (mr() < 0.6) part(0, H.dh + 0.3, out * 0.55, H.dw + 0.7, 0.06, 1.0, H.roofC, T.ribbed);                                        // 차양
      if (len / 2 - (H.dw / 2 + 1.1) > 0.6 && mr() < 0.6) {                                                                             // 실외기
        part(H.dw / 2 + 1.1, 0.45, out * 0.32, 0.85, 0.6, 0.32, 0xd9dbd6, T.steel); part(H.dw / 2 + 1.1, 0.45, out * 0.49, 0.6, 0.45, 0.02, 0x3a3d40, T.steel);
      }
    } else part(0, H.dh + 0.3, out * 0.12, H.dw + 0.3, 0.45, 0.4, 0x6d7478, T.steel);                                                   // 창고 셔터 통

    if (H.big) {                                             // 창고 지붕의 환기구
      G.tex(T.ribbed);
      for (let i = -1; i <= 1; i++) G.box(H.cx + (H.w > H.d ? i * H.w * 0.28 : 0), top + 0.25, H.cz + (H.w > H.d ? 0 : i * H.d * 0.28), 1.2, 0.5, 0.9, 0x6d7478, false);
      return;
    }
    /* 옥상: 낮은 난간(엎드리면 몸을 가린다), 노란 물탱크, 안테나 */
    const rw = H.w + 0.7, rd = H.d + 0.7, ph = 0.32;
    G.tex(T.plaster);
    G.box(H.cx, top + ph / 2, H.cz - rd / 2 + 0.09, rw, ph, 0.18, H.wallC); G.box(H.cx, top + ph / 2, H.cz + rd / 2 - 0.09, rw, ph, 0.18, H.wallC);
    G.box(H.cx - rw / 2 + 0.09, top + ph / 2, H.cz, 0.18, ph, rd - 0.36, H.wallC); G.box(H.cx + rw / 2 - 0.09, top + ph / 2, H.cz, 0.18, ph, rd - 0.36, H.wallC);
    if (mr() < 0.55) {
      const tx = H.cx + (mr() - 0.5) * (H.w - 3), tz = H.cz + (mr() - 0.5) * (H.d - 3);
      G.tex(T.concrete); G.box(tx, top + 0.15, tz, 1.3, 0.3, 1.3, 0x8d8f86, false);
      G.tex(T.roof); G.cyl(tx, top + 0.3, tz, 0.6, 0.6, 1.05, 10, 0xe2b53c); G.cyl(tx, top + 1.35, tz, 0.6, 0.15, 0.2, 10, 0xd0a430);
      G.solid(tx - 0.55, tx + 0.55, top, top + 1.5, tz - 0.55, tz + 0.55);
    }
    if (mr() < 0.5) {
      const ax = H.cx + (mr() - 0.5) * (H.w - 2), az = H.cz + (mr() - 0.5) * (H.d - 2);
      G.tex(T.steel); G.box(ax, top + 1.3, az, 0.05, 2.6, 0.05, 0x8f9a9c, false);
      G.box(ax, top + 2.3, az, 0.9, 0.04, 0.04, 0x8f9a9c, false); G.box(ax, top + 2.0, az, 0.6, 0.04, 0.04, 0x8f9a9c, false);
    }
  }

  G.initPlaces3 = function () {
    for (const H of G.houses) extras(H);
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(glass, 3)); gg.computeVertexNormals();
    const gm = new THREE.Mesh(gg, new THREE.MeshPhongMaterial({ color: 0x51707d, specular: 0xdfefff, shininess: 80, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));
    gm.renderOrder = 1; G.scene.add(gm); G.glassMesh = gm;
    gg.attributes.position.setUsage(THREE.DynamicDrawUsage); orig = new Float32Array(glass);      // 깨진 창을 되돌릴 원본
    G.tex(T.plaster);
    G.initPlaces4();
  };
})();
