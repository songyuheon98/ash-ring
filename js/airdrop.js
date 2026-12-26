/* 잿빛 고리 · airdrop — 보급 투하: 수송기가 섬을 가로지르며 낙하산 달린 상자를 떨군다. 다가가면 열리고 좋은 물자가 쏟아진다.
   신호총(flare.js)을 쏜 자리에는 특별 보급(G.callSpecial)이 온다: 줄무늬 기구가 바람을 타고 내려와 큰 금고 상자를 내려놓고 떠오른다. drops의 COUNT번부터가 특별 보급의 자리다.
   봇을 어떤 곳으로 부르는 일(G.steer·G.lure)도 여기 있다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, N = G.net, SIZE = G.cfg.SIZE;
  /* 섬이 크면 더 높이, 더 멀리서 오고 더 자주 떨군다(참가자 스물넷에 두 번, 마흔여덟에 다섯 번쯤. 구역이 한 번 줄 때 하나씩) */
  const BIG = SIZE > 1500, ALT = BIG ? 165 : 124, SPEED = BIG ? 56 : 44, RUN = BIG ? 560 : 330, TD = RUN / SPEED, FALL = BIG ? 8.5 : 7.5, COUNT = G.clamp(Math.round(((G.cfg.BOTS + 1) / 48) * 5), 2, 6);
  /* 특별 보급: 한 판에 다섯까지. T0 신호가 닿고 기구가 나타날 때까지, STOP 기구가 나타나는 높이, SINK 내려오는 빠르기 */
  const EXTRA = 5, T0 = 4, STOP = 150, SINK = 7.5, UP = 14;
  /* 상자에 담긴 것: 바닥에서 드문 총 하나를 부착물까지 단 채로, 그 총의 탄약 두 묶음, 3단계 조끼·헬멧, 회복 물품. [총, 달린 부착물, 비중] */
  const PRIZE = [['sniper', { sight: 'x4', muzzle: 'sup', mag: 'mag' }, 3], ['lmg', { sight: 'x2', muzzle: 'comp', grip: 'grip' }, 3], ['dmr', { sight: 'x4', muzzle: 'comp', mag: 'mag' }, 3], ['autoshot', { sight: 'dot', grip: 'grip', mag: 'mag' }, 2], ['burst', { sight: 'x2', muzzle: 'sup', grip: 'grip', mag: 'mag' }, 2], ['rifle', { sight: 'x2', muzzle: 'sup', grip: 'grip', mag: 'mag' }, 1]];
  const LOOT = ['vest3', 'med', 'drink', 'helm3', 'med', 'drink', 'ammo'];
  const drops = (G.airdrops = []);
  let plane, sched = 0, cur = null, spN = COUNT, spT = -99;
  let bigO = null, bigC = null;                                 // 특별 보급 상자: 연 모습, 닫힌 모습
  const wait = [];                                              // 차례를 기다리는 특별 보급 [x, z, 부른 이]

  G.initAir = function () {
    const GR = 0x7d8587, DK = 0x2c3136, OL = 0x5a6344, mat = new THREE.MeshLambertMaterial({ vertexColors: true }), parts = [
      ['cyl', GR, 0, 0, 0, 1.5, 15, 1.5, 1.5708], ['sph', GR, 0, 0, 7.5, 1.5, 1.5, 2.3], ['sph', GR, 0, 0.25, -7.5, 1.3, 1.2, 3.2], ['box', DK, 0, 0.75, 7.6, 1.7, 0.5, 1.2],
      ['box', GR, 0, 1.0, 0.6, 27, 0.32, 3.3], ['box', GR, 0, 0.7, -8.4, 9.5, 0.22, 2.1], ['box', GR, 0, 2.6, -8.8, 0.26, 3.8, 2.5], ['box', 0xf2542d, 0, 4.2, -8.9, 0.28, 0.6, 2.2]];
    for (const sx of [-7, -3.6, 3.6, 7]) parts.push(['cyl', DK, sx, 0.55, 1.7, 0.62, 2.8, 0.62, 1.5708], ['cyl', 0xb9c0c0, sx, 0.55, 3.15, 1.55, 0.04, 1.55, 1.5708]);
    plane = new THREE.Mesh(G.assemble(parts), mat); plane.visible = false; plane.frustumCulled = false; G.scene.add(plane);
    const crateG = G.assemble([['box', OL, 0, 0.65, 0, 1.3, 1.3, 1.3], ['box', DK, 0, 0.65, 0, 1.34, 0.12, 1.34], ['box', DK, 0, 1.24, 0, 1.34, 0.12, 1.34], ['box', DK, 0, 0.06, 0, 1.34, 0.12, 1.34],
      ['box', 0xe9e6dc, 0, 0.95, 0.655, 0.5, 0.16, 0.01], ['box', 0xe9e6dc, 0, 0.95, 0.655, 0.16, 0.5, 0.01], ['box', 0xe9e6dc, 0, 0.95, -0.655, 0.5, 0.16, 0.01], ['box', 0xe9e6dc, 0, 0.95, -0.655, 0.16, 0.5, 0.01]]);
    const chuteG = G.assemble([['dome', 0xf2542d, 0, 6.2, 0, 3.4, 2.6, 3.4], ['dome', 0xe9e6dc, 0, 6.24, 0, 2.2, 2.62, 2.2],
      ['bone', DK, 0.6, 1.3, 0.6, 2.9, 6.4, 2.9, 0.02], ['bone', DK, -0.6, 1.3, 0.6, -2.9, 6.4, 2.9, 0.02], ['bone', DK, 0.6, 1.3, -0.6, 2.9, 6.4, -2.9, 0.02], ['bone', DK, -0.6, 1.3, -0.6, -2.9, 6.4, -2.9, 0.02]]);
    const cm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const bigG = bigCrate(), ballG = balloon(); bigO = bigCrate(true); bigC = bigG;
    for (let i = 0; i < COUNT + EXTRA; i++) {
      if (i >= COUNT) { special(i, bigG, ballG, mat, cm); continue; }
      const g = new THREE.Group(), crate = new THREE.Mesh(crateG, mat), chute = new THREE.Mesh(chuteG, cm);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.4, 70, 0.4), new THREE.MeshBasicMaterial({ color: 0xff5a36, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      crate.castShadow = true; beam.position.y = 36; beam.visible = false;
      g.add(crate, chute, beam); g.visible = false; G.scene.add(g);
      const box = { x0: 0, x1: 0, y0: -999, y1: -999, z0: 0, z1: 0 };                 // 내려앉은 상자는 몸을 가린다
      G.boxes.push(box);
      drops.push({ i: i, on: false, g: g, chute: chute, beam: beam, box: box, x: 0, z: 0, a: 0, e: 0, gy: 0, y: 0, landed: false, opened: false, pt: 0 });
    }
  };
  /* ── 특별 보급의 모양 ── 짙은 남색과 흰색 줄무늬 기구, 금빛 모서리를 두른 큰 금고 상자(크기와 무늬로 여느 상자와 구별된다) */
  /* open: 연 뒤의 모습. 뚜껑이 뒤로 비스듬히 기대어 있고 속이 비었다 */
  function bigCrate(open) {
    const NV = 0x24384c, GD = 0xd8a93a, K = 0x1b1d1f, P2 = [['box', K, 0, 0.04, 0, 1.66, 0.08, 1.66]];
    if (!open) P2.push(['box', NV, 0, 0.8, 0, 1.6, 1.5, 1.6], ['box', GD, 0, 1.56, 0, 1.68, 0.06, 1.68], ['box', NV, 0, 1.62, 0, 1.3, 0.08, 1.3], ['box', GD, 0, 1.7, -0.3, 0.5, 0.05, 0.08], ['box', GD, 0, 1.7, 0.3, 0.5, 0.05, 0.08]);
    else {
      for (const a of [-1, 1]) P2.push(['box', NV, a * 0.77, 0.8, 0, 0.08, 1.5, 1.6], ['box', NV, 0, 0.8, a * 0.77, 1.6, 1.5, 0.08], ['box', GD, a * 0.79, 1.56, 0, 0.12, 0.06, 1.68], ['box', GD, 0, 1.56, a * 0.79, 1.68, 0.06, 0.12]);
      P2.push(['box', 0x39424a, 0, 0.5, 0, 1.46, 0.04, 1.46], ['box', 0x6b5536, -0.35, 0.62, 0.2, 0.5, 0.2, 0.7], ['box', NV, 0, 1.0, -1.16, 1.6, 0.1, 1.6, -1.12], ['box', GD, 0, 1.03, -1.24, 1.0, 0.06, 0.1, -1.12], ['box', GD, 0, 1.72, -0.82, 1.68, 0.14, 0.1, -1.12], ['box', GD, 0, 0.3, -1.52, 1.68, 0.14, 0.1, -1.12]);
    }
    for (const a of [-1, 1]) for (const b of [-1, 1]) P2.push(['box', GD, a * 0.79, 0.8, b * 0.79, 0.12, 1.5, 0.12]);
    for (let i = 0; i < 4; i++) { const a = i * 1.5708, c = Math.cos(a), t = Math.sin(a); P2.push(['cyl', GD, c * 0.81, 0.86, t * 0.81, 0.3, 0.03, 0.3, i % 2 ? 1.5708 : 0, 0, i % 2 ? 0 : 1.5708], ['cyl', K, c * 0.825, 0.86, t * 0.825, 0.2, 0.03, 0.2, i % 2 ? 1.5708 : 0, 0, i % 2 ? 0 : 1.5708]); }
    return G.assemble(P2);
  }
  function balloon() {
    const g = new THREE.SphereGeometry(1, G.isQuest ? 10 : 14, 9).toNonIndexed(), p = g.attributes.position, n = p.count, col = new Float32Array(n * 3), A = G.hexRGB(0x24507a), B = G.hexRGB(0xf0ece0), S = G.isQuest ? 10 : 14;
    for (let i = 0; i < n; i += 3) {
      const mx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, mz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, k = Math.floor(((Math.atan2(mz, mx) + 6.2832) / 6.2832) * S + 0.001) % 2, c = k ? A : B;
      for (let j = 0; j < 3; j++) { const y = p.getY(i + j), f = 0.72 + 0.28 * (y * 0.5 + 0.5), w = y < 0 ? 1 - 0.62 * y * y : 1; col[(i + j) * 3] = c[0] * f; col[(i + j) * 3 + 1] = c[1] * f; col[(i + j) * 3 + 2] = c[2] * f; p.setXYZ(i + j, p.getX(i + j) * 4.3 * w, 9.6 + y * 5 * (y < 0 ? 1.12 : 1), p.getZ(i + j) * 4.3 * w); }
    }
    g.computeVertexNormals(); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const ro = G.assemble([[0.78, 0.78], [-0.78, 0.78], [0.78, -0.78], [-0.78, -0.78]].map((q) => ['bone', 0x2c3136, q[0], 1.55, q[1], q[0] * 1.35, 4.6, q[1] * 1.35, 0.025]).concat([['cyl', 0x2c3136, 0, 4.5, 0, 1.55, 0.24, 1.55]]));
    const r = ro.index ? ro.toNonIndexed() : ro, out = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) { const a = g.attributes[k].array, b = r.attributes[k].array, m = new Float32Array(a.length + b.length); m.set(a); m.set(b, a.length); out.setAttribute(k, new THREE.BufferAttribute(m, 3)); }
    return out;
  }
  function special(i, bigG, ballG, mat, cm) {
    const g = new THREE.Group(), crate = new THREE.Mesh(bigG, mat), chute = new THREE.Mesh(ballG, cm), box = { x0: 0, x1: 0, y0: -999, y1: -999, z0: 0, z1: 0 };
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 90, 0.5), new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    crate.castShadow = true; beam.position.y = 46.6; beam.visible = false;
    g.add(crate, chute, beam); g.visible = false; G.scene.add(g); G.boxes.push(box);
    drops.push({ i: i, sp: true, on: false, g: g, crate: crate, chute: chute, beam: beam, box: box, x: 0, z: 0, a: 0, e: 0, gy: 0, y: 0, landed: false, opened: false, pt: 0, by: null });
  }
  G.resetAir = function () {
    sched = 0; cur = null; plane.visible = false; G.audio.plane(0);
    for (const d of drops) { d.on = false; d.g.visible = false; d.box.y0 = d.box.y1 = -999; d.landed = d.opened = false; d.chute.position.set(0, 0, 0); }
    spN = COUNT; spT = -99; wait.length = 0;
  };
  const grid = (x, z) => G.gridRef(x, z);
  /* 투하 하나를 시작한다(방장이 정해서 알리고, 받은 쪽도 같은 식으로 굴린다). e: 이미 지난 시간 */
  function begin(i, x, z, a, e, opened) {
    const d = drops[i];
    if (!d) return;
    Object.assign(d, { on: true, x: x, z: z, a: a, e: e || 0, gy: G.floorAt(x, z), landed: false, opened: !!opened, pt: 0 });
    d.g.visible = false; d.chute.visible = true; d.chute.position.set(0, 0, 0); d.beam.visible = false; d.box.y0 = d.box.y1 = -999;
    if (d.sp) { spN = Math.max(spN, i + 1); d.crate.geometry = opened ? bigO : bigC; return; }
    if (!e) { G.feed('보급 투하 · ' + grid(x, z) + ' 구역으로 수송기가 온다', 'zone'); G.audio.horn(); }
  }
  G.airState = () => drops.filter((d) => d.on).map((d) => [d.i, N.r2(d.x), N.r2(d.z), N.r2(d.a), N.r2(d.e), d.opened ? 1 : 0]);
  G.setAir = function (list) { G.resetAir(); for (const s of list || []) begin(s[0], s[1], s[2], s[3], s[4] || 0.01, s[5]); for (const s of list || []) if (s[0] < COUNT) sched = Math.max(sched, s[0] + 1); };
  N.handlers.air = (m) => { if (N.inMatch && !N.isHost) { begin(m.i, m.x, m.z, m.a, 0, 0); if (m.i < COUNT) sched = Math.max(sched, m.i + 1); } };      // 방장이 바뀌어도 같은 상자를 두 번 떨구지 않는다
  /* 방장·혼자: 구역이 줄어들기 시작할 때마다 다음 안전 구역 안의 땅에 투하 지점을 잡는다 */
  function schedule() {
    const Z = G.zone, prog = Z.phase * 2 + (Z.state === 'wait' ? 0 : 1);
    if (sched >= COUNT || prog < sched * 2 + 1) return;
    let x = Z.ncx, z = Z.ncz;
    for (let k = 0; k < 24; k++) {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * Z.nr * 0.7, cx = Z.ncx + Math.cos(a) * r, cz = Z.ncz + Math.sin(a) * r, h = G.heightAt(cx, cz);
      if (h > 1.5 && Math.hypot(cx, cz) > 26 && !G.pushOut({ x: cx, z: cz }, h, 1.4)) { x = cx; z = cz; break; }     // 비행선 바로 아래와 건물 속은 피한다
    }
    const a = Math.random() * 6.283, i = sched++;
    begin(i, x, z, a, 0, 0);
    if (N.isHost && N.live) N.send({ t: 'air', i: i, x: N.r2(x), z: N.r2(z), a: N.r2(a) });
  }
  /* 특별 보급을 부른다(판을 굴리는 쪽만). 신호를 쏜 자리 둘레의 트인 땅에 내린다. 한 판에 다섯까지. 앞의 것과 20초 안에 겹치면 뒤의 것이 그만큼 늦게 온다 */
  G.callSpecial = function (x, z, who) {
    if (G.puppet() || spN + wait.length >= COUNT + EXTRA) return false;
    if (G.now - spT < 20) { wait.push([x, z, who]); return true; }
    let bx = x, bz = z, bs = 1e9;
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * 6.283, r = 4 + k * 0.55, cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r, h = G.heightAt(cx, cz);
      if (h < 1.2) continue;
      let s = r + G.slopeAt(cx, cz).g * 30; if (G.under(cx, cz, 2.4)) s += 200; if (G.pushOut({ x: cx, z: cz }, h, 1.7)) s += 60;
      if (s < bs) { bs = s; bx = cx; bz = cz; }
      if (s < 12) break;
    }
    const a = Math.random() * 6.283, i = spN++;
    spT = G.now; begin(i, bx, bz, a, 0, 0); drops[i].by = who || null;
    if (N.isHost && N.live) N.send({ t: 'air', i: i, x: N.r2(bx), z: N.r2(bz), a: N.r2(a) });
    G.lure(bx, bz, 330, 0.55, 50, null);
    return true;
  };
  /* 봇 하나를 (x, z)로 보낸다. 싸우거나 달아나거나 폭풍을 피하는 봇은 그대로 둔다. 보냈으면 true */
  G.steer = function (b, x, z, sec, y) {
    const ai = b.ai;
    if (!ai || !b.alive || b.down || b.drop || b.ride || b.fall || b.hide || b.target || b.mode !== 'roam' || ai.goal === 'flee' || ai.goal === 'zone' || b.hp < 45) return false;
    ai.goal = 'hunt'; ai.gx = ai.gyx = x; ai.gz = z; ai.gy = y === undefined ? G.floorAt(x, z) : y; ai.gT = G.now + sec; ai.it = null; ai.fail = false;
    return true;
  };
  /* 둘레 r m의 봇 가운데 share만큼을 그 둘레로 부른다. who와 같은 편은 빼고 */
  G.lure = function (x, z, r, share, sec, who) {
    let n = 0;
    for (const b of G.bots) {
      const d = Math.hypot(b.x - x, b.z - z);
      if (d > r || Math.random() > share || (who && (b === who || G.mate(b, who)))) continue;
      const a = Math.random() * 6.283, q = 5 + Math.random() * 9;
      if (G.steer(b, x + Math.cos(a) * q, z + Math.sin(a) * q, sec + d / 5)) n++;
    }
    return n;
  };
  function land(d) {
    const b = d.box, r = Math.hypot(d.x - P.hx, d.z - P.hz);
    d.landed = true; d.y = d.gy; d.g.position.set(d.x, d.gy, d.z); d.g.rotation.z = 0; if (!d.sp) d.chute.visible = false; d.beam.visible = !d.opened;
    const w = d.sp ? 0.84 : 0.67;
    b.x0 = d.x - w; b.x1 = d.x + w; b.z0 = d.z - w; b.z1 = d.z + w; b.y0 = d.gy; b.y1 = d.gy + (d.sp ? 1.6 : 1.3); d.up = G.now;
    G.puff(d.x, d.gy + 0.2, d.z, 0.5, 0.45, 0.35, 16, 4);
    if (r < 90) G.audio.clink(r * 0.3, G.panTo(d.x, d.z));
    if (G.puppet()) return;
    G.lure(d.x, d.z, d.sp ? 260 : 150, d.sp ? 0.7 : 0.45, 35, null);      // 가까운 봇은 상자 쪽으로 몰려든다
  }
  function open(d) {
    if (d.opened) return;
    d.opened = true; d.beam.visible = false; if (d.sp) d.crate.geometry = bigO;
    if (Math.hypot(d.x - P.hx, d.z - P.hz) < 30) G.audio.pickup();
    if (G.puppet()) return;                                     // 물자는 판을 굴리는 쪽이 떨군다
    const gun = () => { let r = Math.random() * PRIZE.reduce((a, b) => a + b[2], 0), Q = PRIZE[0]; for (const q of PRIZE) { Q = q; if ((r -= q[2]) <= 0) break; } return Q; };
    const L = [], add = (Q, n) => {
      const am = G.AMMO[G.WEAPONS[Q[0]].ammo], att = {};
      if (G.ATT_ON) for (const k in Q[1]) { const T = G.ATT[Q[1][k]]; if (T && T.fits.indexOf(Q[0]) >= 0) att[k] = Q[1][k]; }
      L.push([Q[0], { att: att }], [am.kind, { n: am.pack * n }]);
    };
    const A = gun(); add(A, d.sp ? 3 : 2);
    if (d.sp) { let B = gun(); for (let k = 0; k < 9 && B[0] === A[0]; k++) B = gun(); add(B, 3); }      // 특별 보급은 총이 두 자루, 회복과 수선도 넉넉하다
    for (const k of LOOT.concat(d.sp ? ['med', 'drink', 'bandage', G.lootExtra && G.lootExtra.patch ? 'patch' : 'med', G.lootExtra && G.lootExtra.patch ? 'patch' : 'drink'] : [], G.THROW_ON ? ['fire', 'smoke'] : [])) L.push([k]);
    const w = d.sp ? 1.7 : 1.45;
    L.forEach((q, j) => {                                       // 상자를 두 겹으로 둘러 겹치지 않게 놓는다
      const a = (j / L.length) * 6.283 + 0.2, R = w + (j % 2) * 0.62, x = d.x + Math.cos(a) * R, z = d.z + Math.sin(a) * R;
      G.dropItem(q[0], x, z, Object.assign({ y: G.standAt(x, z, d.gy + 0.4) }, q[1]));
    });
  }
  N.handlers.copen = (m) => { const d = drops[m.i]; if (d && d.on && (N.inMatch || N.isHost)) open(d); };

  /* 기구: 바람을 타고 비스듬히 내려와 상자를 놓고, 줄을 끊고 떠오른다. 내려앉은 뒤의 일은 아래 updateAir가 맡는다(true) */
  function floatDown(d, now) {
    const t = d.e - T0;
    if (t < 0) return false;
    if (!d.landed) {
      const y = Math.max(d.gy, d.gy + STOP - t * SINK), k = (y - d.gy) / STOP;
      d.y = y; d.g.visible = true;
      d.g.position.set(d.x - Math.sin(d.a) * k * 95 + Math.sin(now * 0.5 + d.i) * 0.4, y, d.z - Math.cos(d.a) * k * 95); d.g.rotation.z = Math.sin(now * 0.8 + d.i) * 0.035;
      if (y <= d.gy) land(d);
      return false;
    }
    const u = d.e - T0 - STOP / SINK;                             // 떠오르는 기구
    if (d.chute.visible) { if (u > UP) { d.chute.visible = false; d.chute.position.set(0, 0, 0); } else { const h = u * 2 + u * u * 0.55; d.chute.position.set(Math.sin(d.a) * u * 3.2, h, Math.cos(d.a) * u * 3.2); } }
    return true;
  }
  G.updateAir = function (dt, now) {
    let vol = 0;
    if (!G.simLive() || G.state === 'room' && !(N.isHost && N.live)) { G.audio.plane(0); return; }
    if (!G.puppet()) { schedule(); if (wait.length && G.now - spT >= 20) { const w = wait.shift(); G.callSpecial(w[0], w[1], w[2]); } }
    plane.visible = false;
    for (const d of drops) {
      if (!d.on) continue;
      d.e += dt;
      if (d.sp && !floatDown(d, now)) continue;
      if (!d.sp && d.e < TD * 2) {                                       // 수송기: 투하 지점을 지나 섬 밖으로 빠져나간다
        const s = (d.e - TD) * SPEED;
        plane.visible = true; plane.position.set(d.x + Math.sin(d.a) * s, ALT + 3, d.z + Math.cos(d.a) * s); plane.rotation.y = d.a;
        vol = Math.max(vol, G.clamp(0.42 / (1 + Math.hypot(plane.position.x - P.hx, ALT - P.hy, plane.position.z - P.hz) / 90), 0, 0.3));
      }
      if (!d.sp && d.e < TD) continue;
      d.g.visible = true;
      if (!d.landed && !d.sp) {                                          // 낙하산을 펴고 초속 7.5 m로 내려온다
        d.y = Math.max(d.gy, ALT - (d.e - TD) * FALL);
        d.g.position.set(d.x + Math.sin(now * 0.7 + d.i) * 0.5, d.y, d.z); d.g.rotation.z = Math.sin(now * 0.9 + d.i) * 0.06;
        if (d.y <= d.gy) land(d);
      } else if (!d.opened) {
        const bs = G.clamp(Math.hypot(P.hx - d.x, P.hz - d.z) / 60, 0.16, 1); d.beam.scale.set(bs, 1, bs);      // 가까이에서는 빛줄기를 가늘게
        if ((d.pt -= dt) <= 0) { d.pt = 0.12; if (d.sp) G.puff(d.x, d.gy + 1.7, d.z, 0.96, 0.94, 0.86, 2, 1.8); else G.puff(d.x, d.gy + 1.4, d.z, 0.95, 0.22, 0.16, 2, 1.4); }     // 붉은 연기
        if (G.state === 'play' && P.alive && Math.abs(P.y - d.gy) < 3 && Math.hypot(P.hx - d.x, P.hz - d.z) < (d.sp ? 2.8 : 2.5)) {
          open(d); G.feed(d.sp ? '특별 보급 상자를 열었다' : '보급 상자를 열었다', 'pick'); G.missionAdd('crate', 1);
          if (N.inGame()) N.send({ t: 'copen', i: d.i });
        }
      }
    }
    G.audio.plane(vol);
  };
})();
