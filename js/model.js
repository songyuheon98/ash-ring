/* 잿빛 고리 · model — 원기둥·공·상자 조각을 이어 붙여 모델 하나로 만든다(부드러운 음영, 꼭짓점 색) */
(function () {
  'use strict';
  const G = window.G;
  const SHAPES = {
    box: new THREE.BoxGeometry(1, 1, 1).toNonIndexed(),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 12).toNonIndexed(),         // 반지름 1, 높이 1(12각: 팔다리가 덜 각져 보인다)
    sph: new THREE.SphereGeometry(1, 12, 9).toNonIndexed(),
    dome: new THREE.SphereGeometry(1, 10, 5, 0, 6.2832, 0, 1.8).toNonIndexed(),  // 헬멧용 반구
    ico: new THREE.IcosahedronGeometry(1, 0).toNonIndexed()                    // 삼각형 스무 개짜리 덩어리(나뭇잎 뭉치처럼 수가 많은 것)
  };
  /* 모서리를 깎은 상자(단면이 팔각형인 기둥). bz는 z축과 나란한 네 모서리를, by는 y축과 나란한 네 모서리를 깎는다: 총몸·개머리판·탄창 같은 쇳덩이와 플라스틱이
     종이 상자처럼 보이지 않고, 깎인 면이 빛을 따로 받아 모서리가 또렷해진다. c: 깎는 폭(변 길이에 대한 비율) */
  function chamfered(c, alongY) {
    const h = 0.5, k = h - c, P = [[h, -k], [h, k], [k, h], [-k, h], [-h, k], [-h, -k], [-k, -h], [k, -h]], pos = [], nor = [];
    const put = (x, y, z, nx, ny, nz) => { if (alongY) { pos.push(x, z, -y); nor.push(nx, nz, -ny); } else { pos.push(x, y, z); nor.push(nx, ny, nz); } };
    for (let i = 0; i < 8; i++) {                                // 옆면 여덟
      const a = P[i], b = P[(i + 1) % 8], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l;
      put(a[0], a[1], h, nx, ny, 0); put(a[0], a[1], -h, nx, ny, 0); put(b[0], b[1], -h, nx, ny, 0);
      put(a[0], a[1], h, nx, ny, 0); put(b[0], b[1], -h, nx, ny, 0); put(b[0], b[1], h, nx, ny, 0);
    }
    for (let i = 1; i < 7; i++) {                                // 양 끝의 팔각형
      put(P[0][0], P[0][1], h, 0, 0, 1); put(P[i][0], P[i][1], h, 0, 0, 1); put(P[i + 1][0], P[i + 1][1], h, 0, 0, 1);
      put(P[0][0], P[0][1], -h, 0, 0, -1); put(P[i + 1][0], P[i + 1][1], -h, 0, 0, -1); put(P[i][0], P[i][1], -h, 0, 0, -1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return g;
  }
  SHAPES.bz = chamfered(0.17, false); SHAPES.by = chamfered(0.17, true);
  const m = new THREE.Matrix4(), nm = new THREE.Matrix3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const p = new THREE.Vector3(), s = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();

  /* parts의 한 줄:
       [모양, 색, x,y,z, sx,sy,sz, rx,ry,rz]          모양은 box·cyl·sph·dome·ico, 모서리를 깎은 상자 bz·by
       ['bone', 색, ax,ay,az, bx,by,bz, r0, r1]        A에서 B로 뻗는 원기둥(팔다리, 총열). r1을 주면 끝이 가늘어진다 */
  const AO = 0.3;                                               // 조각 아래쪽을 얼마나 어둡게 할지(선형 색 기준 30%)
  G.assemble = function (parts) {
    const pos = [], col = [], nor = [];
    for (const t of parts) {
      const c = G.hexRGB(t[1]);
      let geo = SHAPES[t[0]], taper = 1;
      if (t[0] === 'bone') {
        geo = SHAPES.cyl;
        d.set(t[5] - t[2], t[6] - t[3], t[7] - t[4]);
        const len = d.length();
        q.setFromUnitVectors(up, d.normalize());
        p.set((t[2] + t[5]) / 2, (t[3] + t[6]) / 2, (t[4] + t[7]) / 2); s.set(t[8], len, t[8]);
        taper = t[9] !== undefined ? t[9] / t[8] : 1;
      } else {
        q.setFromEuler(e.set(t[8] || 0, t[9] || 0, t[10] || 0));
        p.set(t[2], t[3], t[4]); s.set(t[5], t[6], t[7]);
      }
      m.compose(p, q, s); nm.getNormalMatrix(m);
      const gp = geo.attributes.position, gn = geo.attributes.normal, at = pos.length;
      let y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < gp.count; i++) {
        v.fromBufferAttribute(gp, i);
        if (taper !== 1) { const k = v.y > 0 ? taper : 1; v.x *= k; v.z *= k; }       // 위쪽(B 쪽) 끝을 가늘게
        v.applyMatrix4(m); n.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize();
        pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(c[0], c[1], c[2]);
        if (v.y < y0) y0 = v.y;
        if (v.y > y1) y1 = v.y;
      }
      /* 하늘빛 가림(구운 그늘): 조각마다 아래쪽을 조금 어둡게 칠한다. 위에서 오는 빛을 흉내 내어 상자·원기둥이 덜 납작해 보인다 */
      const hh = y1 - y0;
      if (AO > 0 && hh > 0.02) for (let i = at; i < pos.length; i += 3) {
        const k = 1 - AO * (1 - (pos[i + 1] - y0) / hh);
        col[i] *= k; col[i + 1] *= k; col[i + 2] *= k;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return g;
  };
})();
