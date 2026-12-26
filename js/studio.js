/* 개발용(게임에 넣지 않는다): 섬 없이 사람만 보는 스튜디오. main.js가 주소에 studio가 있으면 이 파일로 넘긴다.
   dev/serve.py로 연다. PC 표: http://localhost:8777/dev-xr.html#mute-studio   헤드셋 표: …/dev-xr.html#mute-studio-quest
   2초면 열린다. 콘솔에서 await ST.ready 뒤에 쓴다. 사진은 shots/<이름>.jpg로 남는다
     const p = ST.person(look, { q: 0 });       사람 하나(새 몸 G.PP.body + 새 머리 G.PP.head, 없으면 마네킹). look: { jacket, outfit, … } 또는 번호(G.randomLook(n))
     ST.pose(p, 'aim');                          표준 자세(G.RIG.POSES의 이름 또는 fk 각)
     ST.shot({ a: 0, d: 4, h: 1.2, y: 0.95, f: 26 }, 480, 640)   캔버스 한 장(a 도: 0 앞, 90 그 사람의 왼쪽 옆, 180 뒤)
     await ST.bench('이름', { looks: [남, 여], clay: false })      모두가 같은 각도로 견주는 표준 사진들: _body _pose _limb _face _crowd
     await ST.film('이름', av, { state: { speed: 3.4 }, secs: 1.2, n: 8 })   움직임을 필름처럼(G.makeAvatar로 만든 사람)
     새 움직임(G.PM)은 ST.person으로 만든 사람에게도 된다: const p = ST.person(1); ST.gun(p, 'rifle'); await ST.film('이름', p, { state: { speed: 3.4, weapon: 'rifle' }, … })
     ST.clay(true)  무늬 없는 회색 점토(모양만 본다)   ST.sky(n)  하늘과 빛(0 맑은 낮, 1 해 질 녘, 2 흐린 날, 5 달밤)   ST.stats(p)  삼각형·그리기 호출   ST.cost(n)  n명을 움직이고 그리는 시간
     await ST.bodies('이름', [look…], { a: [0, 140], pose: 'stand', cols: 10 })   옷차림 여럿을 한 장에     await ST.heads('이름', [look…], { a: [0, 40, 90] })   머리 여럿을 한 장에
   무대: 가운데는 평평. 층계(단 높이 17 cm)는 x 45~48·z 47→44 m, 20° 비탈은 x 35~38·z 48→42 m(ST.STAIR, ST.RAMP) */
(function () {
  'use strict';
  const G = window.G, Q = !!G.isQuest, D = Math.PI / 180;
  if (!G.mute) throw new Error('주소에 #mute가 없다');
  const errs = (window.__errs = window.__errs || []), add = (t) => { if (errs.length < 60) errs.push(String(t).slice(0, 400)); };
  window.addEventListener('error', (e) => add(e.message + ' @ ' + (e.filename || '').split('/').pop() + ':' + e.lineno)); window.addEventListener('unhandledrejection', (e) => add('promise ' + ((e.reason && e.reason.stack) || e.reason)));
  const ce = console.error; console.error = function (...a) { add('console ' + a.map(String).join(' ')); ce.apply(console, a); };
  const cv = document.getElementById('view'); for (const e of [...document.body.children]) if (e !== cv && !e.contains(cv) && e.tagName !== 'SCRIPT') e.style.display = 'none';
  const R = (G.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }));
  R.setPixelRatio(1); R.setSize(1280, 720, false);
  const scene = (G.scene = new THREE.Scene()), cam = (G.camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.02, 600)), rig = (G.rig = new THREE.Group()); cam.rotation.order = 'YXZ'; rig.add(cam); scene.add(rig); cam.position.set(0, 1.6, 0); rig.position.set(0, 0, 6);
  Object.assign(G, { state: 'title', now: 0, matchT: 0, overT: 0, stormK: 0, result: null, solo: true, paused: false });

  /* ── 무대 ── */
  const H0 = (x, z) => (x > 5 && x < 8 ? Math.max(0, Math.min(10, Math.ceil((3 - z) / 0.28))) * 0.17 * (z > -3 && z < 3 ? 1 : z <= -3 ? 1 : 0) : x < -5 && x > -8 ? Math.max(0, Math.min(1, (3 - z) / 6)) * 6 * Math.tan(20 * D) : 0);
  const OX = 40, OZ = 45, H = (x, z) => H0(x - OX, z - OZ);
  G.heightAt = G.floorAt = H; G.standAt = (x, z) => H(x, z); G.rayBoxes = (x, y, z, dx, dy, dz, l) => l; G.nearBoxes = () => []; G.outsideZone = () => false; G.flatW = () => 1; G.ceilAt = () => 99; G.under = () => false; if (!G.groundRGB) G.groundRGB = () => [0.5, 0.5, 0.5];
  function stage() {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#8d8a83'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 26000; i++) { const v = 110 + Math.random() * 60; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 6) + ',0.18)'; g.fillRect(Math.random() * 1024, Math.random() * 1024, 1 + Math.random() * 3, 1 + Math.random() * 3); }
    g.strokeStyle = 'rgba(40,40,40,0.35)'; g.lineWidth = 3; g.strokeRect(0, 0, 1024, 1024);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(80, 80); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    const m = new THREE.MeshLambertMaterial({ map: t }), f = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), m); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; scene.add(f);
    const g2 = new THREE.MeshLambertMaterial({ color: 0x77746c });
    for (let i = 0; i < 10; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(3, 0.17 * (i + 1), 0.28), g2); b.position.set(OX + 6.5, 0.085 * (i + 1), OZ + 3 - 0.28 * (i + 0.5)); b.castShadow = b.receiveShadow = true; scene.add(b); }
    const s = new THREE.Mesh(new THREE.BoxGeometry(3, 0.2, 6 / Math.cos(20 * D)), g2); s.rotation.x = 20 * D; s.position.set(OX - 6.5, 3 * Math.tan(20 * D) - 0.1 * Math.cos(20 * D), OZ); s.castShadow = s.receiveShadow = true; scene.add(s);
  }

  /* ── 게임 쪽 준비: 무늬와 빛만 만들고, 사람·총에 관한 파일의 init만 부른다 ── */
  const OK = /^(pp|pf|pm)[a-z0-9]*$|^(tex\d?|human|toon|iris|head|hairs|wear|wear2|avatar|gear|avpose|avfall|looks|gunparts|gunatt|arsenal|gunfp|gunset\d|gunclip|gunhold|gunkit|gunthird|post)$/;
  const skipped = [];
  function boot() {
    G.initTex(); G.initRender(); stage();
    if (G.farShade) { G.farShade.k = 0; G.farShade.sky = 0; }
    for (const fn of (G.EV.init || []).slice()) { const n = (fn.at || '').split('/').pop().split('.')[0]; if (!OK.test(n)) { skipped.push(n); continue; } try { fn(); } catch (e) { add('init ' + n + ': ' + (e.stack || e)); } }
    try { G.setSky(0); } catch (e) { add('sky ' + (e.stack || e)); }
    ST.on = true;
  }

  /* ── 마네킹 ── 새 몸이 없을 때 대신 서는 매끈한 인형(관절이 보이게) */
  function loft(o, rows, n, wt) {                               // rows: [x, y, z, rx, rz, 뼈·무게…]
    const at = o.p.length / 3; rows.forEach((r) => { for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2; o.p.push(r[0] + Math.sin(a) * r[3], r[1], r[2] + Math.cos(a) * r[4]); const w = r[5]; for (let k = 0; k < 4; k++) { o.s.push(w[k * 2] === undefined ? 0 : w[k * 2]); o.w.push(w[k * 2 + 1] || 0); } } });
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const a = at + i * n + j, b = at + i * n + (j + 1) % n, c = a + n, d = b + n; o.i.push(a, b, c, b, d, c); }
    for (const e of [0, rows.length - 1]) for (let j = 1; j < n - 1; j++) { const a = at + e * n; o.i.push(a, a + (e ? j : j + 1), a + (e ? j + 1 : j)); }
  }
  function geoOf(o) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(o.s, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(o.w, 4)); g.setIndex(o.i); g.computeVertexNormals(); return g; }
  const manM = new THREE.MeshLambertMaterial({ color: 0xb8a48e }), CLAY = new THREE.MeshLambertMaterial({ color: 0xa39c92 });
  const st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function mannequin(look) {
    const sex = G.sexOf(look), Z = G.RIG.REST[sex], J = Z.J, B = G.RIG.B, o = { p: [], s: [], w: [], i: [] }, h = J.HIP, k = sex ? 1 : 0.88;
    const T = [[-0.1, 0.12, 0.09], [-0.03, 0.165, 0.115], [0.04, 0.17, 0.115], [0.1, 0.155, 0.1], [0.17, 0.142, 0.095], [0.25, 0.15, 0.1], [0.33, 0.162, 0.112], [0.4, 0.165, 0.115], [0.46, 0.15, 0.1], [0.51, 0.1, 0.075], [0.545, 0.062, 0.06], [0.6, 0.056, 0.057], [0.64, 0.055, 0.058]];
    const T2 = G.PP.head ? T.slice(0, -3).concat([[0.527, 0.069, 0.056], [0.531, 0.02, 0.02]]) : T;      // 머리 파일이 있으면 목은 머리 쪽 것이 보이게 비운다
    loft(o, T2.map((r) => { const y = r[0], a = 1 - st(0.02, 0.17, y), c = st(0.17, 0.33, y), n = st(0.5, 0.62, y); return [0, h + y, 0, r[1] * (y > 0.2 && y < 0.5 ? k : sex ? 1 : 1.0), r[2] * k, [B.pel, a * (1 - n), B.spi, (1 - a - c) * (1 - n), B.che, c * (1 - n), B.nek, n]]; }), 18);
    for (let i = 0; i < 2; i++) {
      const S = Z.p[B.ua[i]], E = Z.p[B.fa[i]], W = Z.p[B.hd[i]], rows = [], L = (a, b, t) => a + (b - a) * t;
      for (const [t, r] of [[-0.08, 0.03], [0, 0.058], [0.12, 0.06], [0.35, 0.052], [0.6, 0.048], [0.85, 0.042], [0.95, 0.041], [1, 0.041]]) { const q = st(0.1, 0.8, t), e = st(0.82, 1.05, t); rows.push([L(S.x, E.x, t), L(S.y, E.y, t), L(S.z, E.z, t), r * k * 0.95, r * k, [B.ua[i], (1 - q) * (1 - e), B.uaT[i], q * (1 - e), B.el[i], e]]); }
      for (const [t, r] of [[0.06, 0.042], [0.2, 0.045], [0.45, 0.039], [0.7, 0.032], [0.9, 0.027], [1, 0.027]]) { const e = 1 - st(0, 0.16, t), q = st(0.3, 0.95, t); rows.push([L(E.x, W.x, t), L(E.y, W.y, t), L(E.z, W.z, t), r * k, r * k, [B.el[i], e, B.fa[i], (1 - e) * (1 - q), B.faT[i], (1 - e) * q]]); }
      loft(o, rows.reverse(), 10);
      const d = Z.foreD[i], hs = i ? 1 : -1; loft(o, [[0.19, 0.012, 0.018], [0.15, 0.02, 0.036], [0.08, 0.024, 0.044], [0.03, 0.02, 0.034], [0, 0.02, 0.027]].map((r) => [W.x + d.x * r[0], W.y + d.y * r[0], W.z + d.z * r[0], r[1] * k, r[2] * k, [B.hd[i], 1]]), 8);
      const x = hs * J.HPX, leg = []; for (const [y, rx, rz, z] of [[0.03, 0.085, 0.095, -0.005], [-0.06, 0.088, 0.092, 0], [-0.2, 0.076, 0.08, 0.004], [-0.33, 0.062, 0.064, 0.004], [-0.4, 0.056, 0.06, 0.004], [-0.435, 0.055, 0.062, 0.006], [-0.48, 0.05, 0.056, 0], [-0.56, 0.054, 0.058, -0.012], [-0.68, 0.045, 0.047, -0.01], [-0.8, 0.035, 0.038, -0.004], [-0.865, 0.034, 0.04, -0.004]]) {
        const q = st(-0.05, -0.36, y), e = st(-0.36, -0.44, y) * (1 - st(-0.44, -0.52, y)), s = st(-0.44, -0.52, y), hp = 1 - st(0.06, -0.1, y); leg.push([x * (y > -0.02 ? 0.95 : 1), h + y, z, rx * (sex ? 1 : 1), rz, s > 0 || e > 0 ? [B.thT[i], Math.max(0, 1 - e - s), B.kn[i], e, B.sh[i], s] : [B.pel, hp * 0.6, B.th[i], (1 - hp * 0.6) * (1 - q), B.thT[i], (1 - hp * 0.6) * q]]);
      }
      loft(o, leg.reverse(), 12); const ft = [[-0.075, 0.045, 0.03], [-0.03, 0.05, 0.042], [0.06, 0.052, 0.036], [0.135, 0.05, 0.026], [0.2, 0.03, 0.012]]; const at = o.p.length / 3, n = 10;      // 발은 앞뒤로 눕힌 통
      ft.forEach((r) => { const t = st(0.1, 0.17, r[0]); for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2; o.p.push(x + Math.sin(a) * r[1], Math.max(0.0, 0.0 + r[2] + 0.005 + Math.cos(a) * r[2]), r[0]); o.s.push(B.ft[i], B.to[i], 0, 0); o.w.push(1 - t, t, 0, 0); } });
      for (let r = 0; r < ft.length - 1; r++) for (let j = 0; j < n; j++) { const a = at + r * n + j, b = at + r * n + (j + 1) % n; o.i.push(a, a + n, b, b, a + n, b + n); } for (const e of [0, ft.length - 1]) for (let j = 1; j < n - 1; j++) { const a = at + e * n; o.i.push(a, a + (e ? j + 1 : j), a + (e ? j : j + 1)); }
    }
    return { parts: [{ geo: geoOf(o), mat: manM }] };
  }
  function egg(look) {
    const sex = G.sexOf(look), J = G.RIG.REST[sex].J, B = G.RIG.B, g = new THREE.SphereGeometry(1, 24, 18), n = g.attributes.position.count, s = new Uint8Array(n * 4), w = new Float32Array(n * 4), c = (J.TOP + J.CHIN) / 2, hh = (J.TOP - J.CHIN) / 2;
    const p = g.attributes.position; for (let i = 0; i < n; i++) { const y = p.getY(i), nar = y < 0 ? 1 + y * 0.28 : 1; p.setXYZ(i, p.getX(i) * 0.077 * nar, J.HIP + c + y * hh, p.getZ(i) * 0.098 * nar + 0.012 + (y < 0 ? -y * 0.01 : 0)); s[i * 4] = B.hed; w[i * 4] = 1; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(s, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); g.computeVertexNormals(); return { parts: [{ geo: g, mat: manM }] };
  }

  /* ── 사람 ── */
  const people = [], ME = new THREE.Vector3();
  function person(look, o) {
    o = o || {}; if (typeof look === 'number') look = G.randomLook(look); look = Object.assign({ jacket: 0x556070, helm: 0x3c4634, vest: 0x4d5340, pack: 0x8a7a55, skin: 0xd8a47c }, look || {});
    const sex = G.sexOf(look), q = o.q === undefined ? (Q ? 1 : 0) : o.q, p = { look: look, sex: sex, q: q, rig: new G.RIG.Rig(sex), T: new G.RIG.Joints(), root: new THREE.Group(), parts: [], src: [], k: o.k || G.RIG.size(look) };
    const t0 = performance.now(); for (const f of [o.body === false ? null : G.PP.body || mannequin, o.head === false ? null : G.PP.head || egg, o.gear && G.PP.gear ? (l, k) => G.PP.gear(l, k, o.gear) : null]) if (f) { const r = f(look, q, o); if (!r) continue; p.src.push(r);
      for (const s of r.parts) { const m = new THREE.SkinnedMesh(s.geo, s.mat); m.bindMode = 'detached'; m.bind(p.rig, G.RIG.IDM); m.frustumCulled = false; m.castShadow = s.shadow !== false; m.receiveShadow = true; m.renderOrder = s.order || 0; m.userData.mat = s.mat; if (s.depth) m.customDepthMaterial = s.depth; if (clayOn) m.material = CLAY; p.root.add(m); p.parts.push(m); } }
    p.ms = Math.round((performance.now() - t0) * 10) / 10; p.root.scale.setScalar(p.k); p.root.position.set(o.x || 0, H(o.x || 0, o.z || 0), o.z || 0); p.root.rotation.y = (o.yaw || 0) * D; scene.add(p.root); people.push(p); pose(p, o.pose || 'rest'); return p;
  }
  function pose(p, k) { const o = typeof k === 'string' ? G.RIG.POSES[k] : k; if (!o) throw new Error('자세 ' + k); G.RIG.fk(p.T, o, p.sex); G.RIG.write(p.rig, p.T); return p; }
  function clear() { for (const p of people) { scene.remove(p.root); for (const m of p.parts) { m.geometry.dispose(); } for (const s of p.src) if (s.dispose) s.dispose(); if (p.rig.boneTexture) p.rig.boneTexture.dispose(); } people.length = 0; for (const a of avs) { if (a.root.parent) a.root.parent.remove(a.root); if (G.dropAvatar) G.dropAvatar(a); } avs.length = 0; }
  let clayOn = false; function clay(on) { clayOn = !!on; for (const p of people) for (const m of p.parts) m.material = on ? CLAY : m.userData.mat; }
  function stats(p) { let t = 0, c = 0; const l = p.parts || []; if (l.length) for (const m of l) { const g = m.geometry; t += (g.index ? Math.min(g.index.count, g.drawRange.count) : Math.min(g.attributes.position.count, g.drawRange.count)) / 3; c++; } else p.root.traverseVisible((m) => { if (m.isMesh) { const g = m.geometry; t += (g.index ? Math.min(g.index.count, g.drawRange.count) : Math.min(g.attributes.position.count, g.drawRange.count)) / 3; c++; } }); return { tris: Math.round(t), draws: c, buildMs: p.ms }; }

  /* ── 찍기 ── */
  let tick = 0; const life = (dt) => { for (const p of people) for (const s of p.src) if (s.life) s.life(p, dt); };
  function step(n) { for (let i = 0; i < (n || 1); i++) { G.now += 1 / 60; life(1 / 60); G.renderer.info.reset(); try { G.updateRender(1 / 60); } catch (e) { add('updateRender ' + (e.stack || e)); } tick++; } }
  function look(c, w, h) {
    c = Object.assign({ a: 0, d: 4, h: 1.2, y: 0.95, f: 26, x: 0, z: 0 }, c || {}); if (w) { if (cv.width !== w || cv.height !== h) R.setSize(w, h, false); }
    cam.fov = c.f; cam.aspect = cv.width / cv.height; cam.updateProjectionMatrix(); const x = c.x + Math.sin(c.a * D) * c.d, z = c.z + Math.cos(c.a * D) * c.d, y0 = H(c.x, c.z); rig.position.set(x, 0, z); rig.rotation.set(0, 0, 0); cam.position.set(0, y0 + c.h, 0); rig.updateMatrixWorld(true); cam.lookAt(c.x, y0 + c.y, c.z); cam.updateMatrixWorld(true);
    Object.assign(G.player, { hx: c.x, hz: c.z, x: c.x, z: c.z, y: 0, hy: 1.6 });
  }
  function draw() { scene.updateMatrixWorld(true); if (G.draw && !Q) G.draw(scene, cam); else R.render(scene, cam); }
  function shot(c, w, h, o) {
    look(c, w || 480, h || 640); step(2); draw(); const k = document.createElement('canvas'); k.width = cv.width; k.height = cv.height; const g = k.getContext('2d'); g.drawImage(cv, 0, 0);
    if (o && o.ruler) { const top = o.ruler, n = 7.5; g.font = '12px sans-serif'; g.lineWidth = 1; for (let i = 0; i <= 8; i++) { const y = top - (top - 0.025) * (i / n), v = ME.set(cam.matrixWorld.elements[12] * 0 + (c.x || 0), Math.max(0, y), c.z || 0).project(cam), py = (0.5 - v.y / 2) * k.height; if (i > n && i > 7.5) { continue; } g.strokeStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.moveTo(0, py); g.lineTo(k.width, py); g.stroke(); g.fillStyle = '#000'; g.fillText(i + ' · ' + Math.round(y * 100) + 'cm', 4, py - 3); } }
    return k;
  }
  /* 빛은 그대로 두고 사람을 돌려 찍는다(어느 쪽에서 보아도 같은 빛) */
  function turn(p, c, w, h, o) { const a = -(c.a || 0) * D, x = c.x || 0, z = c.z || 0, r = p.root; r.rotation.y = a; const k = shot(Object.assign({}, c, { a: 0, x: r.position.x + x * Math.cos(a) + z * Math.sin(a), z: r.position.z - x * Math.sin(a) + z * Math.cos(a) }), w, h, o); r.rotation.y = 0; return k; }
  async function bodies(name, list, o) { o = Object.assign({ a: [0, 140], pose: 'stand', cols: 10, w: 200, h: 420 }, o || {}); clear(); clay(!!o.clay); const l = [], ln = []; list.forEach((k, i) => { const p = person(k, o); pose(p, o.pose); for (const a of o.a) l.push([i + (a ? ' ' + a + '°' : ' ' + ((G.LOOK_COLORS.outfit || [])[p.look.outfit | 0] || '')), turn(p, Object.assign({ a: a, d: 6.4, h: 1.1, y: 0.92, f: 17.5 }, o.cam || {}), o.w, o.h)]); ln.push(stats(p).tris); clear(); }); return (await sheet(name, l, o.cols)) + ' tris ' + Math.min(...ln) + '~' + Math.max(...ln); }
  async function heads(name, list, o) { o = Object.assign({ a: [0, 40, 90], cols: 9, w: 240, h: 280 }, o || {}); clear(); clay(!!o.clay); const l = []; list.forEach((k, i) => { const p = person(k, Object.assign({}, o)), y = (0.955 + 0.735) * p.k; pose(p, o.pose || 'stand'); for (const a of o.a) l.push([i + (a ? ' ' + a + '°' : ' f' + (p.look.face | 0) + ' h' + (p.look.hat | 0)), turn(p, Object.assign({ a: a, d: 1.1, h: y + 0.03, y: y - 0.01, z: 0.02, f: 19 }, o.cam || {}), o.w, o.h)]); clear(); }); return sheet(name, l, o.cols); }
  /* 인물 사진(외모를 고르는 사진): 1.7 m 앞 14° 렌즈. 사람마다 다섯 장 — 흐린 날 앞·35°·옆, 맑은 날 35°, 맑은 날 2.5 m(게임에서 보는 거리)
     await ST.portrait('이름', [look…], { sky: 2, sun: 0, a: [0, -35, 90], w: 300, h: 360, names: [...] }) */
  async function portrait(name, list, o) {
    o = Object.assign({ sky: 2, sun: 0, a: [0, -35, 90], w: 300, h: 360 }, o || {}); clear(); clay(!!o.clay); const rows = list.map(() => []), nm = (i, p) => (o.names && o.names[i]) || (i + ' f' + (p.look.face | 0) + ' h' + (p.look.hat | 0));
    for (const pass of [0, 1]) {
      if (pass && o.sun === null) break; G.setSky(pass ? o.sun : o.sky); step(4);
      list.forEach((k, i) => { const p = person(k, Object.assign({}, o)), y = (0.955 + 0.735) * p.k, C = { d: 1.7, h: y + 0.01, y: y - 0.015, z: 0.02, f: 14 }; pose(p, o.pose || 'stand'); if (!pass) o.a.forEach((a, q) => rows[i].push([q ? a + '°' : nm(i, p), turn(p, Object.assign({ a: a }, C, o.cam || {}), o.w, o.h)])); else { rows[i].push(['해 35°', turn(p, Object.assign({ a: 35 }, C, o.cam || {}), o.w, o.h)]); rows[i].push(['2.5 m', turn(p, { a: 15, d: 2.5, h: y, y: y - 0.12, f: 22 }, o.w, o.h)]); } clear(); });
    }
    G.setSky(0); return sheet(name, rows.flat(), rows[0].length * (o.per || (list.length > 3 ? 2 : 1)));
  }
  async function sheet(name, list, cols) {
    const w = Math.max(...list.map((q) => q[1].width)), h = Math.max(...list.map((q) => q[1].height)), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = cols * w; c.height = Math.ceil(list.length / cols) * h; g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height);
    list.forEach((q, i) => { const x = (i % cols) * w, y = ((i / cols) | 0) * h; g.drawImage(q[1], x, y); g.font = 'bold 16px sans-serif'; g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y, g.measureText(q[0]).width + 12, 23); g.fillStyle = '#fff'; g.fillText(q[0], x + 6, y + 17); });
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)), s = await fetch('/shot?n=' + name.toLowerCase(), { method: 'POST', body: new Uint8Array(await b.arrayBuffer()) }); return name.toLowerCase() + '.jpg ' + s.status;
  }
  /* 모두가 같은 각도로 견주는 표준 사진. looks를 주지 않으면 남녀 한 사람씩 */
  async function bench(name, o) {
    o = o || {}; const L = o.looks || [{ sex: 1, face: 1, outfit: 2, bottom: 0, shoes: 4, hat: 4, body: 0, jacket: 0x556070 }, { sex: 0, face: 0, outfit: 0, bottom: 0, shoes: 1, hat: 7, body: 0, jacket: 0x8a5a4a }], out = [], q = { q: o.q }, S = (k) => o.only && o.only.indexOf(k) < 0; clear(); clay(!!o.clay);
    if (!S('body')) { const l = []; for (const k of L) { const p = person(k, q), t = 1.805 * p.k; for (const a of [0, 40, 90, 180]) l.push([(p.sex ? '남 ' : '여 ') + a + '°', turn(p, { a: a, d: 6.4, h: 1.0, y: 0.92, f: 18.5 }, 400, 640, { ruler: t })]); out.push(JSON.stringify(stats(p))); clear(); } out.push(await sheet(name + '_body', l, 4)); }
    if (!S('pose')) { const l = [], P = ['stand', 'aim', 'run', 'stride', 'squat', 'kneel', 'sit', 'twist', 'bend', 'armsup', 'forward', 'lean']; for (const k of L) { const p = person(k, q); for (const s of P) { pose(p, s); l.push([s, turn(p, { a: s === 'run' || s === 'stride' || s === 'squat' || s === 'sit' || s === 'bend' ? 65 : 28, d: 6.2, h: 1.25, y: s === 'armsup' ? 1.05 : 0.86, f: s === 'armsup' ? 22 : 19.5 }, 340, 480)]); } clear(); } out.push(await sheet(name + '_pose', l, 6)); }
    if (!S('limb')) { const l = [], V = [['어깨 앞', 'stand', { a: 25, d: 1.7, h: 1.45, y: 1.32, x: 0.12, f: 24 }], ['어깨 올림', 'armsup', { a: 20, d: 1.9, h: 1.5, y: 1.5, x: 0.1, f: 26 }], ['어깨 옆', 'tpose', { a: 0, d: 2, h: 1.45, y: 1.36, x: 0.35, f: 26 }], ['팔꿈치 90', 'elbow90', { a: 75, d: 1.5, h: 1.25, y: 1.15, x: 0.2, z: 0.1, f: 24 }], ['팔꿈치 140', 'elbow140', { a: 60, d: 1.5, h: 1.3, y: 1.25, x: 0.2, z: 0.15, f: 24 }], ['손', 'rest', { a: 60, d: 0.9, h: 0.98, y: 0.86, x: 0.5, z: 0.05, f: 24 }],
      ['무릎 앉기', 'sit', { a: 60, d: 1.8, h: 0.75, y: 0.45, x: 0.1, z: 0.3, f: 26 }], ['무릎 쪼그림', 'squat', { a: 60, d: 2, h: 0.8, y: 0.45, x: 0.1, z: 0.2, f: 28 }], ['무릎 뒤', 'run', { a: 120, d: 2, h: 0.8, y: 0.6, x: 0, z: 0.05, f: 28 }], ['정강이·발', 'stand', { a: 35, d: 1.7, h: 0.5, y: 0.25, x: 0, f: 26 }], ['엉덩이 뒤', 'stride', { a: 160, d: 2, h: 1.1, y: 0.9, f: 26 }], ['겨눔 앞', 'aim', { a: 10, d: 2.2, h: 1.45, y: 1.28, z: 0.1, f: 26 }]];
      for (const k of L) { const p = person(k, q); for (const v of V) { pose(p, v[1]); l.push([v[0], turn(p, v[2], 400, 400)]); } clear(); } out.push(await sheet(name + '_limb', l, 6)); }
    if (!S('face')) { const l = []; for (const k of L) { const p = person(k, q), y = (0.955 + 0.72) * p.k; pose(p, 'stand'); for (const v of [['앞', 0, 0.75, 22], ['비스듬히', 38, 0.75, 22], ['옆', 90, 0.8, 22], ['뒤 비스듬히', 150, 0.85, 22], ['위에서', 20, 0.8, 22, 0.35], ['3 m', 15, 3, 12]]) l.push([(p.sex ? '남 ' : '여 ') + v[0], turn(p, { a: v[1], d: v[2], h: y + (v[4] || 0.03), y: y, z: 0.03, f: v[3] }, 420, 480)]); clear(); } out.push(await sheet(name + '_face', l, 6)); }
    if (!S('crowd')) { const l = [], n = o.n || 12; for (let i = 0; i < n; i++) { const p = person(i, Object.assign({ x: (i - (n - 1) / 2) * 0.82 }, q)); pose(p, ['stand', 'aim', 'stride', 'stand'][i % 4]); } l.push(['열두 사람', shot({ a: 0, d: 11.5, h: 1.5, y: 0.95, f: 17.5 }, 1600, 560)]); l.push(['뒤', shot({ a: 180, d: 11.5, h: 1.5, y: 0.95, f: 17.5 }, 1600, 560)]); l.push(['25 m', shot({ a: 20, d: 25, h: 1.6, y: 1, f: 26 }, 1600, 560)]); clear(); out.push(await sheet(name + '_crowd', l, 1)); }
    if (errs.length) out.push('errors: ' + errs.join(' | ')); return out.join('\n');
  }
  /* 게임이 쓰는 G.makeAvatar 사람: 움직임을 본다. o: { state, secs, n, cam, w, h, dir 나아가는 각, warm } */
  const avs = []; function avatar(look, o) { o = o || {}; if (typeof look === 'number') look = G.randomLook(look); const a = G.makeAvatar(look.jacket || 0x556070, look); a.pin = true; if (G.lodAvatar) G.lodAvatar(a, !!o.far); a.root.position.set(o.x || 0, H(o.x || 0, o.z || 0), o.z || 0); a.root.rotation.y = (o.yaw || 0) * D; scene.add(a.root); avs.push(a); return a; }
  /* 스튜디오의 사람(ST.person)에게 총을 들린다: 총 모델은 게임의 G.heldGun 그대로(원점은 권총 손잡이 자리, +z 총구). 움직임(G.PM)이 정한 m.gun 자리에 놓인다 */
  function gun(p, id) { if (p.gunM) { p.root.remove(p.gunM); p.gunM = null; } if (!id) return null; const g = G.heldGun && G.heldGun(id, false), M = g && (g.isMesh ? g : new THREE.Mesh(g, (G.gunMat && G.gunMat()) || new THREE.MeshLambertMaterial({ vertexColors: !!g.attributes.color, color: g.attributes.color ? 0xffffff : 0x3a3c40 }))); if (!M) return null; M.castShadow = true; p.root.add(M); p.gunM = M; p.gunId = id; return M; }
  function run(a, s, secs, o) { o = o || {}; const n = Math.round(secs * 60), y = a.root.rotation.y + (o.dir || 0) * D, r = a.root.position; for (let i = 0; i < n; i++) { G.now += 1 / 60; const q = typeof s === 'function' ? s(i / 60) : s; if (q.speed) { r.x += Math.sin(y) * q.speed / 60; r.z += Math.cos(y) * q.speed / 60; } if (!q.air && !o.y) r.y = H(r.x, r.z); if (o.each) o.each(a, i / 60); if (a.T && a.src) G.PM.drive(a, q, 1 / 60); else G.poseAvatar(a, q, 1 / 60); } }
  async function film(name, a, o) {
    o = Object.assign({ state: { speed: 0 }, secs: 1.2, n: 8, cam: { a: 90, d: 5, h: 1.1, y: 0.92, f: 24 }, w: 300, h: 420, cols: 8, warm: 1 }, o || {}); const l = []; run(a, o.state, o.warm, o);
    for (let i = 0; i < o.n; i++) { run(a, o.state, o.secs / o.n, o); const p = a.root.position; l.push([((i + 1) * o.secs / o.n).toFixed(2) + 's', shot(Object.assign({}, o.cam, { x: p.x + (o.cam.x || 0), z: p.z + (o.cam.z || 0) }), o.w, o.h)]); } return sheet(name, l, o.cols);
  }
  function cost(n) { clear(); const l = []; for (let i = 0; i < n; i++) l.push(person(i, { x: (i % 6 - 2.5) * 0.9, z: -((i / 6) | 0) * 1.2 })); look({ d: 9, h: 1.6, y: 0.9, f: 40 }, 1280, 720); const gl = R.getContext(), px = new Uint8Array(4), P = Object.keys(G.RIG.POSES); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); let a = 0; const t = performance.now(); for (let k = 0; k < 40; k++) { const t1 = performance.now(); for (const p of l) pose(p, P[(k + p.look.face) % P.length]); a += performance.now() - t1; step(1); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } const f = (performance.now() - t) / 40, s = l.reduce((x, p) => { const q = stats(p); return [x[0] + q.tris, x[1] + q.draws, x[2] + p.ms]; }, [0, 0, 0]); clear(); return { people: n, frameMs: +f.toFixed(2), poseMs: +(a / 40).toFixed(2), tris: s[0], draws: s[1], buildMsEach: +(s[2] / n).toFixed(1) }; }

  const ST = (window.ST = { on: false, people: people, avs: avs, person: person, pose: pose, clear: clear, clay: clay, stats: stats, shot: shot, sheet: sheet, bench: bench, turn: turn, bodies: bodies, heads: heads, portrait: portrait, STAIR: [OX + 6.5, OZ + 3.4], RAMP: [OX - 6.5, OZ + 3.4], avatar: avatar, run: run, film: film, cost: cost, gun: gun, step: step, look: look, draw: draw, height: H, sky: (n) => { G.setSky(n); step(3); }, skipped: skipped, errs: errs });
  ST.ready = new Promise((r) => setTimeout(async () => { try { await Promise.all(G.PP.wait || []); } catch (e) { add('wait ' + (e.stack || e)); } boot(); step(2); G.tick = () => {}; person(0); look({ a: 25 }, 1280, 720); draw(); r(true); }, 0));
})();
