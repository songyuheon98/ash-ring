/* 잿빛 고리 · gunthird — 남의 손과 등에 있는 총, 바닥에 놓인 총. 1인칭과 같은 모델을 가볍게 빚어 쓰고, 단 부착물(조준경·소음기·손잡이·큰 탄창)까지 보인다.
   pmavatar.js·items.js·vrbody.js가 G.heldGun·G.gunLoot·G.beltGun을 부른다(갈고리). 없으면 옛 모델 그대로 */
(function () {
  'use strict';
  const G = window.G, LOW = !!G.isQuest, NOA = {}, has = (id) => !!(G.gunModel && G.gunModel[id]);
  /* 그 총에 정말 다는 것만 고른다(봇의 부착물은 칸마다 하나씩이고 총마다 맞는 것이 다르다) */
  const memo = {};
  function clean(id, a) {
    if (!a) return NOA;
    const ok = (k) => { if (typeof k !== 'string' || !G.ATT || !Object.prototype.hasOwnProperty.call(G.ATT, k)) return ''; const A = G.ATT[k]; return !A.fits || A.fits.indexOf(id) >= 0 ? k : ''; };      // 남의 기기에서 온 값일 수 있어 목록에 있는 이름만 받는다
    const s = ok(a.sight), m = ok(a.muzzle), g = ok(a.grip), b = ok(a.mag), key = id + '|' + s + '|' + m + '|' + g + '|' + b;
    return memo[key] || (memo[key] = { sight: s, muzzle: m, grip: g, mag: b });
  }
  /* 캐릭터가 든 총: +z가 총구. light는 등에 멘 총 */
  G.heldGun = function (id, light, att) { return has(id) ? G.gunFar(id, clean(id, att), true, light || LOW ? -1 : 0) : null; };
  G.beltGun = function (id) { return has(id) ? G.gunFar(id, null, false, -1) : null; };
  /* 바닥에 놓인 총과 부착물 */
  G.gunLoot = function (k) {
    if (has(k)) return G.gunFar(k, null, false, LOW ? -1 : 0).clone();
    const A = G.gunatt; if (!A || !A.PART || !A.PART[k] || !G.ATT || !G.ATT[k]) return null;
    const b = A.build(k, LOW ? -1 : 0), g = new THREE.BufferGeometry(); if (!b.P.length) return null;
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.P.slice(), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.N.slice(), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.C.slice(), 3)); return g;
  };

  /* 가까이 있는 봇·사람의 총에 단 것을 맞춘다. 한 번에 한 사람씩 돌아가며 본다 */
  let n = 0;
  function dress(b) {
    const av = b && b.av, a = b && b.att; if (!av || !av.held || !av.nearOK || !a || !has(av.heldId)) return;
    const g = G.heldGun(av.heldId, false, a); if (g && av.held.geometry !== g) av.held.geometry = g;
    if (av.back && av.back.visible && has(av.backId)) { const q = G.heldGun(av.backId, true, a); if (q && av.back.geometry !== q) av.back.geometry = q; }
  }
  G.on('tick', (dt, now, st) => { if (st !== 'play' && st !== 'over' || !G.gunFar) return; const L = G.bots; if (L && L.length) { dress(L[n % L.length]); dress(L[(n + (L.length >> 1)) % L.length]); n++; } });
  /* 배율 조준경은 렌즈 안만 확대하므로 카메라의 화각은 그대로다. 멀리 있는 사람을 촘촘하게 그릴지 정할 때는 렌즈의 화각으로 셈하게 한다 */
  G.on('init', () => {
    const zoom = (f) => function (a, b) { const c = G.camera, k = c.fov; if (!(G.scoped > 0.3 && G.scopeFov)) return f(a, b); c.fov = Math.min(k, G.scopeFov); try { return f(a, b); } finally { c.fov = k; } };
    if (G.lodDist) G.lodDist = zoom(G.lodDist); if (G.AV && G.AV.dist) G.AV.dist = zoom(G.AV.dist);
  });
})();
