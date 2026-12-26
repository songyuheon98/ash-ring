/* 잿빛 고리 · nade — 던지는 것 네 가지(수류탄·연막탄·섬광탄·화염병): PC는 T를 누르고 있으면 길과 떨어질 자리가 보인다(R 안전핀 뽑기, 오른쪽 클릭 살짝 던지기),
   VR은 가슴께에서 쥐고 던진다(그 자리에서 놓으면 다음 것으로 바뀐다). 튀고 구르다가 종류마다 제때 터진다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, V = G.vfx, MAX = 12, RAD = 8.5, H = 1 / 60, list = [], n = new THREE.Vector3(), O3 = new THREE.Object3D(), qt = new THREE.Quaternion(), qe = new THREE.Quaternion(), eu = new THREE.Euler();
  const o = new THREE.Vector3(), d = new THREE.Vector3(), v = new THREE.Vector3(), hv = new THREE.Vector3(), cam = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3();
  const tmp = { k: null, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, fuse: 3, hit: false, m: false };
  /* fuse 터지기까지(초), sp·up 던지는 빠르기와 위로 보태는 힘, soft·sup 살짝 던질 때, g 무게(떨어지는 빠르기), bnc 튀는 정도, vr 팔 힘 배율, ring 효과가 미치는 둘레(m, 떨어질 자리에 그린다) */
  const KIND = (G.THROW = {
    nade: { id: 'nade', i: 0, cnt: 'nades', name: '수류탄', fuse: 3.2, sp: 17, up: 3.6, soft: 7, sup: 2.6, g: 13, bnc: 0.38, vr: 1.7, ring: 6 },
    smoke: { id: 'smoke', i: 1, cnt: 'smokes', name: '연막탄', fuse: 4.2, rest: 1.1, sp: 15.5, up: 3.7, soft: 6.4, sup: 2.5, g: 13.5, bnc: 0.26, vr: 1.6, ring: 4.6 },
    flash: { id: 'flash', i: 2, cnt: 'flashes', name: '섬광탄', fuse: 1.7, sp: 18.5, up: 3.2, soft: 7.5, sup: 2.6, g: 12, bnc: 0.42, vr: 1.8, ring: 0 },
    fire: { id: 'fire', i: 3, cnt: 'fires', name: '화염병', fuse: 7, touch: true, sp: 14, up: 3.8, soft: 6.2, sup: 2.6, g: 14, bnc: 0.1, vr: 1.5, ring: 3.5 }
  }), ORDER = ['nade', 'smoke', 'flash', 'fire'];
  let mesh = null, over = null, arc = null, info = null, held = null, heldK = null, hist = [], beepT = 0, seq = 0, nextMs = -1e9, infoSig = '';
  const aim = { on: false, soft: false, cook: false, fuse: 0, k: null, t: 0, out: 0, land: 0 };      // out: 던진 뒤 손이 내려가는 동안(초)
  G.nadeMax = 4; G.nadeList = list; G.THROW_ON = true;
  if (G.CAP && G.CAP.fire === undefined) G.CAP.fire = 2;

  /* ── 가진 것 ── */
  const count = (k) => P[KIND[k].cnt] || 0;
  G.throwKinds = () => ORDER.filter((k) => count(k) > 0);
  const has = () => count('nade') + count('smoke') + count('flash') + count('fire') > 0;
  function cur() {                                            // 고른 것이 없으면 가진 것 가운데 다음 것
    let i = ORDER.indexOf(P.throwKind); if (i < 0) i = 0;
    for (let j = 0; j < 4; j++) { const k = ORDER[(i + j) % 4]; if (count(k) > 0) return k; }
    return null;
  }
  G.throwNext = function (quiet) {
    const now = performance.now();
    if (now - nextMs < 40) return false;                      // 단추 하나를 두 곳에서 듣고 있어도 한 칸만 넘어간다
    nextMs = now;
    const i = Math.max(0, ORDER.indexOf(P.throwKind));
    for (let j = 1; j < 4; j++) {
      const k = ORDER[(i + j) % 4];
      if (count(k) <= 0) continue;
      P.throwKind = k;
      if (aim.on && !aim.cook) { aim.k = KIND[k]; aim.t = 0; }
      if (quiet !== true) { G.feed('투척 · ' + KIND[k].name + ' ' + count(k) + '개', 'info'); if (G.audio.ui) G.audio.ui('click'); }
      return true;
    }
    return false;
  };
  function spend(k) { P[KIND[k].cnt] = Math.max(0, count(k) - 1); if (!count(k)) { const c = cur(); if (c) P.throwKind = c; } }

  G.initNades = function () {
    for (let i = 0; i < MAX; i++) list.push({ on: false, k: KIND.nade, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, age: 0, acc: 0, fuse: 3, owner: null, ghost: false, late: 0, spin: 0, ax: 0, hit: false, m: true, from: 0, n: 0, trail: 0 });
    mesh = G.nadeMesh(MAX + 2); G.scene.add(mesh);
    /* 겨눔 안내와 위험 표시는 한 벌로 그린다: 날아갈 길, 떨어질 자리, 효과 범위, 가까운 수류탄의 느낌표 */
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NV * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NV * 4), 4).setUsage(THREE.DynamicDrawUsage));
    over = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false }));
    over.renderOrder = 44; over.frustumCulled = false; over.visible = false; G.scene.add(over);
    /* 가까운 수류탄 쪽을 가리키는 노란 호(머리에 붙는다). 맞은 방향을 알리는 호와 색만으로 갈리지 않게 세 토막으로 끊어 그린다 */
    const pos = [];
    for (const a0 of [-0.3, -0.09, 0.12]) {
      const seg = new THREE.RingGeometry(0.36, 0.39, 6, 1, Math.PI / 2 + a0, 0.18).toNonIndexed().attributes.position.array;
      for (let i = 0; i < seg.length; i++) pos.push(seg[i]);
    }
    const ag = new THREE.BufferGeometry();
    ag.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    arc = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: 0xe2b53c, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false }));
    arc.position.z = -0.8; arc.renderOrder = 52; arc.frustumCulled = false; arc.visible = false;
    G.camera.add(arc);
    keys(); panel();
  };

  /* ── 움직임 ── 1/60초씩 끊어 셈하므로 미리 그린 길과 실제 길, 다른 사람 화면의 길이 같다 */
  function move(g, dt) {
    const K = g.k;
    g.vy -= K.g * dt;
    let rem = dt;
    for (let k = 0; k < 3 && rem > 1e-4; k++) {
      const sp = Math.hypot(g.vx, g.vy, g.vz);
      if (sp < 0.05) break;
      const dx = g.vx / sp, dy = g.vy / sp, dz = g.vz / sp, dist = sp * rem, t = G.rayWorld(g.x, g.y, g.z, dx, dy, dz, dist + 0.07);
      if (t >= dist + 0.07) { g.x += dx * dist; g.y += dy * dist; g.z += dz * dist; break; }
      const go = Math.max(0, t - 0.07);
      g.x += dx * go; g.y += dy * go; g.z += dz * go;
      G.hitNormal(g.x + dx * 0.07, g.y + dy * 0.07, g.z + dz * 0.07, n);
      g.hit = true;
      if (K.touch) { g.x += n.x * 0.12; g.y += n.y * 0.12; g.z += n.z * 0.12; return; }      // 화염병은 닿는 순간 깨진다
      const vn = g.vx * n.x + g.vy * n.y + g.vz * n.z;
      if (vn < 0) { const b = 1 + K.bnc; g.vx -= b * vn * n.x; g.vy -= b * vn * n.y; g.vz -= b * vn * n.z; }
      const fr = n.y > 0.5 ? 0.7 : 0.9;
      g.vx *= fr; g.vz *= fr;
      if (n.y > 0.5 && Math.abs(g.vy) < 1.3) g.vy = 0;
      if (g.m && sp > 3.5 && vn < -1.5) G.audio.clink(Math.hypot(g.x - P.hx, g.z - P.hz), G.panTo(g.x, g.z));
      rem = Math.max(0, rem - go / sp);
    }
  }
  /* 한 걸음 나아가고, 터질 때가 됐으면 true */
  function tick(g) {
    if (G.throwBump) G.throwBump(g, H);
    move(g, H); g.age += H; g.fuse -= H;
    return g.fuse <= 0 || (g.k.touch && g.hit) || (g.k.rest > 0 && g.age > g.k.rest && g.hit && g.vx * g.vx + g.vy * g.vy + g.vz * g.vz < 1.1);
  }

  /* 던진다. owner: 플레이어나 봇(피해를 계산하는 쪽), ghost: 남이 던진 것을 보여 주기만 한다. kind를 빼면 수류탄, fuse를 주면 남은 시간이 그만큼(미리 핀을 뽑았을 때) */
  G.throwNade = function (x, y, z, vx, vy, vz, owner, ghost, kind, fuse) {
    let g = null;
    for (const it of list) if (!it.on && !it.fire) { g = it; break; }
    if (!g) return null;
    const N = G.net, K = ORDER.includes(kind) ? KIND[kind] : KIND.nade;
    fuse = fuse > 0 ? Math.min(+fuse, K.fuse) : 0;
    x = N.r2(x); y = N.r2(y); z = N.r2(z); vx = N.r2(vx); vy = N.r2(vy); vz = N.r2(vz);
    g.on = true; g.k = K; g.x = x; g.y = y; g.z = z; g.vx = vx; g.vy = vy; g.vz = vz; g.t = g.fuse = fuse || K.fuse; g.late = 0; g.age = 0; g.acc = 0; g.hit = false; g.owner = owner || null; g.ghost = !!ghost; g.spin = Math.random() * 6; g.ax = Math.random() * 6; g.from = 0; g.n = 0; g.trail = 0;
    if (!ghost && N.sharing() && (owner === P || N.isHost)) {
      g.n = ++seq;
      const m = { t: 'nade', o: [x, y, z], v: [vx, vy, vz], n: g.n };
      if (K !== KIND.nade) m.k = K.id;                         // 예전 판은 k를 모르고 수류탄으로 그린다
      if (fuse > 0) m.f = N.r2(fuse);
      N.send(m);
    }
    return g;
  };
  G.throwKindAt = (kind, owner, ox, oy, oz, vx, vy, vz) => G.throwNade(ox, oy, oz, vx, vy, vz, owner, false, kind);
  /* 봇이 쓸 던지는 속도: 한 자리에서 다른 자리로 닿게 한다. 돌려주는 객체는 재사용한다 */
  const VEL = { x: 0, y: 0, z: 0, t: 0 };
  G.throwVel = function (kind, ox, oy, oz, tx, ty, tz) {
    const K = KIND[kind] || KIND.nade, T = G.clamp(Math.hypot(tx - ox, tz - oz) / 12, 0.7, 2.1);
    VEL.x = (tx - ox) / T; VEL.z = (tz - oz) / T; VEL.y = (ty - oy + 0.5 * K.g * T * T) / T; VEL.t = T;
    return VEL;
  };
  const netOk = (p) => !(G.solo || !(G.state === 'room' ? p && p.room : G.net.inMatch));
  const fin3 = (a) => Array.isArray(a) && a.length === 3 && a.every((q) => Number.isFinite(q));
  G.net.handlers.nade = (dd, p) => {
    if (!netOk(p) || !fin3(dd.o) || !fin3(dd.v)) return;
    const g = G.throwNade(dd.o[0], dd.o[1], dd.o[2], dd.v[0], dd.v[1], dd.v[2], null, true, dd.k, dd.f);
    if (g && dd.n) { g.from = dd.id; g.n = dd.n; }
  };
  /* 던진 쪽에서 정말로 터진 자리: 화면마다 조금 다르게 굴렀어도 연막과 불은 모두 같은 자리에 핀다 */
  G.net.handlers.npop = (dd, p) => {
    if (!netOk(p) || !fin3(dd.o)) return;
    for (const g of list) if (g.on && g.ghost && g.n === dd.n && g.from === dd.id) { g.x = dd.o[0]; g.y = dd.o[1]; g.z = dd.o[2]; pop(g); return; }
  };

  function pop(g) {
    const N = G.net;
    g.on = false;
    if (!g.ghost && g.n) { g.x = N.r2(g.x); g.y = N.r2(g.y); g.z = N.r2(g.z); if (N.sharing()) N.send({ t: 'npop', n: g.n, o: [g.x, g.y, g.z] }); }
    if (g.k === KIND.smoke) G.addSmoke(g.x, g.y, g.z);
    else if (g.k === KIND.flash) G.flashBang(g.x, g.y, g.z);
    else if (g.k === KIND.fire) G.addFire(g.x, g.y, g.z, g.owner, g.ghost);
    else boom(g);
  }
  /* 폭발 피해: 가까울수록 크고(한가운데 115), 벽이나 땅에 가려지면 없다. 갑판에서는 훈련 표적만 맞는다 */
  function boom(g) {
    const ox = g.x, oy = g.y + 0.35, oz = g.z, by = g.owner, mine = by === P, N = G.net;
    G.explode(g.x, g.y, g.z);
    if (g.ghost || !by) return;
    const at = (x, y, z) => { const r = Math.hypot(x - ox, y - oy, z - oz); return r < RAD && G.los(ox, oy, oz, x, y, z) ? 115 * Math.pow(1 - r / RAD, 1.3) : 0; };
    const mark = (t, dm) => { G.damageNumber(t.x, t.y + 1.7, t.z, dm, false); G.hitMarkT = 0.15; };
    /* 준 피해는 방탄에 막힌 몫을 뺀 값이다. 이 한 발로 판이 끝나도 결과에 들어가게 먼저 더하고 뒤에 고친다 */
    const hit = (t, dm) => { P.dealt += dm; G.applyHit(t, dm, 'blast'); const d = G.hitInfo.dmg; P.dealt += d - dm; if (d > 0) mark(t, d); };
    if (G.state === 'room') {
      if (mine) for (const t of G.dummies) { const dm = t.alive ? at(t.x, t.y + 1, t.z) : 0; if (dm > 1) { mark(t, dm); G.hitTarget(t, dm, false); } }
      return;
    }
    for (const b of G.bots) {
      const dm = b.alive && b !== by && !b.hide && !G.mate(b, by) ? at(b.x, b.y + 1, b.z) : 0;      // 같은 분대는 다치지 않는다
      if (dm <= 1) continue;
      if (mine) { G.missionAdd('nade', dm); hit(b, dm); } else G.hurtBot(b, dm * 0.7, by, 'blast');
    }
    for (const q of G.others) {
      const dm = q.alive && q.seen && !G.mate(q, by) ? at(q.x, q.y + 1, q.z) : 0;
      if (dm <= 1) continue;
      if (mine) hit(q, dm);
      else N.send({ t: 'hit', to: q.id, dmg: Math.round(dm * 0.7), z: 'blast', bn: by.name, bx: N.r2(ox), bz: N.r2(oz) });
    }
    if (G.boomVehicles) G.boomVehicles(ox, oy, oz, RAD, 115, by);
    const self = P.alive && G.state === 'play' && !(by !== P && G.mate(P, by)) ? at(P.hx, P.y + 1, P.hz) : 0;
    if (self > 1) G.hurtPlayer(self * 0.7, mine ? { name: '자기 수류탄', x: ox, z: oz } : by, mine ? '' : '수류탄', 'blast');
  }

  /* ── PC: 겨누고 던지기 ── */
  const can = () => P.alive && !P.down && has() && (G.state === 'play' || G.state === 'room') && !P.vehicle && P.healT <= 0 && !P.swim;
  /* 눈앞의 던지는 손에서 보는 쪽으로(팔 모형은 오른손으로 던진다). 살짝 던질 때는 더 낮은 곳에서 밀어 올린다 */
  function launch() {
    const K = aim.k, s = aim.soft;
    G.camera.getWorldPosition(o); G.camera.getWorldDirection(d);
    v.set(-d.z, 0, d.x).normalize();
    /* 벽에 바짝 붙어 있어도 손이 벽 너머로 나가지 않는다 */
    const sd = G.throwArm && G.throwArm() ? 0.16 : -0.14, hx = d.x * 0.35 + v.x * sd, hy = d.y * 0.35 - (s ? 0.34 : 0.08), hz = d.z * 0.35 + v.z * sd, hl = Math.hypot(hx, hy, hz) || 1, hk = Math.min(1, Math.max(0, G.rayWorld(o.x, o.y, o.z, hx / hl, hy / hl, hz / hl, hl + 0.1) - 0.1) / hl);
    o.x += hx * hk; o.y += hy * hk; o.z += hz * hk;
    const sp = s ? K.soft : K.sp;
    v.set(d.x * sp + (P.vx || 0) * 0.6, d.y * sp + (s ? K.sup : K.up), d.z * sp + (P.vz || 0) * 0.6);
  }
  function stop() { aim.on = false; aim.cook = false; aim.soft = false; }
  /* 던지지 못하게 됐을 때 거둔다. 핀을 뽑은 뒤였으면 발밑에 떨어진다 */
  function bail() {
    if (!aim.on) return;
    const live = aim.cook && (G.state === 'play' || G.state === 'room' || !P.alive) && count('nade') > 0, f = aim.fuse;
    stop(); aim.out = 0;
    if (live) { spend('nade'); G.throwNade(P.hx, P.y + 1, P.hz, 0, 0, 0, P, false, 'nade', Math.max(0.05, f)); }
  }
  function cast() {
    if (!aim.on) return;
    const K = aim.k, f = aim.cook ? Math.max(0.05, aim.fuse) : 0, soft = aim.soft;
    if (!can() || count(K.id) <= 0 || G.paused || G.invOpen) { bail(); return; }
    launch(); stop();
    spend(K.id); P.fireCd = Math.max(P.fireCd || 0, 0.35); aim.out = 0.32; aim.outSoft = soft;
    G.throwNade(o.x, o.y, o.z, v.x, v.y, v.z, P, false, K.id, f);
    if (G.audio.throwIt) G.audio.throwIt(soft); else G.audio.reload(false);
    G.emit('throw', K.id, soft);
  }
  /* on: 겨누기 시작(길이 보인다) / off: 던진다 */
  G.nadeCancel = function () { if (typeof bail === 'function') bail(); else { aiming = false; dots.visible = false; } };      // 창이 가려져 단추를 놓친 것은 던진 것으로 치지 않는다(desk.js)
  G.nadeAim = function (on) {
    if (!on) { cast(); return; }
    if (aim.on || !can() || G.inVR) return;
    const k = cur();
    if (!k) return;
    P.throwKind = k; aim.on = true; aim.k = KIND[k]; aim.soft = false; aim.cook = false; aim.t = 0; aim.out = 0; P.trig = false;
  };
  /* 안전핀을 미리 뽑는다: 손안에서 시간이 줄어든다. 수류탄만 된다 */
  G.nadeCook = function () {
    if (!aim.on || aim.cook || aim.k !== KIND.nade) return false;
    aim.cook = true; aim.fuse = aim.k.fuse; G.audio.clink(1, 0);
    return true;
  };
  G.throwSoft = function (on) { if (aim.on) aim.soft = !!on; };      // 터치·다른 조작에서 살짝 던지기로 바꿀 때
  function keys() {
    const code = (a, d) => (G.KEY && G.KEY[a]) || d, live = () => aim.on && !G.paused && !G.invOpen, eat = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
    window.addEventListener('keydown', (e) => {
      if (live() && !e.repeat) {
        if (e.code === code('reload', 'KeyR')) { eat(e); G.nadeCook(); return; }                       // 겨누는 동안 R은 장전이 아니라 안전핀
        if (e.code === code('swap', 'KeyQ') && !aim.cook) { eat(e); stop(); return; }                                 // Q: 도로 넣는다
      }
      if (e.code === code('throwNext', 'KeyY') && !e.repeat && !G.invOpen && !G.paused && !G.inVR && P.alive && !P.down && (G.state === 'play' || G.state === 'room') && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) G.throwNext();
    }, true);
    window.addEventListener('mousedown', (e) => {
      if (!live() || e.button === 1) return;
      eat(e);
      if (e.button === 2) aim.soft = true; else if (e.button === 0) cast();       // 왼쪽 클릭: 지금 던진다
    }, true);
    window.addEventListener('mouseup', (e) => { if (e.button === 2 && aim.on && aim.soft) { eat(e); cast(); } }, true);      // 오른쪽 단추를 떼면 살짝 던진다
    window.addEventListener('blur', bail);
  }

  /* ── VR ── 지도 든 손을 가슴께(머리 아래 15~75 cm, 몸에서 38 cm 안)에 두고 그립을 쥐면 고른 것을 꺼내 든다 */
  const chest = () => o.y - hv.y > 0.15 && o.y - hv.y < 0.75 && Math.hypot(hv.x - o.x, hv.z - o.z) < 0.38;
  G.nadeGrab = function (ctrl) {
    if (!ctrl || held || !can()) return false;
    ctrl.getWorldPosition(hv); G.camera.getWorldPosition(o);
    if (!chest() || G.grabbable(hv.x, hv.y, hv.z)) return false;
    const k = cur();
    if (!k) return false;
    P.throwKind = k; heldK = KIND[k]; held = ctrl; hist.length = 0;
    G.haptic('left', 0.6, 50);
    return true;
  };
  /* 그립을 놓으면 손이 움직이던 속도로 날아간다(팔 힘을 조금 보태 준다). 가슴께에서 가만히 놓으면 도로 넣고 다음 것으로 바꾼다 */
  G.nadeRelease = function () {
    if (!held) return;
    held.getWorldPosition(hv); G.camera.getWorldPosition(o);
    const K = heldK;
    held = null; heldK = null;
    if (!can() || count(K.id) <= 0) return;
    const a = hist[0], b = hist[hist.length - 1];
    v.set(0, 0, 0);
    if (a && b && b.t > a.t) v.set(b.x - a.x, b.y - a.y, b.z - a.z).multiplyScalar(1 / (b.t - a.t));
    if (v.length() < 0.6 && chest()) { G.haptic('left', 0.3, 30); G.throwNext(); return; }
    v.multiplyScalar(K.vr);
    if (v.length() > 24) v.setLength(24);
    spend(K.id);
    G.throwNade(hv.x, hv.y, hv.z, v.x, v.y, v.z, P, false, K.id);
    G.emit('throw', K.id, false);
  };

  /* ── 안내선 그리기 ── */
  const NV = 2400, PTS = 90, px = new Float32Array(PTS * 3);
  let vi = 0, pa = null, ca = null;
  function vert(x, y, z, r, g, b, a) { if (vi >= NV) return; const i = vi++; pa[i * 3] = x; pa[i * 3 + 1] = y; pa[i * 3 + 2] = z; ca[i * 4] = r; ca[i * 4 + 1] = g; ca[i * 4 + 2] = b; ca[i * 4 + 3] = a; }
  function quad(ax, ay, az, bx, by, bz, sx, sy, sz, r, g, b, a0, a1) {      // a에서 b로, 양옆으로 s만큼
    vert(ax - sx, ay - sy, az - sz, r, g, b, a0); vert(ax + sx, ay + sy, az + sz, r, g, b, a0); vert(bx + sx, by + sy, bz + sz, r, g, b, a1);
    vert(ax - sx, ay - sy, az - sz, r, g, b, a0); vert(bx + sx, by + sy, bz + sz, r, g, b, a1); vert(bx - sx, by - sy, bz - sz, r, g, b, a1);
  }
  function line(ax, ay, az, bx, by, bz, w, r, g, b, a0, a1) {              // 카메라를 바라보는 굵은 선
    const ux = bx - ax, uy = by - ay, uz = bz - az, tx = cam.x - ax, ty = cam.y - ay, tz = cam.z - az;
    let sx = uy * tz - uz * ty, sy = uz * tx - ux * tz, sz = ux * ty - uy * tx; const l = Math.hypot(sx, sy, sz) || 1;
    sx *= w / l; sy *= w / l; sz *= w / l;
    quad(ax, ay, az, bx, by, bz, sx, sy, sz, r, g, b, a0, a1);
  }
  const wide = (x, y, z, k) => Math.max(0.006, Math.hypot(x - cam.x, y - cam.y, z - cam.z) * k);
  function circle(x, y, z, r, seg, dash, w, a, ground) {
    const hy = (qx, qz) => (ground ? Math.max(0, G.heightAt(qx, qz)) : y) + 0.07;
    let ax = x + r, az = z, ay = hy(ax, az);
    for (let i = 1; i <= seg; i++) {
      const t = (i / seg) * 6.2832, bx = x + Math.cos(t) * r, bz = z + Math.sin(t) * r, by = hy(bx, bz);
      if (i % dash) { const k = wide(ax, ay, az, w); line(ax, ay, az, bx, by, bz, k * 2.1, 0.01, 0.02, 0.03, a * 0.75, a * 0.75); line(ax, ay, az, bx, by, bz, k, 1, 0.95, 0.72, a, a); }
      ax = bx; ay = by; az = bz;
    }
  }
  function drawArc() {
    launch();
    const g = tmp; g.k = aim.k; g.x = o.x; g.y = o.y; g.z = o.z; g.vx = v.x; g.vy = v.y; g.vz = v.z; g.age = 0; g.hit = false; g.fuse = aim.cook ? aim.fuse : aim.k.fuse;
    let m = 0, first = -1, done = false;
    for (let i = 0; i < PTS && !done; i++) {
      px[m * 3] = g.x; px[m * 3 + 1] = g.y; px[m * 3 + 2] = g.z; m++;
      for (let j = 0; j < 3 && !done; j++) { done = tick(g); if (g.hit && first < 0) first = m; }
      if (first > 0 && g.vx * g.vx + g.vz * g.vz + g.vy * g.vy < 0.06) break;
    }
    const off = Math.floor(G.now * 9) % 3;                    // 점선이 던지는 쪽으로 흐른다
    for (let i = 0; i < m; i++) {
      if (i && (i - off + 90) % 3 === 2) continue;
      const a = i * 3, e = i + 1 < m, bx = e ? px[a + 3] : g.x, by = e ? px[a + 4] : g.y, bz = e ? px[a + 5] : g.z, al = (first >= 0 && i >= first ? 0.4 : 0.95), a0 = i ? al : 0.15;      // 손에서 나가는 첫 마디는 늘 잇는다
      if (Math.abs(bx - px[a]) + Math.abs(by - px[a + 1]) + Math.abs(bz - px[a + 2]) < 0.02) continue;
      const w = wide(px[a], px[a + 1], px[a + 2], 0.0034);      // 밝은 하늘 앞에서도 보이게 짙은 테를 두른다
      line(px[a], px[a + 1], px[a + 2], bx, by, bz, w * 2.3, 0.01, 0.02, 0.03, a0 * 0.85, al * 0.85); line(px[a], px[a + 1], px[a + 2], bx, by, bz, w, 1, 0.95, 0.72, a0, al);
    }
    const ground = Math.abs(g.y - G.heightAt(g.x, g.z)) < 0.3, air = !g.hit;
    if (air) { const s = wide(g.x, g.y, g.z, 0.012); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785, c = Math.cos(a), q = Math.sin(a); line(g.x + rt.x * c * s + up.x * q * s, g.y + rt.y * c * s + up.y * q * s, g.z + rt.z * c * s + up.z * q * s, g.x + rt.x * c * s * 2.4 + up.x * q * s * 2.4, g.y + rt.y * c * s * 2.4 + up.y * q * s * 2.4, g.z + rt.z * c * s * 2.4 + up.z * q * s * 2.4, s * 0.28, 1, 0.95, 0.72, 1, 1); } }      // 공중에서 터지는 자리: X
    else {
      const s = G.clamp(wide(g.x, g.y, g.z, 0.02), 0.2, 0.7), y = g.y;
      circle(g.x, y, g.z, s, 20, 99, 0.003, 1, ground); circle(g.x, y, g.z, s * 0.28, 8, 99, 0.003, 1, ground);
      if (aim.k.ring) circle(g.x, y, g.z, aim.k.ring, 48, 3, 0.0022, 0.65, ground);      // 효과가 미치는 둘레
    }
    aim.land = Math.hypot(g.x - P.hx, g.z - P.hz); aim.air = air;
  }
  /* 수류탄이 떨어진 자리에 뜨는 표식: 느낌표가 든 동그라미. 풀과 벽 너머로도 보인다 */
  let wx = 0, wy = 0, wz = 0, ws = 1;
  const at = (a, b, k) => vert(wx + (rt.x * a + up.x * b) * ws, wy + (rt.y * a + up.y * b) * ws, wz + (rt.z * a + up.z * b) * ws, k ? 0.99 : 0.005, k ? 0.64 : 0.01, k ? 0.05 : 0.014, 1);
  const box = (x0, x1, x2, x3, y0, y1) => { at(x0, y0, 0); at(x1, y0, 0); at(x2, y1, 0); at(x0, y0, 0); at(x2, y1, 0); at(x3, y1, 0); };
  function drawWarn(g, s) {
    wx = g.x; wy = g.y + 0.3 + s * 0.6; wz = g.z; ws = s;
    for (let k = 0; k < 2; k++) for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.2832, b = ((i + 1) / 22) * 6.2832, r = k ? 0.4 : 0.47; at(0, 0, k); at(Math.cos(a) * r, Math.sin(a) * r, k); at(Math.cos(b) * r, Math.sin(b) * r, k); }
    box(-0.045, 0.045, 0.07, -0.07, -0.05, 0.27); box(-0.055, 0.055, 0.055, -0.055, -0.24, -0.13);
  }

  /* ── 겨누는 동안 가운데 아래에 뜨는 쪽지: 이름·남은 수·거리·누를 것, 핀을 뽑으면 남은 시간 막대 ── */
  function panel() {
    const st = document.createElement('style');
    st.textContent = '#thInfo{position:fixed;left:50%;top:67%;transform:translateX(-50%);pointer-events:none;text-align:center;font-weight:600;font-size:14px;line-height:1.5;color:#f6f4ea;background:rgba(12,18,22,.66);border-top:2px solid rgba(246,244,234,.8);padding:5px 14px 6px;white-space:nowrap}#thInfo.ck{border-top-color:#ffd23f}' +
      '#thInfo b{font-size:17px;letter-spacing:.02em}#thInfo small{display:block;font-size:12.5px;font-weight:500}#thInfo i{display:none;height:8px;margin:4px auto;width:180px;border:1px solid rgba(255,255,255,.75);background:rgba(8,14,18,.55)}#thInfo.ck i{display:block}#thInfo i u{display:block;height:100%;width:100%;background:repeating-linear-gradient(115deg,#ffd23f 0 7px,#c99412 7px 12px);transform-origin:left}';
    document.head.appendChild(st);
    info = document.createElement('div'); info.id = 'thInfo'; info.style.display = 'none';
    info.innerHTML = '<b></b><i><u></u></i><small></small>';
    const hud = document.getElementById('hud');
    if (hud && hud.parentNode) hud.parentNode.insertBefore(info, hud.nextSibling); else document.body.appendChild(info);
  }
  const keyName = (a, d) => (G.keyName ? G.keyName(a) : d) || d;
  const touch = window.matchMedia ? window.matchMedia('(pointer:coarse)') : { matches: false };
  G.throwHint = () => (aim.on && touch.matches ? '손을 떼면 던집니다' : aim.on ? keyName('throw', 'T') + ' 놓기 던지기 · 오른쪽 클릭 살짝' + (aim.k === KIND.nade && !aim.cook ? ' · ' + keyName('reload', 'R') + ' 핀 뽑기' : '') + (aim.cook ? '' : ' · ' + keyName('swap', 'Q') + ' 넣기') : '');
  function panelTick() {
    const sig = !aim.on ? '' : aim.k.id + count(aim.k.id) + aim.soft + aim.cook + Math.round(aim.land) + aim.air + (aim.cook ? Math.ceil(aim.fuse * 20) : '');
    if (sig === infoSig) return;
    infoSig = sig; info.style.display = aim.on ? '' : 'none';
    if (!aim.on) return;
    info.className = aim.cook ? 'ck' : '';
    const c = info.children;
    c[0].textContent = aim.k.name + ' ×' + count(aim.k.id) + (aim.soft ? ' · 살짝' : '') + ' · ' + Math.round(aim.land) + ' m' + (aim.air ? ' 공중' : '');
    if (aim.cook) c[1].firstChild.style.transform = 'scaleX(' + Math.max(0, aim.fuse / aim.k.fuse).toFixed(3) + ')';
    c[2].textContent = aim.cook ? '핀을 뽑았다 · ' + Math.max(0, aim.fuse).toFixed(1) + '초 뒤 폭발' : G.throwHint();
  }

  /* 손과 손에 든 것(PC): 눈앞 왼쪽. 겨누면 올라오고, 던지면 앞으로 뻗었다가 내려간다. 팔 모형(gun.js)이 던지는 손을 그리면 여기서는 그리지 않는다 */
  let cnt = 0;
  function inst(k, q, s) { O3.quaternion.copy(q); O3.scale.setScalar(s); O3.updateMatrix(); mesh.setMatrixAt(cnt, O3.matrix); mesh.userData.kind.array[cnt] = k; cnt++; }
  function hand(dt) {
    if (aim.out > 0) aim.out -= dt;
    if (G.inVR || (!aim.on && !(aim.out > 0))) return;
    aim.t += dt; if (G.ownThrow) { G.ownThrow(aim, dt); return; }
    const k = aim.on ? G.smooth(Math.min(1, aim.t / 0.2)) : 1, th = aim.on ? 0 : 1 - Math.max(0, aim.out) / 0.32, sf = aim.on ? aim.soft : aim.outSoft, sw = Math.sin(Math.min(1, th * 1.7) * 1.5708), dn = Math.max(0, th - 0.45) / 0.55;
    aim.sk = (aim.sk || 0) + ((sf ? 1 : 0) - (aim.sk || 0)) * Math.min(1, dt * 14);
    const jit = aim.cook ? Math.sin(G.now * 47) * 0.0022 : 0, bob = Math.sin(G.now * 2.1) * 0.004;
    const x = -0.185 + aim.sk * 0.03 + sw * 0.05 - dn * 0.1 + jit, y = -0.33 + k * (0.225 - aim.sk * 0.09) + bob + sw * (sf ? 0.08 : -0.01) - dn * dn * 0.42, z = -0.47 + (1 - k) * 0.08 + (aim.on && !sf ? 0.05 * k : 0) - sw * 0.2;
    G.camera.getWorldQuaternion(qt); O3.position.set(x, y, z).applyQuaternion(qt).add(cam);
    qe.setFromEuler(eu.set(0.12 + aim.sk * 0.5 - sw * (sf ? 0.1 : 0.5), 0.3 - sw * 0.15, 0.2 - aim.sk * 0.15 - sw * 0.75)); qt.multiply(qe);
    if (!G.arms) inst(4, qt, 1);                              // 팔과 던질 것은 gun.js가 그린다(arms.js가 없을 때만 여기서)
    if (aim.on) { if (!G.arms) inst(aim.k.i, qt, 1); if (aim.k === KIND.fire) wick(dt, 0.14); }
  }
  let wT = 0;
  function wick(dt, h, s) {                                      // 화염병 심지의 불: O3에 놓인 병의 위쪽 끝
    n.set(0, h, 0).applyQuaternion(O3.quaternion).add(O3.position); lit(dt, s);
  }
  function lit(dt, s) {                                         // n 자리에 불꽃 하나. s가 있으면 날아가는 병(크고 오래간다)
    if ((wT -= dt) > 0) return;
    wT = s ? 0.05 : 0.03;
    const p = G.flameAt(n.x, n.y, n.z, (0.06 + Math.random() * 0.03) * (s || 1), s ? 0.2 : 0.12); p.vy = 0.25; p.vx = P.vx || 0; p.vz = P.vz || 0;
  }

  G.updateNades = function (dt) {
    let near = null, nd = 14;
    cnt = 0; vi = 0;
    if (!pa) { pa = over.geometry.attributes.position.array; ca = over.geometry.attributes.color.array; }
    G.camera.getWorldPosition(cam); const e = G.camera.matrixWorld.elements; rt.set(e[0], e[1], e[2]); up.set(e[4], e[5], e[6]);
    if (G.state === 'room') { P.smokes = G.CAP.smoke; P.flashes = G.CAP.flash; P.fires = G.CAP.fire; }      // 갑판에서는 던지는 것도 줄지 않는다
    for (const g of list) {
      if (!g.on || g.fire) continue;
      g.acc += dt;
      let done = false;
      if (g.late > 0) done = true;
      while (g.acc >= H && !done) { g.acc -= H; done = tick(g); }
      g.t = g.fuse;
      if (done) {
        if (!g.ghost || !g.n || (g.late += dt) > 1.2) { pop(g); continue; }
        g.vx = g.vy = g.vz = g.acc = 0;                        // 남이 던진 것은 그 자리에 멈춰 터진 자리 알림(npop)을 잠깐 기다린다
      }
      const sp = Math.hypot(g.vx, g.vy, g.vz), a = g.acc;
      g.spin += dt * Math.min(18, sp * 1.6);
      O3.position.set(g.x + g.vx * a, g.y + g.vy * a + (sp < 0.4 ? 0 : 0.03), g.z + g.vz * a);
      qt.setFromEuler(eu.set(g.spin, g.ax + g.spin * 0.3, sp < 1.5 ? 1.45 : g.ax));
      inst(g.k.i, qt, 1.25);                                  // 날아갈 때는 조금 크게: 눈으로 좇기 쉽다
      if (g.k === KIND.fire) wick(dt, 0.17, 3.6);
      else if (g.k === KIND.smoke && g.age > 0.25 && (g.trail -= dt) <= 0) { g.trail = 0.05; const p = V.col(V.at(V.get(), g.x, g.y, g.z), 0.6, 0.62, 0.64); p.life = 0.8; p.s0 = 0.12; p.s1 = 0.6; p.a = 0.5; p.e1 = 0.6; p.cell = cnt & 3; p.rot = g.spin; p.wind = 1; }
      if (g.k !== KIND.nade && g.k !== KIND.flash) continue;
      const r = Math.hypot(g.x - P.hx, g.y - P.hy, g.z - P.hz);
      if (g.owner === P && (g.age < 0.9 || r > RAD + 1)) continue;      // 내가 던진 것은 발치에 남았을 때만 알린다
      if (r < nd) { nd = r; near = g; }
    }
    if (aim.on) {
      P.trig = false;
      if (!can() || G.inVR || G.invOpen) bail();              // 쓰러지거나 차에 타거나 배낭을 열면 거둔다
      else if (count(aim.k.id) <= 0) stop();                   // 겨누는 사이에 떨어졌다(버렸거나 남에게 줬다)
      else {
        if (aim.cook) {
          const w = Math.ceil(aim.fuse);
          if ((aim.fuse -= dt) <= 0) { launch(); stop(); spend('nade'); G.throwNade(o.x, o.y, o.z, 0, 0, 0, P, false, 'nade', 0.02); }      // 너무 오래 쥐고 있었다
          else if (Math.ceil(aim.fuse) < w) G.audio.dry();
        }
        if (aim.on) drawArc();
      }
    }
    hand(dt);
    if (held && (!P.alive || P.down || (G.state !== 'play' && G.state !== 'room'))) held = heldK = null;      // 쓰러지면 손에서 놓친다
    if (held) {
      held.getWorldPosition(hv);
      let h = null;                                           // 손의 자취: 지난 0.12초만 남기고, 빠진 칸은 다시 쓴다
      while (hist.length > 2 && G.now - hist[0].t > 0.12) { h = hist.shift(); if (hist.length > 2 && G.now - hist[0].t > 0.12) h = null; }
      h = h || { t: 0, x: 0, y: 0, z: 0 }; h.t = G.now; h.x = hv.x; h.y = hv.y; h.z = hv.z; hist.push(h);
      held.getWorldQuaternion(qt); O3.position.set(0, -0.02, -0.03).applyQuaternion(qt).add(hv); inst(heldK.i, qt, 1);
      if (heldK === KIND.fire) wick(dt, 0.14);
    }
    mesh.count = cnt; mesh.visible = cnt > 0;
    if (cnt) { mesh.instanceMatrix.needsUpdate = true; mesh.userData.kind.needsUpdate = true; }

    const hot = (G.nadeNear = near && P.alive && !(P.blindK > (G.inVR ? 0 : 0.25)) && (G.state === 'play' || G.state === 'room') ? near : null);
    arc.visible = !!hot && !(G.inVR && G.XU);                 // VR에서는 xrhud.js가 얼굴에 붙지 않은 활로 알린다
    if (hot) {                                        // 가까운 수류탄 쪽을 가리키고, 터질 때가 다가올수록 빠르게 삑삑거린다
      arc.rotation.z = G.angDiff(Math.atan2(P.fx, P.fz), Math.atan2(near.x - P.hx, near.z - P.hz));
      if ((beepT -= dt) <= 0) { beepT = 0.1 + Math.max(0, near.t) * 0.13; G.audio.dry(); }
      drawWarn(near, G.clamp(nd * 0.045, 0.16, 0.65) * (1 + 0.14 * Math.sin(G.now * 16)));      // 멀수록 크게 그려 같은 크기로 보이고, 깜빡이듯 커졌다 작아진다
    }
    over.visible = vi > 0;
    if (vi) { const A = over.geometry.attributes; over.geometry.setDrawRange(0, vi); A.position.updateRange.count = vi * 3; A.color.updateRange.count = vi * 4; A.position.needsUpdate = A.color.needsUpdate = true; }
    panelTick();
  };
  G.nadeAiming = () => aim.on;
  G.nadeHeld = () => !!held;
  G.throwPose = aim;                                          // 팔 모형을 그리는 쪽이 볼 수 있게: { on, soft, cook, fuse, k, out }
  G.resetNades = function () {
    for (const g of list) g.on = false;
    stop(); aim.out = 0; held = heldK = null; arc.visible = over.visible = mesh.visible = false; panelTick();
    G.resetBoom();
  };
  /* 불이 번지는 동안 봇이 피하도록 목록에 끼워 둔다(burn.js의 flee) */
  G.on('init', function () { for (const f of G.fires) list.push(f.flee); });
  G.on('match', function () { P.fires = 0; });                // FRESH()에 없는 값: 갑판에서 채운 것이 판으로 넘어가지 않게
  G.on('title', function () { G.resetNades(); });
})();
