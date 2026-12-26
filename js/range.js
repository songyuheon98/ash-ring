/* 잿빛 고리 · range — 비행선 갑판의 훈련 표적: 남쪽 난간 앞에 선 과녁 셋과 바깥 하늘에 뜬 풍선 여섯 */
(function () {
  'use strict';
  const G = window.G, S = G.SHIP, Y = S.y, all = [];
  let on = false;
  G.dummies = [];                                           // 명중 판정 대상(갑판에 있을 때만 채운다)
  G.rangeHits = 0; G.rangeDowns = 0;

  G.initRange = function () {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const PLY = 0xb8946a, RED = 0xf2542d, WHITE = 0xe9e6dc, DK = 0x2c3136;
    /* 사람 크기 과녁: 받침, 기둥, 몸통 판, 머리 판. 맞아 쓰러지면 발밑을 축으로 뒤로 넘어갔다가 다시 선다 */
    const board = G.assemble([['box', DK, 0, 0.03, 0, 0.6, 0.06, 0.5], ['box', DK, 0, 0.42, 0, 0.08, 0.76, 0.08],
      ['box', PLY, 0, 1.1, 0, 0.56, 0.72, 0.04], ['box', WHITE, 0, 1.12, -0.022, 0.38, 0.46, 0.01], ['box', RED, 0, 1.14, -0.03, 0.16, 0.2, 0.01],
      ['cyl', PLY, 0, 1.64, 0, 0.17, 0.04, 0.17, 1.5708], ['cyl', RED, 0, 1.64, -0.024, 0.07, 0.012, 0.07, 1.5708]]);
    [[-4.2, 11.3], [0, 11.8], [4.2, 11.3]].forEach((p) => {
      const m = new THREE.Mesh(board, mat);
      m.position.set(p[0], Y, p[1]); m.castShadow = true; m.visible = false; G.scene.add(m);
      all.push({ isTarget: true, kind: 'board', name: '과녁', g: m, x: p[0], y: Y, z: p[1], crouch: false, alive: false, hp: 100, t: 0 });
    });
    /* 풍선: 사람 키만 한 길쭉한 기상 풍선. 남쪽 바깥 22~68 m에 떠서 천천히 오르내린다 */
    const ball = G.assemble([['sph', RED, 0, 0.95, 0, 0.42, 0.85, 0.42], ['sph', WHITE, 0, 0.95, 0, 0.427, 0.2, 0.427],
      ['bone', DK, 0, 0.12, 0, 0, -0.5, 0, 0.012], ['box', WHITE, 0, -0.56, 0, 0.16, 0.12, 0.02]]);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(ball, mat);
      m.visible = false; G.scene.add(m);
      all.push({ isTarget: true, kind: 'ball', name: '풍선', g: m, x: 0, y: 0, z: 0, by: 0, ph: i * 1.7, crouch: false, alive: false, hp: 1, t: 0 });
    }
  };
  /* 훈련 동료: 갑판 한쪽에 쓰러져 있다. 곁에서 E(VR은 지도 든 손 그립)를 누르고 있으면 일어섰다가 9초 뒤 다시 쓰러진다(일으켜 세우기 연습) */
  let mate = null, tipT = 0;
  G.rangeRevs = 0;
  function placeMate() {
    if (!mate) {
      const av = G.makeAvatar(0x556070, { helm: 0x2b2f36 });
      G.scene.add(av.root); G.markAvatar(av, true);
      mate = { av: av, name: '훈련 동료', x: 0, y: Y, z: 0, down: true, t: 0, revK: 0 };
    }
    for (const p of [[-5.4, 4.6], [5.4, 4.6], [-5.6, 0.5], [5.6, 0.5], [-4, 7.5]]) {      // 물건에 겹치지 않는 자리
      mate.x = p[0]; mate.z = p[1];
      if (!G.pushOut({ x: p[0], z: p[1] }, Y, 0.6)) break;
    }
    mate.down = true; mate.t = 0; mate.av.root.visible = true;
    mate.av.root.position.set(mate.x, Y, mate.z); mate.av.root.rotation.set(0, Math.atan2(S.spawn[0] - mate.x, S.spawn[2] - mate.z), 0);
  }
  function updateMate(dt) {
    const P = G.player, SQ = G.sq, near = mate.down && !P.air && Math.hypot(mate.x - P.hx, mate.z - P.hz) < 2.3 && Math.abs(P.y - Y) < 1;
    if (near && SQ.revTarget !== mate) { SQ.revTarget = mate; SQ.revT = 0; }
    if (!near && SQ.revTarget === mate) { SQ.revTarget = null; SQ.revT = 0; }
    if (near && SQ.hold) {
      SQ.revT += dt;
      if (SQ.revT >= SQ.rev) {
        mate.down = false; mate.t = 9; SQ.revTarget = null; SQ.revT = 0; G.rangeRevs++;
        G.feed('훈련 동료를 일으켜 세웠다', 'pick'); G.audio.heal();
      }
    } else if (near) SQ.revT = 0;
    if (!mate.down && (mate.t -= dt) <= 0) mate.down = true;
    if (G.inVR && near && (tipT -= dt) <= 0) {                   // VR: 눈앞 알림으로 하는 법과 진행을 알려 준다
      tipT = SQ.hold ? 0.9 : 3;
      G.vrToast(SQ.hold ? '훈련 동료 일으켜 세우는 중 · ' + Math.round((SQ.revT / SQ.rev) * 100) + '%' : '지도 든 손 그립을 쥐고 있으면 일으켜 세웁니다', 'pick');
    }
    const hx = P.hx - mate.x, hz = P.hz - mate.z;
    G.lodAvatar(mate.av, false);
    G.poseAvatar(mate.av, { speed: 0, crouch: mate.down, down: mate.down, aim: false, headYaw: mate.down ? 0 : G.clamp(G.angDiff(mate.av.root.rotation.y, Math.atan2(hx, hz)), -1.2, 1.2) }, dt);
  }
  function float(b) {
    const d = 22 + Math.random() * 46, a = (Math.random() - 0.5) * 1.5;      // 남쪽(+z)을 가운데로 좌우 43도
    b.x = Math.sin(a) * d; b.z = S.z1 + Math.cos(a) * d; b.by = Y + 0.5 + Math.random() * 11; b.y = b.by; b.alive = true; b.g.visible = true;
  }
  G.showRange = function (v) {
    on = v; G.dummies.length = 0;
    for (const b of all) {
      b.g.visible = v; b.alive = v; b.t = 0;
      if (!v) continue;
      if (b.kind === 'ball') float(b); else { b.hp = 100; b.g.rotation.x = 0; }
      G.dummies.push(b);
    }
    if (v) { G.rangeHits = 0; G.rangeDowns = 0; G.rangeBoards = 0; G.rangeBalls = 0; G.rangeRevs = 0; placeMate(); }
    else if (mate) { mate.av.root.visible = false; if (G.sq.revTarget === mate) { G.sq.revTarget = null; G.sq.revT = 0; } }
  };
  /* 표적을 맞혔다: 풍선은 한 발에 터지고, 과녁은 피해 100이 쌓이면 넘어간다 */
  G.hitTarget = function (b, dmg, head) {
    if (!b.alive) return;
    G.rangeHits++;
    b.hp -= dmg * (head ? 1.7 : 1);
    if (b.kind === 'ball') {
      b.alive = false; b.g.visible = false; b.t = 2.5; G.rangeDowns++; G.rangeBalls++;
      G.puff(b.x, b.y + 0.95, b.z, 0.95, 0.33, 0.18, 14, 5); G.audio.pop(G.panTo(b.x, b.z));
    } else if (b.hp <= 0) { b.alive = false; b.t = 2.6; G.rangeDowns++; G.rangeBoards++; G.audio.kill(); }
  };
  G.updateRange = function (dt, now) {
    if (!on) return;
    if (mate) updateMate(dt);
    for (const b of all) {
      if (b.kind === 'ball') {
        if (!b.alive) { if ((b.t -= dt) <= 0) float(b); continue; }
        b.y = b.by + Math.sin(now * 0.6 + b.ph) * 0.8; b.g.position.set(b.x, b.y, b.z); b.g.rotation.y = now * 0.3 + b.ph;
      } else if (!b.alive) {
        b.t -= dt;
        b.g.rotation.x = b.t > 0.5 ? Math.min(1.45, b.g.rotation.x + dt * 9) : Math.max(0, b.g.rotation.x - dt * 5);
        if (b.t <= 0) { b.alive = true; b.hp = 100; b.g.rotation.x = 0; }
      }
    }
  };
})();
