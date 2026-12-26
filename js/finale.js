/* 잿빛 고리 · finale — 이긴 순간의 장면(11초). 마지막 상대가 쓰러지는 모습 → 살아남은 사람들이 등불 곁으로 모이고 폭풍이 걷힌다 → 불티의 고리가 퍼지고 신호탄이 오르며 제목과 이름이 뜬다 → 결과.
   싸운 자리가 물 위·차 안·좁은 방이면 가까운 트인 땅을 찾아 그리로 옮긴다. 아무 키나 누르면 건너뛴다. VR에서는 카메라를 건드리지 않고, 내 둘레에서 같은 일이 벌어진다.
   G.finale { on 장면 중, t 흐른 시간, skip(), owns() 우승자들의 몸을 여기서 움직이는 중 } (main.js 바로 앞에서 읽는다) */
(function () {
  'use strict';
  const G = window.G, P = G.player, sin = Math.sin, cos = Math.cos, $ = (id) => document.getElementById(id);
  const F = (G.finale = { on: false, after: false, t: 0, len: 11.2, off: false }), S = (v, a, b) => { v = G.clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const R0 = 4.6, SLOTS = { 1: [[0, 0, 0]], 2: [[-0.55, 0, 0.12], [0.6, -0.08, -0.16]], 3: [[0, -0.1, 0], [-1.2, 0.12, 0.26], [1.2, 0.08, -0.28]], 4: [[-0.55, -0.08, 0.08], [0.58, -0.14, -0.1], [-1.66, 0.22, 0.34], [1.7, 0.18, -0.36]] };      // [옆, 앞, 몸을 안쪽으로 돌린 각]
  let C = null, A = [], a0 = 0, victim = null, V = null, cr = R0, lit = null, vrPanel = null, wasOver = false;

  /* ── 자리 고르기 ── */
  const ray = (x, y, z, a, r, up) => { const l = Math.hypot(r, up || 0); return G.rayWorld(x, y, z, (sin(a) * r) / l || 1e-6, (up || 0) / l || 1e-6, (cos(a) * r) / l || 1e-6, l + 0.35) * (r / l) - 0.35; };
  let trees = null;
  function leafy(x, z) {                                       // 카메라 앞을 가리는 우듬지와 덤불
    if (!trees) { trees = []; for (const L of [G.treeList, G.bushes]) for (const q of L || []) if (Math.abs(q.x - P.hx) < 70 && Math.abs(q.z - P.hz) < 70) trees.push(q); }
    for (const q of trees) if ((q.x - x) * (q.x - x) + (q.z - z) * (q.z - z) < 3.2) return true;
    return false;
  }
  /* 그 자리에서 가장 트인 쪽과 그 거리. 앞쪽 1라디안 안이 고르게 트여야 한다 */
  function open(x, y, z, pref, only) {                         // only: 바라는 쪽(pref) 둘레에서만 고른다
    const D = [], n = 16, sn = G.sunDir, sa = Math.atan2(sn.x, sn.z); let ba = 0, bv = -9, br = 0;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; let r = Math.min(R0 + 0.6, ray(x, y + 1.3, z, a, R0 + 0.6, 0.5)); const lo = ray(x, y + 0.38, z, a, 3.8, 0.9); if (lo < 3.7) r = Math.min(r, Math.max(1.2, lo * 0.9));      // 무릎 높이의 수레·상자가 앞을 가려도 막힌 것으로 친다
      if (r > 1.5 && (leafy(x + sin(a) * r, z + cos(a) * r) || leafy(x + sin(a) * r * 0.55, z + cos(a) * r * 0.55))) r *= 0.4; D.push(r); }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832, r = Math.min(D[i], D[(i + 1) % n], D[(i + n - 1) % n], D[(i + 2) % n] + 0.8, D[(i + n - 2) % n] + 0.8), v = r + 0.35 * cos(a - sa) + (pref === undefined ? 0 : 0.25 * cos(a - pref));      // 얼굴에 해가 드는 쪽을 조금 더 좋아한다
      if (v > bv && (!only || Math.abs(G.angDiff(pref, a)) < 0.45)) { bv = v; ba = a; br = r; }
    }
    return { a: ba, r: br };
  }
  function ground(x, z, y0) {                                  // 설 만한 땅인가: 물 위가 아니고, 고르고, 하늘이 트였다. 못 서면 null
    const y = G.standAt(x, z, y0), h = G.heightAt(x, z);
    if (y < 0.25 || h < -0.4 || y - h > 0.7) return null;
    for (let i = 0; i < 6; i++) { const a = i * 1.047, q = G.standAt(x + sin(a) * 2, z + cos(a) * 2, y + 0.3); if (Math.abs(q - y) > 0.55) return null; }
    return G.rayBoxes(x, y + 0.6, z, 0.0007, 1, 0.0007, 12) < 12 ? null : y;
  }
  /* 카메라가 지나갈 세 자리에서 사람들이 설 곳까지 가리는 것이 없는가(0~1), 그리고 등 뒤가 얼마나 멀리 트였는가(0~1) */
  const cars = (x, z, r) => { let k = 0; for (const v of G.vehicles || []) if ((v.x - x) * (v.x - x) + (v.z - z) * (v.z - z) < r * r && !v.dead) k++; return k; };
  function clear4(x, y, z, a, r) {
    const n = Math.max(1, A.length), w = SLOTS[Math.min(4, n)], rx = cos(a), rz = -sin(a), dx = sin(a), dz = cos(a), l = Math.min(r, 4.5); let ok = 0, all = 0, far = 0;
    for (const o of [-0.4, 0, 0.32]) {
      const cx = x + sin(a + o) * l, cz = z + cos(a + o) * l, cy = Math.max(y + 1.4, G.heightAt(cx, cz) + 0.4);
      for (const s of w) for (const h of [0.45, 1.35]) { const px = x + rx * s[0] + dx * s[1] - cx, pz = z + rz * s[0] + dz * s[1] - cz, py = y + h - cy, d = Math.hypot(px, py, pz); all++; if (G.rayWorld(cx, cy, cz, px / d, py / d, pz / d, d) > d - 0.3) ok++; }
    }
    for (const o of [-0.55, -0.2, 0.2, 0.55]) far += Math.min(16, G.rayWorld(x, y + 1.5, z, -sin(a + o), 0.02, -cos(a + o), 16)) / 64;
    const jam = (cars(x, z, 3.4) || cars(x + sin(a) * 3.2, z + cos(a) * 3.2, 3.2) ? 0.45 : 0);      // 차가 앞이나 곁을 막는 자리는 피한다
    /* 양옆의 벽이 화면을 막는가, 해가 드는가, 나무 그늘 속인가 */
    let side = 9, wood = 0; for (const o of [-1.57, 1.57]) side = Math.min(side, G.rayWorld(x, y + 1.3, z, sin(a + o), 0.01, cos(a + o), 5)); for (const q of trees || []) if (q.r !== undefined || q.h !== undefined || q.s !== undefined) { const d = (q.x - x) * (q.x - x) + (q.z - z) * (q.z - z); if (d < 30) wood++; }
    const sn = G.sunDir, sl = Math.hypot(sn.x, sn.y, sn.z) || 1, sun = sn.y > 0.05 && G.rayWorld(x, y + 1.5, z, sn.x / sl || 1e-6, sn.y / sl, sn.z / sl || 1e-6, 40) < 39 ? 0 : 1;
    return [ok / all - jam, far, side, sun, Math.min(3, wood)];
  }
  function stage(x, y, z, pref) {
    trees = null; let seen = 0, top = null, tv = -9;
    /* 트인 땅을 찾으면 그림이 되는지 본다: 사람을 가리는 수레나 나무줄기가 없고 뒤가 멀리 트일수록, 싸운 자리에서 가까울수록 좋다 */
    const rate = (q, d) => { seen++; const c = clear4(q.x, q.y, q.z, q.a, q.r), v = c[0] * 2 + c[1] * 0.8 + Math.min(4, c[2]) * 0.2 + c[3] * 0.35 - c[4] * 0.12 - d * 0.014; q.seen = +c[0].toFixed(2); q.far = +c[1].toFixed(2); if (v > tv) { tv = v; top = q; } return c[0] > 0.97 && c[1] > 0.6 && c[2] > 3.2 && c[3] && c[4] < 2; };
    const own = ground(x, z, y + 0.3), o = own === null || P.vehicle ? null : open(x, own, z, pref);
    if (o && o.r >= R0 - 0.2 && rate({ x: x, y: own, z: z, a: o.a, r: o.r }, 0)) return top;
    if (o) for (const b of [0.8, -0.8, 1.6, -1.6, 2.6]) { const e = open(x, own, z, o.a + b, b); if (e.r >= R0 - 0.2 && rate({ x: x, y: own, z: z, a: e.a, r: e.r }, 0)) return top; }
    let best = null, bv = -1;
    for (const d of [3, 5, 8, 12, 17, 24, 34, 48, 66]) for (let i = 0; i < 12; i++) {
      const a = i * 0.5236 + d, qx = x + sin(a) * d, qz = z + cos(a) * d, gy = ground(qx, qz, Math.max(G.heightAt(qx, qz), 0) + 0.4);
      if (gy === null || leafy(qx, qz)) continue;
      const q = open(qx, gy, qz); if (q.r - d * 0.02 > bv) { bv = q.r - d * 0.02; best = { x: qx, y: gy, z: qz, a: q.a, r: q.r, moved: true }; }
      if (q.r >= R0 - 0.2 && rate({ x: qx, y: gy, z: qz, a: q.a, r: q.r, moved: true }, d)) return top; if (seen > 14) return top;
    }
    if (top) return top;
    if (best && best.r > 2.4) return best;
    const q = open(x, y, z, pref); return { x: x, y: Math.max(y, -0.4), z: z, a: q.a, r: Math.max(1.1, q.r), tight: true };      // 둘레 66 m 안에 트인 땅이 없다: 그 자리에서 가장 트인 쪽으로 바짝 비춘다
  }

  /* ── 우승자들 ── */
  const E1 = ['hi', 'thanks', 'clap', 'bow'], E2 = ['jump', 'clap', 'laugh', 'hi', 'stretch', 'thanks'];
  function cast() {
    const Rz = G.result, L = [], CO = G.COL; if (P.alive && (!G.inVR || !G.sq.on)) L.push(P);      // VR에서 혼자 이기면 내 모습이 등불 곁에 서서 나를 본다
    if (G.sq.on) for (const m of G.sqMates()) if (m.alive && m.av && !m.room && !m.left) L.push(m);
    const slots = SLOTS[Math.max(1, Math.min(4, L.length))], used = {}, nar = !G.inVR && G.camera.aspect < 1 ? 0.74 : 1;      // 세운 휴대폰: 좁은 화면에 모두 들어오게 바짝 모여 선다
    A = L.slice(0, 4).map((w, i) => {
      const me = w === P, s = G.inVR ? [(i - (L.length - 1) / 2) * 1.25, 0, 0] : slots[i], c = me ? null : CO && CO.of && CO.of(w); let end = me ? CO && CO.win && CO.win() : c && c.wn;
      if (!end || used[end]) end = E2.find((e) => !used[e]); used[end] = 1;
      return { w: w, me: me, av: me ? G.meAv : w.av, root: me ? G.meAv.root : w.g, sx: s[0] * nar, sz: s[1], turn: s[2], end: end, greet: E1[i % 4], st: { speed: 0, crouch: false, air: false, aim: false, pitch: 0, smile: true, headYaw: 0, weapon: me ? P.weapons[P.cur] : w.weapon }, said: 0, go: 1.9 + i * 0.28, x: 0, y: 0, z: 0, fx: 0, fz: 0, yaw: 0, len: 0, wide: 0 };
    });
    F.names = (G.sq.on ? [P].concat(G.sqMates().filter((m) => !m.room)) : [P]).slice(0, 4).map((w) => [w === P ? G.profile.name || '나' : w.name, w.alive]);
    F.solo = !G.sq.on; F.R = Rz;
  }
  /* 몸이 들어갈 빈자리인가: 발밑이 고르고, 둘레 0.34 m에 수레·상자처럼 무릎~가슴 높이의 것이 없다 */
  function room(x, z, y0, tol) {
    for (let i = 0; i < 5; i++) { const px = x + (i ? cos(i * 1.5708) * 0.34 : 0), pz = z + (i ? sin(i * 1.5708) * 0.34 : 0), y = G.standAt(px, pz, y0 + 1.2); if (y < 0 || Math.abs(y - y0) > (tol || 0.5)) return false; }
    return true;
  }
  /* 저마다 설 자리와 걸어올 길. 옆 뒤에서 걸어 들어온다. 길이 막혔거나 바닥이 끊기면 곁에서 두어 걸음만 온다 */
  function block() {
    const rx = cos(a0), rz = -sin(a0), dx = sin(a0), dz = cos(a0);
    for (const q of A) {
      let k = 1; const at = (s) => { q.tx = C.x + (rx * q.sx + dx * q.sz) * s; q.tz = C.z + (rz * q.sx + dz * q.sz) * s; };
      if (G.inVR) { const an = a0 + q.sx * 0.42; q.tx = C.x + sin(an) * 2.8; q.tz = C.z + cos(an) * 2.8; } else at(1);
      const good = () => { const l = Math.hypot(q.tx - C.x, q.tz - C.z); if (l < 0.1) return true; for (const o of A) { if (o === q) break; if (Math.hypot(o.tx - q.tx, o.tz - q.tz) < 0.62) return false; } return room(q.tx, q.tz, C.y) && ray(C.x, C.y + 0.9, C.z, Math.atan2(q.tx - C.x, q.tz - C.z), l) > l - 0.3; };
      if (!G.inVR) { let ok = false; const z0 = q.sz; for (const o of [0, -0.7, 0.6, -1.4]) { q.sz = z0 + o; for (k = 1; k > 0.45 && !ok; k -= 0.18) { at(k); ok = good(); } if (ok) break; } if (!ok) { q.sz = z0; at(0.7); } }
      else if (!q.me) for (const o of [0, 0.35, -0.35, 0.7, -0.7]) { const an = a0 + q.sx * 0.42 + o; let ok = false; for (const r of [2.8, 2.2, 3.5]) { q.tx = C.x + sin(an) * r; q.tz = C.z + cos(an) * r; if (good()) { ok = true; break; } } if (ok) break; }
      q.len = 0; q.fx = q.tx; q.fz = q.tz;
      if (!q.me && !C.tight) {
        const s = q.sx < 0 ? -1 : 1, w = Math.atan2(rx * s - dx * 0.55, rz * s - dz * 0.55);
        for (const d of [5.4, 3.8, 2.2, 1.1]) {
          let ok = ray(q.tx, C.y + 0.9, q.tz, w, d) > d - 0.5, py = C.y; for (let i = 1; ok && i <= 6; i++) { const wx = q.tx + (sin(w) * d * i) / 6, wz = q.tz + (cos(w) * d * i) / 6, y = G.standAt(wx, wz, py + 0.2); if (Math.abs(y - py) > 0.45 || y < 0 || !room(wx, wz, y)) ok = false; py = y; }
          if (ok) { q.fx = q.tx + sin(w) * d; q.fz = q.tz + cos(w) * d; q.len = d; break; }
        }
      }
      q.yaw = G.inVR ? Math.atan2(P.hx - q.tx, P.hz - q.tz) : a0 + q.turn; q.walk = Math.atan2(q.tx - q.fx, q.tz - q.fz);
      if (q.av && G.markAvatar) G.markAvatar(q.av, false); if (q.av) q.av.em = null;
      if (!q.me && !q.w.isRemote) { q.w.speed = 0; q.w.crouch = q.w.aim = false; if (q.w.ride && G.botLeave) G.botLeave(q.w); }
    }
  }
  function act(dt) {
    const t = F.t, early = V && t < V.len;
    for (let i = 0; i < A.length; i++) {
      const q = A[i], s = q.st, av = q.av; if (!av || !q.root) continue;
      if (early && q.me) { q.root.visible = true; q.root.position.set(V.kx, V.ky, V.kz); q.root.rotation.set(0, V.ka, 0); s.aim = true; s.smile = false; G.lodAvatar(av, false); G.poseAvatar(av, s, dt); continue; }
      s.aim = false; s.smile = true;
      const go = Math.max(0, t - (V ? V.len - 0.4 : 0.2) - i * 0.28), d = Math.min(q.len, go * 1.75), k = q.len ? d / q.len : 1, walking = q.len > 0 && k < 1;
      q.x = q.fx + (q.tx - q.fx) * k; q.z = q.fz + (q.tz - q.fz) * k; q.y = C.tight && q.me ? C.y : G.standAt(q.x, q.z, (q.y0 === undefined ? C.y : q.y0) - 0.1); q.y0 = q.y;
      const yaw = walking ? q.walk : q.yaw; q.face = q.face === undefined ? yaw : q.face + G.angDiff(q.face, yaw) * (1 - Math.exp(-5 * dt));
      s.speed = walking ? 1.75 : 0;
      /* 고개: 걸어오는 사람을 보다가, 나중에는 카메라 쪽(VR에서는 나)을 본다 */
      const o = A.length > 1 && t < 6 ? A[(i + (i ? 0 : 1 + (((t * 0.6) | 0) % (A.length - 1)))) % A.length] : null, to = o && o !== q ? Math.atan2(o.x - q.x, o.z - q.z) : i && t < 6 && !G.inVR ? Math.atan2(A[0].x - q.x, A[0].z - q.z) : G.inVR ? Math.atan2(P.hx - q.x, P.hz - q.z) : t < 5.4 ? q.face + sin(t * 0.9 + i) * 0.5 : Math.atan2(CP.x - q.x, CP.z - q.z);
      const hy = G.clamp(G.angDiff(q.face, to), -0.8, 0.8); s.headYaw += (hy - s.headYaw) * (1 - Math.exp(-3.5 * dt));
      if (!walking && G.emoteStart) {                           // 만났을 때 한 번, 제목이 뜰 때 저마다의 몸짓 하나
        if (q.said === 0 && q.end && t > (A.length > 1 ? 3.7 : 2.6) + i * 0.5) { q.said = 1; G.emoteStart(av, A.length > 1 ? q.greet : 'far', {}); }
        else if (q.said === 1 && t > 6.7 + i * 0.35) { q.said = 2; G.emoteStart(av, q.end, {}); }
        else if (q.said === 2 && !G.emoting(av) && t > 13 + i * 2.1 && ((q.w8 = (q.w8 || 0) - dt) <= 0)) { q.w8 = 7 + i * 1.3; G.emoteStart(av, E1[(i + ((t / 7) | 0)) % 4], {}); }      // 결과 창 뒤에서도 가끔 움직인다
      }
      q.root.visible = true; q.root.position.set(q.x, q.y, q.z); q.root.rotation.set(0, q.face, 0);
      if (!q.me && !q.w.isRemote) { q.w.x = q.x; q.w.y = q.y; q.w.z = q.z; q.w.yaw = q.face; }
      G.lodAvatar(av, false); G.poseAvatar(av, s, dt);
    }
  }

  /* ── 마지막 상대 ── 쓰러지는 몸 곁 낮은 자리에서, 쏜 사람 쪽을 바라본다 */
  let bags = [];
  function sack(off) {
    if (off && V) { for (const it of G.items || []) if (it.kind === 'bag' && Math.abs(it.x - V.b.x) < 4 && Math.abs(it.z - V.b.z) < 4) { bags.push(it, it.y); it.y -= 80; } }
    else if (!off) { for (let i = 0; i < bags.length; i += 2) bags[i].y = bags[i + 1]; bags.length = 0; }
  }
  function lastShot(dt) {
    if (!V) return; if (bags.length && F.t >= V.len) sack(false);
    const b = V.b; if (b.g && b.av && G.dropBody && G.state === 'over' && F.t < 5) { b.g.visible = true; G.dropBody(b, dt * (F.t < V.len ? 0.45 : 1)); }
  }
  function framing() {
    V = null; const v = victim; if (!v || G.inVR || G.now - v.t > 3 || !v.b.g || !v.b.av || !G.dropBody || v.b.isRemote) return;
    const b = v.b, k = v.by === P || !v.by || v.by.x === undefined ? P : v.by, kx = k === P ? P.hx : k.x, kz = k === P ? P.hz : k.z, ky = k === P ? P.y : k.y, a = Math.atan2(kx - b.x, kz - b.z), dist = Math.hypot(kx - b.x, kz - b.z); if (b.y < -0.3) return;
    for (const o of [0.62, -0.62, 0.95, -0.95, 1.4, -1.4, 2.1, -2.1]) {      // 몸 뒤 비스듬한 곳: 상대는 앞에, 쏜 사람은 뒤에 걸린다
      const c = a + Math.PI + o, r = 3.1, x = b.x + sin(c) * r, z = b.z + cos(c) * r;
      if (ray(b.x, b.y + 1, b.z, c, r, 0.2) < r - 0.25 || leafy(x, z)) continue; const y = Math.max(b.y + 0.85, G.standAt(x, z, b.y + 0.6) + 0.45);
      V = { b: b, x: x, y: y, z: z, a: a, o: o, len: 2.1, kx: kx, ky: ky, kz: kz, ka: a + Math.PI, near: dist < 40 && k === P, dist: dist }; return;
    }
  }

  /* ── 카메라(PC) ── */
  const CP = new THREE.Vector3(), LA = new THREE.Vector3();
  function lens(half, r) { const c = G.camera, v = 2 * Math.atan(half / (r * c.aspect)) * 57.2958; return G.clamp(v, 34, c.aspect < 1 ? 84 : 74); }
  function camera(dt) {
    const t = F.t, cam = G.camera, rig = G.rig; let fov = 42;
    if (V && t < V.len) {
      const k = t / V.len, c = V.a + Math.PI + V.o * (1 - 0.12 * k), r = 3.1 - 0.35 * k; CP.set(V.b.x + sin(c) * r, V.y - 0.12 * k, V.b.z + cos(c) * r);
      LA.set(V.b.x + sin(V.a) * 0.9, V.b.y + 0.95 - 0.35 * k, V.b.z + cos(V.a) * 0.9); fov = 52 - 5 * k; if (cam.aspect < 1) fov += 14;
    } else {
      const u = t - (V ? V.len : 0), tl = C.tight || C.r < 2.6 ? 0.5 : 1, tall = cam.aspect < 1, half = tall ? 0.75 + 0.42 * A.length : t < 5.4 && F.on ? (A.length === 2 ? 2.5 : 0.9 + 0.62 * A.length) : Math.max(3.05, 0.9 + 0.62 * A.length), one = A.length < 2 ? 0.3 : 0; let az, h, want, ly;
      if (!F.on) { const w = sin((t - F.len) * 0.16); az = 0.3 + w * 0.34; h = 1.62; want = R0 + 0.3; ly = 1.12; }                      // 결과 창 뒤: 아주 천천히 오간다
      else if (t < 5.4) { const k = S(u, 0, 3.4); az = -0.62 + 0.42 * k; h = 0.82 + 0.5 * k; want = 3.5 + 0.5 * k; ly = 1.02; }        // 등불 높이에서 올라오며 모이는 사람들을 맞는다
      else { const k = S(t, 5.4, F.len + 0.6); az = -0.36 + 0.66 * k; h = 1.32 + 0.3 * k; want = (tall ? 5 : 4.5) + 0.4 * k - one; ly = 1.2 - one * 0.12 - (A.length < 3 ? 0.3 : 0.42) * S(t, 5.3, 6.6); }
      if (F.cutT !== (t < 5.4)) { F.cutT = t < 5.4; cr = want; }
      az = a0 + az * tl; const free = Math.max(0.9, Math.min(ray(C.x, C.y + 1.25, C.z, az, want, h - 1.25), ray(C.x, C.y + 1.25, C.z, az + 0.1, want, h - 1.25))); want = Math.min(want, free);
      cr += (want - cr) * (1 - Math.exp(-(want < cr ? 9 : 1.6) * dt)); cr = Math.min(cr, free);
      CP.set(C.x + sin(az) * cr, C.y + h, C.z + cos(az) * cr); CP.y = Math.max(CP.y, G.heightAt(CP.x, CP.z) + 0.35);
      let up = -9; for (const q of A) if (q.y0 !== undefined) up = Math.max(up, q.y0 - C.y); up = up > -9 ? G.clamp(up, -0.7, 0.7) : 0; F.up = F.up === undefined ? up : F.up + (up - F.up) * Math.min(1, dt * 3);      // 비탈에서는 가장 높이 선 사람의 머리가 잘리지 않게 따라 올린다
      LA.set(C.x, C.y + F.up + ly - (F.on && t > 5.4 && cam.aspect > 1 ? 0.12 : 0), C.z); fov = lens(half * (t < 5.4 && F.on ? 0.86 : 1.04), cr); if (!F.on && !cam.view) fov *= 1.05;
    }
    F.fov = fov; rig.rotation.y = 0; rig.position.set(CP.x, CP.y, CP.z); cam.position.set(0, 0, 0); rig.updateMatrixWorld(true); cam.lookAt(LA);
    if (G.LB && G.LB.win !== undefined) G.LB.win = fov;        // 새 대기실(lobby.js)이 있으면 화각을 그쪽 손잡이로도 넘긴다
  }
  /* 결과 창이 서면 사람들을 그 옆(좁은 화면은 위)으로 비킨다 */
  let vo = '';
  function shift(on) {
    const c = G.camera, cv = G.renderer.domElement, w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight, k = on ? w + 'x' + h : ''; if (k === vo) return; vo = k;
    if (!on) c.clearViewOffset(); else if (w >= 860 || w > h * 1.6) c.setViewOffset(w, h, Math.round(Math.min(w * 0.15, 230)), 0, w, h); else c.setViewOffset(w, h, 0, Math.round(h * 0.24), w, h);
  }

  /* ── 등불, 불티의 고리 ── */
  let lamp = null, halo = null, ring = null;
  function props() {
    if (lamp) return;
    const pr = [[0, 0], [0.105, 0], [0.11, 0.035], [0.075, 0.05], [0.075, 0.062], [0.072, 0.062]], top = [[0.074, 0.235], [0.09, 0.24], [0.05, 0.285], [0.03, 0.3], [0.03, 0.315], [0, 0.318]], v = (L) => L.map((q) => new THREE.Vector2(q[0], q[1]));
    lamp = new THREE.Group(); const met = new THREE.MeshStandardMaterial({ color: 0x23282b, roughness: 0.55, metalness: 0.5, side: THREE.DoubleSide }), gl = new THREE.MeshBasicMaterial({ color: 0xffd48a, fog: false });
    const cage = []; for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.4; cage.push([sin(a) * 0.076, cos(a) * 0.076]); }
    const body = new THREE.LatheGeometry(v(pr), 14), cap = new THREE.LatheGeometry(v(top), 14), bars = cage.map((c) => new THREE.CylinderGeometry(0.0045, 0.0045, 0.18, 5).translate(c[0], 0.15, c[1])), hook = new THREE.TorusGeometry(0.05, 0.005, 5, 12, Math.PI).translate(0, 0.315, 0);
    const L = [body, cap, hook].concat(bars); let n = 0, m = 0; for (const g of L) { n += g.attributes.position.count; m += g.index.count; }
    const ps = new Float32Array(n * 3), ns = new Float32Array(n * 3), ix = []; let o = 0; for (const g of L) { ps.set(g.attributes.position.array, o * 3); ns.set(g.attributes.normal.array, o * 3); for (const i of g.index.array) ix.push(i + o); o += g.attributes.position.count; g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(ps, 3)); g.setAttribute('normal', new THREE.BufferAttribute(ns, 3)); g.setIndex(ix);
    const m0 = new THREE.Mesh(g, met); m0.castShadow = !G.isQuest; lamp.add(m0, new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.165, 12).translate(0, 0.147, 0), gl)); lamp.visible = false; G.scene.add(lamp);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 1, 32, 32, 32); q.addColorStop(0, 'rgba(255,226,160,.95)'); q.addColorStop(0.16, 'rgba(255,190,96,.42)'); q.addColorStop(0.5, 'rgba(255,150,60,.1)'); q.addColorStop(1, 'rgba(255,140,50,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64);
    halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); halo.renderOrder = 7; halo.visible = false; G.scene.add(halo);
    const N = G.isQuest ? 160 : 320, p = new Float32Array(N * 3), r = G.mulberry(77); for (let i = 0; i < N; i++) { p[i * 3] = r(); p[i * 3 + 1] = r(); p[i * 3 + 2] = r(); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    ring = new THREE.Points(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { t: { value: 0 }, k: { value: 0 }, s: { value: 700 } },
      vertexShader: 'uniform float t, k, s; varying float a; void main() { float u = fract(position.y + t * (0.11 + 0.1 * position.z)), an = position.x * 6.2832 + t * (0.1 + 0.12 * position.z), r = 0.5 + k * 2.7 + (position.z - 0.5) * 0.5 + sin(t * 1.3 + position.y * 20.0) * 0.07; vec4 m = modelViewMatrix * vec4(cos(an) * r, 0.04 + u * u * 1.9, sin(an) * r, 1.0); a = smoothstep(0.0, 0.08, u) * (1.0 - u) * smoothstep(0.0, 0.2, k) * (0.6 + 0.4 * sin(t * 9.0 + position.x * 90.0)); gl_PointSize = clamp(s * (0.022 + 0.034 * position.z) / -m.z, 1.5, 24.0); gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying float a; void main() { float d = length(gl_PointCoord - 0.5); float g = smoothstep(0.5, 0.1, d); if (g * a < 0.02) discard; gl_FragColor = vec4(mix(vec3(0.95, 0.3, 0.05), vec3(1.0, 0.86, 0.5), smoothstep(0.26, 0.04, d)), g * a); }' }));
    ring.frustumCulled = false; ring.renderOrder = 7; ring.visible = false; G.scene.add(ring);
  }
  function glow(dt) {
    const t = F.t, f = 0.88 + 0.12 * sin(t * 11) * sin(t * 6.3), on = S(t, V ? V.len - 0.2 : 0, V ? V.len + 0.7 : 1);
    lamp.visible = halo.visible = on > 0; halo.position.set(lamp.position.x, lamp.position.y + 0.16, lamp.position.z); halo.scale.setScalar((0.9 + 0.5 * F.dark) * f); halo.material.opacity = on * (0.45 + 0.5 * F.dark);
    const k = S(t, 5.2, 7.4); ring.visible = k > 0 && !G.stormHeavy; ring.material.uniforms.t.value = t; ring.material.uniforms.k.value = k; ring.material.uniforms.s.value = (G.renderer.domElement.height || 720) / (2 * Math.tan((G.camera.fov * Math.PI) / 360));
    if (lit) { const vis = !(V && t < V.len); lit.position.set(lamp.position.x + sin(a0) * 0.25, lamp.position.y + 0.75, lamp.position.z + cos(a0) * 0.25); lit.color.setHex(0xffa850); lit.intensity = vis ? on * f * (0.55 + 0.9 * F.dark) : 0; lit.distance = 9; }
  }
  /* 이겼다: 마지막 원이 깨지며 폭풍이 물러난다 */
  function storm(dt) { const Z = G.zone; if (!Z || Z.r > 520) return; if (F.t > (V ? V.len * 0.6 : 0.3)) { Z.r = Math.min(520, Math.max(Z.r, 6) + dt * (30 + F.t * 22)); if (F.t > 1.5) { Z.cx += (C.x - Z.cx) * Math.min(1, dt); Z.cz += (C.z - Z.cz) * Math.min(1, dt); } Z.state = 'done'; Z.t = 0; } }

  /* ── 제목 ── */
  let el = null;
  const title = () => (F.solo ? ['마지막 불씨', '모두가 꺼진 섬에 홀로 남았다'] : ['살아남은 고리', F.names.every((n) => n[1]) ? '한 사람도 잃지 않았다' : F.names.filter((n) => n[1]).length === 1 ? '한 사람이 모두의 몫을 지켰다' : '떠난 동료의 몫까지 지켰다']);
  /* 고리: 우승자 수만큼 이어지는 호. 쓰러진 사람의 몫은 점선이다 */
  const ringSvg = () => { const n = F.names.length, c = 2 * Math.PI * 44; return '<svg viewBox="0 0 112 112" aria-hidden="true">' + F.names.map((m, i) => '<circle cx="56" cy="56" r="44" pathLength="100" class="' + (m[1] ? 'on' : 'off') + '" style="--l:' + (100 / n - (n > 1 ? 4 : 0)).toFixed(1) + ';--d:' + (0.25 + i * 0.32) + 's" transform="rotate(' + (-90 + (i * 360) / n + (n > 1 ? 4 : 0)) + ' 56 56)"/>').join('') + '<path d="M56 30c4 11 15 15 13 29a13 13 0 0 1-26 0c0-7 5-9 6-16 4 3 5 6 5 9 4-6 4-14 2-22z"/></svg>'; };
  function dom() {
    if (el) return;
    const s = document.createElement('style');
    s.textContent = 'body.finale #over,body.finale #hud,body.finale #spec,body.finale #scope,body.finale .nmwin,body.finale #board{visibility:hidden!important}#fin{position:fixed;inset:0;z-index:32;color:var(--hud);cursor:pointer;overflow:hidden}#fin[hidden]{display:none}#fin::before,#fin::after{content:"";position:absolute;left:0;right:0;height:9%;background:#0a1216;transition:transform .8s cubic-bezier(.2,.7,.2,1)}#fin::before{top:0}#fin::after{bottom:0}#fin.out::before{transform:translateY(-100%)}#fin.out::after{transform:translateY(100%)}' +
      '#fin .f-in{position:absolute;left:0;right:0;bottom:9%;padding:5rem 24px 1.5rem;display:flex;justify-content:center;align-items:center;gap:clamp(14px,2.2vw,30px);background:linear-gradient(transparent,rgba(10,18,22,.72) 62%);opacity:0}#fin.say .f-in{opacity:1;transition:opacity .5s}#fin.out .f-in{opacity:0;transition:opacity .35s}#fin .f-in>svg{width:clamp(5rem,12vh,7.4rem);flex:none}#fin circle{fill:none;stroke:#ffd98a;stroke-width:6;stroke-dasharray:0 100}#fin circle.off{stroke:rgba(238,243,241,.6);stroke-width:3}#fin.say circle{animation:finring .8s var(--d) cubic-bezier(.3,.6,.2,1) forwards}#fin.say circle.off{animation-name:finoff}@keyframes finring{to{stroke-dasharray:var(--l) 100}}@keyframes finoff{to{stroke-dasharray:3 4 3 4 3 100}}#fin svg path{fill:#ff8a3c}' +
      '#fin h2{margin:0;font-family:var(--display);font-weight:400;font-size:clamp(2.3rem,6.4vw,4.6rem);line-height:1.02;letter-spacing:.01em;text-shadow:0 3px 22px rgba(0,0,0,.6);white-space:nowrap}#fin .f-s{margin:.35em 0 0;font-size:clamp(.92rem,1.5vw,1.15rem);font-weight:700;text-shadow:0 1px 8px rgba(0,0,0,.7)}#fin ul{list-style:none;margin:.7em 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px 10px}#fin li{font-size:clamp(.92rem,1.4vw,1.08rem);font-weight:800;padding:.24em .75em;background:rgba(238,243,241,.94);color:#14222b}#fin li.off{background:none;color:var(--hud);border:1px dashed rgba(238,243,241,.75)}#fin li small{font-size:.78em;font-weight:700;margin-left:.45em}' +
      '#fin .f-k{position:absolute;right:22px;bottom:calc(4.5% - .7em);margin:0;z-index:1;font-size:.84rem;font-weight:700;opacity:.8}#fin .f-k kbd{font:inherit;border:1px solid rgba(238,243,241,.6);padding:.05em .5em;margin-right:.3em}#fin.out .f-k{opacity:0}@media (max-width:640px){#fin .f-in{flex-direction:column;align-items:flex-start;gap:8px;padding-bottom:1rem}#fin .f-in>svg{width:4.2rem}}@media (prefers-reduced-motion:reduce){#fin.say circle{animation-duration:.01s;animation-delay:0s}#fin::before,#fin::after{transition:none}}';
    document.head.appendChild(s); el = document.createElement('div'); el.id = 'fin'; el.hidden = true; el.setAttribute('role', 'status'); document.body.appendChild(el);
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (F.on && F.t > 1.4) F.skip(); });      // 싸우던 손이 아직 총을 쏘고 있을 때는 넘기지 않는다
    window.addEventListener('keydown', (e) => { if (!F.on || G.inVR || /^F\d+$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && F.t > 1.4 && /^(Space|Enter|NumpadEnter|Escape)$/.test(e.code)) F.skip(); }, true);
  }
  function card() {
    const T = title(), R = F.R, touch = !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches); el.className = ''; el.hidden = false; document.body.classList.add('finale');
    el.innerHTML = '<div class="f-in">' + ringSvg() + '<div><h2></h2><p class="f-s"></p><ul></ul></div></div><p class="f-k">' + (touch ? '화면을 누르면 건너뛰기' : '<kbd>Space</kbd> 건너뛰기') + '</p>';
    el.querySelector('h2').textContent = T[0]; el.querySelector('.f-s').textContent = T[1] + ' · 처치 ' + R.kills + ' · ' + G.fmtTime(R.time); const u = el.querySelector('ul');
    for (const n of F.names) { const li = document.createElement('li'); li.textContent = n[0]; if (!n[1]) { li.className = 'off'; const m = document.createElement('small'); m.textContent = '쓰러짐'; li.appendChild(m); } u.appendChild(li); }
  }
  function vrCard() {                                          // VR: 앞쪽 위에 가만히 선 제목(글자는 3 m에서 1.6도)
    if (!vrPanel) { vrPanel = G.sheet(1024, 360, 2.5, 0.88); vrPanel.renderOrder = 21; vrPanel.material.depthWrite = false; G.scene.add(vrPanel); }
    const g = vrPanel.userData.g, T = title(); g.clearRect(0, 0, 1024, 360); g.fillStyle = 'rgba(10,18,22,.8)'; g.fillRect(0, 0, 1024, 360); g.fillStyle = '#ffd98a'; g.fillRect(0, 0, 1024, 8); g.textAlign = 'center'; g.fillStyle = '#eef3f1'; g.font = "400 116px 'Gasoek One','Black Han Sans','Malgun Gothic',sans-serif"; g.fillText(T[0], 512, 140, 980); g.font = '800 40px ' + G.FB; g.fillText(T[1], 512, 206, 980);
    g.font = '800 44px ' + G.FB; g.fillStyle = '#ffd98a'; g.fillText(F.names.map((n) => n[0] + (n[1] ? '' : '(쓰러짐)')).join('  ·  '), 512, 280, 980); g.fillStyle = 'rgba(238,243,241,.75)'; g.font = '700 32px ' + G.FB; g.fillText('방아쇠로 건너뛰기', 512, 334);
    vrPanel.userData.tex.needsUpdate = true; const d = 3.2; vrPanel.position.set(P.hx + sin(a0) * d, P.hy + 1.2, P.hz + cos(a0) * d); vrPanel.lookAt(P.hx, P.hy + 0.1, P.hz); vrPanel.visible = false;
  }

  /* ── 흐름 ── */
  function begin() {
    const R = G.result; if (F.off || F.on || F.after || !R || !R.win || R.pending || G.state !== 'over') return;
    props(); if (!G.inVR) dom(); Object.assign(F, { on: true, after: false, t: 0, dark: G.weather ? G.clamp(Math.max(G.weather.night || 0, (G.weather.dim || 0) * 0.6), 0, 1) : 0.3, fired: false, titled: false, cutT: undefined, up: undefined });
    if (G.fallHide) G.fallHide(); if (G.recap && G.recap.busy) G.recap.close(true);      // 쓰러진 자리를 되돌려 보는 사이에 동료가 이겼다
    if (G.specEyes || G.spec) G.stopSpec(); cast(); framing();
    const lead = P.alive ? null : A[0] && A[0].w, x = lead ? lead.x : P.hx, y = lead ? lead.y : P.y, z = lead ? lead.z : P.hz;
    if (G.inVR) { C = { x: P.hx, y: G.standAt(P.hx, P.hz, P.y + 0.3), z: P.hz, a: Math.atan2(P.fx, P.fz), r: 3 }; } else C = stage(x, y, z, V ? V.a : undefined);
    if (P.vehicle && !G.inVR) { P.vehicle.speed = 0; }
    a0 = C.a; cr = R0; block(); sack(true);
    const ld = G.inVR ? 1.7 : Math.min(1.15, C.r * 0.3), la = a0 + (G.inVR ? -0.5 : -0.34), lx = C.x + sin(la) * ld, lz = C.z + cos(la) * ld; lamp.position.set(lx, G.standAt(lx, lz, C.y + 0.4), lz); lamp.rotation.y = a0; ring.position.set(C.x, C.y, C.z);
    if (!G.isQuest && !lit) lit = G.scene.children.find((o) => o.isPointLight) || null; if (lit) F.lit0 = lit.distance;
    if (G.inVR) { G.hidePanel(); if (G.vrMenuFor) G.vrMenuFor('watch'); vrCard(); } else { card(); $('over').hidden = true; shift(false); act(0.016); }
  }
  function end() {
    if (!F.on) return; F.on = false; F.after = true; F.t = Math.max(F.t, F.len);
    if (vrPanel) vrPanel.visible = false;
    if (G.inVR) { if (G.state === 'over') { G.showPanel('over'); G.vrMenuFor('over'); } }
    else { document.body.classList.remove('finale'); if (el) { el.classList.add('out'); setTimeout(() => { if (!F.on) el.hidden = true; }, 500); } if (G.state === 'over') { $('over').hidden = false; shift(true); } }
  }
  /* 다음 판에 아무것도 남기지 않는다 */
  function clear() {
    if (F.on) end(); sack(false); if (!F.after && !C) return; F.after = false; victim = V = C = null; if (el) el.hidden = true; document.body.classList.remove('finale'); shift(false);
    if (lamp) lamp.visible = halo.visible = ring.visible = false; if (lit) { lit.intensity = 0; lit.distance = F.lit0 || 34; }
    for (const q of A) { if (q.av) q.av.em = null; if (q.me && G.state !== 'title') q.root.visible = false; } A = []; if (G.LB && G.LB.win !== undefined) G.LB.win = 0; if (G.portraitLight) G.portraitLight(0);
  }
  F.skip = end; F.owns = () => F.on || F.after; F.stage = stage; F.info = () => ({ C: C, V: V, A: A, cam: CP, lit: lit, lamp: lamp });
  G.on('kill', (e) => { if (e && e.b && e.b !== P) victim = { b: e.b, by: e.by, t: G.now }; });
  G.on('match', clear); G.on('title', clear); G.on('back', clear);
  G.on('xr', () => { if (F.on) end(); if (F.owns()) { shift(false); } });      // 장면 도중에 헤드셋을 쓰거나 벗었다: 장면을 마치고 결과로 간다
  G.on('init', () => {
    if (!G.isQuest) props(); else G.on('landed', props);
    const w0 = G.updateWinCam;
    G.updateWinCam = function (dt) {
      if (!F.owns() || G.state !== 'over' || G.inVR) { w0(dt); return; }
      G.winCam = !G.spec; if (!G.winCam) return;
      if (dt > 0) F.t += dt; if (G.portraitLight) G.portraitLight(V && F.t < V.len ? 0 : 0.7);
      lastShot(dt); camera(dt); act(dt);
    };
  });
  G.on('ready', () => {                                        // main.js가 다 읽힌 뒤에 감싼다
    const e0 = G.endMatch, f0 = G.finishMatch;
    G.endMatch = function (win) { e0(win); if (win) begin(); };
    G.finishMatch = function (win) { f0(win); if (win) begin(); };
    const u0 = G.updateRemotes; if (u0) G.updateRemotes = function (dt) { u0(dt); if (F.owns() && G.state === 'over') for (const q of A) if (q.w.isRemote && q.root) { q.root.visible = true; q.root.position.set(q.x, q.y, q.z); q.root.rotation.set(0, q.face || 0, 0); } }; });
  G.on('tick', (dt) => {
    if (!F.owns()) return; if (G.state !== 'over') { clear(); return; }
    if (G.inVR) { F.t += dt; act(dt); if (F.on) { vrPanel.visible = F.t > 1.2; const I = G.xrIn; if (I && F.t > 1.8 && I.hit('rt')) end(); } }
    else if (F.on) { if (!$('over').hidden) $('over').hidden = true; if (Math.abs(G.camera.fov - F.fov) > 0.02) { G.camera.fov = F.fov; G.camera.updateProjectionMatrix(); } }
    else if (!G.spec) { shift(true); if (Math.abs(G.camera.fov - F.fov) > 0.02) { G.camera.fov = F.fov; G.camera.updateProjectionMatrix(); } }
    storm(dt); glow(dt); if (V && F.t < V.len && G.rimAvatar && V.b.av) G.rimAvatar(V.b.av, false);      // 마지막 장면에서는 적 윤곽 강조를 끈다
    if (!F.fired && F.t > 5.1 && !C.tight) { F.fired = true; if (G.lightFlare) { const x = C.x - sin(a0 + 0.2) * 30, z = C.z - cos(a0 + 0.2) * 30; G.lightFlare(x, G.heightAt(x, z) + 1.5, z, 77, 0, null); if (G.audio.play) G.audio.play('flareup', 0.4, 60, 420, 46, 0, 8, 'flr', 2); } }
    if (F.on && !F.titled && F.t > 5.5) { F.titled = true; if (el && !G.inVR) el.classList.add('say'); }
    if (F.on && F.t > F.len) end();
  });
})();
