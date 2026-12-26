/* 잿빛 고리 · birds — 섬의 새들.
   갈매기: 바닷가 하늘을 천천히 맴돌며 가끔 날갯짓한다(맴도는 자리도 해안을 따라 천천히 옮겨 간다).
   까마귀 떼: 들판에 내려앉아 쪼고 깡충거리다가, 55 m 안의 총소리·폭발이나 다가오는 사람(뛰면 멀리서도, 웅크려 걸으면 가까이 가야)·차에
   한꺼번에 날아올라 반대쪽으로 55~130 m 날아가 다시 앉는다. 폭풍이 덮치면 안전 구역 쪽으로 옮기고, 앉을 데가 없으면 섬을 떠난다.
   매: 섬 안쪽 하늘 높이(45~75 m) 커다란 원을 그리며 거의 날갯짓하지 않고 맴돈다. 달밤에는 갈매기와 매가 잠든다.
   물가에 앉은 떼는 갈매기다. 항구와 등대에는 갈매기가 모여 돈다.
   숨은 새: 나무마다 깃든 작은 새 떼와 키 큰 풀숲의 꿩. 앉아 있는 동안은 보이지 않다가 누가 다가오면(봇이든 사람이든) 튀어나와 다른 나무·풀숲으로 옮겨 간다.
   새 떼가 날아오르면(울음이 들리면) 그쪽에 누가 있다는 뜻이다. 처음 자리와 옮겨 갈 자리는 위치로 정해서 사람마다 같다.
   모두 한 번에 그린다(인스턴스 하나, 가까운 새만 채운다): 날갯짓·날개 접기·다리 접기는 정점 셰이더가 한다.
   G.scare(x, z, r): 그 둘레의 모든 짐승을 놀라게 한다(총소리는 알아서 듣는다). 듣고 싶은 쪽은 G.scareFns에 함수를 넣는다 */
(function () {
  'use strict';
  const G = window.G, P = G.player;
  const BIG = G.clamp(G.cfg.SIZE / 960, 1, 2.5), NF0 = Math.round((G.isQuest ? 8 : 13) * (0.4 + 0.6 * BIG)), NW = Math.round((G.isQuest ? 9 : 16) * BIG * 0.5), NF = NF0 + NW, PER = 8, NH = G.isQuest ? 2 : 4, NG = Math.round((G.isQuest ? 10 : 20) * (0.5 + 0.5 * BIG)) + NH, NB = G.isQuest ? 90 : 160;      // 섬 크기에 맞춰 무리와 갈매기 수를 정한다. NH 뭍 위 높이 맴도는 매
  const SIZE = [0.9, 0, 0, 0, 0, 1.15, 0.64];                      // 내려앉는 무리의 크기(갈래마다)
  const CROW = 0.9, GULL = 1.3, HAWK = 1.9, LEGH = 0.088;
  /* 새의 갈래: 색, 꼬리 길이, 보이는 거리(이보다 멀면 그리지 않는다) */
  const FAR = G.isQuest ? 0.62 : 1, KIND = [
    { c: [0.055, 0.055, 0.063], tail: 1, d: 190 * FAR },          // 0 까마귀
    { c: [1, 1, 1], tail: 1, d: 330 * FAR },                      // 1 갈매기
    { c: [0.16, 0.1, 0.06], tail: 1.1, d: 420 * FAR },            // 2 매
    { c: [0.2, 0.145, 0.085], tail: 1.25, d: 120 * FAR },         // 3 작은 새(참새 무리)
    { c: [0.4, 0.135, 0.04], tail: 3.3, d: 190 * FAR },            // 4 꿩
    { c: [1, 1, 1], tail: 1, d: 190 * FAR },                      // 5 물가에 앉은 갈매기
    { c: [0.4, 0.31, 0.22], tail: 0.85, d: 130 * FAR }];          // 6 도요: 파도 끝을 종종거리는 작은 갈색 새 떼
  for (const k of KIND) k.d2 = k.d * k.d;
  const hr = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const flocks = [], gulls = [], coast = new Float32Array(72), homes = [];
  let mesh = null, flapA = null, matA = null, colA = null, nb = 0;
  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), pv = new THREE.Vector3(), sv = new THREE.Vector3();
  let turn = 0;
  const tmp = { x: 0, z: 0 }, bp = [0, 0, 0], bd = [0, 0, 0];

  /* 새 한 마리: +z가 앞, 부리부터 꼬리 끝까지 0.58 m, 날개 끝까지 1.24 m(갈매기 무늬. 까마귀는 인스턴스 색으로 검게 칠한다).
     pt: 0 몸, 1 날개(어깨 0.035 m, 팔꿈치 0.3 m에서 꺾인다), 2 꼬리, 3 다리 */
  function birdGeo() {
    const pos = [], nor = [], col = [], pts = [];
    const WHITE = [0.95, 0.95, 0.93], GREY = [0.6, 0.64, 0.68], TIP = [0.03, 0.03, 0.035], BEAK = [0.93, 0.72, 0.18], LEG = [0.8, 0.55, 0.45];
    const vtx = (p, n, c, k) => { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); col.push(c[0], c[1], c[2]); pts.push(k); };
    /* 평평한 조각 하나: up 쪽을 보는 면이 앞면이 되게 감는다(양면 재질에서 윗면이 어둡게 뒤집히지 않게) */
    function flat(a, b, c, ca, cb, cc, k, up) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
      if ((uy * wz - uz * wy) * up[0] + (uz * wx - ux * wz) * up[1] + (ux * wy - uy * wx) * up[2] < 0) { let t = b; b = c; c = t; t = cb; cb = cc; cc = t; }
      vtx(a, up, ca, k); vtx(b, up, cb, k); vtx(c, up, cc, k);
    }
    /* 몸통: 앞에서 뒤로 단면(z, 가로 반지름, 세로 반지름, 높이, 색)을 이은 여섯모 방추 */
    const ST = [[0.27, 0, 0, 0.012, BEAK], [0.215, 0.011, 0.01, 0.014, BEAK], [0.2, 0.03, 0.032, 0.02, WHITE], [0.15, 0.04, 0.042, 0.024, WHITE],
      [0.095, 0.033, 0.035, 0.012, WHITE], [0.02, 0.058, 0.054, 0, WHITE], [-0.1, 0.048, 0.044, 0.004, WHITE], [-0.19, 0.022, 0.018, 0.01, WHITE], [-0.22, 0, 0, 0.012, WHITE]];
    const SIDES = 6, th = (j) => (j / SIDES) * 6.2832 + 0.5236;
    const ring = (s, j) => [Math.cos(th(j)) * s[1], s[3] + Math.sin(th(j)) * s[2], s[0]];
    const rn = (s, j) => { if (!s[1]) return [0, 0, s[0] > 0 ? 1 : -1]; const nx = Math.cos(th(j)) / s[1], ny = Math.sin(th(j)) / s[2], l = Math.hypot(nx, ny); return [nx / l, ny / l, 0]; };
    for (let i = 0; i < ST.length - 1; i++) for (let j = 0; j < SIDES; j++) {
      const A = ST[i], B = ST[i + 1];
      if (B[1]) { vtx(ring(A, j), rn(A, j), A[4], 0); vtx(ring(B, j), rn(B, j), B[4], 0); vtx(ring(B, j + 1), rn(B, j + 1), B[4], 0); }
      if (A[1]) { vtx(ring(A, j), rn(A, j), A[4], 0); vtx(ring(B, j + 1), rn(B, j + 1), B[4], 0); vtx(ring(A, j + 1), rn(A, j + 1), A[4], 0); }
    }
    const UP = [0, 1, 0], wy = 0.018;
    for (const sd of [1, -1]) {                                  // 날개: 안쪽(어깨~팔꿈치)과 바깥쪽(끝이 검다)
      const p = (x, z) => [sd * x, wy, z];
      const A = p(0.035, 0.07), B = p(0.3, 0.055), C = p(0.3, -0.105), D = p(0.035, -0.085), E = p(0.47, 0.03), F = p(0.62, -0.055), H = p(0.5, -0.105);
      flat(A, B, C, GREY, GREY, GREY, 1, UP); flat(A, C, D, GREY, GREY, GREY, 1, UP);
      flat(B, E, F, GREY, GREY, TIP, 1, UP); flat(B, F, H, GREY, TIP, TIP, 1, UP); flat(B, H, C, GREY, TIP, GREY, 1, UP);
    }
    flat([0.022, 0.012, -0.17], [-0.022, 0.012, -0.17], [-0.062, 0.012, -0.31], WHITE, WHITE, WHITE, 2, UP);    // 꼬리
    flat([0.022, 0.012, -0.17], [-0.062, 0.012, -0.31], [0.062, 0.012, -0.31], WHITE, WHITE, WHITE, 2, UP);
    for (const sd of [1, -1]) {                                  // 다리와 발(앉아 있을 때만 펴진다)
      const x = sd * 0.018;
      flat([x, -0.03, 0.004], [x, -0.03, -0.014], [x, -0.088, -0.005], LEG, LEG, LEG, 3, [sd, 0, 0]);
      flat([x - 0.012, -0.088, 0.03], [x + 0.012, -0.088, 0.03], [x, -0.088, -0.014], LEG, LEG, LEG, 3, UP);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('pt', new THREE.Float32BufferAttribute(pts, 1));
    return g;
  }
  /* flap(인스턴스마다): x 어깨 각도(+면 위로), y 팔꿈치에서 더 꺾는 각도, z 접힌 정도(1이면 날개를 몸에 붙이고 다리를 편다) */
  function birdMat() {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float pt;\nattribute vec4 flap;')
        .replace('#include <beginnormal_vertex>', [
          '#include <beginnormal_vertex>',
          /* 접은 날개는 원래 윗면이 몸 쪽을 보므로(바깥에 보이는 건 뒷면이라 법선이 뒤집혀 쓰인다) 안쪽 아래를 향하게 둔다 */
          'if (pt > 0.5 && pt < 1.5) { float sdn = position.x < 0.0 ? -1.0 : 1.0; float an = abs(position.x) > 0.3 ? flap.x + flap.y : flap.x;',
          '  objectNormal = normalize(mix(vec3(-sdn * sin(an), cos(an), 0.0), vec3(-sdn * 0.95, -0.3, 0.0), flap.z)); }'
        ].join('\n'))
        .replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          'if (pt > 0.5 && pt < 1.5) {',
          '  float sd = position.x < 0.0 ? -1.0 : 1.0, ax = abs(position.x), w = ax - 0.035;',
          '  float r1 = min(ax, 0.3) - 0.035, r2 = max(ax - 0.3, 0.0), a = flap.x, b = flap.x + flap.y;',
          '  vec2 q = vec2(0.035 + r1 * cos(a) + r2 * cos(b), r1 * sin(a) + r2 * sin(b));',
          /* 접기: 날개 길이 방향은 꼬리 쪽으로, 앞뒤 폭은 옆구리의 위아래로 펴서 몸 옆을 덮는다(날개 끝은 꼬리 위에 모인다) */
          '  float c = clamp((position.z + 0.105) / 0.175, 0.0, 1.0);',
          '  vec3 fp = vec3(sd * (0.064 - w * 0.035), mix(-0.006, 0.05, c) - w * 0.035, 0.05 - w * 0.42 + (c - 0.5) * 0.03);',
          '  transformed = mix(vec3(sd * q.x, transformed.y + q.y, transformed.z), fp, flap.z);',
          '} else if (pt > 1.5 && pt < 2.5) { transformed.z = -0.17 + (transformed.z + 0.17) * flap.w; transformed.x *= min(1.0, 1.6 / flap.w);',
          '} else if (pt > 2.5) {',
          '  transformed.y = mix(-0.025, transformed.y, flap.z);',
          '  transformed.z = mix(transformed.z - 0.07, transformed.z, flap.z);',
          '}'
        ].join('\n'));
      /* 장끼(꼬리가 긴 새): 윤나는 짙은 청록 머리, 흰 목테, 밝은 꼬리의 가로줄 */
      sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', ['#include <color_vertex>',
        'if (flap.w > 2.5) { float z = position.z; if (pt < 0.5) { if (z > 0.12 && z < 0.21) vColor = vec3(0.012, 0.06, 0.055); else if (z > 0.08 && z <= 0.12) vColor = vec3(0.8, 0.78, 0.7); else if (z > 0.205) vColor = vec3(0.5, 0.45, 0.3); } else if (pt < 1.5) vColor *= 0.62 + 0.75 * step(0.2, abs(position.x)); else if (pt < 2.5) vColor = mix(vec3(0.3, 0.17, 0.07), vec3(0.5, 0.36, 0.2), step(-0.2, z)); }'].join('\n'));
      /* 아랫면(배·날개 밑)은 하늘빛과 바다·땅에서 되비친 빛을 받아 밝다: 아래를 향할수록 제 색을 조금 낸다.
         이게 없으면 밑에서 올려다본 갈매기가 까마귀처럼 새까맸다(까마귀는 제 색이 어두워 그대로 검다) */
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', [
        '#include <emissivemap_fragment>',
        'float dnB = max(0.0, -inverseTransformDirection(normal, viewMatrix).y);',
        'totalEmissiveRadiance += diffuseColor.rgb * (0.12 + 0.45 * dnB);'
      ].join('\n'));
    };
    return mat;
  }

  /* kd번 갈래의 새 한 마리를 이번 프레임 목록에 넣는다. 멀면 넣지 않는다 */
  function put(kd, x, y, z, yaw, pitch, roll, s, a, b, f) {
    const K = KIND[kd], ex = x - P.hx, ez = z - P.hz;
    if (nb >= NB || ex * ex + ez * ez > K.d2) return;
    const i = nb++;
    eu.set(pitch, yaw, roll); qt.setFromEuler(eu); pv.set(x, y, z); sv.set(s, s, s);
    m4.compose(pv, qt, sv).toArray(matA, i * 16);
    flapA[i * 4] = a; flapA[i * 4 + 1] = b; flapA[i * 4 + 2] = f; flapA[i * 4 + 3] = K.tail;
    colA[i * 3] = K.c[0]; colA[i * 3 + 1] = K.c[1]; colA[i * 3 + 2] = K.c[2];
  }

  /* 풀이 나지 않는 맨땅: 바닷가 모래밭, 흙길, 분화구의 재, 마을·창고의 다진 터(grass.js와 같은 조건). 풀밭에 앉으면 풀에 가려 안 보였다 */
  const bare = (x, z) => { const h = G.heightAt(x, z); return h > 0.4 && (h < 1.5 || G.pathD(x, z) < 2.2 || G.crater(x, z) < 42 || G.flatW(x, z) > 0.3); };
  /* 앉을 만한 자리: 맨땅이고, 건물 둘레 4 m 밖이고, 가파르지 않고, r m 안에 나무·벽이 없는 곳 */
  function okSpot(x, z, r) {
    const h = G.heightAt(x, z);
    if (!bare(x, z) || G.floorAt(x, z) > h + 0.05) return false;
    if (Math.abs(G.heightAt(x + 1.5, z) - G.heightAt(x - 1.5, z)) + Math.abs(G.heightAt(x, z + 1.5) - G.heightAt(x, z - 1.5)) > 1.3) return false;
    for (const f of G.footprints) if (x > f.x0 - 4 && x < f.x1 + 4 && z > f.z0 - 4 && z < f.z1 + 4) return false;
    tmp.x = x; tmp.z = z;
    return !G.pushOut(tmp, h, r);
  }
  function nearPerson(x, z, r) {
    if (P.alive && Math.hypot(P.hx - x, P.hz - z) < r) return true;
    for (const b of G.bots) if (b.alive && Math.hypot(b.x - x, b.z - z) < r) return true;
    for (const o of G.others) if (o.alive && !o.room && Math.hypot(o.x - x, o.z - z) < r) return true;
    return false;
  }
  /* 판이 시작할 때 무리가 앉아 있는 자리: 섬 곳곳에 서로 50 m 넘게 떨어뜨려 */
  function home(f) {
    if (f >= NF0) {                                              // 도요 떼: 해안선을 고르게 나눠 물가 모래밭에
      for (let k = 0; k < 40; k++) {
        const a = ((f - NF0 + 0.15 + 0.7 * hr(f, k + 300)) / NW) * 6.2832, j = ((a / 6.2832) * 72) | 0, r = coast[j % 72] - 2 - hr(f + 7, k + 300) * 16, x = Math.cos(a) * r, z = Math.sin(a) * r, h = G.heightAt(x, z);
        if (h > 0.4 && h < 1.5 && okSpot(x, z, 2) && !homes.some((o) => o && Math.hypot(o[0] - x, o[1] - z) < 50)) return [x, z];
      }
      return null;
    }
    for (let k = 0; k < 120; k++) {
      const a = hr(f, k) * 6.2832, r = 40 + Math.sqrt(hr(f + 31, k)) * (G.coastR(a) - 30), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!okSpot(x, z, 3)) continue;
      if (homes.some((o) => o && Math.hypot(o[0] - x, o[1] - z) < 80)) continue;
      return [x, z];
    }
    return null;
  }
  /* 무리의 새마다 설 자리(중심에서 0.5~3.5 m, 맨땅만)와 바라볼 쪽 */
  function settle(fl, x, z, seed) {
    for (let k = 0; k < fl.n; k++) {
      const b = fl.b[k];
      let bx = x, bz = z;
      for (let t = 0; t < 6; t++) {
        const a = hr(seed + t * 3, k) * 6.2832, r = (0.5 + hr(seed + 1 + t * 3, k) * 3) * (1 - t * 0.12), cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r;
        tmp.x = cx; tmp.z = cz;
        if (bare(cx, cz) && !G.pushOut(tmp, G.heightAt(cx, cz), 0.3)) { bx = cx; bz = cz; break; }
      }
      b.ex = bx; b.ez = bz; b.ey = hr(seed + 2, k) * 6.2832;
    }
  }
  /* 옮겨 앉을 곳: 먼저 놀란 쪽의 반대 방향 55~130 m(±50°)에서, 없으면 아무 방향 25~110 m에서 찾는다. 늘 안전 구역 안,
     사람에게서 25 m 넘게(마지막에는 사람 조건을 뺀다). 끝내 없으면 섬을 떠난다(구역이 좁아지면 그렇게 된다) */
  function pickLanding(fl, dx, dz, storm) {
    const Z = G.zone, base = Math.atan2(dz, dx), nxt = storm && Z.nr > 15;          // 폭풍을 피할 때는 다음 안전 구역 안으로(곧 다시 쫓겨나지 않게)
    const nx = nxt ? Z.ncx : Z.cx, nz = nxt ? Z.ncz : Z.cz, nr = nxt ? Z.nr : Z.r;
    for (let pass = 0; pass < 3; pass++) for (let k = 0; k < 30; k++) {
      const h1 = hr(fl.id * 7 + fl.fl + pass * 101, k), h2 = hr(fl.id * 13 + fl.fl + pass * 101, k + 50);
      const a = pass ? h1 * 6.2832 : base + (h1 - 0.5) * 1.75, r = pass ? 25 + h2 * 85 : 55 + h2 * 75;
      const x = fl.x + Math.cos(a) * r, z = fl.z + Math.sin(a) * r;
      if (Math.hypot(x - Z.cx, z - Z.cz) > Z.r - 10 || Math.hypot(x - nx, z - nz) > nr - 6) continue;
      if (!okSpot(x, z, 3) || (pass < 2 && nearPerson(x, z, 25))) continue;
      return [x, z];
    }
    return null;
  }

  /* 날아갈 길: 3차 베지에. 가파르게 솟았다가(16 m 가서 13 m 위) 지나갈 땅보다 11 m 높이 날고, 내려앉을 곳 18 m 앞에서 내려간다 */
  function bez(c, t, o) {
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
    for (let k = 0; k < 3; k++) o[k] = a * c[0][k] + b * c[1][k] + d * c[2][k] + e * c[3][k];
  }
  function bezD(c, t, o) {
    const u = 1 - t, a = 3 * u * u, b = 6 * u * t, d = 3 * t * t;
    for (let k = 0; k < 3; k++) o[k] = a * (c[1][k] - c[0][k]) + b * (c[2][k] - c[1][k]) + d * (c[3][k] - c[2][k]);
  }
  /* lift: 지나갈 땅보다 얼마나 높이, a0·a3: 두 끝이 땅에서 얼마나 위인가(나뭇가지) */
  function makePath(x0, z0, x3, z3, dx, dz, away, lift, a0, a3) {
    const up = lift || 11, y0 = G.heightAt(x0, z0) + (a0 || 0), y3 = away ? 34 : G.heightAt(x3, z3) + (a3 || 0);
    let hm = Math.max(y0, y3);
    for (let i = 1; i < 12; i++) hm = Math.max(hm, G.heightAt(x0 + ((x3 - x0) * i) / 12, z0 + ((z3 - z0) * i) / 12));
    const cy = hm + up, x1 = x0 + dx * 16, z1 = z0 + dz * 16, ex = x3 - x1, ez = z3 - z1, el = Math.hypot(ex, ez) || 1;
    const c = [[x0, y0, z0], [x1, Math.max(y0 + up * 1.18, cy), z1], [x3 - (ex / el) * 18, Math.max(y3 + up * 1.09, cy), z3 - (ez / el) * 18], [x3, y3, z3]];
    const L = new Float32Array(33);
    let px = x0, py = y0, pz = z0;
    for (let i = 1; i <= 32; i++) { bez(c, i / 32, bp); L[i] = L[i - 1] + Math.hypot(bp[0] - px, bp[1] - py, bp[2] - pz); px = bp[0]; py = bp[1]; pz = bp[2]; }
    return { c: c, L: L, len: L[32] };
  }
  function tAt(path, s) {
    const L = path.L;
    if (s <= 0) return 0;
    if (s >= path.len) return 1;
    let i = 1;
    while (L[i] < s) i++;
    return (i - 1 + (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1])) / 32;
  }

  /* 날아오른다: sx·sz는 놀라게 한 것의 자리(storm이면 폭풍을 피해 구역 가운데 쪽으로) */
  function flush(fl, sx, sz, storm) {
    const Z = G.zone;
    let dx = storm ? Z.cx - fl.x : fl.x - sx, dz = storm ? Z.cz - fl.z : fl.z - sz;
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl; dz /= dl;
    fl.fl++;
    const t = pickLanding(fl, dx, dz, storm);
    fl.away = !t; fl.x0 = fl.x; fl.z0 = fl.z;
    fl.tx = t ? t[0] : fl.x + dx * 240; fl.tz = t ? t[1] : fl.z + dz * 240;
    fl.path = makePath(fl.x, fl.z, fl.tx, fl.tz, dx, dz, fl.away);
    if (t) settle(fl, fl.tx, fl.tz, fl.id * 31 + fl.fl * 7);
    else for (let k = 0; k < fl.n; k++) { fl.b[k].ex = fl.tx; fl.b[k].ez = fl.tz; }
    fl.st = 1; if (G.aliveLog) G.aliveLog('flock', fl.x, fl.z);
    for (let k = 0; k < fl.n; k++) {
      const b = fl.b[k];
      b.sx = b.gx; b.sz = b.gz; b.hs = G.heightAt(b.gx, b.gz); b.he = fl.away ? fl.path.c[3][1] : G.heightAt(b.ex, b.ez);
      b.s = 0; b.v = 0; b.vmax = 9.5 + Math.random() * 2.5; b.lag = Math.random() * 0.45; b.lo = (Math.random() - 0.5) * 6; b.vo = (Math.random() - 0.5) * 3;
      b.fly = true; b.act = 0; b.yawP = null; b.roll = 0; b.ph = Math.random() * 6.28;
    }
    const d = Math.hypot(fl.x - P.hx, fl.z - P.hz);
    if (!storm && d < 90 && fl.kd) G.audio.play(fl.kd === 6 ? 'flit' : 'gull', 0.4, fl.kd === 6 ? 11 : 18, 110, d, G.panTo(fl.x, fl.z), 4, 'gull', 3);
    if (!storm && d < 90 && G.audio.flush) G.audio.flush(d, G.panTo(fl.x, fl.z));     // 폭풍을 피해 옮길 때는 울지 않는다(누가 있다는 엉뚱한 단서가 되지 않게)
  }
  /* 가까이 와서 새를 놀라게 하는 것: 반경은 빠를수록 넓고, 웅크리면 좁다. 땅에서 9 m 넘게 떠 있으면(낙하 중) 아직 아니다 */
  function scare(fl, near) {
    const gy = G.heightAt(fl.x, fl.z), q = near || 1;
    let best = null, bdist = 1e9;
    const test = (x, y, z, sp, cr) => {
      if (y - gy > 9) return;
      const d = Math.hypot(x - fl.x, z - fl.z), R = (cr ? 4 + sp * 1.2 : 7 + sp * 1.8) * q;
      if (d < R && d < bdist) { bdist = d; best = [x, z]; }
    };
    if (P.alive && G.state === 'play') test(P.hx, P.y, P.hz, P.speed || 0, P.crouch);
    for (const b of G.bots) if (b.alive) test(b.x, b.y, b.z, b.speed || 0, b.crouch);
    for (const o of G.others) if (o.alive && !o.room) test(o.x, o.y, o.z, o.speed || 0, o.crouch);
    for (const v of G.vehicles) if (Math.abs(v.speed) > 1) test(v.x, v.y, v.z, 14, false);
    return best;
  }
  function listen() {
    for (const p of G.pings) {
      if (p.bird) continue;
      p.bird = 1;
      startle(p.x, p.z, 55 * (p.q || 1));
    }
  }
  function startle(x, z, r) {
    for (const fl of flocks) if (fl.st === 0 && Math.hypot(fl.x - x, fl.z - z) < r) flush(fl, x, z, false);
    for (const c of near) if (c.st === 0 && Math.hypot(c.x - x, c.z - z) < r * 0.75) burst(c, x, z);
  }
  /* 사람이 짐승을 놀라게 하면 둘레의 봇도 알아챈다: 새 떼나 노루가 튄 쪽을 돌아보고, 이따금 살피러 온다. 내가 짐승으로 남을 읽듯 남도 나를 읽는다.
     (sx, sz)가 사람의 자리일 때만(총소리·차는 봇이 스스로 듣고, 봇이 놀라게 한 것은 봇이 알 까닭이 없다) */
  G.natureTell = function (x, z, sx, sz, r) {
    if (G.state !== 'play' || !G.BA || !G.BA.noise || (G.puppet && G.puppet())) return;
    let w = null; if (P.alive && !P.vehicle && Math.abs(P.hx - sx) + Math.abs(P.hz - sz) < 1.6) w = P; else for (const o of G.others) if (o.alive && !o.room && Math.abs(o.x - sx) + Math.abs(o.z - sz) < 1.6) w = o;
    if (w) { G.BA.noise(x, z, r, w); if (w === P && G.aliveLog) G.aliveLog('told', x, z); }
  };
  (G.scareFns = G.scareFns || []).push(startle);
  G.on('barrage', function (e) { if (e && e.on) G.scare(e.x, e.z, e.r * 0.6 + 45); });      // 포격이 시작되면 그 일대의 짐승이 한꺼번에 떠난다
  G.scare = function (x, z, r) { for (const f of G.scareFns) f(x, z, r || 30); };

  /* ── 숨은 새 ── */
  const cover = [], near = [], trees = [], TC = 46;
  let nearT = 0, scan = 0;
  const WOODY = { pine: 0.7, meadow: 0.5, field: 0.55, marsh: 0.5, dry: 0.34, beach: 0.12, ash: 0 }, GRASSY = { meadow: 0.8, field: 0.95, dry: 0.65, marsh: 0.5, pine: 0.3, beach: 0, ash: 0 };
  function initCover() {
    /* 나무: 46 m 칸마다 하나씩 골라 둔다(줄기 상자). 그중 일부에 작은 새 떼가 깃든다 */
    const best = new Map(), HALF = G.cfg.SIZE / 2;
    for (const b of G.boxes) {
      if (b.sf !== 'wood' || b.y1 - b.y0 < 2.2 || b.x1 - b.x0 > 0.8 || b.z1 - b.z0 > 0.8) continue;
      const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, g = G.heightAt(x, z);
      if (b.y0 > g + 0.8 || g < 0.6) continue;
      const k = Math.floor((x + HALF) / TC) * 1000 + Math.floor((z + HALF) / TC), h = hr(x * 0.37, z * 0.71), o = best.get(k);
      if (!o || h > o.h) best.set(k, { x: x, z: z, a: b.y1 - g, h: h });
    }
    best.forEach((t) => trees.push(t));
    trees.forEach((t, i) => { if (hr(i, 611) < (WOODY[G.biome(t.x, t.z)] || 0) * 0.74) cover.push({ kd: 3, hx: t.x, hz: t.z, ha: Math.max(2.4, t.a * 0.92), n: 5 + ((hr(i, 612) * 4) | 0) }); });
    /* 꿩: 58 m 칸마다 키 큰 풀숲을 찾아 한두 마리 */
    const C = 58, N = Math.floor(HALF / C);
    for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) for (let k = 0; k < 24; k++) {
      const x = (i + hr(i * 31 + k, j + 620)) * C, z = (j + hr(i * 17 + k, j + 640)) * C;
      if (G.heightAt(x, z) < 1.4 || !G.tallGrass || !G.tallGrass(x, z) || G.flatW(x, z) > 0.4) continue;
      if (hr(i * 53, j + 660) < (GRASSY[G.biome(x, z)] || 0)) cover.push({ kd: 4, hx: x, hz: z, ha: 0.15, n: hr(i, j + 680) < 0.3 ? 2 : 1 });
      break;
    }
    cover.forEach((c, i) => {
      c.id = i; c.path = null; c.t = 0; c.fl = 0; c.b = [];
      for (let k = 0; k < c.n; k++) c.b.push({ s: 0, v: 0, lag: 0, ph: 0, vm: 0, ox: 0, oy: 0, oz: 0, lo: 0, vo: 0, fr: 0, yawP: 0, roll: 0, on: false });
    });
  }
  function homeCover() { for (const c of cover) { c.x = c.hx; c.z = c.hz; c.a = c.ha; c.st = 0; c.calm = 3; } }
  /* 어디로 옮겨 갈까: 작은 새는 다른 나무, 꿩은 다른 풀숲. 놀란 쪽의 반대로 */
  function pickCover(c, dx, dz) {
    const Z = G.zone; let bt = null, bs = -1e9;
    const rate = (x, z, a) => {
      const ex = x - c.x, ez = z - c.z, d = Math.hypot(ex, ez), lo = c.kd === 3 ? 26 : 38;
      if (d < lo || d > 135 || Math.hypot(x - Z.cx, z - Z.cz) > Z.r - 8) return;
      const s = ((ex * dx + ez * dz) / d) * 1.5 - Math.abs(d - 62) / 60 + hr(x, z + c.fl) * 0.6;
      if (s > bs && !nearPerson(x, z, 16)) { bs = s; bt = [x, z, a]; }
    };
    if (c.kd === 3) for (const t of trees) rate(t.x, t.z, Math.max(2.4, t.a * 0.92));
    else for (let k = 0; k < 40; k++) { const a = hr(c.id + c.fl * 3, k + 700) * 6.2832, r = 38 + hr(c.id + c.fl * 5, k + 760) * 60, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; if (G.heightAt(x, z) > 1.2 && G.tallGrass(x, z) && G.floorAt(x, z) < G.heightAt(x, z) + 0.1) rate(x, z, 0.15); }
    return bt;
  }
  function burst(c, sx, sz) {
    let dx = c.x - sx, dz = c.z - sz; const l = Math.hypot(dx, dz);
    if (l < 0.5) { const a = Math.random() * 6.2832; dx = Math.cos(a); dz = Math.sin(a); } else { dx /= l; dz /= l; }
    c.fl++;
    const t = pickCover(c, dx, dz), song = c.kd === 3;
    c.away = !t; c.tx = t ? t[0] : c.x + dx * 200; c.tz = t ? t[1] : c.z + dz * 200; c.ta = t ? t[2] : 0;
    c.path = makePath(c.x, c.z, c.tx, c.tz, dx, dz, c.away, song ? 7 : 5.2, c.a, c.ta);
    c.st = 1; G.aliveLog && G.aliveLog(song ? 'song' : 'pheasant', c.x, c.z);
    for (let k = 0; k < c.n; k++) {
      const b = c.b[k], a = Math.random() * 6.2832, r = song ? 0.4 + Math.random() * 1.3 : k * 1.6;
      b.s = 0; b.v = 2; b.lag = song ? Math.random() * 0.35 : k * 0.5; b.vm = song ? 9 + Math.random() * 2.5 : 12.5; b.ph = Math.random() * 6; b.on = true; b.roll = 0; b.yawP = Math.atan2(dx, dz);
      b.ox = Math.cos(a) * r; b.oz = Math.sin(a) * r; b.oy = song ? (Math.random() - 0.6) * 1.2 : 0; b.lo = (Math.random() - 0.5) * (song ? 5 : 3); b.vo = (Math.random() - 0.4) * (song ? 2.6 : 1); b.fr = 0.9 + Math.random() * 0.9;
    }
    const d = Math.hypot(c.x - P.hx, c.z - P.hz), at = { x: c.x, y: G.heightAt(c.x, c.z) + c.a, z: c.z };
    if (d < 80) G.audio.play(song ? 'flit' : 'pheasant', song ? 0.6 : 0.85, song ? 9 : 16, 110, d, at, 4, 'cover', 3);
  }
  function flyCover(c, dt) {
    const path = c.path, len = path.len, song = c.kd === 3; let up = 0;
    for (let k = 0; k < c.n; k++) {
      const b = c.b[k];
      if (!b.on) continue;
      if (b.lag > 0) { b.lag -= dt; up++; continue; }
      b.v = Math.min(b.vm, b.v + (song ? 16 : 13) * dt);
      b.s += b.v * dt;
      if (b.s >= len) { b.on = false; continue; }
      up++;
      const u = b.s / len, env = Math.sin(Math.PI * u), t = tAt(path, b.s);
      bez(path.c, t, bp); bezD(path.c, t, bd);
      const hl = Math.hypot(bd[0], bd[2]) || 1, lx = bd[2] / hl, lz = -bd[0] / hl, w = song ? Math.sin(b.s * 0.42 * b.fr + b.ph) * 0.8 * env : 0, o = b.lo * env + w, ed = 1 - env;
      b.ph += dt * 6.2832 * (song ? 13 : 9);
      const glide = song ? Math.sin(b.s * 0.9 * b.fr) > 0.55 : b.s > 15 && Math.sin(b.s * 0.24) > -0.35, yaw = Math.atan2(bd[0], bd[2]) + (song ? Math.cos(b.s * 0.42 * b.fr + b.ph * 0.02) * 0.35 * env : 0);
      const a = glide ? 0.12 : 0.15 + 0.85 * Math.sin(b.ph), rate = wrap(yaw - b.yawP) / Math.max(dt, 1e-3); b.yawP = yaw;
      b.roll += (G.clamp(-rate * 0.3, -0.7, 0.7) - b.roll) * Math.min(1, dt * 5);
      put(c.kd, bp[0] + b.ox * ed + lx * o, bp[1] + b.oy * ed + b.vo * env + (song ? Math.sin(b.s * 0.9 * b.fr) * -0.35 : 0) * env, bp[2] + b.oz * ed + lz * o, yaw, G.clamp(-Math.atan2(bd[1], hl) * 0.85, -0.8, 0.5), b.roll, song ? 0.4 : 1.12, a, glide ? -0.1 : 0.35 * Math.sin(b.ph - 1.1), song && glide ? 0.75 : 0);
    }
    if (!up) { c.st = c.away ? 2 : 0; c.x = c.tx; c.z = c.tz; c.a = c.ta; c.calm = 4; }
  }
  /* 가까운 숨은 새만 본다(1초마다 다시 고른다). 사람이 다가왔는지는 프레임마다 몇 무리씩 돌아가며 */
  function updateCover(dt, live) {
    if ((nearT -= dt) <= 0) {
      nearT = 1; near.length = 0;
      const R = G.isQuest ? 120 : 190, Z = G.zone;
      for (const c of cover) {
        if (c.st === 0 && live && Z.r && Math.hypot(c.x - Z.cx, c.z - Z.cz) > Z.r) c.st = 2;      // 폭풍에 덮인 자리의 새는 소리 없이 떠난다(엉뚱한 단서가 되지 않게)
        if (c.st === 1 || (c.st === 0 && Math.abs(c.x - P.hx) < R && Math.abs(c.z - P.hz) < R)) near.push(c);
      }
    }
    scan++;
    for (let i = 0; i < near.length; i++) {
      const c = near[i];
      if (c.st === 1) { flyCover(c, dt); continue; }
      if (c.calm > 0) c.calm -= dt;
      if (c.st !== 0 || c.calm > 0 || !live || (i + scan) % 4) continue;
      const s = scare(c, c.kd === 3 ? 0.95 : 0.62);
      if (s) { burst(c, s[0], s[1]); G.natureTell(c.x, c.z, s[0], s[1], c.kd === 4 ? 45 : 32); }
    }
  }
  G.birdCover = cover;

  /* 땅의 새: 쪼기·깡충 뛰기·돌아서기를 되풀이한다. startled면 고개를 들고 굳어 있다(날아오르기 직전) */
  function startAct(fl, b) {
    const r = Math.random();
    b.ak = 0;
    if (r < 0.45) { b.act = 1; b.adur = 0.3; }
    else if (r < 0.72) {
      const dx = fl.x - b.gx, dz = fl.z - b.gz;
      if (dx * dx + dz * dz > 10) b.yaw = Math.atan2(dx, dz) + (Math.random() - 0.5) * 0.8;    // 무리에서 멀어졌으면 무리 쪽으로
      if (!bare(b.gx + Math.sin(b.yaw) * 0.4, b.gz + Math.cos(b.yaw) * 0.4)) { b.act = 3; b.adur = 0.22; b.y0 = b.yaw; b.ty = b.yaw + Math.PI * (0.7 + Math.random() * 0.6); return; }   // 풀밭 쪽이면 돌아선다
      b.act = 2; b.adur = 0.24; b.hx = b.gx; b.hz = b.gz;
    } else if (r < 0.88) { b.act = 3; b.adur = 0.22; b.y0 = b.yaw; b.ty = b.yaw + (Math.random() - 0.5) * 2.4; }
    else b.actT = 0.6 + Math.random() * 1.6;
  }
  function groundStep(fl, b, dt, startled) {
    let x = b.gx, z = b.gz, hy = 0, pitch = 0, yaw = b.yaw, a = 0, fold = b.fold;
    if (b.fold < 1) { b.fold = Math.min(1, b.fold + dt * 2.5); b.ph += dt * 6.2832 * 6; a = (1 - b.fold) * (0.3 + 0.5 * Math.sin(b.ph)); fold = b.fold; }   // 막 내려앉았다: 날개를 몇 번 털며 접는다
    if (startled) pitch = -0.3;
    else {
      if (!b.act && (b.actT -= dt) <= 0) startAct(fl, b);
      if (b.act) {
        b.ak = Math.min(1, b.ak + dt / b.adur);
        const k = b.ak, s = Math.sin(Math.PI * k);
        if (b.act === 1) pitch = 0.75 * s;
        else if (b.act === 2) { x = b.gx = b.hx + Math.sin(b.yaw) * 0.38 * k; z = b.gz = b.hz + Math.cos(b.yaw) * 0.38 * k; hy = 0.08 * s; a = 0.45 * s; fold = 1 - 0.35 * s; }
        else yaw = b.yaw = b.y0 + (b.ty - b.y0) * k;
        if (k >= 1) { b.act = 0; b.actT = 0.3 + Math.random() * 1.3; }
      }
    }
    put(fl.kd, x, G.heightAt(x, z) + LEGH * SIZE[fl.kd] + hy, z, yaw, pitch, 0, SIZE[fl.kd], a, 0, fold);
  }
  /* 나는 새: 길을 따라가되 새마다 옆·위로 비켜 난다(땅에 닿는 두 끝에서는 0). 날아오를 때·앉을 때는 빠르게 날갯짓하고 머리를 든다 */
  function flyStep(fl, b, dt) {
    if (b.lag > 0) { b.lag -= dt; groundStep(fl, b, dt, true); return false; }
    const path = fl.path, len = path.len;
    b.v = Math.min(b.vmax, b.v + 11 * dt);
    if (!fl.away && len - b.s < 16) b.v = Math.min(b.v, 1.2 + (len - b.s) * 0.6);
    b.s = Math.min(len, b.s + b.v * dt);
    const u = b.s / len, rem = len - b.s, env = Math.sin(Math.PI * u);
    bez(path.c, tAt(path, b.s), bp); bezD(path.c, tAt(path, b.s), bd);
    const hl = Math.hypot(bd[0], bd[2]) || 1, lx = bd[2] / hl, lz = -bd[0] / hl;
    const x = bp[0] + (b.sx - fl.x0) * (1 - u) + (b.ex - fl.tx) * u + lx * b.lo * env;
    const z = bp[2] + (b.sz - fl.z0) * (1 - u) + (b.ez - fl.tz) * u + lz * b.lo * env;
    const y = bp[1] + b.vo * env + (LEGH * SIZE[fl.kd] + (u < 0.5 ? b.hs - path.c[0][1] : b.he - path.c[3][1])) * (1 - env);
    const yaw = Math.atan2(bd[0], bd[2]), land = !fl.away && rem < 3;
    let pitch = G.clamp(-Math.atan2(bd[1], hl) * 0.85, -0.75, 0.55);
    b.fold = Math.max(0, b.fold - dt * 7);
    b.ph += dt * 6.2832 * (u < 0.2 ? 7 : land ? 8.5 : 5.2);
    let a = 0.18 + 0.72 * Math.sin(b.ph);
    if (b.s < 1.2) pitch = -0.55;
    if (land) { pitch = -0.65; a = 0.35 + 0.45 * Math.sin(b.ph); }
    const rate = b.yawP === null ? 0 : wrap(yaw - b.yawP) / Math.max(dt, 1e-3);
    b.yawP = yaw;
    b.roll += (G.clamp(-rate * 0.35, -0.6, 0.6) - b.roll) * Math.min(1, dt * 4);
    put(fl.kd, x, y, z, yaw, pitch, b.roll, SIZE[fl.kd], a, 0.38 * Math.sin(b.ph - 1.1), b.fold);
    if (b.s < len) return false;
    b.fly = false; b.gx = b.ex; b.gz = b.ez; b.yaw = yaw; b.act = 0; b.actT = 0.8 + Math.random();
    return true;
  }
  function updateFlock(fl, dt, live) {
    if (fl.st === 2) return;
    if (fl.calm > 0) fl.calm -= dt;
    if (fl.st === 0 && live) {
      const Z = G.zone;
      if (Math.hypot(fl.x - Z.cx, fl.z - Z.cz) > Z.r) flush(fl, 0, 0, true);
      else if (fl.calm <= 0) { const s = scare(fl); if (s) { flush(fl, s[0], s[1], false); G.natureTell(fl.x, fl.z, s[0], s[1], 55); } }
    }
    let up = 0;
    for (let k = 0; k < PER; k++) {
      if (k >= fl.n) break;
      const b = fl.b[k];
      if (b.fly) { if (!flyStep(fl, b, dt)) up++; }
      else groundStep(fl, b, dt, false);
    }
    if (fl.st === 1 && !up) { fl.st = fl.away ? 2 : 0; fl.x = fl.tx; fl.z = fl.tz; fl.calm = 2.5; }
  }
  /* 갈매기: 해안선 위(바다 쪽으로 조금 나가기도 한다)의 원을 14~26 m 높이에서 돈다. 대개 날개를 M자로 펴고 미끄러지듯 난다 */
  function updateGull(g, i, dt) {
    if (G.nightK > 0.5) return;
    g.al += dt * 0.005 * g.dir / BIG;
    const c = ((((g.al / 6.2832) % 1) + 1) % 1) * 72, j = c | 0, cr = coast[j] + (coast[(j + 1) % 72] - coast[j]) * (c - j) + g.off;
    if (g.hawk) return updateHawk(g, i, dt, cr);
    g.th += (g.v / g.r) * dt * g.dir;
    const x = (g.at ? g.at.x : Math.cos(g.al) * cr) + Math.cos(g.th) * g.r, z = (g.at ? g.at.z : Math.sin(g.al) * cr) + Math.sin(g.th) * g.r, L = G.LAMP || G.poiById.light, dl = Math.hypot(x - L.x, z - L.z);
    const y = Math.max(g.y + 2.5 * Math.sin(g.th * 2 + i) + (dl < 16 ? (1 - dl / 16) * Math.max(0, L.y + (G.LAMP ? 14 : 26) - g.y) : 0), G.heightAt(x, z) + 13);   // 등대 위로 넘어가고, 언덕·나무보다 높이
    const yaw = Math.atan2(-Math.sin(g.th) * g.dir, Math.cos(g.th) * g.dir), rate = wrap(yaw - g.yawP) / Math.max(dt, 1e-3);
    g.yawP = yaw;
    g.roll += (G.clamp(-rate * 1.3, -0.5, 0.5) - g.roll) * Math.min(1, dt * 2);
    let a = 0.1, b = -0.28;
    if (g.fN > 0) {
      g.ph += dt * 6.2832 * 2.4; a = 0.2 + 0.6 * Math.sin(g.ph); b = 0.3 * Math.sin(g.ph - 1.1) - 0.1;
      if (g.ph > 6.2832) { g.ph -= 6.2832; g.fN--; }
    } else if ((g.fT -= dt) <= 0) { g.fT = 5 + Math.random() * 9; g.fN = 2 + ((Math.random() * 4) | 0); g.ph = 0; }
    put(1, x, y, z, yaw, -0.06 * Math.cos(g.th * 2 + i), g.roll, GULL, a, b, 0);
  }

  function updateHawk(g, i, dt, cr) {
    g.th += (g.v / g.r) * dt * g.dir;
    const k = g.hawk, x = Math.cos(g.al) * cr * k + Math.cos(g.th) * g.r, z = Math.sin(g.al) * cr * k + Math.sin(g.th) * g.r, y = Math.max(0, G.heightAt(x, z)) + g.y + 6 * Math.sin(g.th * 0.7 + i);
    if ((g.fT -= dt) <= 0) { g.fT = 9 + Math.random() * 14; g.fN = 3; g.ph = 0; }
    let a = 0.16, b = -0.05;                                   // 날개를 살짝 치켜든 얕은 V
    if (g.fN > 0) { g.ph += dt * 6.2832 * 1.7; a = 0.18 + 0.45 * Math.sin(g.ph); b = 0.25 * Math.sin(g.ph - 1.1) - 0.05; if (g.ph > 6.2832) { g.ph -= 6.2832; g.fN--; } }
    put(2, x, y, z, Math.atan2(-Math.sin(g.th) * g.dir, Math.cos(g.th) * g.dir), -0.03, -0.32 * g.dir, HAWK, a, b, 0);
  }

  G.initBirds = function () {
    for (let i = 0; i < 72; i++) {                               // 방향마다 해안선까지 거리
      const a = (i / 72) * 6.2832, ca = Math.cos(a), sa = Math.sin(a);
      let r = G.coastR(a) * 0.7;
      while (r < G.cfg.SIZE / 2 - 10 && G.heightAt(ca * r, sa * r) > 0.2) r += 2;
      coast[i] = r;
    }
    const geo = birdGeo();
    flapA = new Float32Array(NB * 4);
    geo.setAttribute('flap', new THREE.InstancedBufferAttribute(flapA, 4).setUsage(THREE.DynamicDrawUsage));
    mesh = new THREE.InstancedMesh(geo, birdMat(), NB);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NB * 3), 3).setUsage(THREE.DynamicDrawUsage);
    matA = mesh.instanceMatrix.array; colA = mesh.instanceColor.array; mesh.count = 1;
    G.scene.add(mesh);
    G.birdMesh = mesh;
    for (let f = 0; f < NF; f++) {
      const fl = { id: f, n: 5 + (f % 4), b: [], x: 0, z: 0, x0: 0, z0: 0, tx: 0, tz: 0, st: 0, fl: 0, calm: 0, away: false, path: null };
      for (let k = 0; k < PER; k++) fl.b.push({ gx: 0, gz: 0, yaw: 0, ex: 0, ez: 0, ey: 0, act: 0, ak: 0, adur: 0.3, actT: 0, hx: 0, hz: 0, y0: 0, ty: 0,
        fly: false, s: 0, v: 0, vmax: 10, lag: 0, lo: 0, vo: 0, sx: 0, sz: 0, hs: 0, he: 0, ph: 0, fold: 1, roll: 0, yawP: null });
      flocks.push(fl);
      homes[f] = home(f);
      fl.kd = homes[f] && G.heightAt(homes[f][0], homes[f][1]) < 1.7 ? 5 : 0; if (f >= NF0) { fl.kd = 6; fl.n = 8; }      // 물가의 무리는 갈매기다
    }
    for (let g = 0; g < NG; g++) gulls.push({ al: hr(g, 900) * 6.2832, off: -12 + hr(g, 901) * 30, r: 18 + hr(g, 902) * 26, y: 14 + hr(g, 903) * 12, th: hr(g, 904) * 6.2832,
      dir: hr(g, 905) < 0.5 ? -1 : 1, v: 6 + hr(g, 906) * 2.5, fT: hr(g, 907) * 8, fN: 0, ph: 0, yawP: 0, roll: 0, hawk: 0 });
    for (let g = NG - NH; g < NG; g++) Object.assign(gulls[g], { hawk: 0.25 + hr(g, 908) * 0.4, r: 34 + hr(g, 909) * 30, y: 45 + hr(g, 910) * 30, v: 9 });
    /* 갈매기 셋 가운데 둘은 배가 드나드는 자리에 모인다 */
    const PORTS = ['harbor', 'dock', 'port', 'light', 'dive', 'ferry', 'salt'].map((n) => G.poiById[n]).filter(Boolean);
    for (let g = 0; g < NG - NH; g++) if (g % 3 && PORTS.length) {
      const H = PORTS[(g * 5 + (g / 3 | 0)) % PORTS.length], a = Math.atan2(H.z, H.x) + (hr(g, 912) - 0.5) * 1.6, r = 8 + hr(g, 913) * 34;
      Object.assign(gulls[g], { at: { x: H.x + Math.cos(a) * r, z: H.z + Math.sin(a) * r }, r: 12 + hr(g, 914) * 22, y: 11 + hr(g, 915) * 13 });
    }
    initCover();
    G.resetBirds();
  };
  /* 판마다 무리를 처음 자리로(섬을 떠난 무리도 돌아온다) */
  G.resetBirds = function () {
    if (!mesh) return;
    homeCover();
    flocks.forEach((fl, f) => {
      if (!homes[f]) { fl.st = 2; return; }
      settle(fl, homes[f][0], homes[f][1], f * 17 + 3);
      fl.x = homes[f][0]; fl.z = homes[f][1]; fl.st = 0; fl.fl = 0; fl.calm = 4; fl.away = false;
      for (let k = 0; k < fl.n; k++) { const b = fl.b[k]; b.gx = b.ex; b.gz = b.ez; b.yaw = b.ey; b.fly = false; b.fold = 1; b.act = 0; b.actT = Math.random() * 2; }
    });
  };
  G.updateBirds = function (dt) {
    if (!mesh) return;
    const live = G.state === 'play' || G.state === 'over';
    nb = 0;
    if (live) listen();
    turn = (turn + 1) % 5;
    for (const fl of flocks) {                                   // 멀리 있는 무리(280 m 밖)는 다섯 프레임에 한 번만 움직인다(섬이 커도 부담이 늘지 않게)
      fl.wait = (fl.wait || 0) + dt;
      if (Math.abs(fl.x - P.hx) + Math.abs(fl.z - P.hz) > 280 && fl.st !== 1 && (fl.id + turn) % 5) continue;
      updateFlock(fl, Math.min(0.1, fl.wait), live); fl.wait = 0;
    }
    for (let g = 0; g < NG; g++) updateGull(gulls[g], g, dt);
    updateCover(Math.min(0.1, dt), live);
    mesh.count = Math.max(1, nb); mesh.visible = nb > 0;
    if (!nb) return;
    const F = mesh.geometry.attributes.flap, M = mesh.instanceMatrix, C = mesh.instanceColor;
    M.updateRange.count = nb * 16; F.updateRange.count = nb * 4; C.updateRange.count = nb * 3;
    M.needsUpdate = F.needsUpdate = C.needsUpdate = true;
  };
  G.birdFlocks = flocks;
})();
