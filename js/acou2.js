/* 잿빛 고리 · acou2 — 둘레에서 이어지는 싸움과 몸의 소리: 섬 저편의 총성, 차마다의 엔진(밟는 힘과 변속), 비행선, 폭풍의 벽, 바닥에 떨어지는 탄피, 숨과 짧은 목소리.
   봇과 탈것 파일을 고치지 않는다. 이미 있는 것(G.pings 총성 기록, G.vehicles, G.flight, G.zone, 사건)을 읽어 소리로 옮긴다
   A.say(갈래, 크기, 누구, 거리, 방향) 갈래: pain 윽 · work 읏 · puff 새는 숨 · sink 쓰러짐. 누구를 주지 않으면 나 */
(function () {
  'use strict';
  const G = window.G, A = G.audio, L = A.L, E = A.E, O = A.O, Q = G.isQuest, opt = A.set, go = A.go, jit = A.jit, C = A.C;
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ==== 섬 저편의 총성 ==== 봇의 총소리는 420 m 안에서만 불린다. 그보다 먼 싸움은 총성 기록을 보고 드문드문 낸다(1초에 서너 발까지).
     몇 초 늦게, 방향은 맞게, 크기는 들릴 듯 말 듯. 어느 쪽에서 싸우는지 귀로 안다 */
  const FAR = 420, MOST = 1500;
  let lastP = 0, tok = 4;
  A.farN = 0;
  function gunAt(x, z) { for (let k = 0; k < 2; k++) { const l = k ? G.others : G.bots; if (l) for (let i = 0; i < l.length; i++) if (l[i].x === x && l[i].z === z) return l[i].weapon || ''; } return ''; }
  function farOne(id, x, z, d, extra) {
    const F = G.foley, k = F.gunOf(id || 'rifle'); if (!k) return;
    const g = F.GUN[k], w = d / 1000; A.farN++;
    opt(1.9 * g.vol / (1 + Math.pow(d / 24, 1.18)), 'gun', 3, 'afar', 6); O.pos = true; O.see = extra ? '' : 'shot'; O.when = d / C + (extra || 0); O.rate = jit(0.05) * 0.96; O.lp = Math.max(420, 2300 / (1 + w * 2.2)); O.fade = 0.12; O.send = 0.1;
    L.known = true; L.who = null; L.x = x; L.z = z; L.y = Math.max(0, G.heightAt(x, z)) + 1.4; L.hid = 0; L.og = 1; L.olp = 20000; L.ox = L.oy = L.oz = 0; A.face(L.x, L.y, L.z);
    go('f.' + k);
  }
  function faraway(dt) {
    tok = Math.min(5, tok + dt * (Q ? 2.4 : 3.4));
    const P = G.pings; if (!P || !P.length) return;
    let nw = lastP;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; if (p.t > nw) nw = p.t; if (p.t <= lastP - 0.5) break;
      if (p.t <= lastP || tok < 1) continue;
      const d = Math.hypot(p.x - E.x, p.z - E.z); if (d < FAR || d > MOST) continue;
      if (Math.random() < d / 2600) continue;                 // 멀수록 몇 발은 바람에 묻힌다
      const id = gunAt(p.x, p.z), W = G.WEAPONS && G.WEAPONS[id]; tok--;
      farOne(id, p.x, p.z, d, 0);
      if (W && W.auto && tok >= 1 && Math.random() < 0.7) { tok--; farOne(id, p.x, p.z, d, 60 / (W.rpm || 600)); }      // 이어 쏘는 총은 두 발씩
    }
    lastP = nw;
  }

  /* ==== 탈것 ==== 차마다 회전수·기어·밟는 힘을 따로 셈한다. 속력이 붙으면 회전수가 오르다가 윗단으로 넘어가며 뚝 떨어진다.
     밟으면 밝고 크게(E.차), 떼면 먹먹하고 고르지 않게(E.차.c). 달려오면 높아지고 멀어지면 낮아진다 */
  const VK = { fourby: { idle: 0.6, top: 2.45, g: [6.5, 12, 18, 26], vol: 0.36, br: 1, wh: 0.05 }, truck: { idle: 0.55, top: 2, g: [4.5, 8.5, 13, 18, 25], vol: 0.42, br: 0.8, wh: 0.09 }, bike: { idle: 0.62, top: 3.1, g: [8, 14, 20.5, 31], vol: 0.3, br: 1.7, wh: 0.02 }, buggy: { idle: 0.6, top: 2.7, g: [7, 13, 19.5, 29], vol: 0.36, br: 1.3, wh: 0.06 } };
  const NV = Q ? 2 : 3, slot = []; for (let i = 0; i <= NV; i++) slot.push({ v: null, a: 'car' + i, b: 'carc' + i, w: 'carw' + i, rpm: 0, load: 0, gear: 0, sp: 0, sh: 0, d: 0, dop: 0, og: 1, olp: 20000, ox: 0, oy: 0, oz: 0, ot: -9, st: -9, kind: '' });
  A.carSlots = slot;
  const RUN = (v) => !v.dead && v.engine && (v.fuel === undefined || v.fuel > 0) && (v.driver || v.remote || Math.abs(v.speed || 0) > 0.4);
  let pick = 0;
  function choose() {
    const P = G.player, V = G.vehicles, live = A.game(); let own = null;
    if (V && live) { own = P.vehicle && !P.vehicle.dead && (P.vehicle.fuel === undefined || P.vehicle.fuel > 0) ? P.vehicle : null; }
    if (slot[0].v !== own) take(slot[0], own, true);
    for (let i = 1; i <= NV; i++) { const s = slot[i], v = s.v; if (v && (!live || v === own || !RUN(v) || Math.hypot(v.x - E.x, v.z - E.z) > 230)) take(s, null); }
    if (!V || !live) return;
    for (let i = 0; i < V.length; i++) {
      const v = V[i]; if (v === own || !RUN(v)) continue;
      const d = Math.hypot(v.x - E.x, v.z - E.z); if (d > 200) continue;
      let free = null, worst = null, have = false;
      for (let j = 1; j <= NV; j++) { const s = slot[j]; if (s.v === v) { have = true; break; } if (!s.v) free = free || s; else if (!worst || s.d > worst.d) worst = s; }
      if (have) continue;
      if (free) take(free, v); else if (worst && worst.d > d * 1.3) take(worst, v);
    }
  }
  function take(s, v, own) {
    s.v = v; if (!v) { hush(s); return; }
    const K = VK[v.kind] || VK.fourby; s.kind = VK[v.kind] ? v.kind : 'fourby'; s.sp = Math.abs(v.speed || 0); s.gear = 0; while (s.gear < K.g.length - 1 && s.sp > K.g[s.gear] * 0.95) s.gear++;
    s.rpm = K.idle; s.load = 0; s.dop = 0; s.sh = 0; s.ot = s.st = -9; s.d = Math.hypot(v.x - E.x, v.z - E.z); s.og = 1; s.olp = 20000; s.ox = s.oy = s.oz = 0;
    if (own && s.sp < 2) A.flat('starter', 0.3, 'eng', 6, 'eng', 1);
  }
  function hush(s) { A.lane(s.a, '', 0, 1, 0, 0, 0, 0, 'eng'); A.lane(s.b, '', 0, 1, 0, 0, 0, 0, 'eng'); A.lane(s.w, '', 0, 1, 0, 0, 0, 0, 'eng'); }
  const NAME = {}; for (const k in VK) NAME[k] = ['E.' + k, 'E.' + k + '.c'];
  function cars(dt, t, on) {
    if ((pick -= dt) <= 0) { pick = 0.2; choose(); }
    const paused = G.paused;
    for (let i = 0; i <= NV; i++) {
      const s = slot[i], v = s.v; if (!v) continue;
      const K = VK[s.kind], own = i === 0, h = cl(dt, 0.004, 0.1), sp = Math.abs(v.speed || 0), a = (sp - s.sp) / h; s.sp += (sp - s.sp) * Math.min(1, h * 14);
      const thr = v.thr ? Math.max(0, v.thr * ((v.speed || 0) < -0.3 ? -1 : 1)) : 0;                // 밟는 힘을 알려 주는 차는 그 값을, 아니면 빨라지는 정도를 쓴다
      s.load += (cl(Math.max(a / 60, thr * 0.75, sp > 3 && a > -4 ? 0.28 : 0), 0, 1) - s.load) * (1 - Math.exp(-h * 7));
      const g0 = s.gear;
      if (s.gear < K.g.length - 1 && s.sp > K.g[s.gear] * 0.95) { s.gear++; s.sh = 0.16; } else if (s.gear > 0 && s.sp < K.g[s.gear - 1] * 0.72) { s.gear--; s.sh = 0.08; }
      if (s.gear !== g0 && own) { opt(0.09, 'eng', 4, 'shf2', 1); O.rate = jit(0.08) * (s.kind === 'truck' ? 0.82 : s.kind === 'bike' ? 1.3 : 1); go('v.shift'); }
      if (s.sh > 0) s.sh -= h;
      const n = cl(s.sp / K.g[s.gear], 0, 1.05), want = K.idle + (K.top - K.idle) * n * (s.gear ? 1 : 0.9) + s.load * 0.18;
      s.rpm += (want - s.rpm) * (1 - Math.exp(-h * 8));
      const rn = s.rpm / K.top, ld = s.sh > 0 ? 0.1 : s.load;
      let vol = K.vol * (0.3 + 0.52 * rn + 0.32 * ld), lp = (750 + 3000 * rn + 2600 * ld) * K.br, d = 0;
      if (!own) {
        d = Math.hypot(v.x - E.x, (v.y || 0) + 0.8 - E.y, v.z - E.z);
        s.dop += (cl((d - s.d) / h / C, -0.1, 0.1) - s.dop) * Math.min(1, h * 6); s.d = d;
        if (G.now - s.ot > 0.25 || G.now < s.ot) {
          s.ot = G.now; L.known = true; L.who = v.driver && v.driver.x !== undefined ? v.driver : null; L.x = v.x; L.y = (v.y || 0) + 1; L.z = v.z; L.hid = 0; L.og = 1; L.olp = 20000; L.ox = L.oy = L.oz = 0; A.face(L.x, L.y, L.z); A.shade();
          s.og = Math.sqrt(L.og); s.olp = L.olp * 1.4; s.ox = L.ox; s.oy = L.oy; s.oz = L.oz;
          if (A.onHear && G.now - s.st > 0.3) { s.st = G.now; A.onHear('veh', L, vol * 2.1 / (1 + Math.pow(d / 20, 1.3)) * s.og, Math.min(lp, s.olp)); }
        }
        vol *= 2.1 / (1 + Math.pow(d / 20, 1.3)) * s.og * (1 - 0.3 * ((G.weather && G.weather.rain) || 0)) * (d > 190 ? cl((230 - d) / 40, 0, 1) : 1); lp = Math.min(lp, A.air(d) * 0.7, s.olp);
      }
      if (!on) continue;
      if (paused && G.solo) vol = 0;
      const N = NAME[s.kind], rate = s.rpm * (1 - s.dop), y = (v.y || 0) + 0.7, k1 = Math.sqrt(0.12 + 0.88 * ld), k2 = Math.sqrt(1 - ld * 0.9);
      A.lane(s.a, N[0], vol * k1, rate, lp, v.x + s.ox, y + s.oy, v.z + s.oz, 'eng', own);
      if (own || !Q || d < 25) A.lane(s.b, N[1], vol * 0.85 * k2, rate, lp * 0.7, v.x + s.ox, y + s.oy, v.z + s.oz, 'eng', own); else A.lane(s.b, '', 0, 1, 0, 0, 0, 0, 'eng');
      const wh = K.wh * cl(s.sp / 9, 0, 1) * (own ? 1 : 2 / (1 + d / 9)) * (0.5 + 0.5 * Math.min(1, rn));
      if (own || d < 30) A.lane(s.w, 'E.gear', wh, 0.35 + s.sp * 0.055, 2600, v.x, y, v.z, 'eng', own); else A.lane(s.w, '', 0, 1, 0, 0, 0, 0, 'eng');
    }
    if (on) { const o = slot[0], q = o.v && !(paused && G.solo) ? Math.pow(cl(o.sp / 24, 0, 1), 1.4) : 0; A.bed('road', 0.2 * q, 0.15, 0.7 + o.sp * 0.02, 900 + o.sp * 90); }
  }

  /* ==== 비행선과 폭풍의 벽 ==== */
  let shD = 0, shDop = 0;
  function ship(dt, on) {
    const F = G.flight, P = G.player; if (!on || !F) return;
    if (!F.vis || G.state !== 'play' || (G.paused && G.solo)) { A.lane('air1', '', 0, 1, 0, 0, 0, 0, 'eng'); return; }
    if (P.ride) { shD = 0; A.lane('air1', 'L.ship', 0.3, 1, F.open > 0.5 ? 2600 : 1100, 0, 0, 0, 'eng', true); return; }
    const d = Math.hypot(F.x - E.x, F.y - E.y, F.z - E.z); if (shD) shDop += (cl((d - shD) / Math.max(dt, 0.004) / C, -0.12, 0.12) - shDop) * Math.min(1, dt * 4); shD = d;
    A.lane('air1', 'L.ship', 0.95 / (1 + Math.pow(d / 70, 1.25)) * (A.roof ? 0.45 : 1), 1.02 - shDop, Math.min(A.air(d) * 1.3, A.roof ? 600 : 9000), F.x, F.y, F.z, 'eng');
  }
  function wall(on) {
    if (!on) return;
    const Z = G.zone; let v = 0, x = 0, z = 0, near = 0;
    if (Z && A.game() && !(G.paused && G.solo) && Z.r > 1) {
      const dx = E.x - Z.cx, dz = E.z - Z.cz, q = Math.hypot(dx, dz) || 1, in0 = Z.r - q;
      if (in0 > -14 && in0 < 170) { near = 1 - cl(in0, 0, 170) / 170; v = 0.34 * Math.pow(near, 1.7) * (Z.state === 'shrink' ? 1.35 : 1) * (in0 < 0 ? 1 + in0 / 14 : 1) * (A.roof ? 0.5 : 1); x = Z.cx + dx / q * Z.r; z = Z.cz + dz / q * Z.r; }
    }
    A.lane('wall', 'L.wall', v, 0.94 + 0.1 * near, (320 + 2600 * near * near) * (A.roof ? 0.5 : 1), x, E.y + 3, z, 'amb');
  }

  /* ==== 탄피 ==== 튀어나와 떨어지는 데 걸리는 시간만큼 뒤에, 발밑의 재질로 */
  const HARD = { stone: 'c.stone', glass: 'c.stone', metal: 'c.metal', wood: 'c.wood', water: '' }, CAL = { pistol: 1.12, revolver: 1, smg: 1.14, pdw: 1.2, rifle: 1, burst: 1.02, lmg: 0.96, dmr: 0.88, sniper: 0.8 }, SP = { x: 0, y: 0, z: 0 };
  let csT = -9;
  A.casing = function (id) {
    if (!A.live()) return;
    const t = A.M.ctx.currentTime, P = G.player, s = A.mySurf ? A.mySurf() : 'grass', n = HARD[s] === undefined ? 'c.dirt' : HARD[s];
    if (!n || t - csT < 0.07) return; csT = t;
    const tube = !CAL[G.foley.gunOf(id)], fx = E.fx, fz = E.fz;
    SP.x = E.x + E.rx * (0.7 + Math.random() * 0.6) - fx * 0.4; SP.y = P.y + 0.05; SP.z = E.z + E.rz * (0.7 + Math.random() * 0.6) - fz * 0.4;
    A.locate(SP, 1); opt((n === 'c.dirt' ? 0.05 : 0.085) * jit(0.2), 'step', 2, 'cas', 3); O.pos = true; O.when = (P.prone ? 0.14 : P.crouch ? 0.32 : 0.46) + Math.random() * 0.06; O.rate = (CAL[G.foley.gunOf(id)] || 0.66) * jit(0.06); O.lp = tube ? 2600 : 16000; O.send = 0.7;
    go(n);
  };

  /* ==== 목소리 ==== 여섯 가지 목소리 가운데 겉모습과 이름으로 고른다(머리가 길거나 치마를 입었으면 높은 쪽 셋에서). 말은 하지 않고, 자주 내지 않는다 */
  function tone(w) {
    const o = w || G.player; if (o.sndV !== undefined && w) return o.sndV;
    const K = w ? w.av && w.av.look : G.lookOf && G.profile ? G.lookOf(G.profile.look) : null, hi = !!K && (K.hat >= 5 || K.bottom === 2 || K.bottom === 5 || K.outfit === 6 || K.outfit === 8), v = (hi ? 3 : 0) + ((A.trait(w || (K ? { name: 'me' + (K.face || 0) + (K.hat || 0) } : null)) * 2.99) | 0);
    o.sndV = v; return v;
  }
  A.tone = tone;
  const CD = { pain: 2.4, work: 1.6, puff: 1.2, sink: 0.4 }, said = { pain: -9, work: -9, puff: -9, sink: -9 };
  let anyT = -9, fell = false;
  A.say = function (k, vol, who, dist, pan) {
    const t = G.now; if (Math.abs(t - anyT) < 0.55) return;
    if (who) { if (Math.abs(t - (who.sayT || -9)) < CD[k]) return; who.sayT = t; } else { if (Math.abs(t - said[k]) < CD[k]) return; said[k] = t; }
    anyT = t;
    const n = 'h.' + k + tone(who);
    if (who) A.play(n, vol, 5, 45, dist, pan, 5, 'vox', 2, 'step'); else { opt(vol, 'step', 5, 'myv', 2); O.rate = jit(0.05); O.send = 0.4; go(n); }
  };
  const mate = (b) => G.mate && G.player && G.mate(b, G.player);
  if (G.on) {
    G.on('hurt', (e) => { const P = G.player; if (!e || P.down || !(e.dmg > 6) || (e.by && e.by.isStorm)) return; A.say('pain', 0.09 + Math.min(0.07, e.dmg * 0.0014)); });
    G.on('hit', (e) => { const b = e && e.t; if (!b || b.x === undefined || e.kill || !(e.dist < 45) || Math.random() < 0.45) return; A.say('pain', 0.42, b, e.dist, G.panTo(b.x, b.z)); });
    G.on('kill', (e) => { const b = e && e.b; if (!b || b.x === undefined || !G.player) return; const d = Math.hypot(b.x - E.x, b.z - E.z); if (d < 40) A.say('sink', 0.34, b, Math.max(1, d), G.panTo(b.x, b.z)); });
    G.on('match', () => { lastP = G.now; tired = 0; fell = false; anyT = -9; for (const k in said) said[k] = -9; });
    G.on('title', () => { for (const s of slot) s.v = null; if (A.live()) for (const s of slot) hush(s); });
    G.on('init', () => { const f = G.ejectShell; if (f) G.ejectShell = function (id) { A.casing(id); return f.apply(this, arguments); }; });
  }

  /* ==== 숨 ==== 오래 뛰면 가빠지고, 멈추면 몇 번 몰아쉰다. 겨누며 숨을 참으면 들이쉬고, 놓으면 내쉰다 */
  let tired = 0, brT = 0, inn = true, held = false, ads = 0;
  A.tired = () => tired;
  function breath(dt, on) {
    const P = G.player; if (!P || G.state !== 'play' || !P.alive || P.vehicle || P.ride || G.frozen) { tired = Math.max(0, tired - dt * 0.1); return; }
    const sp = P.speed || 0, run = !P.air && sp > 5, k = 1 + 0.5 * A.load(P);
    tired = cl(tired + (run ? dt / 15 * k : P.swim && sp > 1 ? dt / 24 : -dt / (sp > 1 ? 13 : 8)), 0, 1);
    if (!on) return;
    const hi = tone(null) > 2 ? 'b' : 'a';
    if (!!P.holdB !== held) { held = !!P.holdB; opt(held ? 0.07 : 0.055, 'step', 4, 'brh', 1); O.rate = jit(0.05); go((held ? 'h.in.' : 'h.out.') + hi); brT = 0.9; inn = true; return; }
    if (held || A.under) return;
    if ((brT -= dt) > 0) return;
    const f = run ? (tired - 0.55) * 0.7 : tired - 0.3; if (f <= 0) { brT = 0.3; inn = true; return; }
    opt((0.02 + 0.06 * f) * (inn ? 0.75 : 1), 'step', 2, 'brh', 1); O.rate = jit(0.06) * (0.96 + 0.2 * f); O.fade = 0.12; O.send = 0.3; go((inn ? 'h.in.' : 'h.out.') + hi);
    brT = (inn ? 0.52 : 0.78) / (0.8 + 0.5 * f); inn = !inn;
  }
  function aimCloth() { const P = G.player, a = P && P.ads > 0.25 ? 1 : 0; if (a !== ads) { ads = a; if (a && G.state === 'play' && !G.inVR) { opt(0.06, 'step', 3, 'ads', 1); O.rate = jit(0.1); go('ads'); } } }

  /* ==== 남이 하는 일 ==== ambient.js가 맡은 발소리·장전·회복·착지 말고 나머지: 담을 짚고 넘기, 총 바꿔 들기, 수류탄 고리와 던지는 팔, 헤엄, 차에 타고 내리기, 머리 위로 활강해 오는 날개.
     상태가 바뀌는 순간만 본다. 가까이 있는 사람만 살피므로 거의 공짜다 */
  const AT = { x: 0, y: 0, z: 0 }, AIRM = 70;
  let sail = null, sailD = 0, sailV = 0, sailS = -9;
  const spot = (b, h) => { AT.x = b.x; AT.y = b.y + h; AT.z = b.z; return Math.max(0.7, Math.hypot(b.x - E.x, b.y + h - E.y, b.z - E.z)); };
  /* 지켜보는 동안의 발소리(경기 중의 발소리는 ambient.js가 낸다) */
  function walk(b, dt) {
    const v = b.speed || 0; if (v < 0.5 || b.air || b.down) return;
    b.fs = (b.fs || 0) + v * dt; if (b.fs < (b.prone ? 0.7 : 0.72 + v * 0.19)) return; b.fs = 0;
    const d = spot(b, 0.2); if (d > (b.prone ? 6 : b.crouch ? 9 : v > 4.4 ? 42 : 20)) return;
    if (b.prone) A.rustle(d, AT); else A.stepSnd(G.surfaceAt ? G.surfaceAt(b.x, b.y + 0.02, b.z) : 'grass', v > 4.4, d, AT, b.crouch ? 0.45 : 1);
  }
  function one(b, dt) {
    const dx = b.x - E.x, dz = b.z - E.z;
    if (dx > AIRM || dx < -AIRM || dz > AIRM || dz < -AIRM || !b.alive || b.hide) { b.sndW = undefined; b.sndC = !!b.ride || b.veh >= 0; return; }
    if (b.air && b.wk > 0.4 && !b.vault) { const d = Math.hypot(dx, b.y + 1.5 - E.y, dz); if (d < AIRM && d < sailD) { sailD = d; sail = b; } }
    const seat = !!b.ride || b.veh >= 0;
    if (seat !== !!b.sndC) { b.sndC = seat; const d = spot(b, 0.8); if (d < 34 && !(G.player.vehicle && G.player.vehicle === b.ride)) A.vehSound('door', d, AT, 1); }
    if (!seat && G.state === 'over') walk(b, dt);
    if (seat || dx > 26 || dx < -26 || dz > 26 || dz < -26) return;
    const v = !!b.vault;
    if (v !== !!b.sndJ) { b.sndJ = v; if (v) { const d = spot(b, 1); A.play('vault', 0.42, 6, 26, d, AT, 5, 'bvt', 3, 'step'); if (d < 14 && Math.random() < 0.4) A.say('work', 0.3, b, d, AT); } }
    if (b.sndW !== b.weapon) { if (b.sndW !== undefined && b.weapon) { const W = G.WEAPONS && G.WEAPONS[b.weapon], d = spot(b, 1.1); A.play(W && W.slot === 'side' ? 'eq.s' : 'eq.l', 0.3, 5, 18, d, AT, 4, 'bsw', 2, 'step'); } b.sndW = b.weapon; }
    if (b.swim && (b.speed || 0) > 0.4) { b.sndK = (b.sndK || 0) - dt; if (b.sndK <= 0) { b.sndK = 0.95; A.play('swim', 0.4, 6, 24, spot(b, 0.2), AT, 4, 'bswm', 2, 'step'); } }
  }
  function others(dt, on) {
    const me = G.player; if (!!me.down !== fell) { fell = !!me.down; if (fell) { said.sink = anyT = -9; A.say('sink', 0.13); } }      // 내가 쓰러질 때 새는 숨
    sail = null; sailD = 1e9;
    for (let k = 0; k < 2; k++) { const l = k ? G.others : G.bots; if (l) for (let i = 0; i < l.length; i++) one(l[i], dt); }
    if (!on) return;
    if (!sail) { if (sailV) { sailV = 0; A.lane('sail', '', 0, 1, 0, 0, 0, 0, 'step'); } return; }
    L.known = true; L.who = sail; L.x = sail.x; L.y = sail.y + 2; L.z = sail.z; L.hid = 0; L.og = 1; L.olp = 20000; L.ox = L.oy = L.oz = 0; A.face(L.x, L.y, L.z); A.shade();
    const sp = cl(Math.hypot(sail.speed || 8, sail.sinkV || 4) / 14, 0.5, 1.3);
    sailV = 0.62 * sp / (1 + Math.pow(sailD / 11, 1.4)) * L.og; const lp = Math.min(A.air(sailD) * 0.6, L.olp);
    if (A.onHear && G.now - sailS > 0.4) { sailS = G.now; A.onHear('act', L, sailV, lp); }
    A.lane('sail', 'L.sail', sailV, 0.85 + 0.2 * sp, lp, L.x + L.ox, L.y + L.oy, L.z + L.oz, 'step');
  }
  /* 상대가 던진다: 고리가 튕기는 소리와 팔이 바람을 가르는 소리. 가까이 숨은 상대가 무엇을 하려는지 귀로 안다 */
  if (G.on) G.on('init', () => {
    const f = G.throwNade; if (!f) return;
    G.throwNade = function (x, y, z, vx, vy, vz, owner) {
      const r = f.apply(this, arguments), P = G.player;
      if (r && owner !== P && G.state === 'play') { AT.x = x; AT.y = y; AT.z = z; const d = Math.max(0.7, Math.hypot(x - E.x, y - E.y, z - E.z)); if (d < 26) { A.play('k.pin', 0.4, 5, 20, d, AT, 5, 'bpin', 2, 'step'); A.play('swing', 0.3, 5, 26, d, AT, 4, 'mel', 3, 'step'); } }
      return r;
    };
  });

  A.each.push((dt, t, on) => {
    const game = A.game(); if (game) others(dt, on); else if (sailV) { sailV = 0; if (on) A.lane('sail', '', 0, 1, 0, 0, 0, 0, 'step'); }
    cars(dt, t, on); ship(dt, on);
    if (game) faraway(dt); if (G.state === 'play') breath(dt, on);
    if (on) { wall(on); aimCloth(); }
  });
})();
