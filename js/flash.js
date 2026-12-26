/* 잿빛 고리 · flash — 섬광탄: 가까이서 마주 볼수록 오래 눈이 먼다. 벽 뒤나 등 뒤면 약하다. PC는 하얗게, VR은 부드러운 장막으로 가린다. 봇은 2~4초 못 본다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, V = G.vfx, RANGE = 26, dir = new THREE.Vector3(), eye = new THREE.Vector3();
  let veil = null, div = null, hold = 0, was = -1, rise = 0;
  P.blindK = 0;
  G.on('init', function () {
    const hud = document.getElementById('hud');
    div = document.createElement('div'); div.id = 'thWhite'; div.setAttribute('aria-hidden', 'true');
    div.style.cssText = 'position:fixed;inset:0;pointer-events:none;display:none;background:radial-gradient(ellipse at center,#fff 0%,#fffdf4 55%,#f3efe2 100%);opacity:0';
    if (hud && hud.parentNode) hud.parentNode.insertBefore(div, hud); else document.body.appendChild(div);      // 화면 표시(체력 등)는 하얀 막 위에 남는다
    /* VR 장막: 눈앞을 감싼 옅은 빛. 가운데는 조금 비쳐 보여 어지럽지 않다 */
    const g = new THREE.SphereGeometry(0.6, 20, 12), c = [], p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const f = G.clamp(-p.getZ(i) / 0.6, 0, 1); c.push(0.95, 0.94, 0.88, 1 - 0.28 * f * f * f); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
    veil = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    veil.renderOrder = 58; veil.frustumCulled = false; veil.visible = false; G.camera.add(veil);
  });

  /* 섬광이 눈에 닿는 세기 0~1: 거리, 가림(벽·연기), 보는 방향(fx·fy·fz) */
  function power(x, y, z, ex, ey, ez, fx, fy, fz) {
    const dx = x - ex, dy = y - ey, dz = z - ez, d = Math.hypot(dx, dy, dz) || 0.01;
    if (d > RANGE || !G.los(x, y, z, ex, ey, ez)) return 0;
    const near = Math.pow(1 - d / RANGE, 0.75), c = (dx * fx + dy * fy + dz * fz) / d, look = d < 1.5 ? 1 : G.clamp((c + 0.35) / 0.9, 0.16, 1);
    return Math.min(1, near * look * 1.2) * (G.smokeBlocks(x, y, z, ex, ey, ez) ? 0.35 : 1);
  }
  G.flashBang = function (x, y, z) {
    y += 0.25;
    const D = Math.hypot(x - P.hx, y - P.hy, z - P.hz), pan = G.panTo(x, z);
    let p = V.col(V.at(V.get(), x, y, z), 14, 14, 13); p.cell = 8; p.life = 0.16; p.s0 = 7; p.s1 = 10; p.add0 = p.add1 = 1; p.em0 = p.em1 = 1; p.fout = 0.7; p.rot = Math.random() * 6;
    p = V.col(V.at(V.get(), x, y, z), 5, 5, 4.6); p.cell = 9; p.life = 0.3; p.s0 = 14; p.s1 = 18; p.add0 = p.add1 = 1; p.em0 = p.em1 = 1; p.fout = 0.9;
    for (let i = 0; i < (V.quest ? 4 : 8); i++) { const a = Math.random() * 6.283, q = V.col(V.at(V.get(), x, y, z, Math.cos(a) * 2, 0.5 + Math.random(), Math.sin(a) * 2), 0.7, 0.7, 0.7); q.drag = 2; q.life = 1.6 + Math.random(); q.s0 = 0.5; q.s1 = 2; q.a = 0.45; q.cell = i & 3; q.rot = a; q.e1 = 0.5; q.wind = 1; }
    G.puff(x, y, z, 1, 0.98, 0.85, 22, 14);
    if (G.boomLight) G.boomLight(x, y + 0.4, z, 90, 0xf4f6ff);
    if (G.blastGlass) G.blastGlass(x, y, z, 2.2, true);
    let k = 0;
    if (P.alive && (G.state === 'play' || G.state === 'room')) {
      G.camera.getWorldPosition(eye); G.camera.getWorldDirection(dir);
      k = power(x, y, z, eye.x, eye.y, eye.z, dir.x, dir.y, dir.z);
      if (k > 0.05) { hold = Math.max(hold, k * 1.5); P.blindK = Math.max(P.blindK || 0, k); rise = 0; if (G.haptic) { G.haptic('left', k, 160); G.haptic('right', k, 160); } }
    }
    if (G.audio.flashBang) { G.audio.boom(D * 2.5, pan); G.audio.flashBang(k); } else G.audio.boom(D * 1.5, pan);      // flashBang(k): 귀울림 세기 0~1
    if (G.shake) G.shake(0.35 * G.clamp(1 - D / 30, 0, 1)); else if (G.boomShake) G.boomShake(0.4 * G.clamp(1 - D / 30, 0, 1));
    if (G.puppet() || G.state === 'room') return;             // 봇의 눈은 봇을 굴리는 쪽이 셈한다
    for (const b of G.bots) {
      if (!b.alive || b.hide || b.drop || Math.abs(b.x - x) > RANGE || Math.abs(b.z - z) > RANGE) continue;
      const q = power(x, y, z, b.x, b.y + (b.crouch ? 1.05 : 1.55), b.z, Math.sin(b.yaw), 0, Math.cos(b.yaw));
      if (q > 0.12) b.blindT = Math.max(b.blindT || 0, 2 + 2 * Math.min(1, q * 1.15));
    }
  };

  G.updateFlash = function (dt) {
    for (const b of G.bots) {                                 // 눈이 먼 봇: 아무도 못 보고, 쏘지 못하고, 비틀거린다
      if (!(b.blindT > 0)) continue;
      b.blindT -= dt; b.sees = false; b.reactT = Math.max(b.reactT || 0, 0.45); b.thinkT = Math.max(b.thinkT || 0, 0.12); b.flinchT = Math.max(b.flinchT || 0, 0.08);
      if (b.alive) b.yaw += Math.sin(G.now * 3.1 + b.x) * 1.3 * dt;
    }
    let k = P.blindK || 0;
    if (k > 0) {
      rise += dt;
      if (!P.alive || (G.state !== 'play' && G.state !== 'room')) { k = 0; hold = 0; }
      else if (hold > 0) hold -= dt;
      else k = Math.max(0, k - dt * (0.12 + k * 0.42));        // 처음에는 빠르게, 끝에는 천천히 돌아온다
      P.blindK = k < 0.01 ? 0 : k;
    }
    const vr = G.inVR, o = P.blindK > 0 ? Math.min(1, Math.pow(P.blindK, 0.55) * 1.04) * Math.min(1, rise / (vr ? 0.14 : 0.03)) : 0, s = Math.round(o * 100) * (vr ? -1 : 1);
    if (s === was) return;
    was = s;
    if (veil) { veil.visible = vr && o > 0.01; veil.material.opacity = o * 0.82; }
    if (div) { const on = !vr && o > 0.004; div.style.display = on ? 'block' : 'none'; div.style.opacity = o.toFixed(2); div.style.backdropFilter = div.style.webkitBackdropFilter = on && o < 0.95 ? 'blur(' + Math.round(o * 9) + 'px)' : 'none'; }
  };
  G.clearFlash = function () { P.blindK = 0; hold = 0; if (G.bots) for (const b of G.bots) b.blindT = 0; if (div) G.updateFlash(0); };
})();
