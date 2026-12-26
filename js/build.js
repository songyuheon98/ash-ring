/* 잿빛 고리 · build — 건물용 상자 쌓기. 보이는 면은 120 m 칸마다 메시로 합치고, 충돌 상자는 따로 모은다 */
(function () {
  'use strict';
  const G = window.G, mr = G.mapRand;
  let layer = 3, inside = false, pos, col, tls;
  /* 섬 전체를 한 덩어리로 그리면 안 보이는 집까지 다 그린다. 120 m 칸마다, 그리고 세 갈래로 나눠 담는다:
     0 큰 것(벽·지붕·담), 1 잔부품(창틀·홈통·손잡이: 150 m 안에서만), 2 집 안 살림(80 m 안에서만). 비행선처럼 높이 뜬 것은 따로 */
  const BIN = 120, bins = new Map();
  function into(cx, cy, cz, cls) {
    const key = cy > 135 ? 'air' + (cls ? 1 : 0) : Math.floor((cx + 6000) / BIN) + ',' + Math.floor((cz + 6000) / BIN) + ',' + cls;
    let b = bins.get(key);
    if (!b) bins.set(key, (b = { cls: cy > 135 ? 0 : cls, pos: [], col: [], tls: [] }));
    pos = b.pos; col = b.col; tls = b.tls;
  }
  /* 지금부터 쌓는 것은 집 안 살림이다(true/false). 이전 값을 돌려준다 */
  G.indoor = function (on) { const p = inside; inside = !!on; return p; };
  /* 다음에 쌓는 상자에 입힐 무늬(G.TEX)를 정하고, 이전 값을 돌려준다 */
  G.tex = function (n) { const p = layer; layer = n; return p; };
  G.boxes = [];        // 충돌·탄환 차단 상자 {x0,x1,y0,y1,z0,z1}
  G.footprints = [];   // 지도에 그릴 건물 자리 {x0,x1,z0,z1}
  G.lootSpots = [];    // 물자가 놓일 자리 {x,z}
  G.decks = [];        // 위를 걸을 수 있는 판 {x0,x1,z0,z1,y}
  G.houses = [];       // 지은 집 목록(나중에 창틀·문짝·옥상 물건을 붙인다)

  G.solid = function (x0, x1, y0, y1, z0, z1) { G.boxes.push({ x0: x0, x1: x1, y0: y0, y1: y1, z0: z0, z1: z1 }); };

  /* 상자 하나. solid가 false면 보이기만 한다 */
  G.box = function (cx, cy, cz, sx, sy, sz, color, solid) {
    const c = G.hexRGB(color), k = 0.94 + mr() * 0.1;
    into(cx, cy, cz, inside ? 2 : solid === false && sx * sy * sz < 0.3 && sx < 2.7 && sy < 2.7 && sz < 2.7 ? 1 : 0);
    const n0 = pos.length;
    const foot = sy > 0.35 && cy - sy / 2 < G.heightAt(cx, cz) + 0.35 ? 0.72 : 1;      // 땅에 놓인 상자는 밑동이 그늘진다
    G.pushBox(pos, col, cx, cy, cz, sx, sy, sz, c[0] * k, c[1] * k, c[2] * k, true, foot);
    for (let i = (pos.length - n0) / 3; i > 0; i--) tls.push(layer);
    if (solid !== false) G.solid(cx - sx / 2, cx + sx / 2, cy - sy / 2, cy + sy / 2, cz - sz / 2, cz + sz / 2);
  };

  /* 천장: 아래를 보는 면 하나. 상자에는 밑면이 없어서, 이게 없으면 집 안에서 올려다볼 때 지붕이 뚫려 하늘이 보인다 */
  G.ceil = function (cx, y, cz, sx, sz, color) {
    const c = G.hexRGB(color), x0 = cx - sx / 2, x1 = cx + sx / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    into(cx, y, cz, 0);
    pos.push(x0, y, z1, x0, y, z0, x1, y, z0, x0, y, z1, x1, y, z0, x1, y, z1);
    for (let i = 0; i < 6; i++) { col.push(c[0], c[1], c[2]); tls.push(layer); }
  };

  /* 네모 면 하나(기운 지붕처럼 상자로 못 만드는 것). a→b→c→d가 앞에서 볼 때 시계 반대 방향. two가 참이면 뒷면도 그린다. 부딪히지 않는다 */
  G.quad = function (a, b, c, d, color, two) {
    const k = G.hexRGB(color), put = (p) => { pos.push(p[0], p[1], p[2]); col.push(k[0], k[1], k[2]); tls.push(layer); };
    into((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2, inside ? 2 : 0);
    put(a); put(b); put(c); put(a); put(c); put(d);
    if (two) { put(a); put(c); put(b); put(a); put(d); put(c); }
  };

  /* 벽 한 줄. alongX면 x축 방향(fixed는 z), a~b는 범위, open은 뚫린 곳 [{s,w,y0,y1}] */
  G.wall = function (alongX, fixed, a, b, y, h, open, color) {
    const segs = [];
    let cur = a;
    open.sort((p, q) => p.s - q.s);
    for (const o of open) {
      if (o.s > cur) segs.push([cur, o.s, 0, h]);
      if (o.y0 > 0) segs.push([o.s, o.s + o.w, 0, o.y0]);
      if (o.y1 < h) segs.push([o.s, o.s + o.w, o.y1, h]);
      cur = o.s + o.w;
    }
    if (cur < b) segs.push([cur, b, 0, h]);
    for (const s of segs) {
      const len = s[1] - s[0], mid = (s[0] + s[1]) / 2, hh = s[3] - s[2], cy = y + (s[2] + s[3]) / 2;
      if (alongX) G.box(mid, cy, fixed, len, hh, 0.3, color); else G.box(fixed, cy, mid, 0.3, hh, len, color);
    }
  };

  /* 집: 문은 한쪽(door: 'n' 북 -z, 's' 남 +z, 'w' 서 -x, 'e' 동 +x), 나머지 긴 벽에는 창 */
  G.house = function (cx, cz, w, d, h, door, wallC, roofC, dw, dh, wallTex) {
    const y = G.heightAt(cx, cz), x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    dw = dw || 1.5; dh = dh || 2.2;
    const doorAt = (len, start) => [{ s: start + (len - dw) / 2, w: dw, y0: 0, y1: dh }];
    const win = (len, start) => (len > 5 ? [{ s: start + len / 2 - 0.8, w: 1.6, y0: 1.0, y1: 2.0 }] : []);
    const prevTex = G.tex(G.TEX.concrete);
    G.box(cx, y + 0.03, cz, w, 0.06, d, 0x7d7466, false);
    G.tex(G.TEX.roof);
    G.box(cx, y + h + 0.13, cz, w + 0.7, 0.26, d + 0.7, roofC);
    G.tex(wallTex === undefined ? G.TEX.plaster : wallTex);
    G.ceil(cx, y + h, cz, w + 0.1, d + 0.1, 0xd9d3c4);
    G.wall(true, z0, x0 - 0.15, x1 + 0.15, y, h, door === 'n' ? doorAt(w, x0) : win(w, x0), wallC);
    G.wall(true, z1, x0 - 0.15, x1 + 0.15, y, h, door === 's' ? doorAt(w, x0) : win(w, x0), wallC);
    G.wall(false, x0, z0 + 0.15, z1 - 0.15, y, h, door === 'w' ? doorAt(d, z0) : win(d, z0), wallC);
    G.wall(false, x1, z0 + 0.15, z1 - 0.15, y, h, door === 'e' ? doorAt(d, z0) : win(d, z0), wallC);
    G.tex(prevTex);
    G.houses.push({ cx: cx, cz: cz, w: w, d: d, h: h, y: y, door: door, dw: dw, dh: dh, wallC: wallC, roofC: roofC, big: h > 4 });
    G.footprints.push({ x0: x0, x1: x1, z0: z0, z1: z1 });
    G.lootSpots.push({ x: cx + (mr() - 0.5) * (w - 3), z: cz + (mr() - 0.5) * (d - 3) });
    if (w * d > 70) G.lootSpots.push({ x: cx + (mr() - 0.5) * (w - 3), z: cz + (mr() - 0.5) * (d - 3) });
    return y;
  };

  /* 원기둥(보이기만): 아래 반지름 r0, 위 r1 */
  G.cyl = function (cx, y0, cz, r0, r1, h, sides, color, rot) {
    const c = G.hexRGB(color), y1 = y0 + h;
    into(cx, y0, cz, inside ? 2 : Math.max(r0, r1) < 0.2 && h < 3.4 ? 1 : 0);
    for (let i = 0; i < sides; i++) {
      const a0 = (rot || 0) + (i / sides) * Math.PI * 2, a1 = (rot || 0) + ((i + 1) / sides) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), k = 0.78 + 0.22 * Math.abs(Math.cos(a0 * 0.5 + 0.6));
      const ax = cx + c0 * r0, az = cz + s0 * r0, bx = cx + c1 * r0, bz = cz + s1 * r0;
      const ex = cx + c1 * r1, ez = cz + s1 * r1, dx = cx + c0 * r1, dz = cz + s0 * r1;
      pos.push(ax, y0, az, dx, y1, dz, ex, y1, ez, ax, y0, az, ex, y1, ez, bx, y0, bz, cx, y1, cz, ex, y1, ez, dx, y1, dz);
      for (let j = 0; j < 9; j++) { const kk = j < 6 ? k : 1; col.push(c[0] * kk, c[1] * kk, c[2] * kk); tls.push(layer); }
    }
  };

  /* 땅 또는 그 위의 판(부두·다리·배) 높이. 판은 40 m 칸에 나눠 담아 그 칸의 것만 본다(판을 더 놓으면 다음에 물을 때 다시 나눈다) */
  const DC = 40, DOFF = 4000, dcell = new Map();
  let dn = -1;
  function deckGrid() {
    dcell.clear(); dn = G.decks.length;
    for (const d of G.decks) for (let r = Math.floor((d.z0 + DOFF) / DC); r <= Math.floor((d.z1 + DOFF) / DC); r++) for (let c = Math.floor((d.x0 + DOFF) / DC); c <= Math.floor((d.x1 + DOFF) / DC); c++) {
      const k = r * 1000 + c;
      if (!dcell.has(k)) dcell.set(k, []);
      dcell.get(k).push(d);
    }
  }
  G.floorAt = function (x, z) {
    if (dn !== G.decks.length) deckGrid();
    let h = G.heightAt(x, z);
    const L = dcell.get(Math.floor((z + DOFF) / DC) * 1000 + Math.floor((x + DOFF) / DC));
    if (L) for (let i = 0; i < L.length; i++) { const d = L[i]; if (d.y > h && x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) h = d.y; }
    return h;
  };

  /* 건물·부두 자리(여유 m)에 드는가: 나무·바위·풀이 집 안에서 자라지 않게 묻는다. 40 m 칸에 나눠 담는다 */
  const ucell = new Map();
  let un = -1;
  G.under = function (x, z, m) {
    const F = G.footprints;
    if (un !== F.length) {
      ucell.clear(); un = F.length;
      for (const f of F) for (let r = Math.floor((f.z0 - 6 + DOFF) / DC); r <= Math.floor((f.z1 + 6 + DOFF) / DC); r++) for (let c = Math.floor((f.x0 - 6 + DOFF) / DC); c <= Math.floor((f.x1 + 6 + DOFF) / DC); c++) {
        const k = r * 1000 + c;
        if (!ucell.has(k)) ucell.set(k, []);
        ucell.get(k).push(f);
      }
    }
    const L = ucell.get(Math.floor((z + DOFF) / DC) * 1000 + Math.floor((x + DOFF) / DC));
    if (L) for (let i = 0; i < L.length; i++) { const f = L[i]; if (x > f.x0 - m && x < f.x1 + m && z > f.z0 - m && z < f.z1 + m) return true; }
    return false;
  };

  /* 급하지 않은 그림(간판 글씨, 바닥 칠)을 뒤로 미룬다. 그래픽 드라이버가 셰이더를 만드는 동안 12 ms씩 나눠 그리므로 불러오는 시간이 그만큼 준다.
     게임이 먼저 뜨면 한 프레임에 4 ms씩, 판이 시작되면 남은 것을 한꺼번에 마친다. job은 제너레이터 함수: 조금 하고 yield한다 */
  const late = [];
  let lateOn = false;
  const lateOne = () => { try { if (late[0].next().done) late.shift(); } catch (e) { late.shift(); console.error('미룬 그림 오류: ' + ((e && e.stack) || e)); } };
  function lateStep() {
    const t = performance.now(), ms = document.hidden ? 1e9 : G.tick ? 4 : 12;
    while (late.length && performance.now() - t < ms) lateOne();
    lateOn = late.length > 0; if (lateOn) setTimeout(lateStep, G.tick ? 16 : 0);
  }
  G.late = (job) => { late.push(job()); if (!lateOn) { lateOn = true; setTimeout(lateStep, 0); } };
  G.lateAll = () => { while (late.length) lateOne(); };
  G.on('match', G.lateAll);

  const parts = [], REACH = [1e9, 150, 80];
  /* 세모 목록을 메시로: 법선은 1바이트씩, 색은 2바이트씩 곧바로 담는다. 꼭짓점이 350만 개라 실수 배열로 만들었다 다시 줄이면 그것만으로 0.4초가 더 든다 */
  function packed(pos, col) {
    const P = new Float32Array(pos), n = P.length / 3, N = new Int8Array(n * 4), C = new Uint16Array(n * 4), g = new THREE.BufferGeometry();
    for (let i = 0, j = 0; i < P.length; i += 9, j += 12) {
      const x = P[i + 3], y = P[i + 4], z = P[i + 5], ax = P[i + 6] - x, ay = P[i + 7] - y, az = P[i + 8] - z, bx = P[i] - x, by = P[i + 1] - y, bz = P[i + 2] - z;
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, k = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      N[j] = N[j + 4] = N[j + 8] = Math.round(nx * k); N[j + 1] = N[j + 5] = N[j + 9] = Math.round(ny * k); N[j + 2] = N[j + 6] = N[j + 10] = Math.round(nz * k);
    }
    for (let i = 0, j = 0; j < C.length; i += 3, j += 4) for (let k = 0; k < 3; k++) { const v = col[i + k] * 65535 + 0.5; C[j + k] = v > 65535 ? 65535 : v < 0 ? 0 : v; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N, 4), 3, 0, true));
    g.setAttribute('color', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(C, 4), 3, 0, true));
    return g;
  }
  G.finishStatic = function () {
    /* 상자에 밑면이 없어서, 그림자를 그릴 때는 양면을 다 써야 지붕·컨테이너 그림자가 속까지 찬다 */
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, shadowSide: THREE.DoubleSide });
    G.texturize(mat, 'world', 0.5);                          // 무늬 한 장이 2 m
    G.cloudify(mat);
    G.staticMat = mat; G.staticGroup = new THREE.Group();
    bins.forEach((b) => {
      const geo = packed(b.pos, b.col);
      geo.setAttribute('tl', new THREE.Float32BufferAttribute(b.tls, 1));
      geo.computeBoundingBox(); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, mat);
      m.receiveShadow = true; m.castShadow = b.cls === 0; m.matrixAutoUpdate = false;
      G.staticGroup.add(m); parts.push({ m: m, b: geo.boundingBox, reach: REACH[b.cls] });
    });
    bins.clear(); pos = col = tls = null;
    G.scene.add(G.staticGroup);
  };
  /* 프레임마다: 안개 너머의 건물, 멀어서 안 보이는 잔부품과 집 안 살림은 그리지 않는다 */
  const eye = new THREE.Vector3();
  G.cullStatic = function (cam, zoom, far) {
    cam.getWorldPosition(eye);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i], b = p.b, dx = Math.max(b.min.x - eye.x, 0, eye.x - b.max.x), dy = Math.max(b.min.y - eye.y, 0, eye.y - b.max.y), dz = Math.max(b.min.z - eye.z, 0, eye.z - b.max.z);
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      let on = d < Math.min(far, p.reach * zoom);
      if (on && p.cut) {                                       // 화면에서 한두 점보다 작은 면은 빼고 그린다(staticlod.js가 큰 면부터 늘어놓았다)
        const n = p.cut[d > 6 ? G.faceLv(d / zoom * p.fine) : 0];
        if (!n) on = false; else if (n !== p.n) { p.n = n; p.m.geometry.setDrawRange(0, n); }
      }
      p.m.visible = on;
    }
  };
  /* 면이 큰 순서로 늘어놓은 묶음: cut[단계]까지 그리면 된다. 집 안 살림은 창 너머로만 보이므로 더 일찍 뺀다 */
  const FINE = G.isQuest ? [0.0033, 0.0048, 0.009] : [0.0022, 0.0032, 0.006];
  G.staticCut = (m, cut) => { const p = parts.find((q) => q.m === m); if (p) { p.cut = cut; p.fine = FINE[p.reach > 1e6 ? 0 : p.reach > 100 ? 1 : 2]; p.n = -1; } };
  G.staticReach = (m) => { const p = parts.find((q) => q.m === m); return p ? p.reach : 0; };
  G.staticStats = () => ({ parts: parts.length, tris: parts.reduce((a, p) => a + (p.m.geometry.index || p.m.geometry.attributes.position).count / 3, 0), shown: parts.filter((p) => p.m.visible).length });
})();
