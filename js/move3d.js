/* 잿빛 고리 · move3d — 위아래 움직임: 설 수 있는 높이, 붙잡을 수 있는 곳, 출발 발판 */
(function () {
  'use strict';
  const G = window.G;
  let pad = null, padBox = null;
  G.DROP = G.cfg.SIZE > 1500 ? 260 : 150;     // 출발 발판 높이(m). 섬이 크면 높이도 높다: 활강으로 멀리까지 닿는다

  /* 네모에 걸치는 상자들. 격자(collide.js의 nearBoxes)가 있으면 그것을, 없으면 전부를 준다: 쓰는 쪽에서 자리를 한 번 더 확인한다 */
  const near = [];
  const boxesIn = (x0, x1, z0, z1) => (G.nearBoxes ? G.nearBoxes(x0, x1, z0, z1, near) : G.boxes);
  /* 머리 위 천장(발보다 1 m 넘게 높은 상자의 밑면) 가운데 가장 낮은 것. 없으면 1e9 */
  G.ceilAt = function (x, z, feetY) {
    const r = 0.18, B = boxesIn(x - r, x + r, z - r, z + r);
    let c = 1e9;
    for (let i = 0; i < B.length; i++) { const b = B[i]; if (b.y0 < c && b.y0 > feetY + 1 && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) c = b.y0; }
    return c;
  };

  G.SWIM_Y = -1.32;     // PC에서 헤엄칠 때의 발 높이: 땅이 이보다 깊으면 몸이 떠서 눈만 물 위 30 cm에 남는다
  /* (x,z)를 덮은 부두 바닥판(머리 위에 있는 것). 없으면 null */
  G.deckOver = function (x, z, feetY) {
    const D = G.decks;
    for (let i = 0; i < D.length; i++) { const d = D[i]; if (d.y > feetY + 0.75 && x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) return d; }
    return null;
  };
  /* 발밑 높이: 땅·부두·수면, 그리고 발보다 0.55 m 위까지의 상자 윗면(지붕·컨테이너·바위 위에 설 수 있다).
     sink를 주면 그 깊이까지 물에 잠기고, 머리 위에 있는 부두 바닥판은 발밑으로 치지 않는다(부두 밑을 헤엄쳐 지난다) */
  G.standAt = function (x, z, feetY, sink) {
    let h = sink === undefined ? Math.max(G.floorAt(x, z), -0.9) : Math.max(G.deckOver(x, z, feetY) ? G.heightAt(x, z) : G.floorAt(x, z), sink);
    const B = boxesIn(x - 0.05, x + 0.05, z - 0.05, z + 0.05), top = feetY + 0.55;
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      if (b.y1 > h && b.y1 <= top && x >= b.x0 - 0.05 && x <= b.x1 + 0.05 && z >= b.z0 - 0.05 && z <= b.z1 + 0.05) h = b.y1;
    }
    return h;
  };

  /* 손이 벽·상자·바위·나무 겉에서 22 cm 안이면 붙잡을 수 있다 */
  G.grabbable = function (x, y, z) {
    const m = 0.22, B = boxesIn(x - m, x + m, z - m, z + m);
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      if (x > b.x0 - m && x < b.x1 + m && y > b.y0 - m && y < b.y1 + m && z > b.z0 - m && z < b.z1 + m) return true;
    }
    return false;
  };

  /* 출발 발판: 섬 위에 뜬 철판. 판이 시작되면 사라지고 활강으로 내려간다 */
  G.padDown = function () {
    if (padBox) { const i = G.boxes.indexOf(padBox); if (i >= 0) G.boxes.splice(i, 1); padBox = null; }
    if (pad) pad.visible = false;
  };
  G.padUp = function (x, z, y) {
    if (!pad) {
      pad = new THREE.Mesh(G.buildBoxes([
        [0, -0.15, 0, 5, 0.3, 5, 0x3a4046], [0, 0.02, 2.3, 5, 0.04, 0.3, 0xf2542d], [0, 0.02, -2.3, 5, 0.04, 0.3, 0xf2542d],
        [2.3, 0.02, 0, 0.3, 0.04, 4.3, 0xf2542d], [-2.3, 0.02, 0, 0.3, 0.04, 4.3, 0xf2542d]
      ]), new THREE.MeshLambertMaterial({ vertexColors: true }));
      G.scene.add(pad);
    }
    G.padDown();
    pad.position.set(x, y, z); pad.visible = true;
    padBox = { x0: x - 2.5, x1: x + 2.5, y0: y - 0.3, y1: y, z0: z - 2.5, z1: z + 2.5 };
    G.boxes.push(padBox);
  };

  /* 판 시작: 발판이 꺼지고 강하한다. 첫 착지까지는 팔을 벌리지 않아도 활강한다 */
  G.launch = function () {
    const P = G.player;
    G.padDown();
    P.air = true; P.deploy = true; P.glide = true; P.vy = 0; P.vx = P.fx * 6; P.vz = P.fz * 6;
    G.feed('강하 · 보는 쪽으로 날아갑니다', 'zone');
  };
})();
