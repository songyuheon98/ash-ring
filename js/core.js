/* 잿빛 고리 · core — 공용 상수, 수학, 난수, 상자 메시 도우미 */
(function () {
  'use strict';
  const G = (window.G = {});
  /* 이벤트: 새 기능 파일이 다른 파일을 고치지 않고 끼어드는 자리. on으로 듣고 emit으로 알린다. filter로 등록한 함수들은 pipe에 넣은 값을 차례로 바꾼다 */
  const EV = {}, FL = {};
  G.on = (k, fn) => { (EV[k] = EV[k] || []).push(fn); };
  G.emit = (k, a, b, c) => { const l = EV[k]; if (l) for (let i = 0; i < l.length; i++) l[i](a, b, c); };
  G.filter = (k, fn) => { (FL[k] = FL[k] || []).push(fn); };
  G.pipe = (k, v, ctx) => { const l = FL[k]; if (l) for (let i = 0; i < l.length; i++) v = l[i](v, ctx); return v; };
  /* 방탄 등급(1~3단계): cut은 막아 내는 피해의 비율, hp는 내구도(막아 낸 만큼 닳고, 바닥나면 부서진다) */
  G.ARMOR = {
    vest: [null, { cut: 0.28, hp: 75 }, { cut: 0.4, hp: 110 }, { cut: 0.52, hp: 150 }],
    helm: [null, { cut: 0.25, hp: 45 }, { cut: 0.4, hp: 75 }, { cut: 0.55, hp: 110 }]
  };
  /* 총 부착물: slot 다는 자리, fits 달 수 있는 총. zoom 조준 배율, kick 반동 배율, spread 퍼짐 배율, quiet 총성이 들리는 거리 배율, mag 탄창 배율 */
  G.ATT = {
    dot: { name: '점 조준경', slot: 'sight', fits: ['pistol', 'smg', 'rifle', 'shotgun'], zoom: 1.35, spread: 0.92 },
    x2: { name: '2배 조준경', slot: 'sight', fits: ['smg', 'rifle'], zoom: 2, spread: 0.85 },
    x4: { name: '4배 조준경', slot: 'sight', fits: ['rifle', 'sniper'], zoom: 4, spread: 0.75 },
    comp: { name: '반동 제어기', slot: 'muzzle', fits: ['smg', 'rifle'], kick: 0.76 },
    sup: { name: '소음기', slot: 'muzzle', fits: ['pistol', 'smg', 'rifle', 'sniper'], quiet: 0.4 },
    grip: { name: '앞손잡이', slot: 'grip', fits: ['smg', 'rifle'], kick: 0.86, spread: 0.92 },
    mag: { name: '대용량 탄창', slot: 'mag', fits: ['pistol', 'smg', 'rifle', 'sniper'], mag: 1.34 }
  };
  THREE.ColorManagement.legacyMode = false;     // 색은 sRGB로 적고 빛 계산은 선형 공간에서 한다

  /* 글씨 크기를 몇 단계로 모은다. 브라우저는 처음 쓰는 글씨 크기마다 글꼴을 새로 준비하는데(한 크기에 4 ms쯤), 간판마다 크기가 조금씩 달라서
     시작할 때만 0.5초 넘게 걸렸다. 늘 작은 쪽으로 맞추므로 글씨가 칸을 넘지 않는다. 화면 표시에 쓰는 작은 글씨는 0.5~1 px 단계라 눈에 띄지 않는다 */
  const FD = window.CanvasRenderingContext2D && Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'font'), FQ = new Map();
  const step = (v) => { const q = v < 13 ? 0.5 : v < 24 ? 1 : v < 40 ? 2 : v < 80 ? 4 : v < 160 ? 8 : 16; return Math.max(1, Math.floor(v / q) * q); };
  /* 맑은 고딕으로 시작하는 목록은 모두 같은 이름으로 적는다(따옴표·쉼표만 달라도 글꼴을 따로 준비한다). 이 글꼴은 굵은 것이 하나뿐이라 600~900은 같은 모양이다 */
  const face = (v) => { const m = /^\s*(?:(\d+|bold|normal)\s+)?([\d.]+px)\s*(['"]Malgun Gothic['"].*)$/.exec(v); return m ? (m[1] === undefined || m[1] === 'normal' || +m[1] < 600 ? '' : '700 ') + m[2] + ' "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif' : v; };
  if (FD && FD.set && FD.configurable) Object.defineProperty(CanvasRenderingContext2D.prototype, 'font', {
    configurable: true, enumerable: true, get: FD.get,
    set: function (v) { let q = FQ.get(v); if (q === undefined) { if (FQ.size > 4000) FQ.clear(); FQ.set(v, (q = face(String(v).replace(/(\d*\.?\d+)px/, (m, n) => step(+n) + 'px')))); } FD.set.call(this, q); }
  });
  const LT = new Float64Array(2050); for (let i = 0; i < 2050; i++) LT[i] = Math.pow(i / 2048, 2.2);
  G.lin = (v) => { if (!(v >= 0 && v < 1)) return Math.pow(v, 2.2); const t = v * 2048, i = t | 0; return LT[i] + (LT[i + 1] - LT[i]) * (t - i); };      // sRGB 값(0~1) → 선형. 시작할 때 백만 번 넘게 불리므로 표에서 읽는다(오차 1천만분의 1)

  /* 글씨가 폭 w에 들어가게 크기를 맞춘다. 1 px씩 줄여 가며 재지 않고 비율로 바로 찾는다. 맞춘 크기를 돌려준다 */
  G.fitFont = function (g, t, w, px, wt, fam) {
    for (let i = 0; i < 6; i++) { g.font = wt + ' ' + px + 'px ' + fam; const m = g.measureText(t).width; if (m <= w || px <= 6) break; px = Math.max(6, Math.min(px * 0.98, px * w / m)); }
    return px;
  };
  /* 번지게(filter: blur) 칠하는 그림판을 빠르게 만든다. 브라우저는 번지는 칠 하나마다 그림판 전체를 새 겹으로 떠서 번지게 하므로, 큰 그림판에 수백 번 칠하면 몇 초씩 걸린다
     (섬 전체 땅 그림에서 PC 18초). 칠하는 것의 둘레만 잘라서 그리고, least px보다 작아 눈에 안 띄는 번짐은 뺀다. 결과는 같다 */
  G.cheapBlur = function (g, least) {
    const F = window.CanvasRenderingContext2D && Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'filter');
    if (!F || !F.set || !g.getTransform || !window.Path2D) return g;
    const rd = (v) => { const m = /blur\(([\d.]+)px\)/.exec(v); return m ? +m[1] : 0; };
    let soft = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const reset = () => { x0 = y0 = 1e9; x1 = y1 = -1e9; };
    const add = (x, y, r) => { const T = g.getTransform(), X = T.a * x + T.c * y + T.e, Y = T.b * x + T.d * y + T.f, R = (r || 0) * Math.max(Math.hypot(T.a, T.b), Math.hypot(T.c, T.d)); x0 = Math.min(x0, X - R); x1 = Math.max(x1, X + R); y0 = Math.min(y0, Y - R); y1 = Math.max(y1, Y + R); };
    const box = (x, y, w, h) => { add(x, y); add(x + w, y); add(x, y + h); add(x + w, y + h); };
    Object.defineProperty(g, 'filter', { configurable: true, get: () => F.get.call(g), set: (v) => { const r = rd(v); F.set.call(g, r && r < least ? 'none' : v); } });
    const wrap = (k, fn) => { const f = g[k]; if (f) g[k] = function () { fn.apply(null, arguments); return f.apply(g, arguments); }; };
    wrap('beginPath', reset); wrap('moveTo', add2); wrap('lineTo', add2); wrap('rect', box); wrap('roundRect', box);
    wrap('arc', add); wrap('ellipse', (x, y, a, b) => add(x, y, Math.max(a, b))); wrap('arcTo', (a, b, c, d) => { add(a, b); add(c, d); });
    wrap('quadraticCurveTo', (a, b, c, d) => { add(a, b); add(c, d); }); wrap('bezierCurveTo', (a, b, c, d, e, f) => { add(a, b); add(c, d); add(e, f); });
    function add2(x, y) { add(x, y); }
    /* (x0, y0)~(x1, y1)에 번짐과 붓 굵기를 더한 네모로 잘라 그린다 */
    const cut = (more, draw) => {
      const T = g.getTransform(), p = new Path2D(), e = soft * 3 + 2 + more * Math.max(Math.hypot(T.a, T.b), Math.hypot(T.c, T.d));
      p.rect(x0 - e, y0 - e, x1 - x0 + e * 2, y1 - y0 + e * 2);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clip(p); g.setTransform(T); draw(); g.restore();
    };
    const fr = g.fillRect, fi = g.fill, sk = g.stroke;
    g.fillRect = function (x, y, w, h) {
      if (!(soft = rd(F.get.call(g)))) return fr.call(g, x, y, w, h);
      const q = [x0, y0, x1, y1]; reset(); box(x, y, w, h); cut(0, () => fr.call(g, x, y, w, h)); x0 = q[0]; y0 = q[1]; x1 = q[2]; y1 = q[3];
    };
    g.fill = function () { const a = arguments; if ((a[0] && typeof a[0] === 'object') || x1 < x0 || !(soft = rd(F.get.call(g)))) return fi.apply(g, a); cut(0, () => fi.apply(g, a)); };
    g.stroke = function () { const a = arguments; if (a[0] || x1 < x0 || !(soft = rd(F.get.call(g)))) return sk.apply(g, a); cut(g.lineWidth, () => sk.apply(g, a)); };
    return g;
  };

  /* 섬은 지름 1,900 m쯤(격자 2,400 m, 3 m 칸). 봇은 47명까지: 나까지 48명이 겨룬다 */
  G.cfg = { SIZE: 2400, SEG: 800, BOTS: 47, EYE: 1.62, WALK: 3.6, RUN: 6.2, SNAP: Math.PI / 6 };
  /* 지도 격자 칸 이름(가로 A~L, 세로 1~12: 한 칸 200 m) */
  G.GRID = 12;
  G.gridRef = (x, z) => 'ABCDEFGHIJKL'[G.clamp(Math.floor((x / G.cfg.SIZE + 0.5) * G.GRID), 0, G.GRID - 1)] + (G.clamp(Math.floor((z / G.cfg.SIZE + 0.5) * G.GRID), 0, G.GRID - 1) + 1);

  /* 한 편을 부르는 말: 둘이면 조, 그보다 많으면 분대(이번 판의 크기는 G.sq.size) */
  G.teamWord = (n) => ((n || (G.sq && G.sq.size)) === 2 ? '조' : '분대');
  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.smooth = (t) => t * t * (3 - 2 * t);
  G.angDiff = (from, to) => {
    let d = (to - from) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  };

  /* 섬 모양은 고정 시드, 판마다 달라지는 것은 Math.random */
  G.mulberry = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  G.mapRand = G.mulberry(20261123);
  G.rnd = (a, b) => a + (b - a) * Math.random();
  G.pick = (arr) => arr[(Math.random() * arr.length) | 0];
  G.shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0, t = arr[i];
      arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  };

  function hash(ix, iz) {
    let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  G.noise2 = function (x, z) {
    const ix = Math.floor(x), iz = Math.floor(z), u = x - ix, v = z - iz, fx = u * u * (3 - 2 * u), fz = v * v * (3 - 2 * v);
    const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  };
  G.fbm = function (x, z, oct) {
    let s = 0, amp = 0.5, f = 1, n = 0;
    for (let i = 0; i < (oct || 4); i++) { s += amp * G.noise2(x * f, z * f); n += amp; amp *= 0.5; f *= 2.03; }
    return s / n;
  };

  /* 상자 하나를 삼각형 12개로 (면마다 살짝 다른 밝기). foot(0~1)을 주면 옆면의 아래쪽 꼭짓점을 그만큼 어둡게 해서,
     땅에 놓인 것이 바닥과 맞닿은 데가 그늘져 보이게 한다 */
  G.pushBox = function (pos, col, cx, cy, cz, sx, sy, sz, r, g, b, noBottom, foot) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2, f = foot || 1;
    const q = (ax, ay, az, bx, by, bz, ex, ey, ez, dx, dy, dz, k) => {
      pos.push(ax, ay, az, bx, by, bz, ex, ey, ez, ax, ay, az, ex, ey, ez, dx, dy, dz);
      for (let i = 0; i < 6; i++) { const m = k * (k < 1 && (i < 2 || i === 3) ? f : 1); col.push(r * m, g * m, b * m); }   // 옆면의 0·1·3번째 꼭짓점이 아래쪽이다
    };
    q(x0, y1, z0, x0, y1, z1, x1, y1, z1, x1, y1, z0, 1);
    q(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, 0.86);
    q(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, 0.8);
    q(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0.92);
    q(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, 0.76);
    if (!noBottom) q(x0, y0, z1, x0, y0, z0, x1, y0, z0, x1, y0, z1, 0.6);
  };
  G.geoFrom = function (pos, col) {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(pos), n = new Float32Array(p.length);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    for (let i = 0; i + 8 < p.length; i += 9) {                      // 세모마다 제 면의 방향(computeVertexNormals와 같은 값, 훨씬 빠르게)
      const ax = p[i + 6] - p[i + 3], ay = p[i + 7] - p[i + 4], az = p[i + 8] - p[i + 5], bx = p[i] - p[i + 3], by = p[i + 1] - p[i + 4], bz = p[i + 2] - p[i + 5];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
      n[i] = n[i + 3] = n[i + 6] = x * l; n[i + 1] = n[i + 4] = n[i + 7] = y * l; n[i + 2] = n[i + 5] = n[i + 8] = z * l;
    }
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    return g;
  };
  /* list: [cx,cy,cz, sx,sy,sz, 0xRRGGBB] */
  G.buildBoxes = function (list) {
    const pos = [], col = [];
    for (const b of list) {
      const c = G.hexRGB(b[6]);
      G.pushBox(pos, col, b[0], b[1], b[2], b[3], b[4], b[5], c[0], c[1], c[2]);
    }
    return G.geoFrom(pos, col);
  };
  G.hexRGB = (c) => [G.lin(((c >> 16) & 255) / 255), G.lin(((c >> 8) & 255) / 255), G.lin((c & 255) / 255)];
})();
