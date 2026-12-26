/* 잿빛 고리 · smoke — 연막: 1.5초에 부풀어 18초쯤 머물다 바람에 밀리며 옅어지는 연기 덩어리. 보이는 뭉치가 그대로 시야를 막는다(봇이 못 보고, 봇도 안 보인다) */
(function () {
  'use strict';
  const G = window.G, V = G.vfx, MAXC = 6, NL = 17, GROW = 1.5, LIFE = 18.5, FADE = 5.5, clouds = [];
  G.smokes = clouds;                                          // [{ on, x, y, z, r, t }] 지도·화면 표시용
  for (let i = 0; i < MAXC; i++) {
    const L = [];
    for (let k = 0; k < NL; k++) L.push({ low: false, tx: 0, ty: 0, tz: 0, gy: 0, r: 1.7, dl: 0, x: 0, y: 0, z: 0, cr: 0, a: null, b: null, rot: 0, nx: 0, ny: 0, nz: 0 });
    clouds.push({ on: false, x: 0, y: 0, z: 0, r: 5, t: 0, dens: 0, L: L, seed: 0, hiss: 0 });
  }
  function free(c) {
    c.on = false; c.dens = 0;
    for (const l of c.L) { if (l.a) { l.a.on = l.a.hold = false; l.a = null; } if (l.b) { l.b.on = l.b.hold = false; l.b = null; } }
  }
  /* 연막을 피운다. 뭉치가 놓일 자리는 터진 자리로만 정해지므로 모든 사람의 화면에서 같다. 벽과 천장 너머로는 퍼지지 않는다 */
  G.addSmoke = function (x, y, z) {
    let c = null;
    for (const q of clouds) if (!q.on) { c = q; break; }
    if (!c) { c = clouds[0]; for (const q of clouds) if (q.t > c.t) c = q; free(c); }
    const rnd = G.mulberry(((Math.round(x * 10) * 73856093) ^ (Math.round(z * 10) * 19349663)) >>> 0), oy = y + 0.5, up = G.rayWorld(x, oy, z, 0, 1, 0, 5) + 0.5;
    c.on = true; c.x = x; c.y = y; c.z = z; c.t = 0; c.dens = 0; c.hiss = 0;
    const roof = up < 5.4 ? y + up : 1e9, off = rnd() * 6.283;
    for (let i = 0; i < NL; i++) {
      const l = c.L[i], ring = i < 9 ? 0 : i < 14 ? 1 : 2, cnt = [8, 5, 3][ring], k = ring === 0 ? i - 1 : ring === 1 ? i - 9 : i - 14;
      const a = off + ring * 0.6 + ((k + (rnd() - 0.5) * 0.5) / cnt) * 6.283, rr = i === 0 ? 0.3 : [3.15, 1.95, 0.75][ring] * (0.86 + rnd() * 0.26), h = [0.95, 2.35, 3.45][ring] + (rnd() - 0.5) * 0.5;
      const dx = Math.cos(a), dz = Math.sin(a), t = G.rayWorld(x, oy, z, dx, 0.02, dz, rr + 0.8), q = Math.max(0.05, Math.min(rr, t - 0.8));
      let tx = x + dx * q, tz = z + dz * q;
      const dn = G.rayWorld(tx, oy + 0.6, tz, 0, -1, 0, 4), gy = dn < 4 ? oy + 0.6 - dn : y;     // 뭉치마다 제 발밑 땅을 따라 앉는다
      l.r = (ring === 0 ? 1.75 : ring === 1 ? 1.8 : 1.6) * (0.9 + rnd() * 0.22);
      l.tx = tx - x; l.tz = tz - z; l.gy = gy; l.ty = Math.min(gy + h, roof - 0.7) - y; l.low = ring === 0; l.dl = ring * 0.16 + rnd() * 0.18; l.rot = rnd() * 6.283; l.sp = (rnd() - 0.5) * 0.24;
      const nl = Math.hypot(l.tx, l.ty - 0.9, l.tz) || 1;
      l.nx = l.tx / nl; l.ny = (l.ty - 0.9) / nl; l.nz = l.tz / nl;
      l.a = V.get(true); l.b = V.quest ? null : V.get(true);
      for (const p of [l.a, l.b]) if (p) {
        const w = 0.6 + rnd() * 0.1; V.col(p, w * 0.98, w, w * 1.03); p.cell = (i + (p === l.b ? 2 : 0)) & 3; p.gy = roof < 1e8 ? -999 : gy; p.a = 0; p.nx = l.nx * 1.5; p.ny = l.ny * 1.5; p.nz = l.nz * 1.5;
      }
    }
    for (let i = 0; i < (V.quest ? 5 : 11); i++) {              // 깡통에서 뿜어져 나오는 첫 줄기
      const a = rnd() * 6.283, p = V.col(V.at(V.get(), x, y + 0.15, z, Math.cos(a) * 4.6, 1.2 + rnd() * 2.6, Math.sin(a) * 4.6), 0.66, 0.67, 0.69);
      p.drag = 2.6; p.life = 1.5; p.s0 = 0.3; p.s1 = 2.6; p.a = 0.75; p.cell = i & 3; p.rot = a; p.e1 = 0.5; p.ny = 0.6;
    }
    const D = Math.hypot(x - G.player.hx, z - G.player.hz);
    if (G.audio.smokePop) G.audio.smokePop(D, G.panTo(x, z)); else G.audio.clink(D, G.panTo(x, z));
    if (G.douse) G.douse(x, y, z, 4.2);                         // 연막은 불을 덮어 끈다
    return c;
  };

  G.updateSmoke = function (dt) {
    for (const c of clouds) {
      if (!c.on) continue;
      if ((c.t += dt) >= LIFE) { free(c); continue; }
      const t = c.t, out = G.clamp((t - (LIFE - FADE)) / FADE, 0, 1), blow = Math.max(0, t - GROW) * V.wind;
      c.dens = Math.min(1, t / 1.1) * (1 - G.smooth(Math.min(1, out * 1.25)));
      let R = 0;
      for (const l of c.L) {
        const g = G.clamp((t - l.dl * 0.6) / GROW, 0, 1), k = 1 - (1 - g) * (1 - g) * (1 - g), sway = Math.sin(t * 0.55 + l.rot) * 0.16, w = blow * (0.55 + (l.ty > 1.6 ? 0.55 : 0.1));
        l.x = c.x + l.tx * k + V.wx * w + sway * l.nz; l.z = c.z + l.tz * k + V.wz * w - sway * l.nx; l.y = c.y + 0.25 + (l.ty - 0.25) * k + Math.sin(t * 0.42 + l.rot * 2) * 0.1 + out * 0.5;
        l.cr = l.r * (0.22 + 0.78 * k) * (1 + out * 0.3);
        R = Math.max(R, Math.hypot(l.x - c.x, l.z - c.z) + l.cr);
        const al = Math.min(1, t * 3) * (1 - out * out);
        for (let j = 0; j < 2; j++) {
          const p = j ? l.b : l.a;
          if (!p) continue;
          const s = j ? -1 : 1, o = j ? 0.55 * l.cr : 0;
          p.x = l.x + Math.sin(l.rot * 3) * o; p.y = l.y + (j ? (l.low ? -0.3 : 0.25) : 0) * l.cr; p.z = l.z + Math.cos(l.rot * 3) * o;
          p.s0 = p.s1 = l.cr * (j ? (l.low ? 2.7 : 2.0) : 2.65); p.rot = l.rot * s + t * l.sp * s; p.a = al * (j ? 0.8 : V.quest ? 1 : 0.95); p.e0 = p.e1 = out * 0.72;
        }
      }
      c.r = R;
    }
    veil(dt);
  };
  /* 연기 속에 들어가 있으면 안개를 코앞까지 당긴다: 뭉치 사이로 멀리 보이는 틈이 없고, 그리는 비용도 없다. zone.js가 매 프레임 되돌려 놓는 값 위에 덧씌운다 */
  const eye = new THREE.Vector3(), base = { near: 0, far: 0, set: false, n1: 0, f1: 0, c: new THREE.Color() }, grey = new THREE.Color();
  let vk = 0;
  function unveil(fog) {                                        // 아무도 되돌리지 않았으면 내가 되돌린다
    if (base.set && fog && fog.near === base.n1 && fog.far === base.f1) { fog.near = base.near; fog.far = base.far; fog.color.copy(base.c); }
    base.set = false;
  }
  function veil(dt) {
    const fog = G.scene.fog;
    if (!fog) return;
    unveil(fog);
    let k = 0;
    if (clouds.some(isOn)) { G.camera.getWorldPosition(eye); k = G.inSmoke(eye.x, eye.y, eye.z); }
    vk += (k - vk) * Math.min(1, dt * 6);
    if (vk < 0.01) { vk = 0; return; }
    base.set = true; base.near = fog.near; base.far = fog.far; base.c.copy(fog.color);
    fog.near = base.n1 = G.lerp(fog.near, 0.6, vk); fog.far = base.f1 = G.lerp(fog.far, 7.5, Math.sqrt(vk)); fog.color.lerp(V.smokeCol(grey), vk * 0.85);
  }
  const isOn = (c) => c.on;
  G.clearSmoke = function () { for (const c of clouds) free(c); vk = 0; unveil(G.scene.fog); };

  /* 연기가 a와 b 사이를 가리는가: 선분이 뭉치(공)들을 지나는 길이를 더해 2 m 남짓이면 안 보인다. 코앞(2 m)은 연기 속에서도 보인다 */
  G.smokeBlocks = function (ax, ay, az, bx, by, bz) {
    let L = -1, dx = 0, dy = 0, dz = 0;
    for (const c of clouds) {
      if (!c.on || c.dens < 0.2) continue;
      if (L < 0) { dx = bx - ax; dy = by - ay; dz = bz - az; L = Math.hypot(dx, dy, dz); if (L < 2) return false; dx /= L; dy /= L; dz /= L; }
      const mx = c.x - ax, my = c.y + 1.8 - ay, mz = c.z - az, s = G.clamp(mx * dx + my * dy + mz * dz, 0, L), ex = mx - dx * s, ey = my - dy * s, ez = mz - dz * s, R = c.r + 1;
      if (ex * ex + ey * ey + ez * ez > R * R) continue;
      let sum = 0;
      for (const l of c.L) {
        const px = l.x - ax, py = l.y - ay, pz = l.z - az, tm = px * dx + py * dy + pz * dz, q = l.cr * l.cr * 0.86 - (px * px + py * py + pz * pz - tm * tm);
        if (q <= 0) continue;
        const h = Math.sqrt(q), len = Math.min(L, tm + h) - Math.max(0, tm - h);
        if (len > 0) sum += len;
      }
      if (sum * c.dens > 2.1) return true;
    }
    return false;
  };
  /* 그 자리가 연기 속인가(0~1) */
  G.inSmoke = function (x, y, z) {
    let k = 0;
    for (const c of clouds) if (c.on && Math.hypot(x - c.x, z - c.z) < c.r) for (const l of c.L) { const q = 1 - Math.hypot(x - l.x, y - l.y, z - l.z) / l.cr; if (q > 0) k = Math.max(k, Math.min(1, q * 3) * c.dens); }
    return k;
  };

  /* 봇의 눈: 봇이 생각하고 움직이는 동안 G.los는 연기도 가리는 것으로 치고, 막힌 곳을 재는 G.pushOut은 불길도 벽처럼 돌아가게 한다(botai.js는 그대로) */
  G.on('init', function () {
    const los = G.los, push = G.pushOut, upd = G.updateBots;
    let eyes = false;
    G.los = function (ax, ay, az, bx, by, bz) { return (!eyes || !G.smokeBlocks(ax, ay, az, bx, by, bz)) && los(ax, ay, az, bx, by, bz); };
    G.pushOut = function (p, y, r) { const h = push(p, y, r); if (!eyes || !G.fireEdge || !G.fireEdge(p, y, los)) return h; push(p, y, r); return true; };      // 불에 밀려 벽 속으로 들어가지 않게 한 번 더 본다
    G.updateBots = function (dt, a, b) { eyes = true; try { upd(dt, a, b); } finally { eyes = false; } };
  });
})();
