/* 잿빛 고리 · flare — 신호총: 드문 물건이고 한 발뿐이다. 하늘로 쏘면 밝은 불덩이가 천천히 내려오며 섬 어디서나 보이고, 잠시 뒤 그 자리로 특별 보급 기구가 내려온다(airdrop.js).
   누구에게나 보이므로 위험하다: 봇도 몰려든다. 불덩이의 자리는 쏜 때부터 흐른 시간만으로 정해져 모두에게 같다 (cans.js 다음에 읽는다) */
(function () {
  'use strict';
  const G = window.G, P = G.player, OR = 0xe8692c, K = 0x1b1d1f, ST = 0x9aa0a3, BR = 0xb08d3c;
  G.addLoot('flare', { name: '신호총', color: 0xff7a3c, cvd: 0xfff4c2, per: 2, keep: true, tip: '트인 하늘에 쏘면 특별 보급이 온다. 모두에게 보인다', v: 2.2, table: 0.7, k: 1.45, lie: 'side', big: true, beam: [2.4, 1.3, 300, 1], stock: ['flares', 1], cap: 1, side: 'drink', parts: [
    ['cyl', OR, 0, 0.03, -0.09, 0.03, 0.15, 0.03, 1.5708], ['cyl', K, 0, 0.03, -0.17, 0.034, 0.02, 0.034, 1.5708], ['by', K, 0, 0.022, 0.012, 0.036, 0.06, 0.07], ['by', OR, 0, -0.045, 0.035, 0.034, 0.11, 0.05, -0.28], ['box', ST, 0, 0.056, 0.046, 0.014, 0.03, 0.016, 0.5], ['cyl', BR, 0, 0.03, -0.012, 0.026, 0.012, 0.026, 1.5708],
    ['bone', K, 0, -0.012, -0.02, 0, -0.04, 0.0, 0.004], ['bone', K, 0, -0.04, 0.0, 0, -0.026, 0.022, 0.004]] });
  const F0 = G.foley;
  if (F0 && F0.def) F0.def('flareup', { ch: 2, dur: 2.2, sr: 32000, late: true }, (o) => { F0.nz(o, 0, 0.12, 0.9, 0.001, 0.03, 0, 1900, 500, 0.8); F0.tn(o, 0, 0.16, 0.8, 0.002, 0.04, 210, 70, 0.04, 0); F0.nz(o, 0.04, 1.9, 0.5, 0.05, 0.7, 1, 2600, 900, 0.9, 0.1); F0.tn(o, 0.05, 1.5, 0.12, 0.05, 0.6, 1700, 700, 0.9, 1); });

  /* ── 불덩이 ── 4초에 걸쳐 130 m까지 솟았다가 작은 낙하산에 매달려 24초 동안 천천히 내려온다 */
  const RISE = 4, LIFE = 28, TOP = 130, L = (G.flares = []);
  let tex = null;
  function glow() {
    if (tex) return tex;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 1, 32, 32, 32);
    q.addColorStop(0, '#fffdf0'); q.addColorStop(0.13, '#fff0b8'); q.addColorStop(0.2, 'rgba(255,120,16,1)'); q.addColorStop(0.34, 'rgba(246,72,8,0.92)'); q.addColorStop(0.52, 'rgba(240,84,20,0.4)'); q.addColorStop(1, 'rgba(240,90,30,0)');
    g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    return (tex = new THREE.CanvasTexture(c));
  }
  let sm = null, bd = null;
  /* 연기 띠: 쏜 자리에서는 실처럼 가늘고 위로 갈수록 넓어진다(쏜 사람의 눈앞을 가리지 않는다) */
  function band() {
    if (bd) return bd;
    bd = new THREE.PlaneGeometry(1, 1, 1, 8); bd.translate(0, 0.5, 0);
    const p = bd.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (0.06 + 0.94 * Math.pow(y, 0.7)) + Math.sin(y * 7) * 0.22 * y); }
    return bd;
  }
  function smoke() {
    if (sm) return sm;
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const g = c.getContext('2d'), r = G.mulberry(4411);
    for (let i = 0; i < 420; i++) {                              // 위로 갈수록 진하다. 가장자리는 늘 비워 둔다(띠의 모서리가 보이지 않게)
      const y = r() * 256, w = 5 + r() * 9, x = 32 + (r() + r() - 1) * 15, q = g.createRadialGradient(x, y, 0, x, y, w), a = 0.1 + 0.34 * (1 - y / 256), t = r() < 0.5 ? '206,84,24,' : '236,128,58,';
      q.addColorStop(0, 'rgba(' + t + a.toFixed(3) + ')'); q.addColorStop(1, 'rgba(' + t + '0)'); g.fillStyle = q; g.fillRect(x - w, y - w, w * 2, w * 2);
    }
    return (sm = new THREE.CanvasTexture(c));
  }
  const heightOf = (t) => (t < RISE ? TOP * (1 - Math.pow(1 - t / RISE, 2.2)) : TOP - (t - RISE) * 2.4);
  /* 빈 불덩이 하나를 만들어 둔다 */
  function make() {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), transparent: true, depthWrite: false, fog: false })); s.renderOrder = 7; s.visible = false; G.scene.add(s);
      const m = new THREE.Mesh(band(), new THREE.MeshBasicMaterial({ map: smoke(), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.renderOrder = 5; m.visible = false; m.frustumCulled = false; G.scene.add(m);
      const f = { on: false, s: s, m: m }; L.push(f); return f;
  }
  G.on('init', () => { if (!L.length) make(); });               // 첫 신호탄에서 끊기지 않게 셰이더를 시작할 때 함께 만든다(warm.js)
  /* e: 이미 지난 시간 */
  G.lightFlare = function (x, y, z, seed, e, who) {
    let f = L.find((q) => !q.on);
    if (!f) { if (L.length >= 4) return null; f = make(); }
    const r = G.mulberry(seed);
    Object.assign(f, { on: true, x: x, y: y, z: z, t: e || 0, dx: (r() - 0.5) * 5, dz: (r() - 0.5) * 5, wx: (r() - 0.5) * 0.9, wz: (r() - 0.5) * 0.9, pt: 0, who: who || null });
    return f;
  };
  /* 신호총을 쏜다. 쏘았으면 true (VR과 단추가 이것을 부른다) */
  G.useFlare = function () {
    if (G.state !== 'play' || !P.alive || P.down || P.vehicle || !(P.flares > 0)) return false;
    if (G.rayBoxes(P.hx, P.hy + 0.3, P.hz, 0.0007, 1, 0.0007, 60) < 60) { G.feed('하늘이 트인 곳에서 쏜다', 'info'); return false; }
    P.flares--;
    const a = [P.hx, P.y + 1.9, P.hz].map((v) => Math.round(v * 100) / 100), s = (Math.random() * 1e9) | 0;
    G.lightFlare(a[0], a[1], a[2], s, 0, P); bang(a[0], a[2]); G.feed('신호탄을 쏘았다 · 특별 보급이 이리로 온다. 모두가 보았다', 'zone');
    G.pings.push({ x: P.hx, z: P.hz, t: G.now, m: true, q: 1 });
    if (G.haptic) G.haptic('right', 1, 160);
    if (G.net && G.net.inGame && G.net.inGame()) G.net.send({ t: 'flare', a: a, s: s });
    if (!G.puppet()) G.callSpecial(a[0], a[2], P);
    return true;
  };
  function bang(x, z) { const d = Math.hypot(x - P.hx, z - P.hz); if (d < 420) G.audio.play('flareup', 0.6, 60, 420, d, G.panTo(x, z), 8, 'flr', 2); }
  /* 봇이 쏜다(판을 굴리는 쪽) */
  G.botFlare = function (b) {
    const s = (Math.random() * 1e9) | 0, a = [b.x, b.y + 1.9, b.z].map((v) => Math.round(v * 100) / 100);
    G.lightFlare(a[0], a[1], a[2], s, 0, b); bang(a[0], a[2]); seen(a[0], a[2]);
    const N = G.net; if (N.isHost && N.live) N.send({ t: 'flare', a: a, s: s });
    G.callSpecial(a[0], a[2], b);
  };
  const seen = (x, z) => G.feed('신호탄이 올랐다 · ' + G.gridRef(x, z) + ' 구역에 특별 보급이 온다', 'zone');
  G.on('tick', (dt) => {
    for (const f of L) {
      if (!f.on) continue;
      f.t += dt;
      if (f.t > LIFE + 6) { f.on = false; f.s.visible = f.m.visible = false; continue; }
      const k = Math.min(1, f.t / RISE), x = f.x + f.dx * k + f.wx * Math.max(0, f.t - RISE), z = f.z + f.dz * k + f.wz * Math.max(0, f.t - RISE), y = f.y + heightOf(f.t), d = Math.hypot(x - P.hx, y - P.hy, z - P.hz);
      f.px = x; f.py = y; f.pz = z;
      f.s.visible = f.t < LIFE; f.s.position.set(x, y, z);
      /* 연기 기둥: 쏜 자리에서 빛까지 이어진 띠 하나. 사람 쪽을 보고 서고, 시간이 갈수록 넓어지며 옅어진다 */
      f.m.visible = true; f.m.position.set((f.x + x) / 2, f.y, (f.z + z) / 2); f.m.scale.set(Math.max(3.4 + f.t * 0.26, d * 0.022), Math.max(0.1, y - f.y), 1); f.m.rotation.y = Math.atan2(P.hx - f.m.position.x, P.hz - f.m.position.z); f.m.material.opacity = 0.95 * Math.min(1, f.t * 2) * G.clamp((LIFE + 6 - f.t) / 14, 0, 1);
      /* 멀어도 작아지지 않는 밝은 점: 1 km 밖에서도 눈에 띈다. 꺼지기 전에 가물거린다 */
      const fl = 0.86 + 0.14 * Math.sin(f.t * 31) * Math.sin(f.t * 17.3), end = G.clamp((LIFE - f.t) / 3, 0, 1);
      f.s.scale.setScalar(Math.max(10, d * 0.105) * fl * (0.35 + 0.65 * end)); f.s.material.opacity = 0.25 + 0.75 * end;
      if ((f.pt -= dt) <= 0 && d < 500) { f.pt = f.t < RISE ? 0.05 : 0.22; G.puff(x, y, z, 0.85, 0.8, 0.78, 1, 1.6); }
    }
  });
  G.on('match', () => { for (const f of L) { f.on = false; f.s.visible = f.m.visible = false; } });
  G.addTool({ id: 'flare', prop: 'flares', name: '신호총', show: true, sub: () => '하늘로 쏘면 특별 보급이 온다 · 모두에게 보인다 · 한 발', no: () => (P.vehicle ? '차에서는 못 쏜다' : ''), run: () => G.useFlare() });
  G.on('init', () => {
    const N = G.net, num = (v, m) => typeof v === 'number' && v - v === 0 && Math.abs(v) <= m;
    if (G.PICS) G.PICS.flare = { f: 'M2 8.6H13V6.4H18.6V13H15.6L17.6 20.6H13L11.2 13H2Z', s: 'M20.6 5.4 22.6 3.4M21 9.4H23M19 3.6V1.4' };
    if (G.netType) G.netType('flare', { a: 'p', s: 'i:0:1000000000' });
    if (N && N.handlers) N.handlers.flare = (d, p) => {
      if (!N.inMatch && !N.isHost) return;
      if (!Array.isArray(d.a) || d.a.length !== 3 || !d.a.every((v) => num(v, 3000)) || !num(d.s, 2e9)) return;
      if (p && (p.flareT || -99) > G.now - 20) return;             // 한 사람이 연달아 쏠 수는 없다
      if (p) p.flareT = G.now;
      G.lightFlare(d.a[0], d.a[1], d.a[2], d.s | 0, 0, p || null); bang(d.a[0], d.a[2]); seen(d.a[0], d.a[2]);
      if (N.isHost && N.live) G.callSpecial(d.a[0], d.a[2], p || null);
    };
  });

  /* ── 봇 ── 열쇠와 신호총은 봇도 줍는다(판을 굴리는 쪽만). 싸우고 있지 않을 때 신호탄을 쏘고 그 둘레에서 기다린다 */
  let bt = 0, bi = 0, ft = 20, fi = 0;
  const want = (k) => k === 'flare' || k.slice(0, 3) === 'key';
  G.on('tick', (dt) => {
    if ((bt -= dt) > 0 || !G.simLive() || G.puppet() || G.state === 'room') return;
    bt = 0.4;
    const I = G.items, B = G.bots;
    for (let i = I.length - 1; i >= 0; i--) {
      const it = I[i];
      if (!it || !want(it.kind) || it.hold) continue;
      for (const b of B) {
        if (!b.alive || b.down || b.hide || b.drop || b.ride) continue;
        const d = Math.hypot(b.x - it.x, b.z - it.z);
        if (d < 1.8 && Math.abs(b.y - it.y) < 1.5) {
          (b.extra = b.extra || {})[it.kind] = 1; b.extraT = G.now + (it.kind === 'flare' ? 14 + Math.random() * 30 : 2 + Math.random() * 6);
          const N = G.net; if (N.isHost && N.live) N.send({ t: 'pick', i: it.id }); G.hideItem(it.id); break;
        }
        if (d < 40 && G.steer && (bi = (bi + 1) % 5) === 0) G.steer(b, it.x, it.z, 10, it.y);      // 가까이서 본 것은 가지러 간다
      }
    }
    /* 6초에 하나씩: 드문 물건 하나를 골라 가장 가까운 한가한 봇이 찾으러 가게 한다(240 m 안, 다섯에 넷). 그래서 한 판에 금고 한둘은 봇이 연다 */
    if ((ft -= 0.4) <= 0 && G.steer && G.matchT > 45) {
      ft = 6;
      for (let n = I.length; n > 0; n--) {
        fi = (fi + 1) % I.length; const it = I[fi];
        if (!it || !want(it.kind) || it.hold) continue;
        let best = null, bd = 240;
        for (const b of B) { if (!b.alive || b.down || b.hide || b.drop || b.ride || b.target || b.mode !== 'roam') continue; const d = Math.hypot(b.x - it.x, b.z - it.z); if (d < bd) { bd = d; best = b; } }
        if (best && Math.random() < 0.8) G.steer(best, it.x, it.z, 12 + bd / 2.6, it.y);
        break;
      }
    }
    for (const b of B) {
      if (!b.alive || b.down || !b.extra || !b.extra.flare || G.now < b.extraT) continue;
      b.extraT = G.now + 3;
      if (b.target || b.ride || b.mode !== 'roam' || G.matchT < 60 || G.under(b.x, b.z, 0.5)) continue;
      const Z = G.zone; if (Z && Math.hypot(b.x - Z.ncx, b.z - Z.ncz) > Z.nr * 0.85) continue;      // 다음 구역 안에서 쏜다
      b.extra.flare = 0; G.botFlare(b);
    }
  });
})();
