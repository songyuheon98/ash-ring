/* 잿빛 고리 · places2 — 들판 곳곳에 흩어진 보급 궤짝. 등대 곶·바람 언덕은 places2a, 관측소·솔밭 산장은 places2b, 갯바위 초소·분화구는 places2c에 있다 */
(function () {
  'use strict';
  const G = window.G, mr = G.mapRand;

  G.initPlaces2 = function () {};                            // 옛 자리의 이름만 남긴다(main.js가 부른다)

  /* 들판 곳곳의 보급 궤짝: 모든 장소가 선 다음에 빈 땅에 놓는다 */
  G.initScatter = function () {
    let n = 0, guard = 0;
    while (n < 110 && guard++ < 6000) {
      const x = (mr() - 0.5) * 1840, z = (mr() - 0.5) * 1840;
      if (G.heightAt(x, z) < 2 || G.flatW(x, z) > 0 || G.crater(x, z) < 40 || G.pathD(x, z) < 3 || G.riverD(x, z) < 6 || G.under(x, z, 4) || G.pushOut({ x: x, z: z }, G.heightAt(x, z), 1.6)) continue;
      G.crate(x, z, 1.1, true);
      n++;
    }
  };
})();
