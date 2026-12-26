/* 잿빛 고리 · places4 — 땅에 붙는 상자 도우미(G.prop). 마을·선착장의 소품은 새 배치와 함께 places1a·places1c로 옮겼다 */
(function () {
  'use strict';
  const G = window.G;
  /* 땅에서 yb만큼 띄워 놓는 상자 */
  G.prop = (x, yb, z, sx, sy, sz, color, solid) => G.box(x, G.heightAt(x, z) + yb + sy / 2, z, sx, sy, sz, color, solid);
  G.initPlaces4 = function () { G.initPlaces5(); };          // places3.js가 부른다
})();
