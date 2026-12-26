/* 잿빛 고리 · hudnav — 길 찾기와 탈것 표시: 나침반(구역·분대·핑·지도 표식·총성·보급), 세계에 선 지도 표식, 분대 판, 비행선·강하 계기, 차 계기 (hud.js 다음에 읽는다) */
(function () {
  'use strict';
  const G = window.G, P = G.player, H = G.HUDK, el = H.el, mk = H.mk, txt = H.txt, pct = H.pct, hide = H.hide, tog = H.tog, key = H.key;
  const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'], W = 840, HT = 72, SPAN = 150, PPD = W / SPAN;
  const mine = (q) => q.who === '나' || q.who === P.name || q.who === P;

  /* ── 나침반 ── 840×72 자리에 그리고, 화면의 실제 화소 수에 맞춰 늘린다(큰 화면에서도 또렷하게) */
  let cv, g, band = null, sizeT = -9, head = 0;
  const seen = [], labels = []; let occ = [], occ0 = [];       // occ: 이번에 그린 표식의 자리, occ0: 바로 앞 프레임의 자리
  function size() {
    const d = Math.min(2, window.devicePixelRatio || 1), w = Math.max(420, Math.round((cv.clientWidth || 540) * d));
    if (cv.width !== w) { cv.width = w; cv.height = Math.round((w * HT) / W); band = null; }
  }
  const bearing = (x, z) => ((((Math.atan2(x - P.hx, -(z - P.hz)) * 180) / Math.PI - head + 900) % 360) - 180);
  const inBand = (d) => Math.abs(d) <= SPAN / 2 - 3;
  /* 거리 글씨: 서로 겹치는 것은 먼저 적은 것(중요한 것)만 남긴다 */
  function label(x, s, col) {
    g.font = '700 19px ' + G.FB;
    const w = g.measureText(s).width + 6, l = x > W - 110, a = l ? x - 13 - w : x + 13;
    occ.push(x);
    for (const o of occ0) if (Math.abs(o - x) > 3 && o + 11 > a && o - 11 < a + w) return;      // 옆 표식을 덮는 글씨는 적지 않는다
    for (let i = 0; i < labels.length; i += 2) if (a < labels[i + 1] && a + w > labels[i]) return;
    labels.push(a, a + w);
    g.textAlign = l ? 'right' : 'left'; g.lineWidth = 4; g.strokeStyle = 'rgba(10,18,22,0.8)'; g.lineJoin = 'round';
    g.strokeText(s, l ? x - 13 : x + 13, 12); g.fillStyle = col || '#eef3f1'; g.fillText(s, l ? x - 13 : x + 13, 12); g.textAlign = 'center';
  }
  const far = (x, z) => { const d = Math.hypot(x - P.hx, z - P.hz); return (d < 995 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'); };
  const poly = (p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
  const edge = (fill, w) => { g.lineJoin = 'round'; g.strokeStyle = '#0c1418'; g.lineWidth = w || 5; g.stroke(); g.fillStyle = fill; g.fill(); };
  function flag(x, fill, n) {                                  // 지도 표식: 깃발(번호)
    g.save(); g.translate(x, 0); poly([-7, 0, 13, 0, 8, 6.5, 13, 13, -4, 13, -4, 21, -7, 21]); edge(fill, 4);
    if (n) { g.fillStyle = '#0c1418'; g.font = '800 12px ' + G.FB; g.fillText(n, 2, 7); }
    g.restore();
  }
  function compass() {
    const Z = G.zone, C = G.pal(), now = G.now;
    if (now - sizeT > 1 || now < sizeT) { sizeT = now; size(); }
    g = cv.getContext('2d'); const k = cv.width / W;
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, HT);
    head = ((Math.atan2(P.fx, -P.fz) * 180) / Math.PI + 360) % 360;
    if (!band) {                                              // 양 끝이 옅어지는 어두운 띠: 밝은 하늘에서도 눈금이 읽힌다
      band = g.createLinearGradient(0, 0, W, 0);
      band.addColorStop(0, 'rgba(10,18,22,0)'); band.addColorStop(0.14, 'rgba(10,18,22,0.68)'); band.addColorStop(0.86, 'rgba(10,18,22,0.68)'); band.addColorStop(1, 'rgba(10,18,22,0)');
    }
    g.fillStyle = band; g.fillRect(0, 24, W, 32);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let d = Math.ceil((head - SPAN / 2) / 5) * 5; d <= head + SPAN / 2; d += 5) {
      const x = (d - head) * PPD + W / 2, m = ((d % 360) + 360) % 360, a = Math.min(1, (W / 2 - Math.abs(x - W / 2)) / 110);
      g.globalAlpha = Math.max(0, a);
      if (m % 45 === 0) {
        g.fillStyle = m % 90 === 0 ? '#ffffff' : '#c3cccb'; g.font = (m % 90 === 0 ? '800 28px ' : '700 20px ') + G.FB; g.fillText(DIRS[m / 45], x, 41);
      } else if (m % 15 === 0) { g.fillStyle = '#c3cccb'; g.fillRect(x - 1, 32, 2, 17); } else { g.fillStyle = 'rgba(238,243,241,0.4)'; g.fillRect(x - 1, 37, 2, 7); }
    }
    g.globalAlpha = 1;
    poly([W / 2, 56, W / 2 - 9, 69, W / 2 + 9, 69]); edge('#e2b53c', 3);
    labels.length = 0; const oo = occ0; occ0 = occ; occ = oo; occ.length = 0;
    /* 지도 표식: 깃발과 거리 */
    if (G.pins) for (let i = 0; i < G.pins.length; i++) {
      const q = G.pins[i], d = G.clamp(bearing(q.x, q.z), -SPAN / 2 + 3, SPAN / 2 - 3), x = d * PPD + W / 2;
      flag(x, mine(q) ? '#ffd65c' : C.mate, G.pins.length > 1 ? String(q.n || i + 1) : ''); label(x + 4, far(q.x, q.z));
    }
    /* 위험 표시: 지도와 같은 팔각 판에 가위표 */
    if (G.dangers) for (let i = 0; i < G.dangers.length; i++) {
      const q = G.dangers[i], d = bearing(q.x, q.z), x = d * PPD + W / 2;
      if (!inBand(d)) continue;
      poly([x - 4.4, 0, x + 4.4, 0, x + 10.5, 6, x + 10.5, 15, x + 4.4, 21, x - 4.4, 21, x - 10.5, 15, x - 10.5, 6]); edge(C.foe, 4);
      g.beginPath(); g.moveTo(x - 4.4, 6); g.lineTo(x + 4.4, 15); g.moveTo(x + 4.4, 6); g.lineTo(x - 4.4, 15); g.strokeStyle = '#0c1418'; g.lineWidth = 3.4; g.stroke(); label(x, far(q.x, q.z));
    }
    /* 분대 핑: 이리로는 마름모, 적은 느낌표 세모, 물자는 상자, 도움은 십자 */
    for (const q of G.sq.pings) {
      const d = bearing(q.x, q.z), x = d * PPD + W / 2;
      if (!inBand(d)) continue;
      if (q.kind === 'foe') { poly([x, 0, x + 12, 20, x - 12, 20]); edge(C.foe, 4); g.fillStyle = '#0c1418'; g.fillRect(x - 1.3, 7, 2.6, 6.5); g.fillRect(x - 1.3, 15, 2.6, 2.6); }
      else if (q.kind === 'loot') { poly([x - 9, 3, x + 9, 3, x + 9, 20, x - 9, 20]); edge('#ffffff', 4); g.fillStyle = '#0c1418'; g.fillRect(x - 9, 8, 18, 2); g.fillRect(x - 2, 8, 4, 5); }
      else if (q.kind === 'help') G.plusMark(g, x, 11, 10, C.down, '#0c1418');
      else { poly([x, 0, x + 10, 10.5, x, 21, x - 10, 10.5]); edge('#3d9bf0', 4); }
      label(x, far(q.x, q.z));
    }
    if (G.keyMarks) for (const a of G.keyMarks()) { const x = G.clamp(bearing(a.x, a.z), -SPAN / 2 + 3, SPAN / 2 - 3) * PPD + W / 2; G.keyMark(g, x, 11, 9); label(x, far(a.x, a.z)); }      // 열쇠를 가진 금고(vault.js): 가진 사람에게만
    /* 보급 상자: 떨어지는 동안은 낙하산, 내려앉으면 네모(지도와 같은 모양) */
    for (const a of G.airdrops) {
      if (!a.on || a.opened) continue;
      const d = bearing(a.x, a.z), x = d * PPD + W / 2;
      if (!inBand(d)) continue;
      if (a.landed) { poly([x - 8, 4, x + 8, 4, x + 8, 20, x - 8, 20]); edge('#f2542d', 4); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.strokeRect(x - 7, 5, 14, 14); }
      else { g.beginPath(); g.arc(x, 11, 10, Math.PI, 0); g.lineTo(x, 22); g.closePath(); edge('#f2542d', 4); }
      label(x, far(a.x, a.z));
    }
    /* 다음 안전 구역: 흰 고리(적 표시 세모와 모양이 다르다). 구역 밖이면 가장자리까지 남은 거리도 */
    if (Z.state !== 'done') {
      const x = G.clamp(bearing(Z.ncx, Z.ncz), -SPAN / 2 + 3, SPAN / 2 - 3) * PPD + W / 2, zd = Math.hypot(Z.ncx - P.hx, Z.ncz - P.hz) - Z.nr;
      g.beginPath(); g.arc(x, 11, 7, 0, 6.2832); g.strokeStyle = '#0c1418'; g.lineWidth = 8; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 3.6; g.stroke();
      if (zd <= 1) occ.push(x); else label(x, zd < 995 ? Math.round(zd) + ' m' : (zd / 1000).toFixed(1) + ' km');
    }
    if (G.sq.on) {
      for (const m of G.sqMates()) {                         // 분대원이 있는 쪽: 속이 찬 점, 기절하면 십자(구급 표시)
        const d = bearing(m.x, m.z), x = d * PPD + W / 2;
        if (!m.alive || m.hide || !inBand(d)) continue;
        if (m.down) G.plusMark(g, x, 11, 9, C.down, '#0c1418'); else { g.beginPath(); g.arc(x, 11, 7, 0, 6.2832); edge(C.mate, 4); }
        occ.push(x);
      }
      for (const sp of G.sq.spots) {                         // 분대원이 적을 본 쪽: 쐐기(4초 동안 옅어진다)
        const age = now - sp.t, d = bearing(sp.x, sp.z), x = d * PPD + W / 2;
        if (age > 4 || !inBand(d)) continue;
        g.globalAlpha = 1 - age / 4; poly([x, 21, x - 9, 4, x + 9, 4]); edge(C.foe, 4); g.globalAlpha = 1;
      }
    }
    /* 총성이 난 쪽(160 m 안, 우리 분대가 쏜 것은 빼고): 소리 막대 세 개. 3초 동안 옅어진다. 색이나 소리에 기대지 않고도 어느 쪽에서 쏘는지 알 수 있다 */
    seen.length = 0;
    for (let i = G.pings.length - 1; i >= 0; i--) {
      const p = G.pings[i], age = now - p.t, dist = Math.hypot(p.x - P.hx, p.z - P.hz);
      if (p.m || age > 3 || dist < 3 || dist > 160 * (p.q || 1)) continue;      // q: 소음기를 단 총은 가까이에서만
      const d = bearing(p.x, p.z), slot = Math.round(d / 4);
      if (!inBand(d) || seen.indexOf(slot) >= 0) continue;      // 같은 쪽에서 연달아 쏜 것은 가장 새것 하나만
      seen.push(slot);
      const x = d * PPD + W / 2;
      g.globalAlpha = 1 - age / 3; g.fillStyle = C.foe; g.strokeStyle = '#0c1418'; g.lineWidth = 2;
      for (let j = -1; j <= 1; j++) { const bh = j ? 11 : 18; g.beginPath(); g.rect(x + j * 7 - 2.5, 21 - bh, 5, bh); g.stroke(); g.fill(); }
      g.globalAlpha = 1;
    }
  }

  /* ── 세계에 선 지도 표식(VR에서도 보인다) ── 깃발과 거리를 그린 작은 판. 멀리 있어도 같은 크기로 보이고, 조준하는 동안에는 옅어진다 */
  const posts = [];
  function buildPosts() {
    for (let i = 0; i < 4; i++) {
      const c = document.createElement('canvas'); c.width = 160; c.height = 128;
      const tex = new THREE.CanvasTexture(c); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.encoding = THREE.sRGBEncoding;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
      s.center.set(0.5, 0.12); s.renderOrder = 41; s.visible = false; G.scene.add(s);
      posts.push({ s: s, g: c.getContext('2d'), tex: tex, sig: '', y: 0, x: 1e9, z: 0 });
    }
  }
  function drawPost(p, q, d, n) {
    const c = p.g, me = mine(q), t = d < 995 ? Math.round(d / 5) * 5 + ' m' : (d / 1000).toFixed(1) + ' km', sig = t + (me ? 'm' : 'o') + n + G.opt.cvd;
    if (sig === p.sig) return;
    p.sig = sig; c.clearRect(0, 0, 160, 128); c.lineJoin = 'round';
    c.beginPath(); c.moveTo(60, 6); c.lineTo(112, 6); c.lineTo(98, 25); c.lineTo(112, 44); c.lineTo(68, 44); c.lineTo(68, 70); c.lineTo(60, 70); c.closePath();
    c.strokeStyle = 'rgba(12,20,24,0.9)'; c.lineWidth = 9; c.stroke(); c.fillStyle = me ? '#ffd65c' : G.pal().mate; c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (n) { c.fillStyle = '#0c1418'; c.font = '800 28px ' + G.FB; c.fillText(n, 82, 26); }
    c.font = '800 31px ' + G.FB; c.lineWidth = 8; c.strokeText(t, 80, 98); c.fillStyle = '#ffffff'; c.fillText(t, 80, 98);
    p.tex.needsUpdate = true;
  }
  let postT = 0;
  function postTick(dt, now, st) {
    const pins = G.pins, live = pins && (st === 'play' || st === 'room');
    if (!posts.length) return;
    const text = (postT -= dt) <= 0;
    if (text) postT = 0.25;
    for (let i = 0; i < posts.length; i++) {
      const p = posts[i], q = live && i < pins.length ? pins[i] : null;
      if (!q) { p.s.visible = false; continue; }
      const dx = q.x - P.hx, dz = q.z - P.hz, d = Math.hypot(dx, dz);
      if (p.x !== q.x || p.z !== q.z) { p.x = q.x; p.z = q.z; p.y = Math.max(0, G.floorAt(q.x, q.z)); p.sig = ''; }
      if (d < 6) { p.s.visible = false; continue; }
      if (text || !p.sig) drawPost(p, q, d, pins.length > 1 ? String(i + 1) : '');
      const k = Math.max(0.8, Math.hypot(d, p.y - P.hy) * (G.inVR ? 0.1 : 0.105 * (G.camera.fov / 72) * Math.sqrt(G.clamp(720 / H.vh(), 0.4, 2))));
      p.s.position.set(q.x, p.y + 1.2, q.z); p.s.scale.set(k * 1.25, k, 1); p.s.visible = true;
      const m = G.camera.matrixWorld.elements, on = -(dx * m[8] + (p.y + 2 - P.hy) * m[9] + dz * m[10]) / Math.hypot(d, p.y + 2 - P.hy) > 0.9968;      // 조준선에 걸리면 비쳐 보이게
      p.s.material.opacity = on || P.ads > 0.4 ? 0.2 : d < 14 ? 0.38 : 0.95;
    }
  }

  /* 물자·도움 핑: 지도와 세계에서도 나침반과 같은 모양(상자, 십자)으로. 다른 종류는 그리던 쪽이 그린다(false) */
  G.drawPing = function (c, kind, x, y, s) {
    if (kind !== 'loot' && kind !== 'help') return false;
    c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineWidth = s * 0.3; c.strokeStyle = '#0c1418';
    if (kind === 'loot') {
      c.fillStyle = '#ffffff'; c.beginPath(); c.rect(-s * 0.85, -s * 0.8, s * 1.7, s * 1.6); c.stroke(); c.fill();
      c.fillStyle = '#0c1418'; c.fillRect(-s * 0.85, -s * 0.32, s * 1.7, s * 0.2); c.fillRect(-s * 0.2, -s * 0.32, s * 0.4, s * 0.52);
    } else {
      const a = s * 0.33, b = s;
      c.fillStyle = G.pal().down; c.beginPath(); c.moveTo(-a, -b); for (const q of [[a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]]) c.lineTo(q[0], q[1]); c.closePath(); c.stroke(); c.fill();
    }
    c.restore();
    return true;
  };
  function buildPingMarks() {                                  // G.pingMark[종류]: squad.js의 세계 표식이 쓰는 그림
    G.pingMark = {};
    for (const k of ['loot', 'help']) {
      const c = document.createElement('canvas'); c.width = c.height = 128; G.drawPing(c.getContext('2d'), k, 64, 62, 44);
      const t = (G.pingMark[k] = new THREE.CanvasTexture(c)); t.encoding = THREE.sRGBEncoding;
    }
  }

  /* ── 분대 판(미니맵 아래) ── 이름, 하는 일(기절·쓰러짐·차·치료·교전), 체력, 방탄 단계, 멀면 거리.
     줄은 사람마다 한 번만 만들고 바뀐 칸만 고친다: 체력이나 거리가 바뀔 때마다 줄을 새로 만들면 squad.js가 0.25초마다 채우는 둘째 줄(.sqx)이 사라졌다 나타나면서 판이 출렁인다. .sqx는 늘 마지막 칸이다 */
  const DO = { heal: ['med', '치료'], fight: ['u_foe', '교전'], drive: ['u_car', '차'], ship: ['u_ship', '비행선'], drop: ['u_chute', '강하'] }, sqRows = [];
  const doing = (m) => (G.sqAboard(m) ? 'ship' : m.drop || m.deploy ? 'drop' : m.vehicle || m.ride ? 'drive' : m.healT > 0 || m.state === 'heal' ? 'heal' : m.state === 'fight' || (m.mode === 'fight' && m.sees) ? 'fight' : '');
  const pic = (n, k) => { if (n._p !== k) { n._p = k; n.innerHTML = H.icon(k); } };
  function sqRow() {
    const li = mk('li', '', el.squadList), r = { li: li, ic: mk('i', 'sic', li), nm: mk('span', '', li) }, b = mk('b', '', li), gear = () => { const n = mk('span', 'sg', b); return { n: n, i: mk('i', '', n), t: mk('span', '', n) }; };
    r.st = mk('span', '', b); r.em = mk('em', '', b); r.vest = gear(); r.helm = gear(); r.hp = mk('u', '', mk('i', 'shp', li)); mk('small', 'sqx', li);
    sqRows.push(r);
    return r;
  }
  function sqGear(q, lv, k) { hide(q.n, !(lv > 0)); if (lv > 0) { pic(q.i, k); txt(q.t, lv); } }
  function squad() {
    const ms = G.sq.on && G.state !== 'room' ? G.sqMates() : [];
    hide(el.squadList, !ms.length);
    for (let i = 0; i < Math.max(ms.length, sqRows.length); i++) {
      const r = sqRows[i] || sqRow(), m = ms[i];
      hide(r.li, !m);
      if (!m) continue;
      const st = m.alive ? doing(m) : '', d = Math.hypot(m.x - P.hx, m.z - P.hz), up = m.alive && !m.down;
      H.cls(r.li, !m.alive ? 'out' : m.down ? 'down' : ''); H.cls(r.ic, st ? 'sic' : 'sic q'); pic(r.ic, !m.alive ? 'u_close' : m.down ? 'u_down' : st ? DO[st][0] : 'u_stand');
      if (r.ti !== st) { r.ti = st; r.ic.title = st ? DO[st][1] : ''; }
      txt(r.nm, m.name); hide(r.st, up); if (!up) txt(r.st, m.alive ? '기절' : '쓰러짐');
      hide(r.em, !up || d < 40); if (up && d >= 40) txt(r.em, d < 995 ? Math.round(d / 5) * 5 + ' m' : (d / 1000).toFixed(1) + ' km');
      sqGear(r.vest, up ? m.vestLv : 0, m.vestLv === 2 ? 'armor' : 'vest' + m.vestLv); sqGear(r.helm, up ? m.helmLv : 0, 'helm' + m.helmLv);
      pct(r.hp, m.alive ? (m.hp === undefined ? 100 : m.hp) : 0);
    }
  }

  /* ── 비행선·강하 계기와 차 계기(아래 가운데) ── */
  let own = null, ride = false, wasOn = false, air = {}, car = {}, land = '';
  G.on('flight', (on) => { ride = on !== false; land = ''; });
  G.on('jump', (who) => { if (!who || who === P) ride = false; });
  for (const k of ['match', 'title', 'over']) G.on(k, () => { ride = !!(k === 'match' && G.flight && G.flight.on); land = ''; });
  H.riding = () => (P.ride !== undefined ? !!P.ride && G.state === 'play' : ride) && !!G.flight && G.flight.on && G.state === 'play';
  function cell(parent, label) { const c = mk('span', 'pn', parent), v = mk('b', '', c); mk('i', '', c).textContent = label; return v; }
  function buildPanels() {
    const A = (air.n = mk('div', 'fly', el.panel));
    air.go = mk('p', 'fgo', A); air.path = mk('div', 'fpath', A, '<i class="fl"></i><i class="fc"></i><i class="fs">' + H.icon('u_ship') + '</i>'); air.ship = air.path.querySelector('.fs'); air.landEl = air.path.querySelector('.fl'); air.mid = air.path.querySelector('.fc');
    const r = mk('div', 'prow', A);
    air.alt = cell(r, '고도'); air.sp = cell(r, '속도'); air.mc = cell(r, '섬 중심까지'); air.left = cell(r, '남은 시간'); air.r = r;
    air.who = mk('p', 'fwho', A); hide(A, true);
    if (H.COARSE) air.go.addEventListener('pointerdown', (e) => { e.preventDefault(); if (H.tap) H.tap('jump'); });
    const C = (car.n = mk('div', 'drv', el.panel));
    const a = mk('p', 'dsp', C); car.kmh = mk('b', '', a); mk('i', '', a).textContent = 'km/h';
    const b = mk('div', 'dbars', C), h = mk('p', '', b); car.name = mk('b', '', h); car.seat = mk('span', '', h);
    const bar = (ic, lab) => { const q = mk('p', 'dbr', b, H.icon(ic)), w = mk('span', '', q), f = mk('i', '', w), n = mk('em', '', q); q.title = lab; return { q: q, f: f, n: n }; };
    car.hp = bar('u_car', '차체'); car.fu = bar('u_fuel', '연료'); hide(C, true); hide(el.panel, true);
  }
  /* 항로에서 섬 위를 지나는 부분: 그 구간에서 뛰어내려야 땅에 닿는다 */
  function flightLand(F) {
    let a = -1, b = 0;
    for (let i = 0; i <= 60; i++) { const k = i / 60; if (G.heightAt(F.ax + (F.bx - F.ax) * k, F.az + (F.bz - F.az) * k) > 0.5) { if (a < 0) a = k; b = k; } }
    const dx = F.bx - F.ax, dz = F.bz - F.az, l2 = dx * dx + dz * dz || 1;
    land = 'x'; air.landEl.style.left = Math.max(0, a) * 100 + '%'; air.landEl.style.width = Math.max(0, b - Math.max(0, a)) * 100 + '%';
    air.mid.style.left = G.clamp((-F.ax * dx - F.az * dz) / l2, 0, 1) * 100 + '%';
  }
  const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return ((s / 60) | 0) + ':' + ('0' + (s % 60)).slice(-2); };
  /* 터치: 차 안에서만 나오는 단추(자리·시점·경적·손브레이크). 글쇠를 누른 것처럼 알려 차 파일이 그대로 받는다. 다른 단추에는 자리 이름을 달아, 차 안과 기절했을 때 쓸 수 없는 것을 감춘다(hud.css) */
  function carPad() {
    const T = document.getElementById('touch'); if (!T) return;
    for (const d of [['seat', 'u_seat', 'carSeat'], ['view', 'u_view', 'carView'], ['horn', 'u_horn', 'carHorn'], ['brk', 'u_brake', 'jump', '손브레이크']]) {
      const b = mk('button', 'tcar t-' + d[0], T, H.icon(d[1]) + '<span>' + (d[3] || G.actName(d[2], 2)) + '</span>'); b.type = 'button'; b.style.gridArea = d[0];
      let on = false; const send = (v) => { if (on === v) return; on = v; const c = G.KEY[d[2]]; document.body.dispatchEvent(new KeyboardEvent(v ? 'keydown' : 'keyup', { code: c, bubbles: true, cancelable: true })); };
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (P.vehicle && !G.paused) send(true); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => send(false));
    }
    G.on('init', () => setTimeout(() => { for (const b of T.querySelectorAll('button:not(.tcar)')) { const a = (b.style.gridArea || '').split(' ')[0]; if (a && a !== 'auto') b.classList.add('t-' + a); } }, 0));
  }
  function panels(now, act) {
    const F = G.flight, on = !!(F && F.on && G.state === 'play' && P.alive);
    if (on && !wasOn && !P.deploy && !P.glide) ride = true;
    wasOn = on;
    if (!own) own = document.getElementById('fl');           // flightui.js가 비행 표시를 통째로 그리면 여기 계기는 비켜 준다
    if (P.ride !== undefined) ride = !!P.ride;
    const V = act && P.alive && P.vehicle ? (G.vehInfo && G.vehInfo()) || { name: '차', kmh: Math.abs(P.vehicle.speed || 0) * 3.6, hp: P.vehicle.hp, fuel: P.vehicle.fuel, seat: 0 } : null;
    const riding = on && ride, h = P.y - Math.max(0, act && P.air ? G.heightAt(P.hx, P.hz) : 0), fall = !riding && act && P.alive && !V && P.air && h > 14 && (P.glide || P.deploy || h > 30);
    const A = (riding || fall) && !own;
    tog(el.hud, 'flx', !!own && !own.hidden);
    hide(el.panel, !(A || V) || G.wheelOpen); hide(air.n, !A); hide(car.n, !V);
    tog(el.hud, 'ride', riding); tog(el.hud, 'fall', fall); tog(el.hud, 'car', !!V); tog(el.hud, 'wheelman', !!V && !V.seat);
    if (A) {
      hide(air.go, !riding); hide(air.path, !riding); hide(air.left.parentNode, !riding);
      const y = riding && F.y !== undefined ? Math.max(P.y, F.y) : P.y, vx = riding ? F.vx || 0 : P.vx, vz = riding ? F.vz || 0 : P.vz;
      txt(air.alt, Math.max(0, Math.round(riding ? y : h)) + ' m'); txt(air.sp, Math.round(Math.hypot(vx, riding ? 0 : P.vy, vz) * 3.6) + ' km/h'); txt(air.mc, far2(Math.hypot(P.hx, P.hz)));
      let who = '';
      if (riding) {
        if (!land) flightLand(F);
        const over = G.heightAt(F.x, F.z) > 0.5;
        H.keyed(air.go, '[' + key('jump') + '] ' + (over ? '뛰어내리기' : '섬 위에서 뛰어내린다')); tog(air.go, 'go', over);
        txt(air.left, mmss((F.total || 0) - (F.t || 0))); air.ship.style.left = G.clamp((F.t || 0) / (F.total || 1), 0, 1) * 100 + '%';
        let n = 0, all = 0; const off = (b) => !G.sqAboard(b);
        for (const b of G.bots) if (b.team !== -2 && b.alive) { all++; if (off(b)) n++; }
        const ms = G.sq.on ? G.sqMates().filter((m) => m.alive && off(m)).map((m) => m.name) : [];
        who = '뛰어내린 사람 ' + n + ' / ' + all + (ms.length ? ' · 분대원 ' + ms.join(', ') : '');
      } else if (G.pins && G.pins.length) { const q = G.pins.find(mine) || G.pins[0]; who = '표식까지 ' + far(q.x, q.z); }
      txt(air.who, who); hide(air.who, !who);
    }
    if (V) {
      txt(car.kmh, Math.round(V.kmh || 0)); txt(car.name, V.name || '차');
      txt(car.seat, (typeof V.seat === 'string' ? V.seat : !V.seat ? '운전석' : V.driver ? '동승석 · 운전 ' + V.driver : '동승석') + (V.tires ? ' · 바퀴 터짐' : ''));
      const put = (b, v, low) => { hide(b.q, v === undefined || v === null); if (v === undefined || v === null) return; const k = G.clamp(v, 0, 1); pct(b.f, k * 100); txt(b.n, Math.round(k * 100) + '%'); tog(b.q, 'low', k < low); };
      put(car.hp, V.hp, 0.3); put(car.fu, V.fuel, 0.2);
    }
  }
  const far2 = (d) => (d < 995 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km');

  H.init = function () {
    if (H.COARSE) carPad();
    cv = el.compass; g = cv.getContext('2d'); buildPanels(); buildPosts(); buildPingMarks();
    H.parts.push(compass, squad, panels); G.on('tick', postTick);
  };
})();
