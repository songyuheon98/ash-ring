/* 개발용: 시험 화면을 한 번에 준비한다. await bootTest() — 음소거 확인, dbg·brtest·placetest 읽기, 화면 숨기기, 맑은 하늘, 고운 무늬 */
(function () {
  const ld = (n) => new Promise((r, j) => { const s = document.createElement('script'); s.src = 'js/' + n + '.js?' + Date.now(); s.onload = r; s.onerror = j; document.head.appendChild(s); });
  window.bootTest = async function (o) {
    o = o || {};
    for (let i = 0; i < 150 && !(window.G && G.tick); i++) await new Promise((r) => setTimeout(r, 200));
    if (!G.mute) throw new Error('not muted');
    /* 오류를 모아 둔다 */
    if (!window.__errs) {
      window.__errs = []; const add = (t) => { if (__errs.length < 40) __errs.push(t); };
      window.addEventListener('error', (e) => add(e.message + ' @ ' + (e.filename || '').split('/').pop() + ':' + e.lineno)); window.addEventListener('unhandledrejection', (e) => add('promise ' + String((e.reason && e.reason.stack) || e.reason).slice(0, 300)));
      const ce = console.error; console.error = function (...a) { add('console ' + a.map(String).join(' ').slice(0, 400)); ce.apply(console, a); };
    }
    for (const n of ['dbg', 'brtest', 'placetest'].concat(o.more || [])) await ld(n);
    if (o.ui !== true) hideUI(); step(3);
    if (G.texFine && !G.texReady) G.texFine(true);
    G.setSky(o.sky === undefined ? 0 : o.sky); step(2);
    /* 시험 카메라(cam2)로 찍을 때도 집 안 빛을 그 자리에서 잰다 */
    if (G.inLight && G.draw && !G.draw.test) { const d0 = G.draw; G.draw = (s, c) => { if (c === window.cam2) { G.inLight.eye = cam2.position; G.inLight.update(20000); G.inLight.eye = null; } d0(s, c); }; G.draw.test = true; }
    return true;
  };
  /* 판을 시작해 땅 위 (x, z)에 총을 들고 선다. poi 이름과 옆으로 비킨 거리로도 된다 */
  window.play = function (sq) { if (G.state !== 'title') G.toTitle(); G.opt.squad = !!sq; G.startSolo(); if (G.opt.sky === undefined) G.setSky(0); step(2); return G.state; };
  window.goTo = function (x, z, f, id, y) {
    const P = G.player; if (typeof x === 'string') { const p = G.POI.find((q) => q.id === x); return goTo(p.x + z[0], p.z + z[1], f, id, y); }
    G.placePlayer(x, z, f || 0); Object.assign(P, { air: false, glide: false, deploy: false, jet: false, thrust: false, vx: 0, vy: 0, vz: 0, trig: false, hp: 100 }); if (y !== undefined) P.y = y; if (G.padDown) G.padDown();
    if (id) { if (P.weapons.indexOf(id) < 0) { if (P.weapons.length > 3) P.weapons[0] = id; else P.weapons.push(id); } P.mags[id] = G.WEAPONS[id].mag; P.cur = P.weapons.indexOf(id); P.fireCd = P.reloadT = P.healT = 0; if (G.showGun) G.showGun(id); }
    G.camera.rotation.x = 0; step(6); return [P.hx, P.y, P.hz].map((v) => Math.round(v * 10) / 10);
  };
  window.look = function (x, y, z) { const P = G.player, e = P.y + 1.6, dx = x - P.hx, dz = z - P.hz; G.rig.rotation.y = Math.atan2(-dx, -dz); G.camera.rotation.x = Math.atan2(y - e, Math.hypot(dx, dz)); step(2); };
  /* 여러 장을 한 장에 붙여 shots/이름.jpg로 남긴다: await pics([['이름', snap(640, 360)], …], 칸, 이름) */
  window.snap = function (w, h) { const c = G.renderer.domElement, o = document.createElement('canvas'); o.width = w || 640; o.height = h || 360; step(1); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o; };
  window.pics = async function (list, cols, name) {
    const w = list[0][1].width, h = list[0][1].height, o = document.createElement('canvas'), g = o.getContext('2d'); o.width = cols * w; o.height = Math.ceil(list.length / cols) * h;
    list.forEach((q, i) => { const x = (i % cols) * w, y = (i / cols | 0) * h; g.drawImage(q[1], x, y); g.font = 'bold 18px sans-serif'; g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect(x, y, g.measureText(q[0]).width + 16, 26); g.fillStyle = '#fff'; g.fillText(q[0], x + 8, y + 19); });
    const b = await new Promise((r) => o.toBlob(r, 'image/jpeg', 0.9)); return fetch('/shot?n=' + name, { method: 'POST', body: new Uint8Array(await b.arrayBuffer()) }).then((r) => r.status);
  };
  window.at = async function (name, x, z, lx, ly, lz, y) { goTo(x, z, 0, 'rifle', y); G.inLight.update(4000); step(30); look(lx, ly, lz); step(30); return [name, snap(640, 360)]; };
  /* 등불 여섯 장면 */
  window.lampShow = async function (name, sky) {
    const V = G.POI.find((p) => p.id === 'village'), T = G.POI.find((p) => p.id === 'town'), L = []; G.setSky(sky === undefined ? 5 : sky); step(200);
    L.push(await at('마을 마당', V.x - 2, V.z + 4, V.x - 9, G.heightAt(V.x - 9, V.z - 5) + 1.4, V.z - 12));
    const H = G.houses.find((h) => Math.hypot(h.cx - V.x, h.cz - V.z) < 40 && G.lamps.some((l) => Math.abs(l.x - h.cx) < h.w / 2 && Math.abs(l.z - h.cz) < h.d / 2));
    L.push(await at('등 켜진 집 안', H.cx + H.w * 0.3, H.cz + H.d * 0.25, H.cx - 3, H.y + 1.2, H.cz - 2)); L.push(await at('집 밖에서', H.cx + 9, H.cz + 9, H.cx, H.y + 1.5, H.cz));
    const l0 = G.lamps.filter((l) => l.out).sort((a, b) => Math.hypot(a.x - V.x, a.z - V.z) - Math.hypot(b.x - V.x, b.z - V.z))[2];
    L.push(await at('가로등 아래', l0.x + 7, l0.z + 7, l0.x, l0.y - 2.5, l0.z)); L.push(await at('장터 쪽', T.x + 40, T.z + 34, T.x, G.heightAt(T.x, T.z) + 2, T.z)); L.push(await at('언덕에서 본 마을', V.x + 40, V.z + 60, V.x, G.heightAt(V.x, V.z) + 2, V.z));
    return pics(L, 2, name);
  };
  /* 멀리서 본 장소: 거리 d, 높이 h, 방향 a(라디안), 겨누는 높이 t. 플레이어를 그 자리 공중에 붙들어 두고 게임이 스스로 그리게 한다 */
  window.far = async function (id, d, h, a, name, t) {
    const p = typeof id === 'string' ? G.POI.find((q) => q.id === id) : id, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, y = Math.max(G.heightAt(x, z), 0) + h;
    goTo(x, z, 0, 'rifle', y); G.inLight.update(4000);
    const hide = () => { for (const o of G.camera.children) if (o.visible && !o.isLight) { o.visible = false; hid.push(o); } }, hid = [];
    for (let i = 0; i < 14; i++) { goTo(x, z, 0, 'rifle', y); look(p.x, G.heightAt(p.x, p.z) + (t === undefined ? 4 : t), p.z); step(1); }
    hide(); if (G.draw) G.draw(G.scene, G.camera); else G.renderer.render(G.scene, G.camera);
    const src = G.renderer.domElement, c = document.createElement('canvas'); c.width = 640; c.height = 360; c.getContext('2d').drawImage(src, 0, 0, 640, 360); for (const o of hid) o.visible = true;
    return [name || p.name, c];
  };
  /* 용도마다 방 하나씩 */
  window.roomShow = async function (name, sky, list) {
    const L = []; G.setSky(sky); step(200);
    for (const u of list || ['home', 'shop', 'inn', 'school', 'barracks', 'office', 'work', 'boat']) {
      const ok = (q) => q.use === u && q.w > 3 && q.d > 3, r = (G.rooms || []).find((q) => ok(q) && G.lamps.some((l) => Math.abs(l.x - q.cx) < q.w / 2 && Math.abs(l.z - q.cz) < q.d / 2 && l.y > q.y && l.y < q.y + 5)) || (G.rooms || []).find(ok); if (!r) continue;
      const a = Math.max(0.8, r.w / 2 - 0.9), b = Math.max(0.8, r.d / 2 - 0.9); goTo(r.cx + a, r.cz + b, 0, 'rifle', r.y + 0.05); G.inLight.update(6000); step(12); look(r.cx - a * 0.6, r.y + 1, r.cz - b * 0.8); step(12); L.push([u, snap(640, 360)]);
    }
    return pics(L, 2, name);
  };
  /* 공중의 한 점에서 본 그림: await fly('이름', x, y, z, 볼 x, 볼 y, 볼 z, [너비, 높이]) */
  window.fly = async function (name, x, y, z, tx, ty, tz, size) {
    const P = G.player, mv = G.movePlayer, dx = tx - x, dz = tz - z, hid = []; goTo(x, z, 0, 'rifle', y);
    G.movePlayer = () => { G.rig.position.set(x, y, z); P.vx = P.vy = P.vz = 0; };
    G.rig.position.set(x, y, z); G.rig.rotation.y = Math.atan2(-dx, -dz); G.camera.rotation.x = Math.atan2(ty - (y + 1.6), Math.hypot(dx, dz)); G.inLight.update(4000); step(16); G.movePlayer = mv;
    for (const o of G.camera.children) if (o.visible && !o.isLight) { o.visible = false; hid.push(o); }
    G.scene.updateMatrixWorld(); if (G.draw) G.draw(G.scene, G.camera); else G.renderer.render(G.scene, G.camera);
    const w = (size || [640, 360])[0], h = (size || [640, 360])[1], c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(G.renderer.domElement, 0, 0, w, h); for (const o of hid) o.visible = true;
    return [name, c];
  };
  window.alone = function () { for (const b of G.bots) b.hide = true; const u = G.updateBots, z = G.updateZone; G.updateBots = () => {}; G.updateZone = (dt) => { const Q = G.zone, t = Q.t; z(dt); Q.t = t; }; return () => { G.updateBots = u; G.updateZone = z; }; };
})();
