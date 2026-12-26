/* 잿빛 고리 · net2 — 멀티플레이(2/4): 다른 사람과 방장의 봇을 매끄럽게 보여 준다. 받은 자리를 보낸 쪽의 시계로 늘어놓고, 전송이 들쭉날쭉한 만큼만 늦춰서 그 사이를 잇는다.
   소식이 끊기면 0.25초까지만 가던 대로 밀고, 다시 오면 어긋난 만큼을 천천히 메운다. 내 상태와 (방장이면) 봇들의 상태도 여기서 줄여 보낸다 */
(function () {
  'use strict';
  const G = window.G, N = G.net, P = G.player, C = G.netcode, F = C.F, lerp = G.lerp;
  const COLORS = [0x2f5d8a, 0x8a3b2e, 0x3f6b3a, 0xb08a2e, 0x7a4a6b, 0x4a4f7a];

  function tagTex(name) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(10,18,22,0.62)'; g.fillRect(0, 8, 256, 48);
    g.fillStyle = '#eef3f1'; g.font = "700 30px 'Gothic A1','Malgun Gothic',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(name, 128, 33, 240);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }
  /* 차림새(색 번호 다섯)를 받았으면 그대로, 아니면 접속 번호로 웃옷 색을 정한다 */
  function avatarFor(id, look) {
    const L = look ? G.lookOf(look) : null;
    return L ? G.makeAvatar(L.jacket, L) : G.makeAvatar(COLORS[id % COLORS.length]);
  }
  const blank = () => ({ t: 0, ts: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, f: 0, hp: 100, k: 0, v: -1, vx: 0, vz: 0, vw: 0, vs: 0, ok: true, key: false });
  /* 움직이는 것 하나의 기억: buf 받은 자리들, int 소식 사이(초), dl 늦춰 그리는 시간, ex·ey·ez 메울 어긋남 */
  const actor = () => ({ buf: [], R: C.memory(), int: 0.1, dl: 0, ex: 0, ey: 0, ez: 0, sx: 0, sy: 0, sz: 0, far: false, miss: 0, set: false, ev: [], sp: 0 });
  /* 보내는 쪽 하나의 시계: tt 그쪽 시각, off 가장 빨리 온 때의 차이, o 그것을 매끄럽게 따라간 값, jit 늦어지는 정도(0.18초가 넘는 부분은 조금만 기다리고 나머지는 가던 대로 밀어 그린다). lg·la는 최근 줄들의 늦은 정도와 그것이 온 때 */
  const source = () => ({ on: false, raw: 0, tt: 0, off: 0, o: 0, jit: 0.01, at: 0, lg: new Float32Array(96), la: new Float64Array(96), li: 0 });

  G.makeRemote = function (id, name, look) {
    const av = avatarFor(id, look);
    av.root.visible = false; G.scene.add(av.root);
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex(name), transparent: true, fog: false, toneMapped: false, depthWrite: false }));
    tag.position.y = 2.05; tag.scale.set(1.1, 0.275, 1); av.root.add(tag);
    const A = actor();
    return { id: id, name: name, isRemote: true, alive: false, out: false, room: false, ready: false, seen: false, watch: false, left: false, hid: false, away: 0, old: false, lv: 1, kills: 0, team: 100 + id, down: false, hp: 100, lookSig: look ? look.join() : '',
      av: av, g: av.root, tag: tag, A: A, buf: A.buf, S: source(), at: 0, veh: -1, deadT: 0, x: 0, y: 0, z: 0, hx: 0, hy: 0, hz: 0, yaw: 0, pitch: 0, speed: 0, crouch: false, prone: false, swim: false, lean: 0, air: false, glide: false,
      armor: 0, vestLv: 0, helm: 0, helmLv: 0, att: null, weapon: 'pistol', shotT: -9, ps: { speed: 0, veh: -1, headYaw: undefined } };
  };
  G.retag = function (p) { p.tag.material.map.dispose(); p.tag.material.map = tagTex(p.away ? p.name + ' · 끊김' : p.name); };
  /* 차림새가 바뀌었다: 캐릭터를 새로 만들어 갈아 끼운다 */
  G.relook = function (p, look) {
    const av = avatarFor(p.id, look), old = p.av;
    av.root.visible = old.root.visible; av.root.position.copy(old.root.position); av.root.rotation.copy(old.root.rotation);
    old.root.remove(p.tag); av.root.add(p.tag); G.scene.add(av.root); G.dropAvatar(old);
    p.av = av; p.g = av.root; p.lookSig = look.join();
  };
  G.freeRemote = function (p) { releaseVeh(p); p.tag.material.map.dispose(); G.dropAvatar(p.av); };
  G.releaseVeh = (p) => releaseVeh(p);
  function releaseVeh(p) {
    const v = G.vehicles[p.veh];
    if (v && v.driver === p) { v.remote = false; v.driver = null; v.speed = 0; if (v.seats && v.seats[0] === p) v.seats[0] = v.K ? 1 : null; G.placeVehicle(v, 0.016); }
    p.veh = -1;
  }

  /* ---- 받기 ---- */
  const TOP = new Float32Array(6);
  function tickSource(S, raw, now) {
    const gap = now - S.at;
    if (!S.on || gap > 4) { S.on = true; S.tt = now; S.off = S.o = 0; S.jit = 0.012; S.raw = raw; S.at = now; S.la.fill(-99); S.li = 1; S.lg[0] = 0; S.la[0] = now; return 1; }
    if (((raw - S.raw) & 4095) > 2300) return 2;             // 이미 받은 것보다 앞선 때의 줄이다(판을 다시 받을 때 온 마지막 온전한 줄): 시계가 한 바퀴 돈 것으로 잘못 알면 8초를 건너뛴다
    S.tt += ((raw - S.raw) & 4095) * 0.002; S.raw = raw; S.at = now;
    const lag = now - S.tt;
    S.lg[S.li] = lag; S.la[S.li] = now; S.li = (S.li + 1) % 96;
    /* 지난 6초에 온 줄(많아야 96개)로 잰다: 가장 빨리 온 것이 바탕, 스물에 하나쯤만 더 늦는 값이 늦은 정도다. 어쩌다 멈칫한 한 번 때문에 모두를 늦춰 그리지 않는다(그때는 가던 대로 밀어 그린다) */
    let lo = 1e9, n = 0, m = 0;
    for (let k = 0; k < 96; k++) if (now - S.la[k] < 6) { n++; if (S.lg[k] < lo) lo = S.lg[k]; }
    const keep = 1 + Math.min(5, Math.floor(n * 0.05));        // 이만큼은 늦어도 된다
    for (let k = 0; k < 96; k++) {
      if (now - S.la[k] >= 6) continue;
      const v = S.lg[k]; let i = m < keep ? m++ : v > TOP[0] ? 0 : -1;
      if (i < 0) continue;
      if (m <= keep && i === m - 1 && i > 0) { while (i > 0 && TOP[i - 1] > v) { TOP[i] = TOP[i - 1]; i--; } TOP[i] = v; }      // 작은 것부터 줄을 세워 둔다
      else { while (i < m - 1 && TOP[i + 1] < v) { TOP[i] = TOP[i + 1]; i++; } TOP[i] = v; }
    }
    S.off = lo; S.jit = Math.min(0.7, Math.max(0.004, TOP[0] - lo));
    return 0;
  }
  const SPARE = blank();
  /* 한 줄을 읽어 A에 쌓는다. 다음 자리(못 읽으면 -1) */
  function feed(A, s, i, ts) {
    const b = A.buf, q = b.length >= 12 ? b.shift() : b.length < 12 && A.pool && A.pool.length ? A.pool.pop() : blank(), j = C.read(A.R, s, i, q);
    if (j < 0 || !q.ok) { (A.pool = A.pool || []).push(q); return j; }
    const l = b[b.length - 1];
    q.t = G.now; q.ts = ts;
    if (l) {
      const gap = ts - l.ts;
      if (gap <= 0) { (A.pool = A.pool || []).push(q); return j; }
      if (gap > 1.8 * A.int && ++A.miss <= 2) {                 // 가만히 있던 것은 소식을 아낀다: 막 움직이기 시작했으면 그 직전까지 서 있던 것으로 친다
        const l2 = b[b.length - 2], still = !l2 || (Math.abs(l2.x - l.x) < 0.03 && Math.abs(l2.z - l.z) < 0.03 && Math.abs(l2.y - l.y) < 0.03);
        if (still && gap < 6) { const c = b.length >= 11 ? b.shift() : blank(); Object.assign(c, l); c.ts = ts - A.int; if (c.ts > l.ts) b.push(c); }
      } else { const g = Math.min(gap, 2); A.int += (g - A.int) * (A.miss > 2 ? 0.6 : g > A.int ? 0.3 : 0.1); if (gap <= 1.8 * A.int) A.miss = 0; }
    }
    b.push(q);
    return j;
  }
  const wipe = (A) => { A.buf.length = 0; A.set = false; A.ev.length = 0; A.int = 0.1; A.miss = 0; A.ex = A.ey = A.ez = 0; A.far = false; A.sp = 0; };
  N.wipe = (p) => { wipe(p.A); p.S.on = false; };

  function person(p, s, i, raw) {                              // 사람 한 줄
    const now = N.clock();
    const how = tickSource(p.S, raw, now);
    if (how === 2) return i;
    if (how) wipe(p.A);
    const n0 = p.buf.length, j = feed(p.A, s, i, p.S.tt), q = p.buf[p.buf.length - 1];
    if (!q || j < 0 || (p.buf.length === n0 && q.ts !== p.S.tt)) return j;
    p.at = now;
    const f = q.f, room = !!(f & F.deck);
    if (room !== p.room) { p.room = room; p.buf.length = 0; p.buf.push(q); p.A.set = false; if (room) { releaseVeh(p); p.watch = false; } N.changed(); }
    p.ready = room && !!(f & F.ready); p.down = !!(f & F.down) && !room; p.hp = q.hp; p.boost = q.k; p.hid = !!(f & F.away);
    p.sqPref = !!(f & F.squad);                                // (대기실에서) 분대전을 골라 두었다. 지휘자의 선택이 그 판의 방식이 된다
    if (p.away) { p.away = 0; G.retag(p); }
    if (room) { p.alive = false; p.out = p.left = false; }     // 갑판에 있다: 앞서 쓰러졌거나 나간 기록을 지운다(다시 뛰어들면 살아 있는 사람이다)
    else if ((f & F.alive) && !p.alive && !p.out) {
      p.alive = true; p.left = p.watch = false;
      if (!p.exp && N.live && N.inMatch) {                     // 판 도중에 뛰어든 사람: 참가자 수(결과 화면의 'n명 가운데')를 늘린다
        p.exp = now; G.matchTotal = (G.matchTotal || 0) + 1;
        if (G.sq.on && p.team !== P.team && !G.others.some((o) => o !== p && o.team === p.team) && !G.bots.some((b) => b.team === p.team)) G.sq.total++;
      }
      p.g.rotation.x = p.g.rotation.z = 0; }
    return j;
  }
  /* 봇들: 방장의 시계 하나로 온다 */
  const BS = source();
  G.netBots = () => { for (const b of G.bots) { if (b.nv) wipe(b.nv); else b.nv = actor(); b.nv.R.seq = -1; b.n0 = b.n1 = null; } BS.on = false; };
  function botLines(s, raw) {
    const how = tickSource(BS, raw, N.clock());
    if (how === 2) return;
    if (how) for (const b of G.bots) if (b.nv) wipe(b.nv);
    for (let i = 0; i < s.length;) {
      const b = G.bots[C.d1(s, i)], m = C.d1(s, i + 1);
      if (m < 0 || i + 1 + C.LEN[m] > s.length) return;
      if (b) { const A = b.nv || (b.nv = actor()); feed(A, s, i + 1, BS.tt); const n = A.buf.length; b.n1 = A.buf[n - 1] || null; b.n0 = A.buf[n - 2] || b.n1; b.hp = b.n1 ? b.n1.hp : b.hp; }
      i += 1 + C.LEN[m];
    }
  }
  /* 새 중계 서버가 묶어 보낸 자리들: a 사람들(번호 2, 시각 2, 줄), h 봇들의 시각, b 봇들(번호 1, 줄) */
  N.onStates = function (d) {
    if (G.solo) return;
    if (C.ok(d.a) && d.a) for (let i = 0, s = d.a; i + 5 < s.length;) {
      const p = N.peers[C.d2(s, i)], m = C.d1(s, i + 4);
      if (m < 0 || i + 4 + C.LEN[m] > s.length) break;
      if (p && !p.old) person(p, s, i + 4, C.d2(s, i + 2));
      i += 4 + C.LEN[m];
    }
    if (d.b && C.ok(d.b) && C.ok(d.h) && d.h.length === 2 && G.puppet()) { N.hbT = N.clock(); botLines(d.b, C.d2(d.h, 0)); }
  };
  /* 예전 중계 서버는 한 사람씩 그대로 전한다. 예전 판의 화면은 줄이지 않은 자리(p)를 보낸다: 판이 다르다고 적어 두고 넘긴다 */
  N.handlers.s = (d, p) => { if (p && !G.solo && C.ok(d.q) && d.q.length > 4) { if (person(p, d.q, 2, C.d2(d.q, 0)) < 0) N.bad.s = (N.bad.s || 0) + 1; } };
  N.handlers.B = (d) => { if (d.id === N.host && G.puppet() && C.ok(d.a) && C.ok(d.h)) botLines(d.a, C.d2(d.h, 0)); };

  /* ---- 잇기 ---- */
  const V = { x: 0, y: 0, z: 0 };
  function tangent(b, i, k, out) {                             // i번째 자리에서의 속도(앞뒤 자리의 기울기)
    const a = b[Math.max(0, i - 1)], c = b[Math.min(b.length - 1, i + 1)], T = c.ts - a.ts;
    if (T <= 0) { out.x = out.y = out.z = 0; return; }
    out.x = ((c.x - a.x) / T) * k; out.y = ((c.y - a.y) / T) * k; out.z = ((c.z - a.z) / T) * k;
  }
  const V2 = { x: 0, y: 0, z: 0 }, jump = (a, c) => { const dx = c.x - a.x, dy = c.y - a.y, dz = c.z - a.z, T = Math.max(0.05, c.ts - a.ts); return dx * dx + dy * dy + dz * dz > 25600 * T * T + 9; };      // 1초에 160 m보다 빠르면 순간 이동이다
  /* A의 지금 모습을 o에 적는다(x y z yaw pitch speed와 그때의 자리 A.cur). 쌓인 것이 없으면 false */
  function show(A, S, dt, o) {
    const b = A.buf, n = b.length, now = N.clock();
    if (!n) return false;
    const want = G.clamp(A.int * 1.1 + Math.min(S.jit * 1.05, 0.15 + S.jit * 0.2) + 0.01, 0.04, 1.8) + (S.off - S.o);
    if (!A.set) A.dl = want; else A.dl += G.clamp(want - A.dl, -(0.05 + (Math.abs(A.sx - P.hx) + Math.abs(A.sz - P.hz) > 220 ? 1.2 : 0.3) * Math.min(1, Math.max(0, A.dl - want) * 1.4)) * dt, 0.7 * dt);      // 멀어서 드물게 오던 것이 가까워지면 눈에 띄지 않는 곳에서 미리 지금에 가깝게 당긴다
    const rt = (A.rt = now - S.o - A.dl), last = b[n - 1];
    let x, y, z, yaw, pit, sp, c = last, run = false;
    if (rt >= last.ts || n === 1) {
      const a = b[n - 2], e0 = n > 1 ? rt - last.ts : 0, e = Math.min(0.25, Math.max(0, e0));
      x = last.x; y = last.y; z = last.z; yaw = last.yaw; pit = last.pitch; sp = 0;
      if (a && !jump(a, last) && !(last.f & F.away) && e0 < 1.2) {      // 소식이 늦다: 가던 대로 조금만 더 간다(점점 느려진다)
        const T = Math.max(0.03, last.ts - a.ts), k = (e - e * e * 1.6) / T, w = T > 0.6 ? 0.5 : 1;
        x += (last.x - a.x) * k * w; z += (last.z - a.z) * k * w; y += (last.y - a.y) * k * w * (last.f & F.air ? 1 : 0.4);
        sp = e < 0.25 ? Math.hypot(last.x - a.x, last.z - a.z) / T : 0; run = e > 0.02 && sp > 0.2;
      }
      A.k = 1; A.p0 = A.p1 = last;
    } else {
      let i = n - 1;
      while (i > 1 && b[i - 1].ts > rt) i--;
      const a = b[i - 1];
      c = b[i];
      const T2 = c.ts - a.ts, k = T2 > 0 ? G.clamp((rt - a.ts) / T2, 0, 1) : 1;
      if (jump(a, c)) { const q = k < 0.5 ? a : c; x = q.x; y = q.y; z = q.z; yaw = q.yaw; pit = q.pitch; sp = 0; A.ex = A.ey = A.ez = 0; }
      else {
        if (T2 > 0.12) {                                       // 드문 소식은 앞뒤 흐름에 맞춰 휘어진 길로 잇는다
          const k2 = k * k, k3 = k2 * k, h0 = 2 * k3 - 3 * k2 + 1, h1 = k3 - 2 * k2 + k, h2 = 3 * k2 - 2 * k3, h3 = k3 - k2;
          tangent(b, i - 1, T2, V); tangent(b, i, T2, V2);
          x = h0 * a.x + h1 * V.x + h2 * c.x + h3 * V2.x; z = h0 * a.z + h1 * V.z + h2 * c.z + h3 * V2.z; y = lerp(a.y, c.y, k);
        } else { x = lerp(a.x, c.x, k); y = lerp(a.y, c.y, k); z = lerp(a.z, c.z, k); }
        yaw = a.yaw + G.angDiff(a.yaw, c.yaw) * k; pit = lerp(a.pitch, c.pitch, k); sp = Math.hypot(c.x - a.x, c.z - a.z) / Math.max(0.03, T2);
      }
      A.k = k; A.p0 = a; A.p1 = c; if (k < 0.5) c = a;
    }
    if (A.set && A.far && !run) {                              // 밀어 둔 자리와 새로 온 자리가 어긋났다: 그 차이를 0.2초쯤에 걸쳐 메운다
      const dx = A.sx - x, dy = A.sy - y, dz = A.sz - z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < 49) { A.ex = dx; A.ey = dy; A.ez = dz; } else A.ex = A.ey = A.ez = 0;
    }
    A.far = run;
    if (A.ex || A.ey || A.ez) { const q = Math.exp(-11 * dt); if (!run) { A.ex *= q; A.ey *= q; A.ez *= q; } if (Math.abs(A.ex) + Math.abs(A.ey) + Math.abs(A.ez) < 0.004) A.ex = A.ey = A.ez = 0; x += A.ex; y += A.ey; z += A.ez; }
    A.sx = x; A.sy = y; A.sz = z; A.set = true; A.sp += (sp - A.sp) * (1 - Math.exp(-14 * dt));
    o.x = x; o.y = y; o.z = z; o.yaw = yaw; o.pitch = pit; o.speed = A.sp; A.cur = c;
    return true;
  }
  const slide = (S, dt) => { const d = S.off - S.o; S.o += Math.abs(d) > 0.6 ? d : G.clamp(d, -0.15 * dt, 0.15 * dt); };      // 기기가 잠들었다 깨는 등 시계가 크게 어긋났으면 기다리지 않고 바로 맞춘다
  /* 보이는 몸이 그 순간에 이르렀을 때 할 일(총성) */
  const due = (S, raw) => { let d = (raw - S.raw) & 4095; if (d > 2047) d -= 4096; return S.tt + d * 0.002; };
  N.soon = (p, d) => { if (!p.S.on || p.A.ev.length > 40) { N.showShot(p, d); return; } p.A.ev.push({ at: Math.min(due(p.S, d.ts), p.S.tt + 0.3), by: N.clock() + 0.7, d: d }); };
  N.soonBot = (b, d) => { if (!BS.on || !b.nv || b.nv.ev.length > 40) { N.showBotShot(b, d); return; } b.nv.ev.push({ at: Math.min(due(BS, d.ts), BS.tt + 0.3), by: N.clock() + 0.7, d: d }); };
  function events(A, who, fn) {
    const l = A.ev, now = N.clock();
    while (l.length && (A.rt >= l[0].at || now > l[0].by || !A.set)) fn(who, l.shift().d);
  }

  const S3 = { x: 0, z: 0 };
  function seatOf(p) {                                         // 동승석: 어느 차의 몇 번째 자리에 앉아 있는가
    p.sitV = null;
    if (p.veh < 0) for (const v of G.vehicles) if (v.seats) for (let i = 1; i < v.seats.length; i++) if (v.seats[i] === p) { p.sitV = v; p.sitI = i; return; }
  }
  let seatT = 0;
  /* 두 사람이 같은 순간에 같은 운전석에 앉았다: 먼저 접속한 사람이 몬다. 내가 비켜 줘야 하면 내리고 false, 내가 그대로 몰면 true */
  N.keepSeat = function (v, p) {
    if (N.id < p.id) return true;
    if (G.vehGetOff) G.vehGetOff(v); else G.tryVehicle();
    G.feed(p.name + ' · 먼저 탔다', 'info');
    return false;
  };
  /* 자세를 몇 프레임에 한 번 잡을까: 자세 잡기가 남을 그리는 셈의 열에 아홉이다. 내 등 뒤는 네 프레임에 한 번, 멀면 두세 프레임에 한 번. 조준하고 있을 때 앞에 있는 사람은 늘 매 프레임 */
  let beatP = 0;
  function rate(o, dP) {
    if (dP > 7 && P.alive && G.state === 'play' && (o.x - P.hx) * P.fx + (o.z - P.hz) * P.fz < dP * 0.1) return 4;
    return P.ads > 0.4 || dP < 60 ? 1 : dP < 160 ? 2 : 3;
  }
  G.updateRemotes = function (dt) {
    beatP++;
    const deck = G.state === 'room' || G.state === 'title', now = N.clock(), seats = (seatT -= dt) <= 0;      // 대기실(개인 대기실에서도 갑판에 모인 사람들이 보인다)
    if (seats) seatT = 0.25;
    for (const p of G.others) {
      slide(p.S, dt);
      if (!p.buf.length || G.solo || !show(p.A, p.S, dt, p)) { p.g.visible = false; p.seen = false; continue; }
      const A = p.A, c = A.cur, f = c.f, fresh = now - p.at < 4 || !!p.away || p.hid;
      const s0 = A.p0, s1 = A.p1;
      if (s1.v >= 0 && G.vehicles[s1.v] && !p.room && p.alive && !(P.vehicle === G.vehicles[s1.v] && P.vehicle.driver === P && N.keepSeat(P.vehicle, p))) {      // 차를 몰고 있다: 차도 같은 시각의 모습으로 옮긴다
        const v = G.vehicles[s1.v], a = s0.v === s1.v ? s0 : s1, k = A.k, q = 1 - Math.exp(-18 * dt);
        if (p.veh !== s1.v) { releaseVeh(p); p.veh = s1.v; v.remote = true; v.driver = p; v.net = v.bv = null; if (v.seats && v.K) v.seats[0] = p; }
        const e = A.far ? G.clamp(A.rt - s1.ts, 0, 0.25) : 0, sx = lerp(a.vx, s1.vx, k) + Math.sin(s1.vw) * s1.vs * e, sz = lerp(a.vz, s1.vz, k) + Math.cos(s1.vw) * s1.vs * e, far = Math.hypot(sx - v.x, sz - v.z) > 9;
        v.x = far ? sx : lerp(v.x, sx, q); v.z = far ? sz : lerp(v.z, sz, q); v.yaw += G.angDiff(v.yaw, a.vw + G.angDiff(a.vw, s1.vw) * k) * (far ? 1 : q); v.speed = lerp(a.vs, s1.vs, k);
        G.placeVehicle(v, dt);
        if (G.vehSeatPos && v.K) { const st = G.vehSeatPos(v, 0, S3); p.x = S3.x; p.z = S3.z; p.y = v.y + (st && st[3] !== undefined ? st[3] : 0); }
      } else if (p.veh >= 0) releaseVeh(p);
      if (seats) seatOf(p);
      if (p.sitV && p.sitV.seats[p.sitI] === p && G.vehSeatPos) { const st = G.vehSeatPos(p.sitV, p.sitI, S3); p.x = S3.x; p.z = S3.z; p.y = p.sitV.y + (st && st[3] !== undefined ? st[3] : 0); } else p.sitV = null;
      const sit = p.veh >= 0 || !!p.sitV;
      p.prone = !!(f & F.prone); p.crouch = !!(f & F.crouch) || sit; p.air = !!(f & F.air); p.glide = !!(f & F.glide); p.swim = !!(f & F.swim); p.lean = f & F.leanL ? -1 : f & F.leanR ? 1 : 0; p.ads = f & F.aim ? 1 : 0;
      p.hx = p.x; p.hz = p.z; p.hy = p.y + (p.down ? 0.55 : p.prone ? 0.35 : p.crouch ? 1.15 : p.swim ? 0.25 : 1.6);
      p.seen = fresh && !p.room && N.live;                      // 판 안에 있다(봇의 표적, 명중 판정 대상)
      events(A, p, N.showShot);
      p.g.visible = deck ? fresh && p.room : !p.room && p.fell && p.deadT < 9 && G.state === 'over' || N.live && N.inMatch && !p.room && (p.alive ? fresh : p.out && p.deadT < 9);      // fell: 마지막 사람이 쓰러져 판이 끝나도 쓰러지는 몸은 끝까지 보인다
      if (!p.g.visible) continue;
      p.g.position.set(p.x, p.y + (p.veh >= 0 && !G.vehPose ? 0.35 : 0), p.z); p.g.rotation.y = p.yaw;
      const dP = Math.hypot(p.x - P.hx, p.z - P.hz);
      G.lodDist(p.av, p.down ? 0 : dP);
      if (p.alive || p.room) { p.g.rotation.x = p.g.rotation.z = 0; pose(p, f, sit, dt, rate(p, dP)); if (sit && G.vehPose) G.vehPose(p.g, p.sitV || G.vehicles[p.veh], p.sitV ? p.sitI : 0); }
      else G.dropBody(p, dt);
    }
  };
  /* 자세: 받은 상태를 pmavatar.js가 아는 말로 옮긴다. 장전·치료는 켜진 순간부터 그 무기·물건의 시간만큼 흐른다 */
  function pose(p, f, sit, dt, q) {
    const s = p.ps, W = G.WEAPONS[p.weapon] || G.WEAPONS.pistol, rl = !!(f & F.reload), hl = !!(f & F.heal), busy = rl || hl || p.swim || p.down;
    s.speed = sit ? 0 : p.speed; s.crouch = p.crouch || p.down; s.prone = p.prone; s.air = p.air && !sit; s.glide = p.glide; s.swim = p.swim; s.lean = p.lean; s.slide = !!(f & F.slide); s.sit = sit; s.veh = p.veh; s.drive = p.veh >= 0; s.weapon2 = p.weapon2; s.alertBy = p.alertBy;
    s.down = p.down; s.revK = p.revK || 0; s.revT = f & F.revive ? 1 : 0; s.aim = !p.room && !busy && !(sit && p.veh >= 0) && (!!(f & F.aim) || p.speed < 4.6 || G.now - p.shotT < 1.2);
    s.pitch = Math.asin(G.clamp(p.pitch, -1, 1)); s.weapon = p.weapon; s.vestLv = p.vestLv; s.helmLv = p.helmLv; s.blindT = p.blindT || 0; s.meleeT = p.axT > 0 ? p.axT : 0;
    s.cheer = p.emo === 'cheer' && G.now < p.emoT; s.smile = s.cheer; s.low = s.cheer ? -1.05 : undefined;
    if (rl) { if (!(s.reloadT > 0)) { s.reloadMax = W.reload || 2; s.reloadT = s.reloadMax; } s.reloadT = Math.max(0.05, s.reloadT - dt); } else s.reloadT = 0;
    if (hl) { if (!(s.healT > 0)) { s.healKind = p.healKind || 'med'; s.healT = ((G.HEAL && G.HEAL[s.healKind]) || { t: 3 }).t; } s.healT = Math.max(0.05, s.healT - dt); } else s.healT = 0;
    if (q === 1 || (beatP + p.id) % q === 0) G.poseAvatar(p.av, s, dt * q);
  }

  /* 방장이 아닌 쪽의 봇: 받은 자리를 이어 그린다. 멀리 있는 것은 자세를 드물게 고친다 */
  let turn = 0;
  G.puppetBots = function (dt) {
    const vis = Math.min(1000, (G.scene.fog ? G.scene.fog.far : 320) + 30);
    slide(BS, dt); turn++;
    for (const b of G.bots) {
      const A = b.nv;
      if (!A || !show(A, BS, dt, b)) { b.g.visible = false; continue; }
      const f = A.cur.f, was = b.alive, on = !!(f & F.alive), dP = Math.hypot(b.x - P.hx, b.z - P.hz);
      /* 쓰러짐은 방장의 알림(bdead)과 상태 둘 다로 온다. 방장이 바뀌는 사이 어긋난 것은 새 방장의 말을 따른다 */
      if (on && !was && N.clock() - (b.nk || -99) < 2.5) b.offT = 0;      // 방금 쓰러졌다는 알림이 먼저 왔다: 늦춰 그리는 그 전의 '서 있던' 자리 때문에 다시 일어나지 않게 한다
      else if (was !== on) { b.offT = (b.offT || 0) + dt; if (b.offT > (on ? 0.6 : 0.35)) { b.alive = on; b.offT = 0; if (on) { b.g.rotation.set(0, b.yaw, 0); b.deadT = 0; } else b.deadT = 0; } } else b.offT = 0;
      b.crouch = !!(f & F.crouch); b.aim = !!(f & F.aim); b.air = !!(f & F.air); b.glide = !!(f & F.glide); b.prone = !!(f & F.prone); b.swim = !!(f & F.swim); b.lean = f & F.leanL ? -1 : f & F.leanR ? 1 : 0; b.slide = !!(f & F.slide); b.revT = f & F.revive ? 1 : 0;
      b.pitch = b.aim ? Math.asin(G.clamp(b.pitch, -1, 1)) : 0; b.down = b.alive && !!(f & F.down); b.hide = !!(f & F.hide); b.sit = !!(f & F.sit);
      const W = G.WEAPONS[b.weapon], rl = !!(f & F.reload), hl = !!(f & F.heal);
      if (rl) { if (!(b.reloadT > 0)) b.reloadT = b.reloadMax = (W && W.reload) || 2; b.reloadT = Math.max(0.05, b.reloadT - dt); } else b.reloadT = 0;
      if (hl) { if (!(b.healT > 0)) { b.healKind = b.healK || 'med'; b.healT = 4; } b.healT = Math.max(0.05, b.healT - dt); } else b.healT = 0;
      if (!was && b.alive) b.g.visible = true;
      events(A, b, N.showBotShot);
      b.g.position.set(b.x, b.y, b.z); b.g.rotation.y = b.yaw;
      G.lodDist(b.av, b.down ? 0 : dP);
      if (b.alive) {
        b.g.rotation.x = b.g.rotation.z = 0; b.g.visible = dP < vis && !b.hide;
        const e = rate(b, dP);
        if (b.g.visible && (turn + b.id) % e === 0) G.poseAvatar(b.av, b, dt * e);
      } else if (b.g.visible) { G.dropBody(b, dt); if (b.deadT > 9) b.g.visible = false; }
    }
  };

  /* ---- 보내기 ---- */
  const E = C.encoder(), me = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, f: 0, hp: 100, k: 0, v: -1, vx: 0, vz: 0, vw: 0, vs: 0 };
  let lastT = -9, lastN = -9;
  /* 내 상태를 1초에 열다섯 번까지. 가만히 있으면 반초에 한 번. full이면 (화면이 멈췄거나 막 돌아왔을 때) 온전한 줄로 바로 */
  N.sendState = function (full) {
    const room = G.state === 'room' && !G.solo, play = N.live && N.inMatch && G.state === 'play', now = N.clock(), v = P.vehicle;
    if (!room && !play) return;
    if (full ? now - lastT < 0.24 : now - lastT < (room ? 0.095 : 0.064)) return;
    lastT = now;
    const off = document.hidden || N.asleep;
    me.x = P.hx; me.y = P.y; me.z = P.hz; me.yaw = Math.atan2(P.fx, P.fz); me.pitch = G.clamp(G.lookY || 0, -1, 1); me.hp = Math.ceil(Math.max(0, P.hp)); me.k = P.boost || 0;
    me.f = (P.crouch && !P.prone ? F.crouch : 0) | (P.prone ? F.prone : 0) | (P.air ? F.air : 0) | (P.glide ? F.glide : 0) | (off ? F.away : 0) | (P.swim ? F.swim : 0) |
      (P.ads > 0.4 ? F.aim : 0) | (P.reloadT > 0 ? F.reload : 0) | (P.slideT > 0 ? F.slide : 0) | (P.lean < -0.35 ? F.leanL : P.lean > 0.35 ? F.leanR : 0) |
      (room ? F.deck | (G.room.ready ? F.ready : 0) | (G.opt.squad ? F.squad : 0) : (P.alive ? F.alive : 0) | (P.down ? F.down : 0) | (P.healT > 0 ? F.heal : 0) | (G.sq.revT > 0 ? F.revive : 0));
    me.v = v && v.driver === P ? v.id : -1;                    // 옆자리에 탄 사람은 차를 보내지 않는다(모는 쪽만)
    if (me.v >= 0) { me.vx = v.x; me.vz = v.z; me.vw = v.yaw; me.vs = v.speed; }
    const s = C.write(E, me, now, full);
    if (E.same && now - lastN < 0.45) return;                  // 그대로면 아낀다
    lastN = now;
    N.send({ t: 's', p: [Math.round(P.hx), Math.round(P.y), Math.round(P.hz)], f: me.f, q: C.e2(C.stamp(now)) + s });
  };
  /* 갑판을 떠났다: 판에도 갑판에도 없는 상태 한 줄 */
  N.goneState = () => { me.x = P.hx; me.y = P.y; me.z = P.hz; me.yaw = me.pitch = 0; me.f = 0; me.v = -1; return { t: 's', p: [Math.round(P.hx), Math.round(P.y), Math.round(P.hz)], f: 0, q: C.e2(C.stamp(N.clock())) + C.write(E, me, N.clock(), true) }; };
  N.fullState = () => { E.has = false; lastT = lastN = -9; };

  /* 방장: 봇들. 사람에게 가까울수록 자주(1초에 열 번에서 한 번 남짓까지), 가만히 있는 봇은 온전한 줄만 이따금 */
  const bs = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, f: 0, hp: 100, k: 0, v: -1 };
  let botT = -9, step = 0;
  N.fullBots = () => { for (const b of G.bots) if (b.ne) b.ne.has = false; botT = -9; };
  N.sendBots = function (force) {
    const now = N.clock();
    if (now - botT < 0.098 && !force) return;
    botT = now; step++;
    let a = '';
    for (const b of G.bots) {
      if (b.team === -2) continue;
      const ne = b.ne || (b.ne = C.encoder());
      let d2 = 1e12;
      if (N.inMatch) { const dx = b.x - P.hx, dz = b.z - P.hz; d2 = dx * dx + dz * dz; }
      for (const o of G.others) if (!o.room) { const w = o.vpT > now, dx = b.x - (w ? o.vpx : o.x), dz = b.z - (w ? o.vpz : o.z), q = dx * dx + dz * dz; if (q < d2) d2 = q; }
      /* 새 중계 서버는 받는 사람마다 가까운 봇만 자주 보내 준다: 여기서 또 줄이면 두 번 걸러져 어긋난다. 예전 서버일 때만 여기서 줄인다 */
      const every = N.rv || d2 < 25600 || (b.focT || 0) > now ? 1 : d2 < 122500 ? 2 : d2 < 640000 ? 4 : 8;
      bs.x = b.x; bs.y = b.y; bs.z = b.z; bs.yaw = b.yaw; bs.pitch = Math.sin(b.pitch || 0); bs.hp = Math.max(0, Math.ceil(b.hp || 0));
      bs.f = (b.alive ? F.alive : 0) | (b.crouch ? F.crouch : 0) | (b.aim ? F.aim : 0) | (b.air ? F.air : 0) | (b.glide ? F.glide : 0) | (b.down ? F.down : 0) | (b.hide ? F.hide : 0) | (b.ride ? F.sit : 0) | (b.prone ? F.prone : 0) | (b.swim ? F.swim : 0) |
        (b.reloadT > 0 || (b.ai && b.ai.rl > 0) ? F.reload : 0) | (b.healT > 0 ? F.heal : 0) | (b.revT > 0 ? F.revive : 0) | (b.lean < -0.35 ? F.leanL : b.lean > 0.35 ? F.leanR : 0);
      if (ne.has && ne.f === bs.f && (step + b.id) % every && now - ne.kt < C.KEYT) continue;
      if (!b.alive && ne.has && ne.f === bs.f && now - ne.kt < 5) continue;      // 쓰러진 봇은 5초에 한 번이면 된다
      const s = C.write(ne, bs, now, false);
      if (ne.same) continue;
      a += C.e1(b.id) + s;
    }
    N.send({ t: 'B', h: C.e2(C.stamp(now)), a: a });
  };
  N.handlers.vp = (d, p) => { if (p && Number.isFinite(d.x) && Number.isFinite(d.z)) { p.vpx = d.x; p.vpz = d.z; p.vpT = N.clock() + 3; } };      // 쓰러진 사람이 지켜보는 자리
  N.handlers.foc = (d) => { if (Array.isArray(d.b)) for (const i of d.b.slice(0, 8)) if (G.bots[i]) G.bots[i].focT = N.clock() + 1.5; };      // 조준경으로 보고 있는 봇

  /* 총성은 자리 여섯 수와 시각·무기를 글자로 줄인다 */
  let guns = null;
  const gunNo = (w) => { if (!guns) guns = Object.keys(G.WEAPONS).sort(); return guns.indexOf(w); };
  const p9 = (a) => C.e3(C.qp(a[0])) + C.e3(C.qh(a[1])) + C.e3(C.qp(a[2])), u9 = (s, i) => [C.up(C.d3(s, i)), C.uh(C.d3(s, i + 3)), C.up(C.d3(s, i + 6))];
  N.squeeze.shot = function (m) {
    const g = gunNo(m.w);
    if (g < 0 || g > 62 || !m.o || !m.h) return m;
    return { t: 'shot', c: p9(m.o) + p9(m.h) + C.e2(C.stamp(N.clock())) + C.e1(g) + C.e1(m.q > 0 && m.q < 1 ? Math.max(1, Math.round(m.q * 62)) : 63) };
  };
  N.stretch.shot = function (d) {
    if (d.c === undefined) return true;
    if (!C.ok(d.c) || d.c.length !== 22) return false;
    if (!guns) gunNo('');
    d.o = u9(d.c, 0); d.h = u9(d.c, 9); d.ts = C.d2(d.c, 18); d.w = guns[C.d1(d.c, 20)] || 'pistol';
    const q = C.d1(d.c, 21); if (q < 63) d.q = q / 62;
    return true;
  };
  N.squeeze.bshot = function (m) { const g = gunNo(m.w); return g < 0 || g > 62 || !m.h ? m : { t: 'bshot', c: C.e1(m.b) + p9(m.h) + C.e2(C.stamp(N.clock())) + C.e1(g) }; };
  N.stretch.bshot = function (d) {
    if (d.c === undefined) return true;
    if (!C.ok(d.c) || d.c.length !== 13) return false;
    if (!guns) gunNo('');
    d.b = C.d1(d.c, 0); d.h = u9(d.c, 1); d.ts = C.d2(d.c, 10); d.w = guns[C.d1(d.c, 12)] || 'pistol';
    return true;
  };
})();
