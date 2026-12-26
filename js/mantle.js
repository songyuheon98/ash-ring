/* 잿빛 고리 · mantle — 손으로 짚고 넘기. 허리에서 머리 위 높이까지의 턱을 짚으면 몸을 끌어올린다:
   얇은 담·난간은 뛰어넘어 건너편에 내려서고, 두꺼운 상자·지붕은 그 위로 올라선다.
   PC는 턱 앞에서 Space, VR은 손을 턱 위에 얹고 아래로 누르면(또는 그립을 쥐면) 된다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, near = [], probe = { x: 0, z: 0 }, hv = new THREE.Vector3(), mine = {};
  const M = (G.mantle = { on: false, t: 0, T: 1, over: false, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, top: 0, side: 1 });
  const hands = [{ in: false, y: 0 }, { in: false, y: 0 }];
  const DK = { y1: 0 }, NONE = [];
  G.ledge = null;                                            // 지금 앞에 있는, 넘거나 오를 수 있는 턱(안내 문구용)

  /* (x,z)에서 (dx,dz) 쪽으로 reach 안에 있는 턱을 찾는다. feet: 발 높이, maxH: 손이 닿는 높이.
     돌려주는 값 {top, over, lx, ly, lz}: 턱 높이, 뛰어넘는지(얇은 담) 올라서는지, 내려설 자리. 없으면 null. out을 주면 거기에 담는다(프레임마다 보는 쪽에서 새로 만들지 않게) */
  function find(x, z, feet, dx, dz, reach, maxH, out) {
    const ex = x + dx * reach, ez = z + dz * reach, B = G.nearBoxes ? G.nearBoxes(Math.min(x, ex), Math.max(x, ex), Math.min(z, ez), Math.max(z, ez), near) : G.boxes, ix = 1 / (dx || 1e-9), iz = 1 / (dz || 1e-9);
    let best = null, bt = reach, bx = 0;
    for (let i = 0; i < B.length; i++) {
      const b = B[i], h = b.y1 - feet;
      if (h < 0.5 || h > maxH || b.y0 > feet + 1.3) continue;                    // 걸어 오를 만큼 낮거나, 손이 안 닿거나, 머리 위에 떠 있다
      let t1 = (b.x0 - x) * ix, t2 = (b.x1 - x) * ix, tin = Math.min(t1, t2), tout = Math.max(t1, t2);
      t1 = (b.z0 - z) * iz; t2 = (b.z1 - z) * iz;
      tin = Math.max(tin, Math.min(t1, t2)); tout = Math.min(tout, Math.max(t1, t2));
      if (tin > tout || tout < 0 || tin > bt) continue;
      best = b; bt = Math.max(0, tin); bx = tout;
    }
    const D = feet < 0.6 && G.decks ? G.decks : NONE;                            // 부두 바닥판도 짚고 오를 수 있는 턱이다(물에서 부두로 올라올 때. 뭍의 판은 밑이 상자로 막혀 있다)
    for (let i = 0; i < D.length; i++) {
      const d = D[i], h = d.y - feet;
      if (h < 0.5 || h > maxH) continue;
      let t1 = (d.x0 - x) * ix, t2 = (d.x1 - x) * ix, tin = Math.min(t1, t2), tout = Math.max(t1, t2);
      t1 = (d.z0 - z) * iz; t2 = (d.z1 - z) * iz;
      tin = Math.max(tin, Math.min(t1, t2)); tout = Math.min(tout, Math.max(t1, t2));
      if (tin > tout || tin <= 0 || tin > bt) continue;                          // 바닥판 밑에 들어와 있으면(tin이 0 이하) 오르지 못한다
      DK.y1 = d.y; best = DK; bt = tin; bx = tout;
    }
    if (!best) return null;
    const top = best.y1, thick = bx - bt, over = thick < 0.95;
    const d = over ? bx + 0.55 : bt + 0.6, lx = x + dx * d, lz = z + dz * d;
    const floor = over ? G.standAt(lx, lz, top) : top, drop = floor < feet - 0.6, ly = drop ? feet : floor;   // 담 너머가 낭떠러지면 넘은 뒤 떨어진다
    if (over && floor > top + 0.05) return null;                                 // 담 너머가 더 높다
    probe.x = lx; probe.z = lz;
    if (G.pushOut(probe, ly, 0.28)) return null;                                 // 내려설 자리가 막혀 있다
    probe.x = x + dx * (bt + 0.15); probe.z = z + dz * (bt + 0.15);
    if (G.pushOut(probe, top + 0.02, 0.2)) return null;                          // 턱 바로 위가 막혀 있다(더 높은 벽이 겹쳐 있다)
    const R = out || {};
    R.top = top; R.over = over; R.drop = drop; R.lx = lx; R.ly = ly; R.lz = lz; R.h = top - feet;
    return R;
  }
  G.findLedge = find;                                        // 봇도 같은 식으로 낮은 담을 찾아 넘는다
  function start(L, side) {
    Object.assign(M, { on: true, t: 0, T: (L.over ? 0.42 : 0.36) + 0.2 * Math.max(0, L.h), over: L.over, drop: L.drop, x0: P.bx, y0: P.y, z0: P.bz, x1: L.lx, y1: L.ly, z1: L.lz, top: L.top, side: side || 1 });
    P.air = true; P.glide = P.deploy = P.swim = false; P.vx = P.vy = P.vz = 0; P.thrust = false; P.slideT = 0; P.low = '';
    if (G.audio.mantle) G.audio.mantle(); else { G.audio.foot(false); G.audio.reload(false); }
    if (G.state === 'play') G.missionAdd('vault', 1);
    if (G.haptic) { G.haptic('left', 0.7, 70); G.haptic('right', 0.5, 70); }
  }
  const ok = () => !M.on && P.alive && !P.down && !P.vehicle && !P.glide && (G.state === 'play' || G.state === 'room' || G.state === 'title');

  /* 보는 쪽 앞의 턱을 넘거나 오른다(PC의 Space, VR의 점프 단추). 했으면 true */
  G.tryMantle = function () {
    if (!ok() || (P.prone && !G.inVR)) return false;
    const L = find(P.bx, P.bz, P.y, P.fx, P.fz, 0.95, P.air ? 1.9 : P.swim ? 3.3 : 2.25, mine);                        // 물에서는 발을 차며 솟아 조금 더 높은 턱에 닿는다
    if (!L) return false;
    start(L, 1);
    return true;
  };
  /* 지금 앞에 넘을 턱이 있는지(화면 안내용) */
  G.scanLedge = function () { G.ledge = ok() && !P.air && !P.prone ? find(P.bx, P.bz, P.y, P.fx, P.fz, 0.95, P.swim ? 3.3 : 2.25, mine) : null; };

  /* 넘는 동안의 움직임: 먼저 몸이 올라가고(높은 턱일수록 오래), 이어서 앞으로 넘어간다 */
  G.stepMantle = function (dt) {
    const rig = G.rig, h = M.top - M.y0, lag = M.over ? G.clamp((h - 0.9) * 0.3, 0.05, 0.35) : 0.3;
    M.t += dt;
    const k = G.smooth(Math.min(1, M.t / M.T)), hk = G.smooth(G.clamp((k - lag) / (1 - lag), 0, 1)), yc = M.top + (M.over ? 0.45 : 0.55);
    const nx = M.x0 + (M.x1 - M.x0) * hk, nz = M.z0 + (M.z1 - M.z0) * hk, ny = (1 - k) * (1 - k) * M.y0 + 2 * k * (1 - k) * yc + k * k * M.y1;
    const mx = nx - P.bx, mz = nz - P.bz;                                         // 몸이 옮겨 갈 만큼(PC에서 기울이던 머리는 몸을 따라간다)
    rig.position.x += mx; rig.position.z += mz; P.hy += ny - rig.position.y; rig.position.y = ny;
    P.hx = P.x = P.hx + mx; P.hz = P.z = P.hz + mz; P.bx = nx; P.bz = nz; P.y = ny; P.speed = 2; P.air = true;
    if (!G.inVR) G.camera.rotation.z = Math.sin(Math.PI * k) * 0.07 * M.side;       // PC: 짚은 쪽으로 몸이 살짝 기운다
    if (M.t < M.T) return;
    const l = Math.hypot(M.x1 - M.x0, M.z1 - M.z0) || 1;
    M.on = false; P.air = !!M.drop; P.vy = M.drop ? -1.5 : 0;
    P.vx = ((M.x1 - M.x0) / l) * 2.2; P.vz = ((M.z1 - M.z0) / l) * 2.2;             // 넘은 기세로 조금 더 나아간다
    if (!G.inVR) G.camera.rotation.z = 0;
    G.audio.foot(P.y > G.SHIP.y - 2);
  };

  /* 손 밑에 있는 턱 윗면(손이 윗면에서 위로 10 cm, 아래로 24 cm 안) */
  function topUnder(x, y, z) {
    const B = G.nearBoxes ? G.nearBoxes(x - 0.1, x + 0.1, z - 0.1, z + 0.1, near) : G.boxes;
    for (let i = 0; i < B.length; i++) {
      const b = B[i], h = b.y1 - P.y;
      if (h >= 0.5 && h <= 2.25 && y <= b.y1 + 0.1 && y >= b.y1 - 0.24) return b;
    }
    return null;
  }
  /* VR: 손을 턱 위에 얹었다가 7 cm 넘게 내리누르면 그 턱을 넘는다. busy[i]가 참인 손(그립으로 붙잡고 오르는 중)은 건너뛴다. 넘기 시작했으면 true */
  G.handPlant = function (ctrls, busy) {
    if (!ok()) { hands[0].in = hands[1].in = false; return false; }
    for (let i = 0; i < ctrls.length; i++) {
      const c = ctrls[i], s = hands[i];
      if (!c || !c.userData.hand || (busy && busy[i])) { s.in = false; continue; }
      c.getWorldPosition(hv);
      if (!topUnder(hv.x, hv.y, hv.z)) { s.in = false; continue; }
      const role = c.userData.hand === (G.opt.lefty ? 'left' : 'right') ? 'right' : 'left';
      if (!s.in) { s.in = true; s.y = c.position.y; if (G.haptic) G.haptic(role, 0.35, 30); continue; }     // 턱에 손이 닿았다
      if (c.position.y > s.y) s.y = c.position.y;
      if (c.position.y > s.y - 0.07) continue;
      let dx = hv.x - P.hx, dz = hv.z - P.hz;
      const l = Math.hypot(dx, dz);
      if (l < 0.12) { dx = P.fx; dz = P.fz; } else { dx /= l; dz /= l; }
      const L = find(P.hx, P.hz, P.y, dx, dz, 1.15, 2.25, mine);
      s.in = false;
      if (L) { start(L, role === 'right' ? 1 : -1); return true; }
    }
    return false;
  };
})();
