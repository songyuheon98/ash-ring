/* 잿빛 고리 · boom — 폭발: 섬광, 불덩이, 솟구치는 흙, 땅을 훑는 먼지와 충격파 고리, 파편, 오래 남는 연기 기둥, 그을음, 불빛, 흔들림. 멀면 가볍게 그린다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, V = G.vfx, R = Math.random;
  let light = null, lk = 0, lf = 0, shake = 0, px = 0, py = 0, gk = 0, gx = 0, gy = 0, gz = 0;

  G.initBoom = function () {
    if (!G.isQuest) { light = new THREE.PointLight(0xffb060, 0, 34, 2); G.scene.add(light); }      // 주변이 번쩍인다(헤드셋에서는 뺀다)
  };
  /* 잠깐 번쩍이는 불빛. 불길(burn.js)도 이 등을 나눠 쓴다: 폭발이 먼저다 */
  /* 둘레를 비추는 등은 짧고 약하게(예전에는 가까운 집 벽 한 면이 0.25초 동안 새하얗게 날아갔다). '번쩍임 줄이기'를 켜면 더 약하게 */
  const soft = () => (G.opt.softFlash ? 0.4 : 1);
  G.boomLight = function (x, y, z, k, color) { lk = k * 0.075 * soft(); lf = lk / 0.12; gk = (k / 60) * soft(); gx = x; gy = y; gz = z; if (light) { light.position.set(x, y, z); light.color.setHex(color || 0xffb060); } };
  G.boomShake = function (k) { shake = Math.min(1.2, shake + k); };

  const lo = (a, b) => a + (b - a) * R();
  G.explode = function (x, y, z) {
    const d = Math.hypot(x - P.hx, y - P.hy, z - P.hz), F = V.floor(x, y, z, 2.4), wet = F.s === 'water', gnd = F.hit ? F.y : -999;
    const lod = d > 160 ? 2 : d > 70 || V.quest ? 1 : 0, cnt = (a, b, c) => (lod === 2 ? c : lod ? b : a), y0 = F.hit ? F.y : y;
    const cr = F.r, cg = F.g, cb = F.b, dust = F.s === 'metal' || F.s === 'glass' ? 0.6 : 1;
    let p;
    /* 1. 섬광: 갈래진 빛 한 번, 퍼지는 빛무리, 땅에 비친 빛 */
    const q = soft();
    p = V.col(V.at(V.get(), x, y + 0.5, z), 5.2 * q, 3.7 * q, 1.9 * q); p.cell = 8; p.life = 0.1; p.s0 = wet ? 3.6 : 4.6; p.s1 = 6.4; p.add0 = p.add1 = 1; p.em0 = p.em1 = 1; p.fout = 0.6; p.rot = R() * 6;
    p = V.col(V.at(V.get(), x, y + 0.7, z), 1.7 * q, 0.86 * q, 0.3 * q); p.cell = 9; p.life = 0.36; p.s0 = 7; p.s1 = 10.5; p.add0 = p.add1 = 1; p.em0 = p.em1 = 1; p.fout = 0.95; p.a = 0.75;
    if (F.hit && lod < 2) {
      p = V.col(V.at(V.get(), x + F.nx * 0.12, y0 + F.ny * 0.12, z + F.nz * 0.12), 1.5 * q, 0.66 * q, 0.2 * q); p.mode = 1; p.nx = F.nx; p.ny = F.ny; p.nz = F.nz; p.cell = 9; p.life = 0.34; p.s0 = p.s1 = 11; p.add0 = p.add1 = 1; p.em0 = p.em1 = 1; p.fout = 0.95;
      p = V.col(V.at(V.get(), x + F.nx * 0.16, y0 + F.ny * 0.16, z + F.nz * 0.16), 0.95, 0.88, 0.76); p.mode = 1; p.nx = F.nx; p.ny = F.ny; p.nz = F.nz; p.cell = 10; p.life = 0.34; p.s0 = 1.5; p.s1 = 17; p.add0 = p.add1 = 0.8; p.em0 = p.em1 = 1; p.fout = 0.8; p.a = 0.42;      // 충격파 고리
    }
    /* 2. 불덩이: 타오르다 그대로 검은 연기가 된다 */
    const fire = wet ? 1 : cnt(11, 7, 4);
    for (let i = 0; i < fire; i++) {
      const a = R() * 6.283, u = lo(0.1, 1), s = lo(2, 7) * (i ? 1 : 0.2);
      p = V.col(V.at(V.get(), x, y + 0.35, z, Math.cos(a) * s * (1.05 - u * 0.5), 1.2 + u * 5.2, Math.sin(a) * s * (1.05 - u * 0.5)), 3.6, 1.05, 0.15, 0.1, 0.066, 0.05);
      p.drag = 5; p.g = 1.6; p.life = lo(0.95, 1.7); p.ck = 0.5; p.s0 = lo(1.1, 1.7); p.s1 = lo(2.8, 4.1); p.add0 = 0.8; p.add1 = 0; p.em0 = 1; p.em1 = 0; p.a = 0.9; p.fout = 0.6; p.e0 = 0; p.e1 = 0.55; p.cell = i & 3; p.rot = a; p.vr = lo(-0.8, 0.8); p.ny = 0.5; p.gy = gnd;
    }
    /* 3. 오래 남는 연기 기둥: 위로 갈수록 옅고 바람에 눕는다 */
    for (let i = 0, n = wet ? 0 : cnt(11, 6, 4); i < n; i++) {
      const a = R() * 6.283, u = i / n, s = lo(0.2, 0.9), k = lo(0.85, 1.25);
      p = V.col(V.at(V.get(), x + Math.cos(a) * 0.5, y + 0.4 + u * 0.8, z + Math.sin(a) * 0.5, Math.cos(a) * s, 0.3 + u * u * 4.2, Math.sin(a) * s), 0.085 * k, 0.078 * k, 0.072 * k, 0.24 + cr * 0.2, 0.23 + cg * 0.2, 0.215 + cb * 0.2);
      p.drag = 0.9; p.g = 0.12 + u * 0.4; p.wind = 1.5 + u * 1.6; p.life = lo(3.6, 5) + u * 2.6; p.ck = 0.8; p.fin = 0.5; p.s0 = 1.3; p.s1 = lo(3.6, 5.2) * (lod ? 1.4 : 1); p.a = 0.72; p.fout = 0.7; p.e1 = 0.62; p.cell = i & 3; p.rot = a; p.vr = lo(-0.22, 0.22); p.ny = 0.4; p.gy = gnd;
    }
    if (F.hit) {
      /* 4. 솟구치는 흙(물이면 물기둥) */
      for (let i = 0, n = cnt(9, 6, 2); i < n; i++) {
        const w = wet ? 2.1 : 1, tl = (i / Math.max(1, n - 1) - 0.5) * 1.5, k = lo(0.75, 1.15) * dust;
        p = V.col(V.at(V.get(), x + lo(-0.4, 0.4), y0 - 0.15, z + lo(-0.4, 0.4), tl * 0.8, lo(2.4, 4.2) * (wet ? 1.5 : 1), lo(-0.6, 0.6)), cr * k, cg * k, cb * k);
        p.mode = 2; p.bot = 1; p.cell = 11; p.drag = 1; p.g = -5.5; p.life = lo(0.8, 1.35) * (wet ? 1.25 : 1); p.s0 = 1.7; p.s1 = lo(3.8, 5.8) * w; p.str = lo(1, 1.45); p.rot = -tl * 0.75; p.a = 0.9 * dust; p.fout = 0.7; p.e0 = 0.05; p.e1 = 0.62; p.ny = 0.6;
      }
      /* 5. 바닥을 훑고 퍼지는 먼지 */
      for (let i = 0, n = cnt(13, 8, 3); i < n; i++) {
        const a = (i / n) * 6.283 + R() * 0.4, s = lo(8, 14), k = lo(0.95, 1.3);
        p = V.col(V.at(V.get(), x + Math.cos(a) * 0.6, y0 + 0.35, z + Math.sin(a) * 0.6, Math.cos(a) * s, lo(0.1, 0.7), Math.sin(a) * s), cr * 0.75 * k + 0.05, cg * 0.75 * k + 0.05, cb * 0.75 * k + 0.05, cr * k + 0.16, cg * k + 0.155, cb * k + 0.15);
        p.drag = 3.3; p.wind = 0.9; p.life = lo(1.5, 3); p.s0 = 0.8; p.s1 = lo(2.4, 3.8); p.a = (wet ? 0.45 : 0.62) * dust; p.fout = 0.75; p.fin = 0.05; p.e1 = 0.6; p.cell = (i & 1) ? 15 : i & 3; p.rot = R() * 6; p.vr = lo(-0.4, 0.4); p.ny = 0.7; p.gy = y0;
      }
      if (!wet) {
        if (lod < 2) V.scorch(x, y0, z, 2.3, 0.92, 75);
        /* 6. 재질마다 다른 파편 */
        const kind = F.s === 'wood' ? 'wood' : F.s === 'metal' ? 'metal' : F.s === 'stone' ? 'stone' : F.s === 'glass' ? 'glass' : 'dirt';
        if (d < 110) V.debris(x, y0, z, kind === 'dirt' ? (F.s === 'sand' ? 7 : 16) : 14, kind, cr * 0.8, cg * 0.8, cb * 0.8, kind === 'metal' ? 11 : 9, y0);
      } else if (G.audio.splash) G.audio.splash(d, G.panTo(x, z));
    }
    /* 7. 불똥 */
    if (!wet && d < 140) {
      for (let i = 0, n = cnt(12, 6, 0); i < n; i++) {
        const a = R() * 6.283, s = lo(6, 13), u = R();
        p = V.col(V.at(V.get(), x, y + 0.3, z, Math.cos(a) * s * (1 - u * 0.6), 2 + u * 9, Math.sin(a) * s * (1 - u * 0.6)), 6, 3.2, 1, 2.5, 0.5, 0.08);
        p.drag = 1.4; p.g = -9; p.life = lo(0.5, 1.2); p.s0 = 0.16; p.s1 = 0.05; p.cell = 13; p.add0 = p.add1 = 1; p.em0 = p.em1 = 1;
      }
      G.puff(x, y + 0.3, z, 1, 0.62, 0.2, V.quest ? 8 : 16, 15);
    }
    if (G.blastGlass) G.blastGlass(x, y, z, 4.5, true);           // 가까운 창유리가 폭풍에 깨진다(폭발은 모두가 저마다 그리므로 알리지 않는다)
    G.boomLight(x, y + 1, z, wet ? 24 : 48, 0xffb060);
    G.audio.boom(d, G.panTo(x, z));
    const sk = 9 / (d + 3);
    if (sk > 0.06) { if (G.shake) G.shake(Math.min(1, sk)); else G.boomShake(sk); }
    if (G.haptic && d < 40) { const k = G.clamp(1.2 - d / 30, 0.15, 1); G.haptic('left', k, 220); G.haptic('right', k, 220); }
    G.pings.push({ x: x, z: z, t: G.now });
  };

  G.updateBoom = function (dt) {
    G.updateSmoke(dt); G.updateFires(dt); G.updateFlash(dt);
    gk = Math.max(0, gk - dt * 4.5);
    V.glow(0, gx, gy, gz, 7 * gk, 4.2 * gk, 1.8 * gk, 0.06);
    if (light) {
      lk = Math.max(0, lk - dt * lf);
      const f = G.fireLight;
      if (lk <= 0 && f) { light.position.set(f.x, f.y + 1.1, f.z); light.color.setHex(0xff8436); light.intensity = 4.5 * f.lk; } else light.intensity = lk;
    }
    V.update(dt);
    /* PC: 화면이 떨린다(시선은 흔들림이 끝나면 제자리). fx의 G.shake가 있으면 그쪽이 맡는다 */
    const a = G.inVR ? 0 : shake * 0.022, nx = (R() - 0.5) * a, ny = (R() - 0.5) * a;
    G.camera.rotation.x += nx - px; G.rig.rotation.y += ny - py; px = nx; py = ny;
    shake *= Math.exp(-7 * dt);
    if (shake < 0.004) shake = 0;
  };
  /* 새 판·대기실로 갈 때 화면에 남은 연기·불·파편을 모두 지운다 */
  G.resetBoom = function () { G.clearSmoke(); G.clearFires(); G.clearFlash(); V.clear(); lk = gk = 0; if (light) light.intensity = 0; };
})();
