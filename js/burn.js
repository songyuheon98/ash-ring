/* 잿빛 고리 · burn — 화염병의 불길: 깨진 자리에서 땅을 따라 3.5 m까지 번져 8초쯤 탄다. 벽·높은 턱·물은 넘지 못하고, 안에 서 있으면 계속 다친다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, V = G.vfx, MAXF = 5, SPREAD = 3.5, STEP = 1.1, LIFE = 8.5, NC = 37, DPS = 19, fires = [], n = new THREE.Vector3(), OFF = [];
  G.fires = fires;                                            // [{ on, x, y, z, r, t }]
  /* 가운데부터 바깥으로 차례로 놓인 벌집 모양 칸 */
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const x = (i + (j & 1) * 0.5) * STEP, z = j * STEP * 0.866, r = Math.hypot(x, z); if (r <= SPREAD - 0.25) OFF.push([x, z, r]); }
  OFF.sort((a, b) => a[2] - b[2]); OFF.length = Math.min(OFF.length, NC);
  for (let i = 0; i < MAXF; i++) {
    const C = [];
    for (let k = 0; k < OFF.length; k++) C.push({ ok: false, x: 0, y: 0, z: 0, at: 0, end: 0, next: 0 });
    /* flee: 불이 번지는 동안 봇이 수류탄처럼 여기고 뛰어나오게 G.nadeList에 끼워 두는 표시 */
    fires.push({ on: false, x: 0, y: 0, z: 0, r: SPREAD, t: 0, owner: null, ghost: false, C: C, glow: null, glow2: null, dmgT: 0, smokeT: 0, emberT: 0, sndT: 0, flee: { on: false, x: 0, y: 0, z: 0, t: 9, fire: true } });
  }
  function free(f) { f.on = false; f.flee.on = false; f.owner = null; for (const k of ['glow', 'glow2']) if (f[k]) { f[k].on = f[k].hold = false; f[k] = null; } }

  G.addFire = function (x, y, z, owner, ghost) {
    const fl = V.floor(x, y + 0.2, z, 5), D = Math.hypot(x - P.hx, z - P.hz);
    if (G.audio.glass) G.audio.glass(D, G.panTo(x, z));
    if (!fl.hit || fl.s === 'water') {                        // 물에 떨어지면 김만 오르고 꺼진다
      for (let i = 0; i < 6; i++) { const p = V.col(V.at(V.get(), x, Math.max(0.1, fl.y), z, (Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 2), 0.7, 0.72, 0.74); p.life = 1.4; p.s0 = 0.4; p.s1 = 1.8; p.drag = 1.5; p.a = 0.5; p.cell = i & 3; }
      return null;
    }
    let f = null;
    for (const q of fires) if (!q.on) { f = q; break; }
    if (!f) { f = fires[0]; for (const q of fires) if (q.t > f.t) f = q; free(f); }
    f.on = true; f.x = x; f.y = fl.y; f.z = z; f.t = 0; f.owner = owner; f.ghost = !!ghost; f.dmgT = 0.12; f.smokeT = 0; f.emberT = 0; f.sndT = 0; f.r = 1.3;
    f.flee.on = true; f.flee.x = x; f.flee.y = f.y; f.flee.z = z;
    for (let i = 0; i < OFF.length; i++) {                    // 안쪽 이웃에서 옮겨붙는다: 이웃이 못 탔거나 사이에 벽·턱이 있으면 거기서 멈춘다
      const o = OFF[i], c = f.C[i]; let par = null;
      c.ok = false; c.x = x + o[0]; c.z = z + o[1]; c.y = f.y;
      if (i) { let bd = 9; const k = 1 - STEP / o[2], qx = x + o[0] * k, qz = z + o[1] * k; for (let j = 0; j < i; j++) { const q = f.C[j], e = Math.hypot(q.x - qx, q.z - qz); if (q.ok && e < bd) { bd = e; par = q; } } if (!par || bd > STEP * 0.85) continue; }
      const py = par ? par.y : f.y, px = par ? par.x : x, pz = par ? par.z : z;
      if (par && !G.los(px, py + 0.45, pz, c.x, py + 0.45, c.z)) continue;
      const t = G.rayWorld(c.x, py + 0.5, c.z, 0, -1, 0, 2.1);
      if (t >= 2.1) continue;
      c.y = py + 0.5 - t;
      if (Math.abs(c.y - py) > 0.95 + (par ? 0 : 1) || (!G.hitBox && c.y < 0.05)) continue;
      const h = Math.abs(Math.sin(c.x * 12.99 + c.z * 78.2)) % 1;
      c.ok = true; c.at = Math.max(0, o[2] - 1.3) / 2.6 + h * 0.1; c.end = LIFE - o[2] * 0.45 - h * 1.1; c.next = 0;
    }
    f.glow = V.get(true); f.glow2 = V.get(true);
    for (const g of [f.glow, f.glow2]) if (g) { V.at(g, x, f.y + 0.09, z); g.mode = 1; g.nx = fl.nx; g.ny = fl.ny; g.nz = fl.nz; g.add0 = g.add1 = 1; g.em0 = g.em1 = 1; g.a = 0; g.s0 = g.s1 = 1; }
    if (f.glow) { f.glow.cell = 14; V.col(f.glow, 1.5, 0.42, 0.06); } if (f.glow2) { f.glow2.cell = 9; V.col(f.glow2, 0.9, 0.3, 0.06); }
    V.scorch(x, f.y, z, SPREAD * 0.95, 0.75, 45);
    for (let i = 0; i < (V.quest ? 6 : 14); i++) {            // 깨지는 순간 확 번지는 불
      const a = Math.random() * 6.283, s = 2 + Math.random() * 4, p = flame(x, f.y + 0.1, z, 1.1 + Math.random() * 0.9, 0.45 + Math.random() * 0.3);
      p.vx = Math.cos(a) * s; p.vz = Math.sin(a) * s; p.vy = 0.8; p.drag = 4;
    }
    G.puff(x, f.y + 0.2, z, 1, 0.6, 0.2, 10, 6);
    return f;
  };
  function flame(x, y, z, s, life) {
    const p = V.col(V.at(V.get(), x, y - 0.06, z), 1.75, 0.6, 0.085, 1.15, 0.2, 0.015);
    p.mode = 2; p.bot = 1; p.cell = 4 + ((Math.random() * 4) | 0); p.life = life; p.s0 = s * 0.62; p.s1 = s; p.str = 0.95 + Math.random() * 0.75; p.add0 = 0.55; p.add1 = 0.85; p.em0 = p.em1 = 1; p.a = 0.85; p.fin = 0.1; p.fout = 0.45; p.e1 = 0.4; p.rot = (Math.random() - 0.5) * 0.3; p.ck = 1;
    return p;
  }
  G.flameAt = flame;                                          // 화염병 심지의 작은 불(nade.js)

  /* 그 자리가 불타고 있는가. y를 주면 높이도 본다 */
  G.burning = function (x, z, y) {
    for (const f of fires) {
      if (!f.on) continue;
      const dx = x - f.x, dz = z - f.z;
      if (dx * dx + dz * dz > 21) continue;
      for (const c of f.C) if (c.ok && f.t > c.at && f.t < c.end && (x - c.x) * (x - c.x) + (z - c.z) * (z - c.z) < 0.72 && (y === undefined || (y > c.y - 0.6 && y < c.y + 1.5))) return true;
    }
    return false;
  };
  /* 봇이 불길로 들어서지 못하게 가장자리로 밀어낸다. 이미 안쪽이면 한 걸음씩만(순간 이동처럼 보이지 않게) */
  G.fireEdge = function (p, y, los) {
    let hit = false;
    for (const f of fires) {
      if (!f.on || f.t > LIFE - 1.2 || Math.abs(y - f.y) > 2.2) continue;
      const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz) || 0.01, r = f.r + 0.55;
      if (d >= r || (los && !los(f.x, f.y + 0.6, f.z, p.x, y + 0.6, p.z))) continue;      // 벽 너머에 있으면 밀지 않는다
      const k = Math.min(r - d, r - d > 0.5 ? 0.06 : 0.3) / d;
      p.x += dx * k; p.z += dz * k; hit = true;
    }
    return hit;
  };
  /* 연막이 덮은 불은 꺼진다 */
  G.douse = function (x, y, z, r) {
    for (const f of fires) if (f.on && Math.hypot(f.x - x, f.z - z) < r + SPREAD && Math.abs(f.y - y) < 4) { let left = 0; for (const c of f.C) if (c.ok) { if (Math.hypot(c.x - x, c.z - z) < r) c.end = Math.min(c.end, f.t + 0.4); if (c.end > f.t + 0.5) left++; } if (!left) f.t = Math.max(f.t, LIFE - 0.8); }
  };

  /* 피해: 던진 사람의 기기(봇이 던진 것은 방장)가 셈한다. 불은 조끼로 막지 못한다(팔다리로 친다) */
  function inside(f, x, y, z) {
    for (const c of f.C) if (c.ok && f.t > c.at && f.t < c.end && (x - c.x) * (x - c.x) + (z - c.z) * (z - c.z) < 0.7 && y > c.y - 0.6 && y < c.y + 1.4 && G.los(c.x, c.y + 0.5, c.z, x, y + 0.6, z)) return true;
    return false;
  }
  function hurt(f, dt) {
    const by = f.owner, mine = by === P, dm = DPS * dt, raw = dm / ((G.ZONE && G.ZONE.limb) || 1), N = G.net;
    if (f.ghost || !by) return;
    if (G.state === 'room') { if (mine) for (const t of G.dummies) if (t.alive && inside(f, t.x, t.y, t.z)) { G.damageNumber(t.x, t.y + 1.7, t.z, dm, false); G.hitTarget(t, dm, false); } return; }
    const w0 = G.hitW, d0 = G.hitDist;
    G.hitW = 'fire'; G.hitDist = Math.hypot(f.x - P.hx, f.z - P.hz);
    for (const b of G.bots) {
      if (!b.alive || b.hide || b.drop || (b !== by && G.mate(b, by)) || Math.abs(b.x - f.x) > 5 || Math.abs(b.z - f.z) > 5 || !inside(f, b.x, b.y, b.z)) continue;
      if (mine) { P.dealt += dm; G.applyHit(b, raw, 'limb'); const q = G.hitInfo.dmg; P.dealt += q - dm; if (q > 0) { G.damageNumber(b.x, b.y + 1.7, b.z, q, false); G.hitMarkT = 0.12; } }
      else G.hurtBot(b, raw, by, 'limb');
    }
    G.hitW = w0; G.hitDist = d0;
    for (const q of G.others) {
      if (!q.alive || !q.seen || G.mate(q, by) || !inside(f, q.x, q.y, q.z)) continue;
      if (mine) { G.applyHit(q, raw, 'limb'); P.dealt += dm; G.hitMarkT = 0.12; } else N.send({ t: 'hit', to: q.id, dmg: Math.round(dm), z: 'limb', bn: by.name, bx: N.r2(f.x), bz: N.r2(f.z) });
    }
    if (P.alive && G.state === 'play' && !P.vehicle && !(by !== P && G.mate(P, by)) && inside(f, P.hx, P.y, P.hz)) G.hurtPlayer(raw, mine ? { name: '자기 화염병', x: f.x, z: f.z } : by, mine ? '' : '화염병', 'limb');
  }

  G.updateFires = function (dt) {
    let best = null, bd = 1e9, cnt = 0;
    for (const f of fires) if (f.on) cnt++;
    if (!cnt) { V.glow(1, 0, 0, 0, 0, 0, 0); G.fireLight = null; return; }
    for (const f of fires) {
      if (!f.on) continue;
      f.t += dt;
      if (f.t >= LIFE) { free(f); continue; }
      const D = Math.hypot(f.x - P.hx, f.z - P.hz), fk = G.clamp(f.t * 3, 0, 1) * G.clamp((LIFE - f.t) / 2, 0, 1), fli = 0.82 + 0.12 * Math.sin(G.now * 13 + f.x) + 0.06 * Math.sin(G.now * 31 + f.z), sp = Math.min(SPREAD, 1.3 + f.t * 2.6);
      f.r = sp; f.flee.on = f.t < 1.6;
      if (f.glow) { f.glow.s0 = f.glow.s1 = sp * 2.15; f.glow.a = 0.55 * fk * fli; } if (f.glow2) { f.glow2.s0 = f.glow2.s1 = 5 + sp * 2.6; f.glow2.a = 0.42 * fk * fli; }
      const step = (V.quest ? 0.42 : 0.25) * (cnt > 2 ? 1.5 : 1) * (D > 70 ? 2 : 1), big = D > 70 ? 1.3 : 1;
      for (let i = 0; i < f.C.length; i++) {
        const c = f.C[i];
        if (!c.ok || f.t < c.at || f.t > c.end || (c.next -= dt) > 0) continue;
        c.next = step * (0.7 + Math.random() * 0.6);
        const e = Math.min(1, (c.end - f.t) * 0.9), j = 0.42;
        flame(c.x + (Math.random() - 0.5) * 2 * j, c.y, c.z + (Math.random() - 0.5) * 2 * j, (0.75 + Math.random() * Math.random() * (i < 7 ? 1.7 : 1.2)) * (0.45 + 0.55 * e) * big, 0.5 + Math.random() * 0.4).vy = 0.25;
        if (Math.random() < 0.55) {                            // 불꽃 사이를 메우는 낮은 불덩이
          const p = V.col(V.at(V.get(), c.x + (Math.random() - 0.5), c.y + 0.22, c.z + (Math.random() - 0.5), 0, 0.7, 0), 1.5, 0.42, 0.05, 0.7, 0.1, 0.01);
          p.life = 0.5; p.s0 = 0.75 * big; p.s1 = 1.25 * big * (0.5 + 0.5 * e); p.a = 0.5; p.fin = 0.15; p.fout = 0.7; p.e1 = 0.65; p.add0 = p.add1 = 0.7; p.em0 = p.em1 = 1; p.cell = i4(); p.rot = Math.random() * 6; p.vr = 1; p.gy = c.y - 0.2;
        }
      }
      if ((f.smokeT -= dt) <= 0 && f.t < LIFE - 0.6) {
        f.smokeT = V.quest ? 0.26 : 0.12;
        const c = f.C[(Math.random() * f.C.length) | 0];
        if (c.ok && f.t > c.at) { const p = V.col(V.at(V.get(), c.x, c.y + 0.9, c.z, 0, 1.7 + Math.random() * 0.6, 0), 0.075, 0.066, 0.06, 0.17, 0.165, 0.16); p.wind = 1.6; p.life = 2.9; p.s0 = 1.3; p.s1 = 4; p.a = 0.3; p.fin = 0.7; p.fout = 0.6; p.cell = i4(); p.rot = Math.random() * 6; p.vr = 0.3; p.e1 = 0.45; }
      }
      if (D < 60 && (f.emberT -= dt) <= 0) {
        f.emberT = V.quest ? 0.2 : 0.07;
        const c = f.C[(Math.random() * f.C.length) | 0];
        if (c.ok && f.t > c.at) { const p = V.col(V.at(V.get(), c.x, c.y + 0.4, c.z, (Math.random() - 0.5) * 0.8, 1.6 + Math.random() * 1.6, (Math.random() - 0.5) * 0.8), 3, 1.5, 0.4, 2, 0.5, 0.1); p.wind = 1.5; p.life = 0.9 + Math.random() * 0.8; p.s0 = 0.07; p.s1 = 0.03; p.cell = 13; p.add0 = p.add1 = 1; p.em0 = p.em1 = 1; }
      }
      if (G.audio.fire && D < 45 && (f.sndT -= dt) <= 0) { f.sndT = 0.5; G.audio.fire(D, G.panTo(f.x, f.z)); }
      if ((f.dmgT -= dt) <= 0) { f.dmgT += 0.35; hurt(f, 0.35); }
      if (f.on && D < bd) { bd = D; best = f; best.lk = fk * fli; }
    }
    if (best) { V.glow(1, best.x, best.y + 0.8, best.z, 2.2 * best.lk, 0.8 * best.lk, 0.18 * best.lk, 0.1); G.fireLight = best; }      // boom.js의 등이 가장 가까운 불길을 비춘다
  };
  const i4 = () => (Math.random() * 4) | 0;
  G.clearFires = function () { for (const f of fires) free(f); G.fireLight = null; };
})();
