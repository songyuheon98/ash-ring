/* 잿빛 고리 · botmove — 봇의 몸놀림: 한 걸음, 담 넘기, 벽 돌아가기(nav.js), 먼 길은 흙길(G.PATHS)을 따라가기, 층계 오르내리기(nav2.js), 막혔을 때 빠져나오기, 하늘에서 내려오기 */
(function () {
  'use strict';
  const G = window.G, BA = G.BA, tmp = { x: 0, z: 0 };
  const tx = (BA.tx = (t) => (t.isPlayer ? t.hx : t.x)), tz = (BA.tz = (t) => (t.isPlayer ? t.hz : t.z));
  BA.navLeft = 1; BA.rtLeft = 1; BA.stat = { move: 0, stuck: 0, nudge: 0, fail: 0 };

  BA.upStat = { up: 0, down: 0, lost: 0 };
  /* ── 몸의 관성 ── 사람은 한순간에 빨라지거나 멈추거나 되돌아서지 못한다. 걸음의 빠르기와 방향은 1초에 ACC m/s만큼만 바뀌고(좁은 데서는 TIGHT), 도는 빠르기도 서서히 붙고 서서히 풀린다.
     ai.velx·velz 지금 나아가는 속도(월드, m/s), ai.yw 지금 도는 빠르기(rad/s). 사람에게서 먼 봇(tier 2)은 셈을 줄여 곧장 움직인다 */
  const ACC = 9, DASH = 12, TIGHT = 13, YAC = 55, SPIN = 6.8, grip = (ai) => (ai.dash === G.now ? DASH : ACC);      // DASH: 엄폐물로 뛰어들거나 전력으로 뛰는 동안
  BA.turn = function (b, yaw, rate, dt) {
    const ai = b.ai, e = G.angDiff(b.yaw, yaw);
    if (!ai || ai.tier > 1) { b.yaw += G.clamp(e, -rate * dt, rate * dt); if (ai) ai.yw = 0; return; }
    if (ai.trF) return;                                       // 이 프레임에는 이미 돌았다
    const m = Math.abs(e), top = Math.min(rate, SPIN, Math.sqrt(1.3 * YAC * m), m * 15), a = YAC * dt, w = (ai.yw || 0) + G.clamp((e < 0 ? -top : top) - (ai.yw || 0), -a, a);
    ai.trF = true; ai.yw = w; b.yaw += w * e > 0 && Math.abs(w * dt) > m ? e : w * dt;
  };
  /* 꺾이는 점이나 설 자리까지 l m 남았을 때 낼 수 있는 빠르기: 그 자리를 v m/s로 지나게 미리 줄인다 */
  const ease = (l, v, a) => Math.sqrt(v * v + 1.7 * a * Math.max(0, l));

  /* (dx, dz) 쪽으로 한 걸음. 멀리 있는 봇은 한 번에 여러 프레임 몫을 움직이므로 0.3 m씩 나눠 벽에 부딪히는지 본다. 물에 막혔으면 false */
  const step = (BA.step = function (b, dx, dz, speed, dt) {
    const ai = b.ai, len = Math.hypot(dx, dz);
    if (len < 1e-4) { b.speed = 0; return true; }
    const ux = dx / len, uz = dz / len;
    ai.stF = true; ai.hit = false;
    if (ai.tier > 1) { const r = slide(b, ux, uz, speed, dt, ux, uz); ai.velx = ux * b.speed; ai.velz = uz * b.speed; return r; }
    const a = (b.hi || ai.tg ? TIGHT : grip(ai)) * dt, ex = ux * speed - (ai.velx || 0), ez = uz * speed - (ai.velz || 0), e = Math.hypot(ex, ez), k = e > a ? a / e : 1, vx = (ai.velx || 0) + ex * k, vz = (ai.velz || 0) + ez * k, v = Math.hypot(vx, vz), x0 = b.x, z0 = b.z;
    if (v < 1e-3) { ai.velx = ai.velz = 0; b.speed = 0; return true; }
    let ok = slide(b, vx / v, vz / v, v, dt, ux, uz);
    if (!ok && vx * ux + vz * uz < v * 0.995) { b.x = x0; b.z = z0; ok = slide(b, ux, uz, Math.min(speed, 2.4), dt, ux, uz); }      // 쏠려 가던 쪽이 물이나 난간이다: 가려던 쪽으로 발을 고쳐 딛는다
    if (!ok) { ai.velx = ai.velz = 0; return false; }
    ai.velx = vx; ai.velz = vz;
    if (ai.hit && !b.vault) { const mx = b.x - x0, mz = b.z - z0, m = Math.hypot(mx, mz), lim = v * dt + 0.05; if (m > lim) { b.x = x0 + (mx * lim) / m; b.z = z0 + (mz * lim) / m; } }      // 턱에서 내려서며 물건에 겹쳤을 때 한 프레임에 반 미터씩 튕겨 나오지 않고 여러 프레임에 걸쳐 밀려 나온다
    if (ai.hit && !b.vault) { ai.velx = (b.x - x0) / dt; ai.velz = (b.z - z0) / dt; const q = Math.hypot(ai.velx, ai.velz); if (q > v) { ai.velx *= v / q; ai.velz *= v / q; } }      // 벽에 닿은 만큼은 빠르기를 잃는다
    return true;
  });
  /* 한 프레임의 끝(botai.js): 다리를 쓰지 않았으면 달리던 빠르기를 줄이며 멈춰 서고, 돌던 몸도 서서히 멎는다. 자세(앉기)는 짧은 사이에 거듭 바뀌지 않는다 */
  BA.settle = function (b, dt) {
    const ai = b.ai, free = ai.tier < 2 && !b.vault && !b.ride && !b.swim && !b.fall && !b.drop && !b.air;
    if (!free) { if (!ai.stF && dt > 0) { ai.velx = G.clamp((b.x - ai.px) / dt, -7, 7); ai.velz = G.clamp((b.z - ai.pz) / dt, -7, 7); if (ai.tier > 1) ai.velx = ai.velz = 0; } if (!ai.trF) ai.yw = 0; ai.stF = ai.trF = false; ai.yp = b.yaw; ai.crS = !!b.crouch; ai.crT = G.now; return; }
    let v = Math.hypot(ai.velx || 0, ai.velz || 0);
    if (!ai.stF && v > 0) {
      const n = v - (b.hi ? TIGHT : ACC + 1) * dt, ux = ai.velx / v, uz = ai.velz / v;
      if (n > 0.08 && (b.hi || Math.abs(G.floorAt(b.x + ux * (n * dt + 0.25), b.z + uz * (n * dt + 0.25)) - b.y) < 0.6) && slide(b, ux, uz, n, dt, 0, 0)) { ai.velx = ux * n; ai.velz = uz * n; v = n; b.speed = n; }
      else { ai.velx = ai.velz = v = 0; }
    }
    if (ai.yp !== undefined) {                                // 도는 빠르기
      const d = G.angDiff(ai.yp, b.yaw), mx = 8 * dt;
      if (Math.abs(d) > mx) { b.yaw = ai.yp + (d < 0 ? -mx : mx); ai.yw = d < 0 ? -8 : 8; }
      else if (!ai.trF && ai.yw) { const w = ai.yw, q = Math.abs(w) - YAC * dt; ai.yw = q > 0 ? (w < 0 ? -q : q) : 0; b.yaw += ai.yw * dt; }
    }
    ai.yp = b.yaw;
    if (b.prone && v > 1.4) { b.prone = false; b.crouch = true; }      // 달리다가 엎드릴 때는 몸을 낮추며 멈춘 다음에 엎드린다
    let cr = !!b.crouch;
    if (cr && !ai.crS && v > 3) cr = false;                   // 달리던 몸이 느려진 다음에 앉는다
    if (cr !== !!ai.crS) { if (G.now - (ai.crT || -9) < (cr ? 0.35 : 0.5) && !(cr && (b.healT > 0 || (ai.cov && ai.cov.ph === 'hide')))) cr = !cr; else { ai.crS = cr; ai.crT = G.now; } }
    b.crouch = cr;
    ai.stF = ai.trF = false;
  };
  /* (ux, uz) 쪽으로 speed만큼 나아간다. (wx, wz)는 가려던 쪽(담을 넘을지 볼 때 쓴다) */
  function slide(b, ux, uz, speed, dt, wx, wz) {
    const ai = b.ai, go = speed * dt, n = go > 0.35 ? Math.ceil(go / 0.3) : 1;
    let hit = false;
    for (let i = 0; i < n; i++) {
      tmp.x = b.x + (ux * go) / n; tmp.z = b.z + (uz * go) / n;
      if (b.hi) {                                             // 위층·층계 위: 발밑의 상자를 밟는다. 난간 너머나 층계 구멍으로는 내딛지 않는다
        if (G.pushOut(tmp, b.y, 0.27)) hit = true;
        const y = G.standAt(tmp.x, tmp.z, b.y);
        if (y < b.y - 0.85) { b.speed = 0; return false; }
        b.x = tmp.x; b.z = tmp.z; b.y = y > b.y ? y : Math.max(y, b.y - 6 * dt / n);
        continue;
      }
      const fl = G.floorAt(tmp.x, tmp.z);
      if (fl < -0.35 && b.y > 0.2) {                        // 부두나 다리에서 층계와 바닥 사이의 좁은 틈: 물이 아니라 이어진 바닥이다
        const f2 = G.floorAt(tmp.x + ux * 0.45, tmp.z + uz * 0.45);
        if (Math.abs(f2 - b.y) < 0.6) { b.x = tmp.x; b.z = tmp.z; continue; }
      }
      if (fl < -0.35 && fl <= G.floorAt(b.x, b.z) + 0.01) { b.speed = 0; ai.wet = true; return false; }      // 깊은 물로는 들어가지 않는다(이미 물속이면 swim이 뭍으로 데려간다)
      if (G.pushOut(tmp, (fl > b.y && fl - b.y < 0.5 ? fl : b.y) + 0.06, 0.35)) {      // 디딜 단의 높이에서 잰다: 지금 발 높이로 재면 층계 둘째 단이 벽으로 보여 첫 단에도 오르지 못한다. 6 cm는 nav.js의 칸과 실제 자리의 높이 차이
        hit = true;
        if (b.y > -0.35 && G.floorAt(tmp.x, tmp.z) < -0.35) { b.speed = 0; ai.wet = true; return false; }      // 말뚝이나 배에 밀려 물에 빠지지 않는다
      }
      b.x = tmp.x; b.z = tmp.z;
      const y = Math.max(G.floorAt(b.x, b.z), -0.9);
      b.y = y > b.y ? y : Math.max(y, b.y - 9 * dt);                                                        // 턱에서는 뚝 떨어지지 않고 내려선다
    }
    ai.hit = hit;
    if (hit && !b.hi && speed > 1.5 && ai.tier < 2 && !(b.vaultCd > 0) && (wx || wz)) {     // 막혔다: 허리 높이의 얇은 담이면 짚고 넘는다
      b.vaultCd = 0.7;
      const L = G.findLedge(b.x, b.z, b.y, wx, wz, 0.9, 1.35);
      if (L && L.over && !L.drop && Math.abs(L.ly - G.floorAt(L.lx, L.lz)) < 0.15) {
        b.vault = { t: 0, T: 0.5 + 0.15 * L.h, x0: b.x, y0: b.y, z0: b.z, x1: L.lx, y1: L.ly, z1: L.lz, top: L.top };
        b.vault.yaw = Math.atan2(wx, wz);                       // 담 쪽으로는 넘으면서 돈다(한순간에 돌아서지 않는다)
        return true;
      }
    }
    b.speed = speed; b.phase += dt * speed * 2.6;
    return true;
  }
  /* 깊은 물에 빠졌다(뛰어내렸거나 차에서 내렸거나 떠밀렸다): 가장 가까운 뭍을 찾아 헤엄친다. 물에 있으면 true */
  BA.swim = function (b, dt) {
    const ai = b.ai;
    if (b.hi || b.y > -0.35 || G.floorAt(b.x, b.z) >= -0.35) { if (b.swim) { b.swim = undefined; ai.shore = null; ai.path = null; ai.rx = 1e9; } return false; }
    ai.st = 'move'; b.crouch = false; b.aim = false; b.healT = 0; b.vault = null;
    if (!ai.shore || G.now > ai.shT) {
      let best = null, bs = 1e9;
      for (let r = 2; r <= 60 && bs > r; r += r < 16 ? 2 : 4) for (let i = 0, n = r < 10 ? 12 : 20; i < n; i++) {
        const a = (i / n) * 6.283 + r, x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r, h = G.floorAt(x, z);
        if (h < -0.2 || h > 0.7 || !G.navFree(x, z)) continue;      // 물에서 곧장 딛고 올라설 수 있는 낮은 물가
        const s = r + (G.outsideZone(x, z) ? 25 : 0) + (G.rayBoxes(b.x, 0.2, b.z, Math.sin(a), 1e-4, Math.cos(a), r) < r - 0.2 ? 14 : 0);
        if (s < bs) { bs = s; best = { x: x, z: z }; }
      }
      ai.shore = best || { x: G.zone.ncx, z: G.zone.ncz }; ai.shT = G.now + 5 + Math.random() * 2; ai.swx = b.x; ai.swz = b.z; ai.swN = 0;
    }
    const dx = ai.shore.x - b.x, dz = ai.shore.z - b.z, l = Math.hypot(dx, dz) || 1, v = 2.2, side = ai.swN % 2 ? 1.1 : 0, c = Math.cos(side), s = Math.sin(side), ux = (dx * c + dz * s) / l, uz = (dz * c - dx * s) / l;
    tmp.x = b.x + ux * v * dt; tmp.z = b.z + uz * v * dt;
    G.pushOut(tmp, b.y, 0.35);
    b.x = tmp.x; b.z = tmp.z; b.swim = true; b.speed = v; b.hi = null;
    b.y = Math.max(G.floorAt(b.x, b.z), G.SWIM_Y || -0.9);
    BA.turn(b, Math.atan2(ux, uz), 4, dt);
    if ((ai.swT = (ai.swT || 0) + dt) > 1) { if (Math.hypot(b.x - ai.swx, b.z - ai.swz) < 0.7) { ai.swN++; if (ai.swN > 3) ai.shT = 0; } else ai.swN = 0; ai.swT = 0; ai.swx = b.x; ai.swz = b.z; }      // 배나 말뚝에 걸렸다: 비스듬히 돌아간다
    return true;
  };
  /* 담을 넘는 중: 포물선을 그리며 건너편에 내려선다 */
  BA.vaulting = function (b, dt) {
    const v = b.vault, k = G.smooth(Math.min(1, (v.t += dt) / v.T));
    b.x = v.x0 + (v.x1 - v.x0) * k; b.z = v.z0 + (v.z1 - v.z0) * k;
    b.y = (1 - k) * (1 - k) * v.y0 + 2 * k * (1 - k) * (v.top + 0.45) + k * k * v.y1;
    if (v.yaw !== undefined) b.yaw += G.angDiff(b.yaw, v.yaw) * (1 - Math.exp(-13 * dt));
    b.air = true; b.speed = 3; b.aim = false; b.crouch = false;
    if (v.t >= v.T) { b.vault = null; b.air = false; b.y = v.y1; b.vaultCd = 1.5; b.ai.path = null; b.ai.pt = 0; b.ai.stT = 0; b.ai.sx = b.x; b.ai.sz = b.z; }
  };

  /* ── 흙길: 장소를 잇는 길을 이어 붙여 먼 곳까지 가는 길을 찾는다 ── */
  let gph = null;
  function graph() {
    if (gph && gph.src === G.PATHS && gph.n === G.PATHS.length) return gph;
    const N = [], E = [];
    const node = (x, z) => { for (let i = 0; i < N.length; i++) if (Math.hypot(N[i].x - x, N[i].z - z) < 16) return i; N.push({ x: x, z: z, e: [] }); return N.length - 1; };
    for (const L of G.PATHS || []) {
      if (!L || L.length < 2) continue;
      const cum = [0];
      for (let i = 1; i < L.length; i++) cum.push(cum[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
      const e = { a: node(L[0][0], L[0][1]), b: node(L[L.length - 1][0], L[L.length - 1][1]), pts: L, cum: cum, len: cum[cum.length - 1] };
      N[e.a].e.push(E.length); N[e.b].e.push(E.length); E.push(e);
    }
    return (gph = { src: G.PATHS, n: (G.PATHS || []).length, N: N, E: E, d: new Float64Array(N.length), p: new Int32Array(N.length), done: new Uint8Array(N.length) });
  }
  const near = { e: -1, i: 0, d: 0 };
  function nearest(g, x, z) {
    let e = -1, bi = 0, bd = 1e18;
    for (let k = 0; k < g.E.length; k++) { const L = g.E[k].pts; for (let i = 0; i < L.length; i++) { const dx = L[i][0] - x, dz = L[i][1] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; e = k; } } }
    near.e = e; near.i = bi; near.d = Math.sqrt(bd);
    return near;
  }
  /* 두 곳을 잇는 길 [x, z, x, z, …]. 길로 가는 편이 곧장 가는 것보다 k배 넘게 멀면 null(사이에 물이 있으면 멀어도 길로 간다) */
  BA.route = function (x0, z0, x1, z1, k) {
    const g = graph(), dir = Math.hypot(x1 - x0, z1 - z0);
    if (!g.E.length || dir < 60) return null;
    let wet = false;
    for (let i = 1, n = Math.ceil(dir / 9); i < n && !wet; i++) if (G.heightAt(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n) < -0.3) wet = true;
    const a = Object.assign({}, nearest(g, x0, z0)), c = Object.assign({}, nearest(g, x1, z1)), A = g.E[a.e], C = g.E[c.e], out = [];
    const cut = (E, i, j) => { const s = i <= j ? 1 : -1; for (let q = i; s > 0 ? q <= j : q >= j; q += s) out.push(E.pts[q][0], E.pts[q][1]); };
    let total = a.d + c.d;
    if (a.e === c.e) { total += Math.abs(A.cum[a.i] - A.cum[c.i]); if (total > dir * k && !wet) return null; cut(A, a.i, c.i); return out; }
    /* 다익스트라: 갈림길이 수십 곳뿐이라 하나씩 훑어도 가볍다 */
    g.d.fill(1e18); g.done.fill(0); g.p.fill(-1);
    g.d[A.a] = A.cum[a.i]; g.d[A.b] = Math.min(g.d[A.b], A.len - A.cum[a.i]);
    for (;;) {
      let u = -1;
      for (let i = 0; i < g.N.length; i++) if (!g.done[i] && g.d[i] < 1e17 && (u < 0 || g.d[i] < g.d[u])) u = i;
      if (u < 0) break;
      g.done[u] = 1;
      for (const ei of g.N[u].e) { const E = g.E[ei], v = E.a === u ? E.b : E.a, nd = g.d[u] + E.len; if (nd < g.d[v]) { g.d[v] = nd; g.p[v] = ei; } }
    }
    const viaA = g.d[C.a] + C.cum[c.i], viaB = g.d[C.b] + C.len - C.cum[c.i], end = viaA < viaB ? C.a : C.b, best = Math.min(viaA, viaB);
    if (best > 1e17 || (total + best > dir * k && !wet)) return null;
    const seq = [];
    let u = end;
    for (let q = 0; q < 60 && g.p[u] >= 0; q++) { const E = g.E[g.p[u]]; seq.push([E, u]); u = E.a === u ? E.b : E.a; }
    cut(A, a.i, u === A.a ? 0 : A.pts.length - 1);
    for (let q = seq.length - 1; q >= 0; q--) { const E = seq[q][0]; if (E.b === seq[q][1]) cut(E, 0, E.pts.length - 1); else cut(E, E.pts.length - 1, 0); }
    cut(C, end === C.a ? 0 : C.pts.length - 1, c.i);
    return out;
  };

  /* 갈 곳이 바뀌었다: 길을 새로 짠다 */
  function plan(b, x, z, d) {
    const ai = b.ai;
    ai.rx = x; ai.rz = z; ai.path = null; ai.pt = 0; ai.clear = false; ai.fail = false; ai.bad = 0; ai.nr = 1e9;
    if (d > 90 && BA.rtLeft > 0) { BA.rtLeft--; ai.rt = BA.route(b.x, b.z, x, z, 1.28); ai.ri = 0; ai.rtT = G.now; } else ai.rt = null;
  }
  const ang = [0.6, -0.6, 1.2, -1.2, 1.9, -1.9];
  /* 가까운 길(22 m 앞까지): 곧장 갈 수 있으면 그대로, 아니면 nav.js로 꺾이는 점들을 받는다. 벽 속·물속이면 옆으로 비켜 본다 */
  function local(b, gx, gz) {
    const ai = b.ai, dx = gx - b.x, dz = gz - b.z, d = Math.hypot(dx, dz) || 1, r = Math.min(d, 22);
    if (!(d > ai.nr - 3)) { if (ai.nr < 1e8) ai.bad = 0; ai.nr = d; ai.nrT = G.now; }      // 갈 곳에 3 m라도 더 가까워진 때
    const again = ai.bad > 0 || G.now - ai.nrT > 7;         // 앞서 길을 못 찾았거나 한참 맴돌았다: 이번에는 갈 곳까지 넓게 뒤진다(축대나 성벽의 층계가 멀리 있을 수 있다)
    let lx = b.x + (dx / d) * r, lz = b.z + (dz / d) * r;
    if ((!again || d <= 22) && G.navClear(b.x, b.z, lx, lz, true)) { ai.clear = true; ai.tx = gx; ai.tz = gz; ai.path = null; ai.bad = 0; return; }
    ai.clear = false;
    if (BA.navLeft <= 0) { ai.pt = 0.03 + Math.random() * 0.1; return; }
    BA.navLeft--;
    if (again) { lx = gx; lz = gz; }
    else if (d > 22 && !G.navFree(lx, lz)) {                // 앞이 막힌 자리다: 조금 옆이나 앞의 빈 곳으로
      const a0 = Math.atan2(dx, dz);
      for (let k = 0; k < 7; k++) {
        const a = a0 + (k ? ang[k - 1] * ai.side : 0), q = k ? 15 : 27, nx = b.x + Math.sin(a) * q, nz = b.z + Math.cos(a) * q;
        if (G.navFree(nx, nz)) { lx = nx; lz = nz; break; }
      }
    }
    const p = G.navPath(b.x, b.z, lx, lz, again);
    if (p && p.length && !(again && p.part && d < 60 && G.now - ai.nrT > 20)) { ai.path = p; ai.pi = 0; if (!p.part) ai.bad = Math.max(0, ai.bad - 1); return; }
    ai.bad++; ai.pt = 0.5 + Math.random() * 0.4; ai.side = -ai.side;
    if (ai.bad >= (d < 20 ? 3 : 4)) { ai.fail = true; BA.stat.fail++; }
    const a = Math.atan2(dx, dz) + 1.4 * ai.side;           // 길을 못 찾았다: 잠깐 옆으로 걸어 본다
    ai.tx = b.x + Math.sin(a) * 6; ai.tz = b.z + Math.cos(a) * 6;
  }
  /* 내 눈앞(60 m 안, 화면 쪽, 가리는 것 없음)에 있는가: 막힌 봇을 옮길 때 눈앞에서 튀지 않게 묻는다 */
  function inView(b) {
    const P = G.player, dx = b.x - P.hx, dz = b.z - P.hz, d = Math.hypot(dx, dz);
    return d < 60 && dx * P.fx + dz * P.fz > d * 0.25 && G.los(P.hx, P.hy, P.hz, b.x, b.y + 1.2, b.z);
  }
  /* 1초 동안 가려던 거리의 3분의 1도 못 갔으면 막힌 것이다. 옆으로 비켜 보고, 그래도 안 되면 남이 안 볼 때 가까운 빈자리로 옮긴다 */
  function watch(b, speed, dt) {
    const ai = b.ai, S = BA.stat;
    ai.want += speed * dt; ai.stT += dt; S.move += dt; if (ai.hit) ai.ht = (ai.ht || 0) + dt;
    if (ai.stT < 1) return;
    const got = Math.hypot(b.x - ai.sx, b.z - ai.sz), ok = got > ai.want * (ai.tier > 1 || ai.ht > 0.15 ? 0.3 : 0.1) || ai.want < 0.5;      // 벽에 닿지 않았으면 막힌 것이 아니라 빨라지거나 돌아서는 중이다
    ai.ht = 0;
    if (ok) ai.slow = Math.max(0, ai.slow - 1);
    else {
      S.stuck += ai.stT; ai.slow++; ai.path = null; ai.pt = 0; ai.side = -ai.side;
      b.detour = 0.7;
      const a = Math.atan2(ai.rx - b.x, ai.rz - b.z) + ai.side * (1.2 + Math.random() * 0.7);
      ai.dx = Math.sin(a); ai.dz = Math.cos(a);
      if (ai.slow >= 4) {
        ai.fail = true;
        const q = ai.slow >= 5 && (ai.tier > 0 || (ai.slow >= 7 && (ai.slow >= 20 || !inView(b)))) ? BA.clearing(b.x, b.z, 0.8, 4) || (b.y < 0 ? BA.clearing(b.x, b.z, 2, 25, false, 0.3) : null) : null;
        if (q) { b.x = q.x; b.z = q.z; b.y = Math.max(G.floorAt(q.x, q.z), -0.9); ai.slow = 0; S.nudge++; }
      }
    }
    ai.stT = 0; ai.want = 0; ai.sx = b.x; ai.sz = b.z;
  }
  /* ── 층계 ── b.hi: 지금 위층이나 층계에 있으면 그 건물(G.blds의 것), 땅이면 null */
  /* 바깥 층계처럼 층계 끝에서 옆으로 꺾어 들어가는 곳: 비스듬히 질러가면 난간에 걸리므로 꺾이는 자리를 끼워 넣는다 */
  function corner(L, b) {
    for (let i = 0; i < L.length; i++) {
      const p = i ? L[i - 1] : b, q = L[i];
      if (Math.abs(p.y - q.y) < 1.5 || Math.abs(p.x - q.x) < 0.7 || Math.abs(p.z - q.z) < 0.7) continue;
      const hi = p.y > q.y ? p : q, lo = hi === p ? q : p, ax = Math.abs(p.x - q.x) > Math.abs(p.z - q.z);
      L.splice(i++, 0, { x: ax ? hi.x : lo.x, y: hi.y, z: ax ? lo.z : hi.z });
    }
  }
  /* 꺾이는 점 p에서 다음 점 q로 돌 때 지나갈 빠르기: 많이 꺾일수록 느리다. 다음 점이 없으면 last */
  function bend(ux, uz, q, p, last) {
    if (!q) return last;
    const x = q.x - p.x, z = q.z - p.z, l = Math.hypot(x, z);
    if (l < 0.05) return 3;
    const c = (ux * x + uz * z) / l;
    return c > 0.9 ? 9 : c > 0.68 ? 5 : c > 0.34 ? 4 : c > -0.3 ? 2.8 : 1.9;
  }
  /* 위층에 있거나 위층으로 가는 봇의 한 걸음. 땅에서 땅으로 가는 길이면 undefined(보통 걸음에 맡긴다) */
  function floors(b, x, z, speed, dt, arrive, face, y) {
    const ai = b.ai, T = y === undefined ? null : G.levelAt(x, y, z);
    if (!b.hi) {
      if (!T) return undefined;
      const e = G.upEntry(x, y, z);
      if (!e) { ai.fail = true; return false; }
      if (!walk(b, e.x, e.z, speed, dt, 0.7, face)) return false;
      b.hi = T.b; ai.up = null; ai.upN = 0; BA.upStat.up++;
    }
    const B = b.hi, stay = T && T.b === B;
    let dx = x, dy = y, dz = z;
    if (stay) { if (Math.abs(b.y - y) < 1.2 && Math.hypot(x - b.x, z - b.z) < arrive) { ai.up = null; b.speed = 0; return true; } }
    else {                                                    // 다른 데로 간다: 먼저 1층까지 내려간다
      const s = B.up[0];
      dx = s.x0; dy = s.y0; dz = s.z0;
      if (Math.abs(b.y - dy) < 0.5 && b.y - G.floorAt(b.x, b.z) < 0.3) { b.hi = null; ai.up = null; ai.path = null; ai.pt = 0; ai.rx = 1e9; BA.upStat.down++; return false; }
    }
    if (!ai.up || Math.abs(ai.ux - dx) + Math.abs(ai.uz - dz) + Math.abs(ai.uy - dy) > 1.2) {
      if (BA.navLeft <= 0) { b.speed = 0; return false; }
      BA.navLeft--;
      ai.ux = dx; ai.uy = dy; ai.uz = dz; ai.ui = 0; ai.upT = 0; ai.upx = b.x; ai.upz = b.z;
      let st = null;                                          // 층계 가운데에 서 있으면 그 층계의 끝부터 간다
      for (const s of B.up) if (s && b.y > s.y0 + 0.12 && b.y < s.y1 - 0.12 && (st === null || Math.abs(b.y - (s.y0 + s.y1) / 2) < Math.abs(b.y - (st.y0 + st.y1) / 2))) {
        const lx = s.x1 - s.x0, lz = s.z1 - s.z0, t = G.clamp(((b.x - s.x0) * lx + (b.z - s.z0) * lz) / (lx * lx + lz * lz), 0, 1);
        if (Math.hypot(s.x0 + lx * t - b.x, s.z0 + lz * t - b.z) < 0.9) st = s;
      }
      if (st) {
        const top = dy > (st.y0 + st.y1) / 2, q = top ? { x: st.x1, y: st.y1, z: st.z1 } : { x: st.x0, y: st.y0, z: st.z0 }, p = G.upPath(q.x, q.y, q.z, dx, dy, dz);
        ai.up = p && [q].concat(p);
      } else ai.up = G.upPath(b.x, b.y, b.z, dx, dy, dz);
      if (!ai.up) return lost(b, stay);
      corner(ai.up, b);
    }
    /* 내려가려는데 오래도록 못 내려가면(엉킨 층계) 길을 잃은 것으로 친다 */
    ai.dnT = stay ? 0 : (ai.dnT || 0) + dt;
    if (ai.dnT > 25) { ai.dnT = 20; ai.up = null; ai.upN = 30; return lost(b, stay); }
    const L = ai.up;
    while (ai.ui < L.length && Math.hypot(L[ai.ui].x - b.x, L[ai.ui].z - b.z) < (ai.tier ? 0.5 : 0.28) && Math.abs(L[ai.ui].y - b.y) < 0.8) ai.ui++;
    if (ai.ui >= L.length) { ai.up = null; return false; }
    const p = L[ai.ui], mx = p.x - b.x, mz = p.z - b.z, l = Math.hypot(mx, mz) || 1, v = Math.min(speed, 4.4, l / dt, ai.tier > 1 ? 9 : ease(l - 0.2, bend(mx / l, mz / l, L[ai.ui + 1], p, 1.2), TIGHT));
    if (step(b, mx, mz, v, dt)) BA.turn(b, face !== undefined ? face : Math.atan2(mx, mz), 7, dt);
    if ((ai.upT += dt) > 1.2) {                               // 거의 못 움직였으면 길을 새로 찾고, 거듭되면 그만둔다
      const far = Math.hypot(b.x - ai.upx, b.z - ai.upz);
      ai.upT = 0; ai.upx = b.x; ai.upz = b.z;
      if (far < 0.35) { ai.up = null; return lost(b, stay); }
      ai.upN = 0;
    }
    return false;
  }
  /* 층에서 길을 잃었다. 올라가던 중이면 그만두고, 내려오지 못하면 (남이 안 볼 때) 건물 밖 빈자리로 옮긴다 */
  function lost(b, stay) {
    const ai = b.ai;
    ai.up = null; b.speed = 0;
    if (++ai.upN < 3) return false;
    ai.fail = true; ai.upNo = G.now + 20;
    if (stay && ai.upN < 6) return false;
    if (ai.tier === 0 && (ai.upN < 7 || (ai.upN < 20 && inView(b)))) return false;
    const B = b.hi, q = BA.clearing((B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2, 4, Math.max(B.x1 - B.x0, B.z1 - B.z0) / 2 + 7, true);
    if (q) { b.x = q.x; b.z = q.z; b.y = G.floorAt(q.x, q.z); }
    b.hi = null; ai.upN = 0; ai.path = null; ai.rx = 1e9; BA.upStat.lost++;
    return false;
  }
  /* (x, z)로 간다. arrive m 안에 들면 true. face를 주면 그쪽을 보면서 움직인다. y는 위층의 자리로 갈 때만 준다. 갈 수 없는 곳이면 b.ai.fail이 선다 */
  BA.go = function (b, x, z, speed, dt, arrive, face, y) {
    if (b.hi || (y !== undefined && G.upPath && y - b.y > 1.2)) { const r = floors(b, x, z, speed, dt, arrive, face, y); if (r !== undefined) return r; }
    return walk(b, x, z, speed, dt, arrive, face);
  };
  function walk(b, x, z, speed, dt, arrive, face) {
    const ai = b.ai, d = Math.hypot(x - b.x, z - b.z);
    if (d < arrive) {                                       // 축대나 성벽 바로 밑(또는 위)에 온 것은 다 온 것이 아니다
      const up = G.floorAt(x, z) - b.y;
      if (up < 1.3 && up > -2.2) { ai.path = null; ai.pt = 0; b.speed = 0; return true; }
    }
    const moved = Math.hypot(ai.rx - x, ai.rz - z);
    if (moved > Math.max(1.5, d * 0.12) && (d < 90 || !ai.rt || G.now - ai.rtT > 3)) plan(b, x, z, d);
    let gx = x, gz = z;
    if (ai.rt) {                                            // 흙길을 따라간다
      const R = ai.rt;
      while (ai.ri < R.length && Math.hypot(R[ai.ri] - b.x, R[ai.ri + 1] - b.z) < 6) ai.ri += 2;
      if (ai.ri >= R.length || d < 30) ai.rt = null; else { gx = R[ai.ri]; gz = R[ai.ri + 1]; }
    }
    if (b.detour > 0) {                                     // 막혀서 옆으로 비키는 중
      b.detour -= dt;
      if (step(b, ai.dx, ai.dz, Math.min(speed, 3.6), dt) && !b.vault) { BA.turn(b, face !== undefined ? face : Math.atan2(ai.dx, ai.dz), 6, dt); watch(b, speed, dt); } else b.detour = 0;
      return false;
    }
    ai.pt -= dt;
    if (!ai.path && ai.pt <= 0) { ai.pt = (ai.tier > 1 ? 0.8 : 0.35) + Math.random() * 0.35; local(b, gx, gz); }
    let px = ai.clear ? gx : ai.tx, pz = ai.clear ? gz : ai.tz, tight = false;
    if (ai.path) {
      const L = ai.path, r = ai.tier ? 0.9 : 0.55;
      while (ai.pi < L.length && Math.hypot(L[ai.pi].x - b.x, L[ai.pi].z - b.z) < (L[ai.pi].t ? 0.26 : r)) ai.pi++;
      if (ai.pi >= L.length) { ai.path = null; ai.pt = 0; px = gx; pz = gz; } else { px = L[ai.pi].x; pz = L[ai.pi].z; tight = !!L[ai.pi].t; }
    }
    if (px === undefined) { px = gx; pz = gz; }
    let dx = px - b.x, dz = pz - b.z;
    const l = Math.hypot(dx, dz) || 1, max = ai.tier > 1 || tight ? l : 1e9;
    dx /= l; dz /= l;
    const mk = 1 - Math.exp(-(ai.path ? tight && l < 1.2 ? 40 : 16 : 9) * dt);      // 방향은 부드럽게 꺾는다(좁은 데서는 또박또박)
    let top = speed;
    if (speed > 5.3) ai.dash = G.now;                         // 전력으로 뛸 때는 힘껏 박찬다
    ai.tg = tight;
    if (ai.tier < 2) {                                      // 설 자리와 꺾이는 점 앞에서는 미리 느려진다(관성이 있으므로)
      top = Math.min(top, ease(d - arrive, ai.dash === G.now ? 2.4 : 1.1, grip(ai)));
      if (ai.path) { const p = ai.path[ai.pi], q = ai.path[ai.pi + 1]; top = Math.min(top, ease(l - (tight ? 0.2 : 0.45), q ? bend(dx, dz, q, p, 9) : 9, tight ? TIGHT : grip(ai)), tight ? ease(l - 0.7, 4, TIGHT) : 9); }
      const vv = Math.hypot(ai.velx || 0, ai.velz || 0);
      if (vv > 1.2) { const c = (ai.velx * dx + ai.velz * dz) / vv, sn = c < 0 ? 1 : Math.abs(ai.velx * dz - ai.velz * dx) / vv; if (sn > 0.12) top = Math.min(top, Math.max(1.6, Math.sqrt((c > 0.5 ? 0.75 : 0.42) * (tight ? TIGHT : grip(ai)) * l / sn))); }      // 관성 때문에 갈 자리를 두고 맴돌지 않게: 어긋난 만큼 느려져서 안으로 파고든다
      ai.mx = dx; ai.mz = dz; ai.sp = top;
    }
    ai.mx = (ai.mx || 0) + (dx - (ai.mx || 0)) * mk; ai.mz = (ai.mz || 0) + (dz - (ai.mz || 0)) * mk;
    if (ai.mx * dx + ai.mz * dz < 0.3) { ai.mx = dx; ai.mz = dz; }
    if (ai.tier > 1) ai.sp = (ai.sp || 0) + (speed - (ai.sp || 0)) * (1 - Math.exp(-7 * dt));
    const back = face !== undefined && Math.abs(G.angDiff(face, Math.atan2(dx, dz))) > 1.9 ? 0.72 : 1;      // 뒷걸음은 느리다
    if (!step(b, ai.mx, ai.mz, Math.min(ai.sp * back, max / dt), dt)) {      // 물에 막혔다: 길로 돌아간다
      ai.bad++; ai.path = null; ai.pt = 0; ai.clear = false;
      if (!ai.rt && BA.rtLeft > 0) { BA.rtLeft--; ai.rt = BA.route(b.x, b.z, x, z, 9); ai.ri = 0; ai.rtT = G.now; }
      b.detour = 0.8; ai.side = -ai.side; const a = Math.atan2(dx, dz) + ai.side * 2; ai.dx = Math.sin(a); ai.dz = Math.cos(a);
      if (ai.bad >= 4) ai.fail = true;
      watch(b, speed, dt);
      return false;
    }
    if (b.vault) return false;
    BA.turn(b, face !== undefined ? face : Math.atan2(ai.mx, ai.mz), 6.5, dt);
    watch(b, speed * back, dt);
    return false;
  }

  /* ── 하늘에서 ── */
  /* 내려선다: 건물 속이면 밖으로 밀어낸다 */
  const land = (BA.land = function (b) {
    const q = { x: b.x, z: b.z }, ai = b.ai;
    G.pushOut(q, G.floorAt(b.x, b.z), 0.5);
    b.drop = false; b.hide = false; b.air = false; b.fall = null; b.hi = null;
    b.x = q.x; b.z = q.z; b.y = Math.max(G.floorAt(b.x, b.z), -0.9); b.wx = b.x; b.wz = b.z;
    ai.sx = b.x; ai.sz = b.z; ai.stT = 0; ai.goal = ''; ai.gT = 0; ai.landed = G.now;
    b.g.visible = true; b.g.position.set(b.x, b.y, b.z);
  });
  /* 저마다 고른 자리로 내려온다. 비행선이 섬을 가로지르는 판(G.flight)에서는 항로에서 가장 가까운 때(b.jumpAt, 비행 시작부터 잰 초)에 뛰어내리고,
     아니면 판이 시작될 때 하늘에서 바로 활강한다 */
  BA.falling = function (b, dt) {
    const f = b.fall, F = G.flight;
    if (!f.on) {
      b.hide = true; b.g.visible = false;
      if (F && (F.on || G.matchT < 2.5) && F.total > 0 && F.ax !== undefined) {
        if (b.jumpAt === undefined) {
          const ux = F.bx - F.ax, uz = F.bz - F.az, u = G.clamp(((f.x - F.ax) * ux + (f.z - F.az) * uz) / (ux * ux + uz * uz || 1), 0.04, 0.97);
          b.jumpAt = Math.max(0.5, u * F.total - 2 - Math.random() * 3);
        }
        if (F.on && F.t < b.jumpAt) return;
        if (!F.on) return;
        f.x0 = F.x; f.y0 = F.y; f.z0 = F.z;
      } else { const r = 45 + Math.random() * 65; f.x0 = f.x + Math.sin(f.w) * r; f.z0 = f.z + Math.cos(f.w) * r; f.y0 = (G.DROP || 150) + (Math.random() - 0.3) * 24; }
      const h = f.y0 - G.floorAt(f.x, f.z), hd = Math.hypot(f.x - f.x0, f.z - f.z0);
      f.T = Math.max(h / (8 + Math.random() * 3.5), hd / 20); f.t = 0; f.on = true;
      b.yaw = Math.atan2(f.x - f.x0, f.z - f.z0); b.hide = false;
    }
    f.t += dt;
    const k = Math.min(1, f.t / f.T), e = 1 - (1 - k) * (1 - k * 0.4), gd = G.floorAt(f.x, f.z);
    b.x = f.x0 + (f.x - f.x0) * e; b.z = f.z0 + (f.z - f.z0) * e;
    b.y = Math.max(f.y0 + (gd - f.y0) * k, Math.max(G.floorAt(b.x, b.z), -0.9));
    b.air = !onDeck(b.fly); b.speed = 0; b.aim = false; b.crouch = false; b.pitch = 0;
    if (k >= 1 || b.y <= gd + 0.05) land(b);
  };
  /* 난간까지 갑판을 달리는 중(flight2.js의 ph 1): 아직 공중이 아니다. 공중이라고 하면 갑판 위에서 엎드려 나는 자세가 된다 */
  function onDeck(f) { return !!f && f.ph === 1 && !!G.flight && f.y < G.flight.y + 0.06; }
  /* 사람과 한 분대인 봇은 그 사람 곁에서 함께 뛰어내린다. 분대장이 땅에 닿으면 봇도 그 곁에 내려선다 */
  BA.dropFollow = function (b, dt) {
    const L = G.sqLeader(b);
    if (!L || L.isBot) {                                    // 따라갈 사람이 아직 안 보인다: 잠깐 기다렸다가 땅에서 시작한다
      b.hide = true; b.g.visible = false;
      if (G.matchT > 8) land(b);
      return;
    }
    if (G.flight && G.flight.on && L.isPlayer && !L.air && !b.dropSeen) { b.hide = true; b.g.visible = false; return; }      // 아직 비행선에 타고 있다
    const ly = L.isPlayer ? Math.atan2(L.fx, L.fz) : L.yaw, sd = b.slot % 2 ? 1 : -1, la = !!L.air, k = b.hide ? 1 : 1 - Math.exp(-6 * dt), w = la ? 2.6 : 1.9;
    b.hide = false; b.g.visible = true;
    b.x += (tx(L) - Math.sin(ly) * 1.6 + Math.cos(ly) * sd * w - b.x) * k; b.z += (tz(L) - Math.cos(ly) * 1.6 - Math.sin(ly) * sd * w - b.z) * k; b.yaw = ly;
    const ground = Math.max(G.floorAt(b.x, b.z), -0.9);
    b.y = Math.max(ground, L.y + (la ? 0.5 * sd : 0));
    if (la) b.dropSeen = true;
    b.air = la && b.y > ground + 0.2 && !onDeck(L); b.speed = 0; b.aim = false; b.crouch = false; b.pitch = 0;
    if (b.dropSeen && (!la || b.y <= ground + 0.05)) { land(b); return; }
    b.g.position.set(b.x, b.y, b.z); b.g.rotation.y = b.yaw;
    G.poseAvatar(b.av, b, dt);
  };
  /* 사람 눈에 띄는 자리인가. 앞쪽(시야 안)이면 far m까지, 옆이나 뒤라도 near m 안이면 가리는 것이 있어야 한다. skip: 셈에서 빼는 사람 */
  function watched(x, y, z, far, near, skip) {
    const see = (o, ox, oy, oz, fx, fz) => {
      const dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz);
      if (d > far || (d > near && dx * fx + dz * fz < d * 0.25)) return false;
      return G.los(ox, oy, oz, x, y + 1.2, z);
    }, P = G.player;
    if (P !== skip && P.alive && G.state === 'play' && see(P, P.hx, P.hy, P.hz, P.fx, P.fz)) return true;
    if (G.spec && see(G.spec, G.spec.x, (G.spec.y || 0) + 1.6, G.spec.z, Math.sin(G.spec.yaw || 0), Math.cos(G.spec.yaw || 0))) return true;      // 관전하는 동안에는 지켜보는 이의 눈
    if (!G.solo) for (const o of G.others) if (o !== skip && o.alive && o.seen && see(o, o.x, o.hy, o.z, Math.sin(o.yaw), Math.cos(o.yaw))) return true;
    return false;
  }
  BA.watched = watched;
  /* 분대장이 너무 멀어졌다: 4초 넘게 130 m 밖이고 사람 눈에 띄지 않으면 분대장 뒤쪽 빈 땅으로 따라붙는다. 앞장이 봇인 분대는 둘레에 사람이 없을 때만(아니면 뛰거나 차로 따라간다) */
  BA.regroup = function (b, L, far, dt) {
    if (far < 130 || L.air) { b.farT = 0; return; }
    if ((b.farT = (b.farT || 0) + dt) < 4) return;
    if ((L.isBot && b.ai.tier < 2) || watched(b.x, b.y, b.z, 170, 40)) { b.farT = 3; return; }
    const ly = L.isPlayer ? Math.atan2(L.fx, L.fz) : L.yaw;
    for (let k = 0; k < 10; k++) {
      const a = ly + Math.PI + G.rnd(-0.9, 0.9), r = 18 + Math.random() * 12, q = { x: tx(L) + Math.sin(a) * r, z: tz(L) + Math.cos(a) * r }, h = G.floorAt(q.x, q.z);
      if (h < 0.5 || G.pushOut(q, h, 0.6) || watched(q.x, h, q.z, 170, 60, L)) continue;
      b.x = q.x; b.z = q.z; b.y = h; b.hi = null; b.farT = 0; b.ai.sx = q.x; b.ai.sz = q.z; b.ai.path = null;
      return;
    }
  };
})();
