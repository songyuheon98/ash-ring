/* 잿빛 고리 · acou — 소리가 지나는 공간. 방·복도·홀의 울림, 벽 너머와 다른 층의 먹먹함, 문과 창으로 돌아 들어오는 소리, 언덕의 메아리, 물속.
   A.sense(dt)  듣는 자리를 광선 하나씩 돌아가며 재어 A.roof(지붕 0·1) A.room(갇힌 정도 0~1) A.town(건물 사이) A.env('open' 들판·골짜기, 'wood' 숲, 'town' 건물 사이) A.hall('room' 'bunk' 'hall')을 정한다
   A.occlude(L) 듣는 자리와 소리 자리 사이가 막혔는가. L.hid 0 트임, 1 돌아서 들린다(문·창·모서리·지붕 위), 2 벽 너머, 3 다른 층 · L.og 크기 배율 · L.olp 높은 소리의 끝 · L.ox·oy·oz 들리는 자리의 차이
   A.echo(총, 크기) 언덕에 부딪혀 돌아오는 소리. 광선은 한 프레임에 정한 수만 쓰고, 답은 잠깐 기억해 다시 쓴다. 닫힌 문은 상자라서 저절로 벽으로 센다 */
(function () {
  'use strict';
  const G = window.G, A = G.audio, L = A.L, E = A.E, Q = G.isQuest;
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  const st = (A.stat = { rays: 0, top: 0, ask: 0, hit: 0, fresh: 0 });      // 재기용: 이번 프레임의 광선, 가장 많았던 때, 물은 수, 기억에서 답한 수, 새로 잰 수
  const BUDGET = Q ? 9 : 24;
  let left = BUDGET;
  A.rays = function () { const n = BUDGET - left; st.rays = n; if (n > st.top) st.top = n; left = BUDGET; };
  /* 상자까지의 거리. 안 맞으면 max, 쓸 광선이 없으면 -1 */
  function ray(ox, oy, oz, dx, dy, dz, max) {
    if (left <= 0) return -1;
    left--;
    return G.rayBoxes(ox, oy, oz, dx || 1e-5, dy || 1e-5, dz || 1e-5, max);
  }

  /* ==== 울림 ==== 방마다 합성곱 하나. PC는 넘어가는 동안 둘을 겹치고, 헤드셋은 하나를 줄인 뒤에 다음 것을 튼다 */
  const LV = (A.LV = { room: 3.6, bunk: 2.2, hall: 1.9 });      // 갈래마다 되울림이 직접 들리는 소리보다 6~9 dB 작게 이어지도록 잰 값
  A.space = function (M) {
    M.hp = M.bq('highpass', 140, 0.6); M.send.connect(M.hp);   // 낮은 소리는 울림에서 빼서 웅웅거리지 않게 한다
    M.rv = {}; M.rvOn = '';
  };
  function reverb(k, lvl, t) {
    const M = A.M; if (!M || !M.rv) return;
    let busy = false;
    for (const q in M.rv) { const r = M.rv[q]; if (q !== k && r.lvl > 0) { r.lvl = 0; r.g.gain.setTargetAtTime(0, t, Q ? 0.05 : 0.14); r.off = t + (Q ? 0.35 : 1.2); } if (r.off && t > r.off) { r.off = 0; if (r.on) { r.on = false; M.hp.disconnect(r.g); r.c.disconnect(); } } if (q !== k && r.on) busy = true; }
    if (!k || (Q && busy)) return;
    let r = M.rv[k];
    if (!r) {
      const b = G.foley && G.foley.at('IR.' + k, M.ctx.sampleRate); if (!b) return;
      r = M.rv[k] = { g: M.g(0), c: M.ctx.createConvolver(), lvl: 0, off: 0, on: false };
      r.c.buffer = b; r.g.connect(r.c);
    }
    if (!r.on && lvl > 0) { r.on = true; M.hp.connect(r.g); r.c.connect(M.wet); }
    r.off = lvl > 0 ? 0 : r.off || t + 1.2;
    if (Math.abs(lvl - r.lvl) > 0.02 || (lvl === 0 && r.lvl)) { r.lvl = lvl; r.g.gain.setTargetAtTime(lvl, t, 0.12); }
  }

  /* ==== 듣는 자리 ==== 광선: 위로 하나, 둘레로 NF개. 한 번에 하나씩 돌아가며 잰다 */
  const NF = Q ? 12 : 20, fd = new Float32Array(NF).fill(50), fs = new Uint8Array(NF), cs = [], sn = [];
  for (let i = 0; i < NF; i++) { const a = i / NF * 6.2832 + 0.11; cs.push(Math.cos(a)); sn.push(Math.sin(a)); }
  const ch = new Float32Array(NF);                             // 마주 보는 벽 사이의 거리(작은 것부터)
  let big = 1, up = 16, fi = -1, acc = 0, kind = '', want = '', same = 0, px = 1e9, pz = 0, py = 0;
  A.hall = ''; A.fan = fd;
  const HARD = { stone: 1, metal: 1, glass: 1 };
  /* 메아리가 돌아올 언덕 둘. 25 m쯤 옮길 때마다 여덟 방향의 비탈을 하나씩 다시 본다 */
  const hills = (A.hills = [{ x: 0, y: 0, z: 0, d: 0, g: 0 }, { x: 0, y: 0, z: 0, d: 0, g: 0 }]), SC = [70, 130, 210, 320];
  let hi = 99, hx = 1e9, hz = 1e9;
  const hb = [{ x: 0, y: 0, z: 0, d: 0, g: 0 }, { x: 0, y: 0, z: 0, d: 0, g: 0 }];
  const copy = (a, b) => { a.x = b.x; a.y = b.y; a.z = b.z; a.d = b.d; a.g = b.g; };
  function slopes() {
    if (hi > 7) {
      if (hi === 8) { copy(hills[0], hb[0]); copy(hills[1], hb[1]); hi = 99; }
      if (Math.abs(E.x - hx) + Math.abs(E.z - hz) < 25) return;
      hx = E.x; hz = E.z; hi = 0; hb[0].g = hb[1].g = 0;
    }
    const a = hi++ * 0.7854 + 0.3, c = Math.cos(a), s = Math.sin(a);
    for (let k = 0; k < 4; k++) {
      const x = hx + c * SC[k], z = hz + s * SC[k], y = G.heightAt(x, z), g = cl(((y - E.y) / SC[k] - 0.04) * 3.2, 0, 0.8);
      if (g < 0.12) continue;
      const w = g > hb[0].g ? 0 : g > hb[1].g ? 1 : -1; if (w < 0) break;
      if (w === 0) copy(hb[1], hb[0]);
      const o = hb[w]; o.x = x; o.y = y; o.z = z; o.d = Math.hypot(SC[k], y - E.y); o.g = g; break;      // 한 방향에서는 가장 가까운 비탈 하나
    }
  }
  function judge() {
    let c = 0, m = 0, hard = 0, wide = 0, slim = 99; const H = NF / 2;
    for (let i = 0; i < NF; i++) { if (fd[i] < 13) { c++; hard += fs[i]; } if (fd[i] < 49) m++; }
    for (let i = 0; i < H; i++) { const w = Math.min(16, fd[i]) + Math.min(16, fd[i + H]); if (w > wide) wide = w; if (w < slim) slim = w; let j = i; while (j > 0 && ch[j - 1] > w) { ch[j] = ch[j - 1]; j--; } ch[j] = w; }
    const shut = c / NF, high = up + 1.6, vol = slim * ch[H >> 1] * high, deep = G.heightAt && E.y < G.heightAt(E.x, E.z) - 0.6;
    A.roof = up < 15.5 ? 1 : 0;
    A.room = A.roof ? cl(shut * 1.25 - 0.1, 0.12, 1) : 0;
    A.town = A.roof ? 0 : cl((m / NF * 8 - 1) / 6, 0, 1);
    const k = !A.roof || A.room < 0.2 ? '' : deep || (slim < 3.6 && wide > slim * 3.2 && hard > c * 0.6) ? 'bunk' : vol > 330 || (high > 3.9 && vol > 160) ? 'hall' : 'room';
    if (k === want) same++; else { want = k; same = 0; }
    if (same > 0 || !kind || !k) kind = k;
    A.hall = kind; big = cl(0.55 + vol / 420, 0.55, 1) * (0.68 + 0.36 * hard / Math.max(1, c));      // 나무로 지은 방은 덜 울린다
    A.env = A.town > 0.45 ? 'town' : G.biome && G.biome(E.x, E.z) === 'pine' && !(G.heightAt && E.y - G.heightAt(E.x, E.z) > 25) ? 'wood' : 'open'; A.wood = A.env === 'wood' ? 1 : 0;
  }
  A.sense = function (dt) {
    if (!G.rayBoxes || !G.player || G.state === 'title') { if (A.roof || A.room) { A.roof = A.room = A.town = 0; A.hall = kind = ''; } if (A.live()) { reverb('', 0, A.M.ctx.currentTime); A.earTo(19500); } return; }
    const keep = G.hitBox, jump = Math.abs(E.x - px) + Math.abs(E.y - py) + Math.abs(E.z - pz) > 4;
    acc += dt;
    if (acc > 0.022 || jump) {
      const n = jump ? Math.min(7, left - 2) : 1; acc = 0;      // 껑충 옮겼으면(뛰어내림, 구경하는 사람 바꾸기) 빨리 다시 잰다
      for (let j = 0; j < n; j++) {
        if (fi < 0) { const u = ray(E.x, E.y, E.z, 0.0013, 1, 0.0017, 16); if (u >= 0) up = u; }
        else { const d = ray(E.x, E.y, E.z, cs[fi], 0.02, sn[fi], 50); if (d >= 0) { fd[fi] = d; fs[fi] = d < 49.9 && G.hitBox && HARD[G.hitBox.sf] ? 1 : 0; } }
        if (++fi >= NF) { fi = -1; judge(); px = E.x; py = E.y; pz = E.z; }
      }
    }
    G.hitBox = keep;
    if (G.heightAt && G.state === 'play') slopes();
    A.under = G.state === 'play' && E.y < -0.06 && G.heightAt && G.heightAt(E.x, E.z) < E.y ? 1 : 0;
    if (!A.live()) return;
    const t = A.M.ctx.currentTime;
    reverb(A.under ? '' : kind, kind ? A.room * big * LV[kind] : 0, t);
    A.earTo(A.under ? 480 : 19500, 0.08); A.bed('under', A.under ? 0.3 : 0, 0.15);
  };

  /* ==== 막힌 소리 ==== 재질마다 줄어드는 정도(dB)와 남는 높은 소리(Hz) */
  const DB = { wood: 9, glass: 5, cloth: 3, metal: 12, stone: 15, dirt: 18, grass: 18, sand: 18 }, HZ = { wood: 1700, glass: 4200, cloth: 6000, metal: 1150, stone: 780, dirt: 520, grass: 520, sand: 520 };
  const CN = 64, mem = []; for (let i = 0; i < CN; i++) mem.push({ t: -9, life: 0, x: 1e9, y: 0, z: 0, ex: 0, ey: 0, ez: 0, hid: 0, og: 1, olp: 20000, ox: 0, oy: 0, oz: 0 });
  const R = { hid: 0, og: 1, olp: 20000, ox: 0, oy: 0, oz: 0, part: false };
  let ci = 0;
  /* 꺾여서 들어오는 길: 귀 → (qx, qy, qz) → 소리. 더 나은 길이면 R에 적는다 */
  function detour(qx, qy, qz, sx, sy, sz, l) {
    const ax = qx - E.x, ay = qy - E.y, az = qz - E.z, bx = sx - qx, by = sy - qy, bz = sz - qz, a = Math.hypot(ax, ay, az) || 1e-3, b = Math.hypot(bx, by, bz) || 1e-3;
    const p = a + b, bend = Math.acos(cl((ax * bx + ay * by + az * bz) / (a * b), -1, 1)) / 3.1416, og = Math.pow(l / p, 1.15) * (0.9 - 0.62 * bend);
    if (og <= R.og) return false;
    R.og = og; R.olp = 900 + 8200 * Math.pow(1 - bend, 2.6); R.hid = 1;
    R.ox = E.x + ax / a * p - sx; R.oy = E.y + ay / a * p - sy; R.oz = E.z + az / a * p - sz;      // 들리는 자리: 열린 곳 쪽, 돌아온 길이만큼 먼 곳
    return true;
  }
  /* 두 점 사이가 트였는가: 1 트임, 0 막힘, -1 모름 */
  function clear(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz); if (d < 0.2) return 1; const t = ray(ax, ay, az, dx / d, dy / d, dz / d, d - 0.1); return t < 0 ? -1 : t >= d - 0.11 ? 1 : 0; }
  function solve(sx, sy, sz, l) {
    R.hid = 0; R.og = 1; R.olp = 20000; R.ox = R.oy = R.oz = 0; R.part = false;
    const ux = (sx - E.x) / l, uy = (sy - E.y) / l, uz = (sz - E.z) / l;
    /* 언덕 너머: 소리는 등성이를 넘어온다 */
    if (l > 25 && G.heightAt) {
      const n = Math.min(10, (l / 14) | 0); let e = 0, ek = 0;
      for (let i = 1; i <= n; i++) { const k = i / (n + 1), h = G.heightAt(E.x + (sx - E.x) * k, E.z + (sz - E.z) * k) - (E.y + (sy - E.y) * k); if (h > e) { e = h; ek = k; } }
      if (e > 0.4) { R.hid = 1; R.og = 1 / (1 + 0.09 * e); R.olp = 700 + 5200 / (1 + 0.22 * e); R.oy = e / Math.max(0.15, ek); }
    }
    const hg = R.og, t1 = ray(E.x, E.y, E.z, ux, uy, uz, l - 0.35);
    if (t1 < 0) { R.part = true; return; }
    if (t1 >= l - 0.36) return;
    const B = G.hitBox, w = Math.max(B.x1 - B.x0, B.z1 - B.z0), tall = B.y1 - B.y0, top = B.y1 - (E.y + uy * t1), m1 = B.sf || 'metal';
    const leaf = B.door !== undefined || (tall > 1.7 && w > 0.75 && Math.min(B.x1 - B.x0, B.z1 - B.z0) < 0.25);      // 닫힌 문짝이나 얇은 판
    if (w < 1.3 && hg === 1 && !leaf) { R.og = 0.92; R.olp = 14000; return; }      // 나무줄기·기둥은 거의 가리지 않는다
    const slab = tall < 0.8 && Math.min(B.x1 - B.x0, B.z1 - B.z0) > 1.5 && Math.abs(sy - E.y) > 0.9 && ((B.y0 > E.y - 0.1 && B.y1 < sy + 0.3) || (B.y1 < E.y && B.y0 > sy - 0.1));      // 두 사람 사이에 누운 판: 마루와 천장
    if (!slab && top < 1.4 && t1 > 0.3) { const qx = E.x + ux * t1, qy = B.y1 + 0.25, qz = E.z + uz * t1, m = 1 + 0.4 / t1; if (clear(qx, qy, qz, sx, sy, sz) === 1 && clear(E.x, E.y, E.z, E.x + (qx - E.x) * m, E.y + (qy - E.y) * m, E.z + (qz - E.z) * m) === 1) { R.hid = 1; R.og = hg * 0.86; R.olp = Math.min(R.olp, 6500); R.oy = Math.max(R.oy, Math.max(0, top) * l / t1 * 0.7); return; } }      // 낮은 담·궤짝·차 위로 넘어온다. 내 쪽도 트여 있어야 한다(닫힌 문 위에는 벽이 있다)
    /* 벽을 뚫고 오는 몫 */
    const t2 = ray(sx, sy, sz, -ux, -uy, -uz, l - t1 - 0.02), m2 = t2 >= 0 && t2 < l - t1 - 0.03 && G.hitBox ? G.hitBox.sf || 'metal' : m1, span = t2 < 0 ? 0 : l - t1 - t2, more = span < 0.75 ? 0 : span < 9 ? 1 : 2;
    let db = DB[m1] === undefined ? 10 : DB[m1], lp = HZ[m1] || 1300;
    if (more) { db += (DB[m2] === undefined ? 10 : DB[m2]) * 0.75 * more; lp = Math.min(lp, HZ[m2] || 1300) / (1 + 0.3 * more); }
    if (slab) { db = Math.min(db, m1 === 'wood' ? 6 : 10); lp = m1 === 'wood' ? 900 : 560; }
    R.og = hg * Math.pow(10, -db / 20); R.olp = lp; R.hid = slab ? 3 : 2; R.ox = R.oy = R.oz = 0;
    if (t2 < 0) { R.part = true; return; }
    if (slab) return;
    /* 돌아 들어오는 길. 1) 내 둘레에서 멀리 트인 방향(문·창·복도) 2) 소리 자리의 양옆 3) 지붕 위 */
    let tries = Q ? 2 : 3, ok = false; const near = l < 70;
    if (near) for (let j = 0; j < tries && !ok; j++) {
      let bi = -1, bs = -0.3;
      for (let i = 0; i < NF; i++) { if (fd[i] < 2.6 || used[i] === stamp) continue; const c = cs[i] * ux + sn[i] * uz, s = c + Math.min(fd[i], 12) * 0.02; if (s > bs) { bs = s; bi = i; } }
      if (bi < 0) break;
      used[bi] = stamp;
      const d = Math.min(fd[bi] - 0.35, Math.max(2.2, l * 0.6)), qx = E.x + cs[bi] * d, qz = E.z + sn[bi] * d, c = clear(qx, E.y, qz, sx, sy, sz);
      if (c < 0) { R.part = true; break; }
      if (c) ok = detour(qx, E.y, qz, sx, sy, sz, l);
    }
    stamp++;
    if (near && !ok) for (let j = 0; j < 2; j++) {
      const s = j ? -2.4 : 2.4, qx = sx - uz * s, qz = sz + ux * s, qy = Math.max(sy, Math.min(sy + 1.3, E.y)), c = clear(qx, qy, qz, E.x, E.y, E.z);
      if (c < 0) { R.part = true; break; }
      if (c && clear(sx, sy + 0.1, sz, qx, qy, qz) === 1) { detour(qx, qy, qz, sx, sy, sz, l); break; }
    }
    if (!A.roof && R.hid !== 1) {
      const qx = (E.x + sx) / 2, qz = (E.z + sz) / 2, qy = Math.max(E.y, sy, B.y1 + 0.6);
      if (qy - E.y < 14) { const c = clear(qx, qy, qz, sx, sy, sz); if (c < 0) R.part = true; else if (c && clear(E.x, E.y, E.z, qx, qy, qz) === 1) detour(qx, qy, qz, sx, sy, sz, l); }
    }
  }
  const used = new Int32Array(NF); let stamp = 1;
  A.occlude = function (o) {
    if (o.real < 1.3 || !G.rayBoxes) return;
    const now = G.now, x = o.x, y = o.y, z = o.z; let e = null, old = null;
    st.ask++;
    for (let i = 0; i < CN; i++) {
      const m = mem[i]; if (Math.abs(m.x - x) > 1.2 || Math.abs(m.z - z) > 1.2 || Math.abs(m.y - y) > 0.9) continue;
      if (now - m.t > 2 || now < m.t) continue;
      old = m;
      if (now - m.t < m.life && Math.abs(m.ex - E.x) + Math.abs(m.ez - E.z) < 0.9 && Math.abs(m.ey - E.y) < 0.7) { e = m; break; }
    }
    if (e) st.hit++;
    else if (left > 0 || !old) {
      const keep = G.hitBox, l = o.real;
      if (left > 0) { solve(x, y, z, l); st.fresh++; } else { R.hid = 0; R.og = 1; R.olp = 20000; R.ox = R.oy = R.oz = 0; R.part = true; }
      G.hitBox = keep;
      e = old || mem[ci]; if (!old) ci = (ci + 1) % CN;
      e.t = now; e.life = R.part ? 0.08 : l > 70 ? 1.1 : 0.45; e.x = x; e.y = y; e.z = z; e.ex = E.x; e.ey = E.y; e.ez = E.z; e.hid = R.hid; e.og = R.og; e.olp = R.olp; e.ox = R.ox; e.oy = R.oy; e.oz = R.oz;
    } else e = old;
    o.hid = e.hid; o.og = e.og; o.olp = e.olp; o.ox = e.ox; o.oy = e.oy; o.oz = e.oz;
    if (e.hid === 1) { const r = o.real; A.face(x + e.ox, y + e.oy, z + e.oz); o.real = r; }
  };
  A.forget = () => { for (const m of mem) m.t = -9; px = 1e9; hx = 1e9; };
  if (G.on) { G.on('match', A.forget); G.on('door', () => { for (const m of mem) if (Math.abs(m.ex - E.x) + Math.abs(m.x - E.x) < 60) m.life = 0; }); }

  /* 내 총성·가까운 폭발이 언덕에 부딪혀 돌아온다. 연달아 쏠 때는 0.4초에 한 번만 */
  let echoT = -9;
  A.echo = function (k, vol) {
    const now = G.now; if (Math.abs(now - echoT) < 0.4 || A.env === 'town') return; echoT = now;
    const F = G.foley, O = A.O;
    for (let i = 0; i < 2; i++) {
      const h = hills[i]; if (!(h.g > 0.12)) continue;
      A.set(vol * 0.3 * h.g / (1 + h.d / 420), 'tail', 3, 'ech', 3); O.pos = true; O.when = Math.min(2.6, 2 * h.d / A.C); O.lp = Math.min(2600, A.air(2 * h.d)); O.rate = A.jit(0.05) * 0.94; O.fade = 0.2;
      L.known = true; L.who = null; L.x = h.x; L.y = h.y; L.z = h.z; L.hid = 0; L.og = 1; L.olp = 20000; L.ox = L.oy = L.oz = 0; A.face(h.x, h.y, h.z);
      A.go(k ? 'f.' + (F.gunOf ? F.gunOf(k) : k) : 'boomF');
    }
  };
})();
