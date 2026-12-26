/* 잿빛 고리 · places7 — 집 안팎 살림의 순서: 옛 집(G.houses)과 층이 있는 건물의 방(G.rooms)마다 가구를 들이고(rooms.js),
   건물 바깥 살림(dress.js)을 붙인 다음, 간판과 집 안 그림을 한 장씩 모아 메시로 만든다(signs.js, pics.js).
   옛 집에는 쓰임새가 없다: 큰 집(층고 4 m 넘음)은 창고·작업장, 작은 집은 살림집이다. 외딴 집 가운데 몇은 비어 있다 */
(function () {
  'use strict';
  const G = window.G;

  /* 옛 집을 방 하나로 적는다: 벽 두께 30 cm, 문은 한쪽 가운데, 5 m 넘는 다른 벽에는 가운데에 창(1.0~2.0 m) */
  function asRoom(H) {
    const x0 = H.cx - H.w / 2, x1 = H.cx + H.w / 2, z0 = H.cz - H.d / 2, z1 = H.cz + H.d / 2, holes = [], r = G.kit.seed(H.cx, H.cz, 17), t = (r(), r()), low = H.y < 3.2;
    for (const s of ['n', 'e', 's', 'w']) {
      const ns = s === 'n' || s === 's', L = ns ? H.w : H.d, m = ns ? H.cx : H.cz;
      if (s === H.door) holes.push({ s: s, a: m - H.dw / 2, b: m + H.dw / 2, y0: 0, y1: H.dh - 0.06, door: true });
      else if (L > 5) holes.push({ s: s, a: m - 0.8, b: m + 0.8, y0: 0.94, y1: 1.94 });
    }
    const use = H.use || (H.big ? (low && t < 0.45 ? 'boat' : t < 0.7 ? 'store' : t < 0.88 ? 'work' : 'farm') : t < 0.1 ? 'bare' : low && t < 0.22 ? 'boat' : t < 0.24 ? 'farm' : 'home');
    return { cx: H.cx, cz: H.cz, w: H.w, d: H.d, h: H.h, y: H.y, door: H.door, dw: H.dw, use: use, f: 0, n: 1, part: 0, parts: 1, front: true, avoid: H.avoid, holes: holes, in: { x0: x0 + 0.15, x1: x1 - 0.15, z0: z0 + 0.15, z1: z1 - 0.15 }, old: H };
  }

  G.initPlaces7 = function () {
    const K = G.kit, prev = G.tex(G.TEX.wood), pi = G.indoor(true);
    K.fixed = G.boxes.length;                                  // 살림을 들이기 전의 상자 수(검사용)
    for (const H of G.houses) { const R = asRoom(H); H.room = R; K.furnishRoom(R); }
    for (const H of G.rooms) K.furnishRoom(H);
    G.indoor(false);
    K.dressBlds();
    G.indoor(pi); G.tex(prev);
    K.buildSigns(); K.buildPics();
  };
})();
