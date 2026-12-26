/* 잿빛 고리 · beasts — 섬의 네발짐승과 물가의 작은 것들.
   노루: 풀밭과 숲 가장자리에서 두셋씩 풀을 뜯는다. 누가 다가오면 먼저 고개를 들어 그쪽을 보고(어디를 보는지가 단서다), 더 가까워지면 흰 엉덩이를 보이며 달아난다.
   토끼: 풀숲에 납작 엎드려 있다가 발밑에서 튀어 지그재그로 달린다. 조랑말: 목장 마당에서 풀을 뜯고, 다가가면 저만치 비켜난다.
   고양이: 마을 돌담 위에 앉아 있다가 뛰어내려 도망가고, 조용해지면 돌아온다. 게: 모래밭을 옆걸음치다 모래 속으로 들어간다. 개구리: 밤과 비 오는 날 물가에 앉아 있다가 물로 뛰어든다.
   총소리·폭발·차에도 놀란다. 사람이든 봇이든 놀라게 할 수 있다. 짐승은 맞지도 다치지도 않고, 누구도 막거나 가리지 않는다(부딪히는 상자가 없고 사람이 7 m 안에 오면 비켜난다).
   백로: 낮에 못가와 늪의 얕은 물에 외따로 서 있다. 멀리서도 희게 보이고, 누가 다가오면 천천히 날아올라 한참 뒤에야 돌아온다(그 못가에 누가 있다는 뜻이다).
   종마다 그리기 한 번(인스턴스), 몸과 다리·목·머리 움직임(정점 셰이더)은 beastgeo.js에 있다. 가까운 무리만 깨어 있고 나머지는 자리만 기억한다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, Q = !!G.isQuest, clamp = G.clamp, A = G.alive;
  if (!A || !A.body) return;
  const hr = A.hr, B = (A.beasts = { groups: [], on: true }), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  const lin = (c) => G.hexRGB(c), Y = A.body;                    // 몸과 셰이더는 beastgeo.js

  /* ═════ 종 ═════ see 사람을 알아채는 거리(서 있을 때, 빠르기 1마다, 웅크리면), run 달리는 빠르기, far 달아나는 거리, ear 총소리를 듣는 거리 */
  const KIND = {
    deer: { geo: Y.deer, cap: Q ? 8 : 14, neck: 1.95, s: 1.0, see: [15, 2.7, 0.5], walk: 0.9, run: 11.5, far: 95, ear: 120, tell: 50, stride: 2.0, hip: 0.65, rest: 0.25, live: Q ? 105 : 170, dim: 80, shade: 1, sink: 0 },
    hare: { geo: Y.hare, cap: 6, neck: 0.5, two: 1, s: 1.1, see: [6.5, 1.15, 0.45], walk: 1.4, run: 12.5, far: 55, ear: 45, stride: 1.5, hip: 0.3, live: Q ? 60 : 90, dim: 38, sink: 0 },
    pony: { geo: Y.pony, cap: 5, neck: 1.75, s: 1.0, see: [6.5, 1.3, 0.75], walk: 0.8, run: 6.5, far: 20, ear: 70, stride: 2.4, hip: 0.86, rest: 0.3, live: Q ? 120 : 190, dim: 95, shade: 1, sink: 0 },
    cat: { geo: Y.cat, cap: 4, two: 1, look: 0.8, axis: 0.045, neck: 0.6, s: 1.0, see: [3.4, 0.9, 0.6], walk: 0.8, run: 7.5, far: 17, ear: 40, stride: 0.75, live: Q ? 40 : 60, dim: 30, sink: 0 },
    heron: { geo: Y.heron, cap: 4, neck: 1.7, two: 1, fly: 1, s: 1.05, see: [21, 3.2, 0.5], walk: 0.28, run: 7.5, far: 150, ear: 110, tell: 60, stride: 0.7, live: Q ? 110 : 230, dim: 105, shade: 1, sink: 0 },
    tiny: { geo: Y.tiny, cap: Q ? 8 : 14, tiny: 1, neck: 0, s: 1.35, see: [3.2, 0.7, 0.6], walk: 0.12, run: 1.7, far: 2.6, ear: 16, stride: 0.16, live: 26, dim: 16, sink: 1 }
  };
  const NAMES = Object.keys(KIND), COAT = { pony: [0x8a6040, 0xb39c74, 0x5b4437, 0xc9c1b0, 0xa07550], cat: [0xa87a48, 0x4a4844, 0xd8d0c0, 0x7a6a55, 0x46434a] };
  function create() {
    for (const n of NAMES) {
      const K = KIND[n], g = K.geo(); K.an = new THREE.InstancedBufferAttribute(new Float32Array(K.cap * 4), 4); K.an.setUsage(THREE.DynamicDrawUsage); g.setAttribute('an', K.an);
      const m = (K.mesh = new THREE.InstancedMesh(g, Y.material({ neck: K.neck, rest: K.rest, two: K.two, fly: K.fly, look: K.look, axis: K.axis, tiny: K.tiny }), K.cap)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(K.cap * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false; m.count = 1; m.receiveShadow = !Q; m.castShadow = !Q && !!K.shade; m.name = 'beast:' + n; K.n = 0; K.tris = g.index.count / 3; G.scene.add(m); m.visible = false;
    }
  }

  /* ═════ 어디에 사나 ═════ 위치만으로 정하므로 사람마다 같다 */
  const tmp = { x: 0, z: 0 }, HALF = G.cfg.SIZE / 2;
  function open(x, z, r) {                                       // 짐승이 설 수 있는 땅: 물 밖, 건물 밖, 가파르지 않고, r m 안에 막는 것이 없다
    const h = G.heightAt(x, z); if (h < 0.7 || G.floorAt(x, z) > h + 0.05) return false;
    if (Math.abs(G.heightAt(x + 1.5, z) - G.heightAt(x - 1.5, z)) + Math.abs(G.heightAt(x, z + 1.5) - G.heightAt(x, z - 1.5)) > 2.1) return false;
    if (G.crater(x, z) < 46) return false;
    tmp.x = x; tmp.z = z; return !G.pushOut(tmp, h, r);
  }
  const inFoot = (x, z, m) => { for (const f of G.footprints) if (x > f.x0 - m && x < f.x1 + m && z > f.z0 - m && z < f.z1 + m) return true; return false; };
  const LAND = { deer: { meadow: 0.5, field: 0.4, pine: 0.55, dry: 0.3, marsh: 0.35 }, hare: { meadow: 0.6, field: 0.8, dry: 0.5, pine: 0.25, marsh: 0.3, beach: 0.15 } };
  function group(k, x, z, n, o) {
    const g = Object.assign({ k: k, hx: x, hz: z, x: x, z: z, n: n, st: 0, b: [], t: 0, tx: 0, tz: 0, id: B.groups.length, calm: 0, on: false }, o);
    for (let i = 0; i < n; i++) g.b.push({ x: x, y: 0, z: z, yaw: 0, v: 0, tv: 0, ph: 0, amp: 0, neck: 0, tn: 0, w: 0, tw: 0, act: 0, t: 0, th: 0, near: 0, fall: 0, pit: 0, gone: false, s: 0.88 + hr(x + i, z) * 0.24, st: 0, c: null });
    B.groups.push(g); return g;
  }
  function people() {
    const P0 = G.poiById;
    const cells = (C, seed, top, fn) => { const N = Math.floor(HALF / C); for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) if (hr(i * 53 + seed, j) <= top) for (let k = 0; k < 5; k++) { const x = (i + hr(i * 31 + k, j + seed) - 0.5) * C, z = (j + hr(i * 17 + k, j + seed + 20) - 0.5) * C; if (fn(x, z, hr(i * 53 + seed, j), k)) break; } };
    cells(150, 100, 0.55, (x, z, h) => { const b = G.biome(x, z); if (h > (LAND.deer[b] || 0) || !open(x, z, 1.5) || G.flatW(x, z) > 0.15 || inFoot(x, z, 22)) return false; group('deer', x, z, Q ? 2 : 2 + ((h * 97) % 1 * 3 | 0)); return true; });
    cells(Q ? 88 : 76, 200, 0.8, (x, z, h) => { const b = G.biome(x, z); if (h > (LAND.hare[b] || 0) || !open(x, z, 0.8) || inFoot(x, z, 8) || G.tallGrass && G.tallGrass(x, z) && h > 0.2) return false; group('hare', x, z, 1); return true; });
    /* 게: 바닷가 모래밭 62 m마다 한 무리 */
    cells(62, 300, 0.8, (x, z, h) => { const y = G.heightAt(x, z); if (y < 0.12 || y > 0.75 || G.floorAt(x, z) > y + 0.05 || G.riverD && G.riverD(x, z) < 14) return false; group('tiny', x, z, 4, { sort: 'crab' }); return true; });
    /* 개구리: 강가와 못가. 토끼와 개구리는 앉은 자리의 풀이 눌려 있어(grass.js) 가까이서 보인다 */
    cells(38, 400, 0.8, (x, z, h) => { if (!(Math.hypot((x - 212) / 100, (z - 118) / 82) < 1 || (G.riverD && G.riverD(x, z) < 16) || G.biome(x, z) === 'marsh')) return false; const y = G.heightAt(x, z); if (y < 0.05 || y > 0.9 || G.floorAt(x, z) > y + 0.05 || !open(x, z, 1.2) && y > 0.7) return false; group('tiny', x, z, 3, { sort: 'frog' }); return true; });
    /* 백로: 물가의 얕은 물(발목 깊이). 못과 늪, 강 하구에 드문드문 */
    cells(Q ? 130 : 105, 600, 0.62, (x, z) => { if (!(Math.hypot((x - 212) / 104, (z - 118) / 86) < 1 || G.biome(x, z) === 'marsh' || (G.riverD && G.riverD(x, z) < 18))) return false; let b = null; for (let k = 0; k < 26 && !b; k++) { const a = hr(x + k, z) * 6.283, r = 2 + k * 1.4, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, y = G.heightAt(X, Z); if (y > -0.32 && y < -0.04 && G.floorAt(X, Z) < y + 0.05 && A.free(X - 1, X + 1, Z - 1, Z + 1, -0.5, 3)) b = [X, Z]; } if (!b || B.groups.some((g) => g.k === 'heron' && Math.hypot(g.hx - b[0], g.hz - b[1]) < 60)) return false; group('heron', b[0], b[1], 1); return true; });
    /* 조랑말: 목장의 풀밭 */
    if (P0.ranch) { let best = null; for (let k = 0; k < 160; k++) { const a = hr(k, 501) * 6.283, r = 16 + hr(k, 502) * 46, x = P0.ranch.x + Math.cos(a) * r, z = P0.ranch.z + Math.sin(a) * r; if (!open(x, z, 5) || inFoot(x, z, 6) || G.pathD(x, z) < 6) continue; const s = G.heightAt(x + 6, z) + G.heightAt(x - 6, z) + G.heightAt(x, z + 6) + G.heightAt(x, z - 6) - 4 * G.heightAt(x, z), q = -Math.abs(s) - Math.abs(r - 34) * 0.05; if (!best || q > best[2]) best = [x, z, q]; } if (best) group('pony', best[0], best[1], Q ? 3 : 5); }
    /* 고양이: 마을 돌담 위(폭 0.35~0.8 m, 높이 0.7~1.6 m의 긴 상자)에 */
    const walls = []; for (const b of G.boxes) { const sx = b.x1 - b.x0, sz = b.z1 - b.z0, w = Math.min(sx, sz), t = b.y1 - b.y0; if (w >= 0.3 && w <= 0.85 && t >= 0.5 && t < 2.2 && Math.max(sx, sz) >= 1.6) walls.push(b); }
    for (const n of ['village', 'farm', 'town', 'harbor', 'dock', 'ferry', 'camp', 'school', 'lodge', 'inn', 'apt', 'cabin', 'chapel', 'islet', 'ranch', 'mill', 'fort', 'post']) {
      const p = P0[n]; if (!p) continue; let best = null;
      for (const b of walls) { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; if (Math.abs(x - p.x) > 55 || Math.abs(z - p.z) > 55) continue; const sx = b.x1 - b.x0, sz = b.z1 - b.z0, w = Math.min(sx, sz), l = Math.max(sx, sz), g = G.heightAt(x, z), t = b.y1 - g; if (w < 0.3 || w > 0.85 || l < 1.6 || t < 0.6 || t > 1.65 || b.y0 > g + 0.4 || inFoot(x, z, 0.5)) continue; const s = hr(x, z); if ((!best || s > best.s) && A.free(x - 0.35, x + 0.35, z - 0.35, z + 0.35, b.y1 + 0.03, b.y1 + 1.6)) best = { s: s, x: x, z: z, y: b.y1, a: sx > sz }; }
      if (best) group('cat', best.x, best.z, 1, { perch: best.y, a: best.a });
    }
    B.groups.forEach((g) => g.b.forEach((m, i) => { const C = COAT[g.k]; m.c = C ? lin(C[(g.id * 3 + i) % C.length]) : g.k === 'deer' || g.k === 'hare' ? [0, 1, 2].map((e) => 0.82 + 0.3 * hr(g.id * 7 + i, 90) + (e ? 0 : 0.06) * hr(g.id + i, 91)) : null; m.buck = g.k === 'deer' && !i && hr(g.id, 92) < 0.6; }));
  }
  /* 무리를 제자리에 앉힌다 */
  function place(g) {
    const K = KIND[g.k];
    g.b.forEach((m, i) => {
      let x = g.x, z = g.z;
      if (g.k !== 'heron' && (g.perch === undefined || g.x !== g.hx)) for (let t = 0; t < 8; t++) { const a = hr(g.id + t * 3, i + 7) * 6.283, r = (g.k === 'tiny' ? 0.4 + hr(g.id + t, i) * 3.4 : g.k === 'pony' ? 2 + hr(g.id + t, i) * 9 : i ? 2 + hr(g.id + t, i) * 6 : 0); x = g.x + Math.cos(a) * r; z = g.z + Math.sin(a) * r; if (g.k === 'tiny' ? G.heightAt(x, z) > 0.05 : open(x, z, 0.5)) break; }
      m.x = x; m.z = z; m.y = G.heightAt(x, z); m.yaw = m.th = hr(g.id, i + 40) * 6.283; m.v = m.tv = m.amp = 0; m.act = 0; m.t = hr(g.id, i + 50) * 5; m.neck = m.tn = K.neck && g.k !== 'hare' && g.k !== 'heron' && hr(i, g.id) < 0.7 ? 1 : 0; m.gone = false; m.fall = 0; m.w = m.tw = g.k === 'hare' ? 1 : 0; m.st = 0; m.up = 0; m.vy = 0;
      if (g.perch !== undefined && g.x === g.hx) { m.y = g.perch; m.yaw = m.th = (g.a ? 1.571 : 0) + (hr(g.id, 3) < 0.5 ? 0 : 3.1416) + 0.4; m.w = m.tw = 1; m.neck = m.tn = 0; }
    });
  }

  /* ═════ 누가 가까이 있나 ═════ */
  const who = []; let nw = 0;
  function someone(x, y, z, sp, cr, q) { let w = who[nw]; if (!w) w = who[nw] = { x: 0, y: 0, z: 0, sp: 0, cr: false, q: 1 }; w.x = x; w.y = y; w.z = z; w.sp = sp; w.cr = cr; w.q = q; nw++; }
  function gather() {
    nw = 0; const R = 240, near = (o) => Math.abs(o.x - P.hx) < R && Math.abs(o.z - P.hz) < R;
    if (P.alive && !P.vehicle) someone(P.hx, P.y, P.hz, P.speed || 0, !!P.crouch, 1);
    for (const b of G.bots) if (b.alive && near(b)) someone(b.x, b.y, b.z, b.speed || 0, !!b.crouch, 1);
    for (const o of G.others) if (o.alive && !o.room && near(o)) someone(o.x, o.y, o.z, o.speed || 0, !!o.crouch, 1);
    for (const v of G.vehicles) if (Math.abs(v.speed) > 1 && near(v)) someone(v.x, v.y, v.z, 9 + Math.abs(v.speed) * 0.5, false, 1.2);
  }
  /* 무리를 놀라게 하는 것. 돌려주는 값: 0 없음, 1 낌새(고개를 든다), 2 달아난다. 그 자리는 g.tx·tz */
  function threat(g, K) {
    let lv = 0, bd = 1e9; const S = K.see;
    for (let i = 0; i < nw; i++) {
      const w = who[i], d = Math.hypot(w.x - g.x, w.z - g.z), R = (S[0] + S[1] * w.sp) * (w.cr ? S[2] : 1) * w.q;
      if (d > R * 1.6 || w.y - G.heightAt(g.x, g.z) > 12) continue;
      const l = d < R ? 2 : 1; if (l > lv || (l === lv && d < bd)) { lv = l; bd = d; g.tx = w.x; g.tz = w.z; }
    }
    return lv;
  }
  const say = (n, vol, ref, m, y) => { const d = Math.hypot(m.x - P.hx, m.z - P.hz); if (d < 110 && G.audio && G.audio.play) G.audio.play(n, vol, ref, 110, d, { x: m.x, y: m.y + (y || 0.8), z: m.z }, 4, 'beast', 3); };
  function flee(g, sx, sz, why) {
    if (g.b.every((m) => m.gone)) return false;                         // 모두 숨었거나 날아간 뒤다
    const K = KIND[g.k]; g.st = 2; g.t = 0; g.tx = sx; g.tz = sz; g.ran = 0; g.sx = g.x; g.sz = g.z;
    const l = Math.hypot(g.x - sx, g.z - sz) || 1; g.dx = (g.x - sx) / l; g.dz = (g.z - sz) / l;
    if (why !== 'storm') G.aliveLog(g.sort || g.k, g.x, g.z);
    for (const m of g.b) { if (m.gone) continue; m.act = 2; m.t = Math.random() * (g.k === 'deer' ? 0.5 : 0.15); m.far = K.far * (0.8 + Math.random() * 0.5); m.d = 0; m.tw = 0; m.tn = 0; m.zig = Math.random() * 6; m.zig2 = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.7); m.look = 0; }
    if (g.k === 'deer') { if (why !== 'storm' && Math.random() < 0.7) say('bark', 0.5, 24, g.b[0], 1.1); say('hooves', 0.55, 13, g.b[0], 0.1); }
    else if (g.k === 'pony') { say(Math.random() < 0.5 ? 'snort' : 'hooves', 0.8, 14, g.b[0], 1.3); }
    else if (g.k === 'heron') { say('croak', 0.55, 22, g.b[0], 1); say('flit', 0.35, 12, g.b[0], 1); }
    else if (g.k === 'hare') say('rustle', 0.5, 7, g.b[0], 0.2); else if (g.k === 'cat' && Math.random() < 0.5) say('meow', 0.5, 9, g.b[0], 0.3);
    return true;
  }
  (G.scareFns = G.scareFns || []).push(function (x, z, r) { for (const g of act) if (g.st < 2 && !g.calm && Math.hypot(g.x - x, g.z - z) < r * (KIND[g.k].ear / 55)) flee(g, x, z); });
  function listen() { for (const p of G.pings) { if (p.beast === p.t) continue; p.beast = p.t; for (const g of act) if (g.st < 2 && Math.hypot(g.x - p.x, g.z - p.z) < KIND[g.k].ear * (p.q || 1)) flee(g, p.x, p.z); } }

  /* 앞이 막혔나: 물·건물·가파른 데·나무 */
  function blocked(x, z, r, lo) { const h = G.heightAt(x, z); if (h < lo || G.floorAt(x, z) > h + 0.25) return true; tmp.x = x; tmp.z = z; return G.pushOut(tmp, h, r); }
  const TURN = [0, 0.4, -0.4, 0.85, -0.85, 1.35, -1.35, 2.1, -2.1];
  function steer(m, want, step, K, lo) { const s = m.zig > 3 ? 1 : -1; for (const t of TURN) { const a = want + t * s, x = m.x + Math.sin(a) * step, z = m.z + Math.cos(a) * step; if (!blocked(x, z, K.s * 0.35, lo) && Math.abs(G.heightAt(x, z) - m.y) < step * 0.75) return a; } return want + 3.1; }

  /* 백로가 난다: 물을 박차고 천천히 날갯짓하며 놀란 쪽의 반대로 크게 휘어 오른다. 멀어지면 사라지고, 한참 뒤 조용해지면 제자리로 돌아와 있다 */
  function soar(g, m, K, dt) {
    if (m.t > 0) { m.t -= dt; return; }
    m.tw = 1; m.d += m.v * dt; m.v = Math.min(K.run, m.v + 5 * dt); m.vy += ((m.d < 90 ? 2.3 : 0.35) - m.vy) * Math.min(1, dt * 1.4);
    const want = Math.atan2(g.dx, g.dz) + m.zig2 * Math.min(1, m.d / 70); m.yaw += wrap(want - m.yaw) * Math.min(1, dt * 1.6);
    m.x += Math.sin(m.yaw) * m.v * dt; m.z += Math.cos(m.yaw) * m.v * dt; const h = Math.max(0, G.heightAt(m.x, m.z)); m.y = Math.max(m.y + m.vy * dt, Math.min(h + 7, m.y + 5 * dt)); m.pit += (-0.16 * Math.min(1, m.vy / 2) - m.pit) * Math.min(1, dt * 2);
    m.ph += dt * (m.d < 25 ? 15 : 9.5); m.amp = 0; m.neck += (0 - m.neck) * Math.min(1, dt * 4); m.w += (1 - m.w) * Math.min(1, dt * 3.2);
    if (m.d > 230) { m.gone = true; m.back = 70 + Math.random() * 50; }
  }
  function runner(g, m, K, dt) {                                 // 달아나는 한 마리
    if (m.t > 0) { m.t -= dt; m.tv = 0; return; }
    if ((m.look -= dt) <= 0) {
      m.look = 0.18; if (g.k === 'hare') m.leap = G.tallGrass && G.tallGrass(m.x, m.z) ? 0.62 : 0.2;      // 키 큰 풀에서는 풀 위로 솟구치며 뛴다(귀와 흰 꼬리가 보인다)
      const tiny = g.k === 'tiny', l = Math.hypot(m.x - g.tx, m.z - g.tz) || 1;
      let ax = g.dx * 0.8 + ((m.x - g.tx) / l) * 0.6, az = g.dz * 0.8 + ((m.z - g.tz) / l) * 0.6;
      if (g.k === 'hare') { const k = Math.sin(m.d * 0.28 + m.zig) * 0.9; ax += -az * k; az += ax * k; }
      if (g.k === 'pony' || g.k === 'cat') { ax += (g.hx - m.x) * 0.02; az += (g.hz - m.z) * 0.02; }
      if (g.sort === 'frog') { let bh = 1e9; for (let i = 0; i < 8; i++) { const a = i * 0.785, h = G.heightAt(m.x + Math.sin(a) * 2, m.z + Math.cos(a) * 2); if (h < bh) { bh = h; ax = Math.sin(a); az = Math.cos(a); } } }
      const Z = G.zone; if (Z.r && G.state === 'play' && g.k !== 'tiny') { const ex = Z.cx - m.x, ez = Z.cz - m.z, e = Math.hypot(ex, ez); if (e > Z.r - 45) { ax += (ex / e) * 1.6; az += (ez / e) * 1.6; } }
      m.th = tiny ? Math.atan2(ax, az) : steer(m, Math.atan2(ax, az), g.k === 'cat' ? 1.6 : 4.5, K, 0.5);
    }
    m.tv = K.run * (g.storm ? 0.75 : 1); m.d += m.v * dt;
    if (m.d > m.far || (m.d > 12 && m.v < 0.4)) {
      if (g.k === 'tiny') { m.gone = true; m.back = 14 + Math.random() * 20; if (g.sort === 'frog') { say('plop', 0.35, 4, m, 0); } return; }
      m.act = 0; m.tv = 0; m.t = 1 + Math.random(); m.tn = 0;
    }
  }
  function idle(g, m, K, dt) {                                   // 평소: 뜯고, 몇 걸음 옮기고, 둘러본다
    if ((m.t -= dt) > 0) { if (m.act === 1 && m.t < 0.05) m.tv = 0; return; }
    const r = Math.random();
    if (g.k === 'cat') { m.tw = g.x === g.hx ? 1 : 0; m.tn = 0; m.t = 4 + Math.random() * 8; m.tv = 0; if (r < 0.04 && !g.quiet) say('meow', 0.28, 6, m, 0.3); return; }
    if (g.k === 'tiny') { if (g.sort === 'crab' && r < 0.6) { m.act = 1; m.t = 0.5 + Math.random() * 1.6; m.tv = 0.35; m.th = Math.random() * 6.28; if (Math.hypot(m.x - g.x, m.z - g.z) > 4.5) m.th = Math.atan2(g.x - m.x, g.z - m.z); } else { m.act = 0; m.tv = 0; m.t = 1 + Math.random() * 4; } return; }
    if (g.k === 'heron') {                                       // 백로: 꼼짝 않고 서 있다가 몇 걸음 옮기고, 물속을 쫀다
      if (r < 0.5) { m.act = 0; m.tv = 0; m.tn = 0; m.t = 3 + Math.random() * 6; if (r < 0.2) m.th = m.yaw + (Math.random() - 0.5) * 1.6; }
      else if (r < 0.72) { m.act = 0; m.tv = 0; m.tn = 1.05; m.t = 0.7 + Math.random() * 0.5; }
      else { let a = m.yaw + (Math.random() - 0.5) * 1.4, b = null; for (let k = 0; k < 6 && b === null; k++) { const c = a + k * 1.05, y = G.heightAt(m.x + Math.sin(c) * 1.2, m.z + Math.cos(c) * 1.2); if (y > -0.4 && y < 0.05 && Math.hypot(m.x + Math.sin(c) * 1.2 - g.hx, m.z + Math.cos(c) * 1.2 - g.hz) < 7) b = c; } if (b === null) { m.t = 2; m.tv = 0; m.act = 0; } else { m.act = 1; m.th = b; m.tv = K.walk; m.tn = 0.15; m.t = 1.5 + Math.random() * 2; } }
      return;
    }
    if (r < 0.52) { m.act = 0; m.tv = 0; m.tn = g.k === 'hare' ? 0 : 1; if (g.k === 'hare') m.tw = 1; m.t = 3 + Math.random() * 6; }
    else if (r < 0.74) { m.act = 0; m.tv = 0; m.tn = 0; m.t = 1.2 + Math.random() * 2.4; m.tw = g.k === 'hare' ? 0.55 : Math.random() * 0.3; }
    else {
      let a = m.yaw + (Math.random() - 0.5) * 1.8; const far = g.k === 'pony' ? 13 : 9;
      if (Math.hypot(m.x - g.x, m.z - g.z) > far) a = Math.atan2(g.x - m.x, g.z - m.z);
      m.act = 1; m.th = steer(m, a, 2, K, 0.7); m.tv = K.walk; if (g.k === 'hare') m.tw = 0.3; m.tn = g.k === 'hare' ? 0.1 : 0.75; m.t = 1.4 + Math.random() * 2.4;
    }
  }
  const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
  /* 등 뒤에 있거나(그림자가 드리울 만큼 가까우면 남긴다) 퀘스트에서 점으로도 안 보일 거리면 그리지 않는다 */
  let vx = 0, vz = 0, wx = 0, wz = -1; const BACK = Q ? 9 : 900;
  function draw(g, m, K) {
    const ex = m.x - vx, ez = m.z - vz, ed = ex * ex + ez * ez; if (ed > BACK && ex * wx + ez * wz < -1.5 || Q && ed > K.dim * K.dim) return;
    if (K.n >= K.cap) return; const i = K.n++, a = K.an.array, c = K.mesh.instanceColor.array, s = K.s * (g.k === 'tiny' ? 0.8 + m.s * 0.35 : m.s), bound = g.k === 'deer' || g.k === 'hare', hop = bound ? Math.max(0, Math.sin(m.ph)) * m.amp : 0;
    EU.set(m.pit + (bound ? -Math.cos(m.ph) * 0.16 * m.amp : 0), g.sort === 'crab' ? m.yaw + 1.571 : m.yaw, 0); QT.setFromEuler(EU); V1.set(m.x, m.y + hop * (g.k === 'deer' ? 0.28 : m.leap || 0.16) - (m.sink || 0) * 0.1, m.z); V2.set(s, s, s);
    M4.compose(V1, QT, V2).toArray(K.mesh.instanceMatrix.array, i * 16);
    a[i * 4] = m.ph; a[i * 4 + 1] = m.amp; a[i * 4 + 2] = m.neck; a[i * 4 + 3] = g.k === 'tiny' ? (g.sort === 'frog' ? 2 : 1) : m.buck ? m.w + 2 : m.w;
    if (m.c) { c[i * 3] = m.c[0]; c[i * 3 + 1] = m.c[1]; c[i * 3 + 2] = m.c[2]; }
  }
  function move(g, m, K, dt) {
    const run = m.act === 2, rate = run ? 5 : 2.2, k = Math.min(1, dt * rate);
    m.yaw += wrap(m.th - m.yaw) * k * (run ? 1.4 : 1); m.v += clamp(m.tv - m.v, -14 * dt, (run ? 16 : 2) * dt);
    m.neck += (m.tn - m.neck) * Math.min(1, dt * (run || g.st === 1 ? 7 : 2)); m.w += (m.tw - m.w) * Math.min(1, dt * 5);
    const go = clamp(m.v / K.run, 0, 1), amp = m.v < 0.03 ? 0 : g.k === 'tiny' ? 1 : K.hip ? 0.52 + 0.54 * go : 0.34 + 0.72 * go; m.amp += (amp - m.amp) * Math.min(1, dt * 7);
    let one = K.stride * (0.55 + 1.25 * go); if (K.hip) one = G.lerp(3.06 * K.hip * Math.max(0.3, m.amp), one, clamp((go - 0.12) * 2.5, 0, 1));      // 한 바퀴에 가는 길: 걸을 때는 다리가 실제로 쓸고 가는 만큼(엉덩이 높이 × 흔드는 크기)이라 발이 미끄러지지 않는다
    m.ph += dt * (m.v < 0.03 ? 0.9 : (6.2832 * m.v) / one);
    if (m.v > 0.02) {
      const nx = m.x + Math.sin(m.yaw) * m.v * dt, nz = m.z + Math.cos(m.yaw) * m.v * dt, h = G.heightAt(nx, nz);
      if (g.k !== 'tiny' && g.k !== 'heron' && h < 0.35 && h < m.y) { m.v *= 0.5; m.th += 2; } else { m.x = nx; m.z = nz; }
      if (m.y > h + 0.12) { m.fall += 14 * dt; m.y = Math.max(h, m.y - m.fall * dt); } else { m.fall = 0; m.y = h; }
      if (K.s * K.stride > 1 && g.k !== 'heron') { const f = G.heightAt(nx + Math.sin(m.yaw) * 0.4, nz + Math.cos(m.yaw) * 0.4) - G.heightAt(nx - Math.sin(m.yaw) * 0.4, nz - Math.cos(m.yaw) * 0.4); m.pit += (clamp(-Math.atan2(f, 0.8), -0.5, 0.5) - m.pit) * Math.min(1, dt * 6); }
    }
    if (g.sort === 'crab') m.sink = m.act === 2 && m.d > m.far * 0.6 ? Math.min(1, (m.sink || 0) + dt * 2.5) : Math.max(0, (m.sink || 0) - dt * 2);
  }

  const act = (B.act = []); let scan = 0, tick = 0, ga = 0;
  function awake() {                                             // 깨어 있을 무리를 다시 고른다
    act.length = 0; const night = (A.W.night || 0) > 0.5 || A.W.rain > 0.4, Z = G.zone, on = G.state === 'play';
    for (const g of B.groups) {
      const K = KIND[g.k], d = Math.hypot(g.x - P.hx, g.z - P.hz), R = K.live * (g.on ? 1.12 : 1);
      if (g.st === 3) continue;
      if (g.sort === 'frog' && !night || g.sort === 'crab' && (A.W.night || 0) > 0.8 || g.k === 'cat' && A.W.rain > 0.4 || g.k === 'heron' && ((A.W.night || 0) > 0.5 || A.W.storm > 0.5) && g.st !== 2) { g.on = false; continue; }
      const out = on && Z.r ? Math.hypot(g.x - Z.cx, g.z - Z.cz) - Z.r : -99;
      if (out > 22) { g.st = 3; g.on = false; continue; }
      if (d > R && !(g.k === 'heron' && g.st === 2)) { g.on = false; if (g.st) { g.st = 0; } continue; }
      if (!g.on) { g.on = true; const m0 = g.b[0]; if (!(g.k === 'heron' && m0.gone)) place(g); g.calm = 0; }
      act.push(g);
      if (out > -28 && g.st < 2 && g.k !== 'tiny' && g.k !== 'cat') { g.storm = true; flee(g, g.x * 2 - Z.cx, g.z * 2 - Z.cz, 'storm'); }
    }
  }
  G.on('init', function () { create(); people(); });
  const reset = () => { for (const g of B.groups) { g.x = g.hx; g.z = g.hz; g.st = 0; g.on = false; g.storm = false; g.calm = 0; } act.length = 0; scan = 0; };
  G.on('match', reset);
  G.on('tick', function (dt) {
    if (!KIND.deer.mesh || !B.on) return;
    dt = Math.min(0.1, dt);
    if ((scan -= dt) <= 0) { scan = 0.5; awake(); }
    if (act.length) {
      listen(); tick++;
      if ((ga -= dt) <= 0) { ga = 0.15; gather(); }
    }
    for (const n of NAMES) KIND[n].n = 0;
    const E = G.camera.matrixWorld.elements; vx = E[12]; vz = E[14]; wx = -E[8]; wz = -E[10];
    for (let i = 0; i < act.length; i++) {
      const g = act[i], K = KIND[g.k];
      if (g.calm > 0) g.calm -= dt;
      if (g.st < 2 && !(g.calm > 0) && (i + tick) % 5 === 0) {
        const lv = threat(g, K);
        if (lv === 2) { g.storm = false; const sx = g.tx, sz = g.tz; if (flee(g, sx, sz) && K.tell && G.natureTell) G.natureTell(g.x, g.z, sx, sz, K.tell); }
        else if (lv === 1 && g.k !== 'tiny' && g.k !== 'hare') { if (g.st === 0) { g.st = 1; G.aliveLog('alert', g.x, g.z); } g.t = 1.6; for (const m of g.b) { m.tn = 0; m.tv = 0; m.act = 0; m.t = 1 + Math.random(); m.th = Math.atan2(g.tx - m.x, g.tz - m.z); } }
        else if (g.st === 1 && (g.t -= dt * 5) <= 0) g.st = 0;
      }
      let busy = 0, sx = 0, sz = 0, n = 0;
      for (const m of g.b) {
        if (m.gone) { if ((m.back -= dt) <= 0 && K.fly) { if (Math.hypot(P.hx - g.x, P.hz - g.z) < 75) m.back = 8; else place(g); } else if (m.gone && m.back <= 0 && Math.hypot(P.hx - g.x, P.hz - g.z) > 7) { m.gone = false; m.act = 0; m.t = 1; m.v = m.tv = 0; m.sink = 1; m.x = g.x + (Math.random() - 0.5) * 5; m.z = g.z + (Math.random() - 0.5) * 5; m.y = G.heightAt(m.x, m.z); if (m.y < 0.05) { m.gone = true; m.back = 3; } } continue; }
        if (m.act === 2 && K.fly) { soar(g, m, K, dt); busy++; if (m.gone) continue; } else { if (m.act === 2) { runner(g, m, K, dt); busy++; } else if (g.st !== 1) idle(g, m, K, dt); move(g, m, K, dt); } sx += m.x; sz += m.z; n++;
        if (!m.gone && !(m.sink >= 1)) draw(g, m, K);
      }
      if (n && g.k !== 'tiny' && g.k !== 'heron' && g.st === 2) { g.x = sx / n; g.z = sz / n; }
      if (g.st === 2 && !busy) { g.st = 0; g.calm = g.k === 'tiny' || g.k === 'heron' ? 0 : 1.2; g.storm = false; }
      if (g.k === 'cat' && g.st === 0 && g.x !== g.hx) { g.away = (g.away || 0) + dt; if (g.away > 35 && Math.hypot(P.hx - g.hx, P.hz - g.hz) > 16) { g.away = 0; g.x = g.hx; g.z = g.hz; place(g); } }
    }
    for (const n of NAMES) { const K = KIND[n], m = K.mesh; m.visible = K.n > 0; m.count = Math.max(1, K.n); if (!K.n) continue; m.instanceMatrix.updateRange.count = K.n * 16; K.an.updateRange.count = K.n * 4; m.instanceMatrix.needsUpdate = K.an.needsUpdate = m.instanceColor.needsUpdate = true; }
  });
  B.stats = () => { const o = {}; for (const g of B.groups) { const k = g.sort || g.k; o[k] = (o[k] || 0) + 1; } let c = 0, t = 0; for (const n of NAMES) { const K = KIND[n]; if (K.n) { c++; t += K.n * K.tris; } } return { groups: o, awake: act.length, calls: c, tris: t, each: NAMES.map((n) => n + ' ' + KIND[n].tris).join(', ') }; };
  B.KIND = KIND; B.place = place; B.flee = flee;
})();
