/* 잿빛 고리 · flightui — 비행의 화면 표시: 항로 막대와 남은 시간, 보는 곳까지의 거리와 닿을 수 있는지, 고도계, 지도에 그리는 항로, 뱃머리의 항법대(VR에서도 보인다) */
(function () {
  'use strict';
  const G = window.G, F = G.flight, K = Math.sqrt(G.DROP / 260);
  const el = {}, last = {};
  let P = null, root = null, t10 = 0, tGaze = 0, desk = null, deskT = 0, base = null, said = -1, opened = false;
  const gaze = { on: false, x: 0, z: 0, d: 0, name: '', ok: 0 };

  const CSS = `
#fl{position:absolute;inset:0;pointer-events:none;font-variant-numeric:tabular-nums}
#fl [hidden]{display:none!important}
.fl-route{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 104px);transform:translateX(-50%);width:min(520px,62vw);display:flex;flex-direction:column;gap:7px;align-items:stretch;padding:7px 12px 9px;background:rgba(10,18,22,.6);text-shadow:0 1px 6px rgba(10,18,22,.85)}
.fl-row{display:flex;justify-content:space-between;align-items:baseline;font-size:.8rem;font-weight:700}
.fl-row b{font-family:var(--data);font-size:1.05rem;font-weight:700}
.fl-row i{font-style:normal;color:rgba(238,243,241,.86)}
.fl-track{position:relative;height:14px}
.fl-track::before{content:"";position:absolute;left:0;right:0;top:6px;height:2px;background:repeating-linear-gradient(90deg,rgba(238,243,241,.9) 0 7px,transparent 7px 13px);filter:drop-shadow(0 0 2px rgba(10,18,22,.9))}
.fl-done{position:absolute;left:0;top:5px;height:4px;width:100%;transform-origin:0 50%;background:var(--hud);box-shadow:0 0 0 1px rgba(10,18,22,.55)}
.fl-gate{position:absolute;top:0;width:2px;height:14px;margin-left:-1px;background:var(--amber);box-shadow:0 0 0 1px rgba(10,18,22,.6)}
.fl-end{position:absolute;right:-1px;top:0;width:4px;height:14px;background:var(--hud);box-shadow:0 0 0 1px rgba(10,18,22,.6)}
.fl-ship{position:absolute;left:0;top:-3px;width:100%;height:20px}
.fl-ship svg{position:absolute;left:-17px;top:0;width:34px;height:20px;filter:drop-shadow(0 1px 2px rgba(10,18,22,.9))}
.fl-go{position:absolute;left:50%;bottom:21%;transform:translateX(-50%);display:flex;align-items:center;gap:12px;padding:8px 20px 8px 9px;color:var(--hud);background:var(--shade);border:2px solid rgba(238,243,241,.34);border-radius:10px;font:inherit;font-weight:800;font-size:1.06rem;pointer-events:auto;cursor:pointer;white-space:nowrap}
.fl-go kbd{font-family:var(--data);font-size:.84rem;font-weight:700;color:#14222b;background:var(--hud);border-radius:6px;padding:7px 15px;box-shadow:0 3px 0 rgba(238,243,241,.45)}
.fl-go small{display:block;font-size:.72rem;font-weight:600;color:rgba(238,243,241,.82)}
.fl-go.wait{border-style:dashed;border-color:rgba(238,243,241,.3)}
.fl-go.wait kbd{background:transparent;color:rgba(238,243,241,.7);box-shadow:inset 0 0 0 1.5px rgba(238,243,241,.5)}
.fl-go.now{border-color:var(--amber);animation:fl-beat 1.1s ease-in-out infinite}
@keyframes fl-beat{50%{box-shadow:0 0 0 7px rgba(226,181,60,.22)}}
@media (prefers-reduced-motion:reduce){.fl-go.now{animation:none}}
.fl-gaze{position:absolute;left:50%;top:calc(50% + 34px);transform:translateX(-50%);display:flex;gap:8px;align-items:center;padding:.2em .8em .25em;background:rgba(10,18,22,.6);font-size:.86rem;font-weight:800;white-space:nowrap;text-shadow:0 1px 5px rgba(10,18,22,.95),0 0 2px rgba(10,18,22,.9)}
.fl-gaze svg{width:17px;height:17px;flex:none;filter:drop-shadow(0 0 1.5px rgba(10,18,22,.95))}
.fl-gaze b{font-family:var(--data);font-weight:700}
.fl-alt{position:absolute;left:calc(50% + min(25vw,330px));top:50%;height:min(38vh,320px);width:122px;transform:translateY(-50%);text-shadow:0 1px 5px rgba(10,18,22,.9)}
.fl-bar{position:absolute;left:0;top:0;bottom:0;width:15px;border:2px solid rgba(238,243,241,.85);border-top-style:dashed;background:rgba(10,18,22,.42);overflow:hidden}
.fl-bar i{position:absolute;left:0;right:0;bottom:0;height:100%;transform-origin:50% 100%;background:rgba(238,243,241,.6)}
.fl-bar u{position:absolute;left:0;right:0;bottom:0;background:repeating-linear-gradient(135deg,var(--amber) 0 3px,transparent 3px 7px)}
.fl-now{position:absolute;left:21px;bottom:0;transform:translateY(50%);display:flex;flex-direction:column;line-height:1.15;padding:4px 9px 5px 7px;background:rgba(10,18,22,.6)}
.fl-now::before{content:"";position:absolute;left:-7px;top:50%;margin-top:-6px;border:6px solid transparent;border-left-width:0;border-right:7px solid var(--hud)}
.fl-now b{font-family:var(--data);font-size:1.28rem}
.fl-now span{font-size:.74rem;font-weight:700;color:rgba(238,243,241,.9);white-space:nowrap}
.fl-auto{position:absolute;left:21px;transform:translateY(50%);font-size:.7rem;font-weight:700;color:var(--hud);white-space:nowrap;padding:.1em .5em .15em;background:rgba(10,18,22,.6)}
.fl-auto::before{content:"";display:inline-block;width:8px;height:2px;background:var(--amber);vertical-align:middle;margin-right:4px}
@media (max-width:760px){.fl-route{width:76vw;top:calc(env(safe-area-inset-top,0px) + 118px)}.fl-alt{left:auto;right:8px;width:104px;height:28vh}.fl-go{bottom:30%}}
@media (max-height:560px){.fl-route{top:84px}.fl-go{bottom:30%}.fl-alt{height:44vh}}`;

  const SHIP = '<svg viewBox="0 0 34 20"><path d="M2 8.5C6 2 22 1 32 8 22 15 6 15 2 8.5Z" fill="#eef3f1" stroke="#14222b" stroke-width="1.6"/><path d="M5 8.5 1 4v9Z" fill="#14222b"/><path d="M11 15.5h11l-2 3h-7Z" fill="#eef3f1" stroke="#14222b" stroke-width="1.3"/></svg>';
  /* 닿는가: 모양으로 나눈다. 2 과녁(자유 낙하만으로 닿는다) / 1 끊어진 고리(날개를 일찍 펴야 닿는다) / 0 가위표(멀다) */
  const MARK = ['<path d="M4 4l10 10M14 4L4 14" stroke="#eef3f1" stroke-width="2.6" stroke-linecap="round"/>', '<circle cx="9" cy="9" r="6.4" fill="none" stroke="#eef3f1" stroke-width="2.2" stroke-dasharray="4 3"/>', '<circle cx="9" cy="9" r="6.6" fill="none" stroke="#eef3f1" stroke-width="2.2"/><circle cx="9" cy="9" r="2.7" fill="#eef3f1"/>'];
  const WORD = ['멀다', '날개를 일찍 펴면 닿는다', '닿는다'];

  function build() {
    const st = document.createElement('style');
    st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'fl'; root.hidden = true;
    root.innerHTML = '<div class="fl-route"><div class="fl-row"><span id="flWhat"></span><b id="flTime"></b><i id="flLeft"></i></div><div class="fl-track"><div class="fl-done"></div><div class="fl-gate"></div><div class="fl-end"></div><div class="fl-ship">' + SHIP + '</div></div></div>' +
      '<div class="fl-gaze"><svg viewBox="0 0 18 18"></svg><span></span><b></b><em style="font-style:normal"></em></div>' +
      '<div class="fl-alt"><div class="fl-bar"><i></i><u></u></div><div class="fl-now"><b></b><span></span></div><div class="fl-auto"></div></div>' +
      '<button type="button" class="fl-go" tabindex="-1"><kbd></kbd><span><span></span><small></small></span></button>';
    (document.getElementById('hud') || document.body).appendChild(root);
    const q = (s) => root.querySelector(s);
    Object.assign(el, { route: q('.fl-route'), what: q('#flWhat'), time: q('#flTime'), left: q('#flLeft'), done: q('.fl-done'), gate: q('.fl-gate'), ship: q('.fl-ship'), gz: q('.fl-gaze'), gm: q('.fl-gaze svg'), gn: q('.fl-gaze span'), gd: q('.fl-gaze b'), gw: q('.fl-gaze em'),
      alt: q('.fl-alt'), fill: q('.fl-bar i'), safe: q('.fl-bar u'), now: q('.fl-now'), h: q('.fl-now b'), v: q('.fl-now span'), auto: q('.fl-auto'), go: q('.fl-go'), key: q('.fl-go kbd'), act: q('.fl-go span span'), sub: q('.fl-go small') });
    el.go.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (P.ride) G.jumpShip(); else if (P.fall) G.flightOpen(); });      // 손가락으로 눌러도 된다
  }
  /* 바뀐 것만 고친다 */
  function put(k, node, v) { if (last[k] !== v) { last[k] = v; node.textContent = v; } }
  function show(k, node, on) { if (last[k] !== on) { last[k] = on; node.hidden = !on; } }
  const key = () => (matchMedia('(pointer:coarse)').matches ? '누르기' : G.keyName ? G.keyName('jump') : 'Space');

  /* 보는 쪽의 땅: 눈에서 곧게 나아가며 땅과 만나는 곳을 찾는다 */
  function look() {
    const cam = G.camera, m = cam.matrixWorld.elements, dx = -m[8], dy = -m[9], dz = -m[10], ox = m[12], oy = m[13], oz = m[14];
    gaze.on = false;
    if (dy > -0.03) return;
    const far = Math.min(4000, oy / -dy + 5);
    if (P.ride) {                                               // 갑판을 보고 있으면 표시하지 않는다
      const c = Math.cos(F.yaw), s = Math.sin(F.yaw), q = (oy - F.y) / -dy, ax = ox + dx * q - F.x, az = oz + dz * q - F.z, lx = ax * c - az * s, lz = ax * s + az * c;
      if (lx > -8.4 && lx < 8.4 && lz > -21 && lz < 13.4) return;
    }
    let t = 8, hit = 0;
    for (let i = 0; i < 260 && t < far; i++) {
      const gap = oy + dy * t - Math.max(0, G.heightAt(ox + dx * t, oz + dz * t));
      if (gap < 0.6) { hit = t; break; }
      t += Math.max(1.5, gap * 0.55);
    }
    if (!hit) hit = Math.min(t, far);
    const x = ox + dx * hit, z = oz + dz * hit, d = Math.hypot(x - P.hx, z - P.hz), wet = G.heightAt(x, z) < 0.2, h = (P.ride ? F.y : P.y) - Math.max(0, G.heightAt(x, z));
    let best = null, bd = 1e9;
    for (const p of G.POI) { const q = Math.hypot(p.x - x, p.z - z) - (p.r || 30); if (q < bd) { bd = q; best = p; } }
    const R = P.wing ? h * 3 + 8 : reachFall(h), far2 = P.wing ? R : h * 2.9;
    if (wet && d > far2) return;                                // 먼바다
    gaze.on = true; gaze.x = x; gaze.z = z; gaze.d = d; gaze.name = wet ? '바다' : best && bd < 30 ? best.name : best && bd < 160 ? best.name + ' 근처' : '벌판'; gaze.ok = d < R ? 2 : d < far2 ? 1 : 0;
  }
  const reachFall = (h) => Math.max(0, h - F.safe) * 0.6 + Math.min(h, F.safe) * 2.9;

  function tick(dt, now, st) {
    const ride = P.ride, fall = P.fall, wing = P.wing && !P.near && P.air, on = st === 'play' && P.alive && !G.inVR && (ride || fall || wing);
    if (last.on !== on) { last.on = on; root.hidden = !on; if (on) t10 = tGaze = 1; }
    voice(st);
    drawDesk(dt, st);
    if (!on) return;
    if (ride) { const k = G.clamp(F.t / F.total, 0, 1); el.done.style.transform = 'scaleX(' + k.toFixed(4) + ')'; el.ship.style.transform = 'translateX(' + (k * 100).toFixed(2) + '%)'; }
    else { const k = G.clamp((P.clr || 0) / G.DROP, 0, 1); el.fill.style.transform = 'scaleY(' + k.toFixed(3) + ')'; el.now.style.bottom = (k * 100).toFixed(1) + '%'; }
    if ((tGaze += dt) > 0.12) { tGaze = 0; look(); }
    if ((t10 += dt) < 0.1) return;
    t10 = 0;
    show('route', el.route, !!ride); show('alt', el.alt, !ride); show('go', el.go, !wing || false); show('gz', el.gz, gaze.on && !G.bigMap);
    if (ride) {
      const open = F.gate, s = open ? F.left : F.open - F.t;
      put('what', el.what, open ? '섬을 벗어나기까지' : '강하문이 열리기까지'); put('time', el.time, Math.ceil(Math.max(0, s)) + '초'); put('left', el.left, '아직 탄 사람 ' + F.aboard + '명');
      if (last.gp !== F.open / F.total) { last.gp = F.open / F.total; el.gate.style.left = last.gp * 100 + '%'; }
      show('gate', el.gate, !open);
      const c = open ? (F.left < 8 ? 'fl-go now' : 'fl-go') : 'fl-go wait';
      if (last.gc !== c) { last.gc = c; el.go.className = c; }
      put('key', el.key, key()); put('act', el.act, open ? '뛰어내리기' : '곧 열립니다'); put('sub', el.sub, open ? (F.left < 8 ? '곧 저절로 뛰어내립니다' : '마우스로 내릴 곳을 고르세요') : '난간 앞에서 섬을 살펴보세요');
    } else {
      put('h', el.h, Math.max(0, Math.round(P.clr || 0)) + ' m'); put('v', el.v, (fall ? '낙하 ' : '활강 ') + Math.round(fall ? -P.vy : Math.hypot(P.vx, P.vz)) + ' m/s');
      if (last.sf !== F.safe) { last.sf = F.safe; el.safe.style.height = (F.safe / G.DROP) * 100 + '%'; el.auto.style.bottom = (F.safe / G.DROP) * 100 + '%'; }
      show('safe', el.safe, !!fall); show('auto', el.auto, !!fall && Math.abs((P.clr || 0) - F.safe) > G.DROP * 0.11); put('auto', el.auto, '날개 자동 ' + F.safe + ' m');
      if (fall) { if (last.gc !== 'fl-go') { last.gc = 'fl-go'; el.go.className = 'fl-go'; } put('key', el.key, key()); put('act', el.act, '날개 펴기'); put('sub', el.sub, '아래를 보면 빠르게 · W 앞으로 · S 늦추기'); }
    }
    if (gaze.on) {
      put('gn', el.gn, gaze.name); put('gd', el.gd, Math.round(gaze.d / 5) * 5 + ' m'); put('gw', el.gw, WORD[gaze.ok]);
      if (last.gm !== gaze.ok) { last.gm = gaze.ok; el.gm.innerHTML = MARK[gaze.ok]; }
    }
  }

  const vrKey = () => (G.opt.lefty ? 'X' : 'A');                // 총 든 손의 아래 단추: 왼손잡이면 이름이 X다
  /* 때를 알린다: 문이 열릴 때 한 번, 끝나기 다섯 초 전부터 초마다 */
  function voice(st) {
    if (st !== 'play' || !P.ride) { opened = false; said = -1; return; }
    if (F.gate && !opened) {
      opened = true; if (G.audio.horn) G.audio.horn();
      if (G.inVR) G.vrToast('강하문 열림 · ' + vrKey() + ' 단추로 뛰어내리기', 'pick'); else G.banner('강하문 열림', '원하는 곳에서 뛰어내리세요');
      if (G.haptic) { G.haptic('left', 0.5, 120); G.haptic('right', 0.5, 120); }
    }
    const s = Math.ceil(F.left);
    if (F.gate && s !== said && (s <= 5 || s === 15)) { said = s; if (s <= 5) G.audio.tick(); if (G.inVR && (s === 15 || s === 5)) G.vrToast(s + '초 뒤 저절로 뛰어내립니다', 'warn'); }
  }

  /* ── 지도에 그리는 항로(mapdraw.js와 항법대가 부른다). X·Y·S: 월드 좌표·길이를 그림 좌표로 바꾸는 함수, big: 큰 지도 ── */
  G.drawFlight = function (g, w, X, Y, S, big) {
    if (!F.vis || G.state === 'room') return;
    const x0 = X(F.ax), y0 = Y(F.az), x1 = X(F.bx), y1 = Y(F.bz), px = X(F.x), py = Y(F.z), L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L, lw = Math.max(1.6, w / (big ? 200 : 150));
    g.save(); g.lineCap = 'butt'; g.lineJoin = 'round';
    if (F.on) {
      for (const k of [0, 1]) {                                 // 지나온 길은 가는 점선, 남은 길은 굵은 줄(어두운 테두리 위에 흰 줄)
        g.strokeStyle = k ? '#ffffff' : 'rgba(12,20,24,0.85)';
        g.setLineDash([w / 90, w / 60]); g.lineWidth = lw * (k ? 0.7 : 1.7); g.beginPath(); g.moveTo(x0, y0); g.lineTo(px, py); g.stroke();
        g.setLineDash([]); g.lineWidth = lw * (k ? 1.15 : 2.5); g.beginPath(); g.moveTo(px, py); g.lineTo(x1, y1); g.stroke();
      }
      const gap = big ? w / 11 : w / 6, a = lw * 2.5;           // 가는 쪽을 가리키는 화살촉
      g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(12,20,24,0.9)'; g.lineWidth = Math.max(1, lw * 0.5);
      for (let s = L; s > 0; s -= gap) {
        const cx = x0 + ux * s, cy = y0 + uy * s;
        if ((cx - px) * ux + (cy - py) * uy < a * 2.4) break;
        g.beginPath(); g.moveTo(cx + ux * a, cy + uy * a); g.lineTo(cx - ux * a * 0.8 - uy * a * 0.95, cy - uy * a * 0.8 + ux * a * 0.95); g.lineTo(cx - ux * a * 0.3, cy - uy * a * 0.3); g.lineTo(cx - ux * a * 0.8 + uy * a * 0.95, cy - uy * a * 0.8 - ux * a * 0.95); g.closePath(); g.stroke(); g.fill();
      }
      if (big && P.alive && (P.ride || P.fall)) {               // 지금 뛰어내리면 닿는 둘레
        const r = S(F.reach()), hx = X(P.hx), hy = Y(P.hz);
        for (const k of [0, 1]) { g.setLineDash([w / 70, w / 90]); g.strokeStyle = k ? '#ffe08a' : 'rgba(12,20,24,0.8)'; g.lineWidth = Math.max(1.4, w / 330) * (k ? 1 : 2.4); g.beginPath(); g.arc(hx, hy, r, 0, 6.2832); g.stroke(); }
        g.setLineDash([]); g.font = '700 ' + Math.max(10, Math.round(w / 48)) + 'px ' + (G.FB || 'sans-serif'); g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(12,20,24,0.9)'; g.fillStyle = '#ffffff';
        const ty = hy - r - w / 90 > w * 0.03 ? hy - r - w / 90 : hy + r + w / 36; g.strokeText('닿는 거리', hx, ty); g.fillText('닿는 거리', hx, ty);
      }
    }
    const q = Math.max(6, w / (big ? 44 : 24));                 // 비행선: 배 모양
    g.setLineDash([]); g.translate(px, py); g.rotate(Math.atan2(uy, ux));
    g.beginPath(); g.moveTo(q * 1.25, 0); g.quadraticCurveTo(q * 0.5, -q * 0.78, -q, 0); g.quadraticCurveTo(q * 0.5, q * 0.78, q * 1.25, 0); g.closePath();
    g.moveTo(-q * 0.6, 0); g.lineTo(-q * 1.25, -q * 0.62); g.lineTo(-q * 1.25, q * 0.62); g.closePath();
    g.fillStyle = '#ffffff'; g.strokeStyle = '#0c1418'; g.lineWidth = Math.max(1.4, q * 0.2); g.stroke(); g.fill();
    g.restore();
  };

  /* ── 뱃머리의 항법대: 섬 그림 위에 항로와 지금 자리, 남은 시간. 헤드셋에서는 이것이 안내판이다 ── */
  function makeDesk() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 320;
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    const g = new THREE.Group(), pn = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshBasicMaterial({ map: tex, fog: false, toneMapped: false })), Y = G.SHIP.y;
    pn.rotation.set(-0.72, 0, 0); pn.position.set(0, 0.026, 0.014);
    const stand = new THREE.Mesh(G.assemble([['box', 0x2c3136, 0, 0, 0, 0.88, 0.58, 0.04, -0.72, 0, 0], ['bone', 0x4a5258, 0, -0.03, 0, 0, -1.02, 0.02, 0.045], ['cyl', 0x2c3136, 0, -1.02, 0.02, 0.18, 0.04, 0.18]]), new THREE.MeshLambertMaterial({ vertexColors: true }));
    g.add(stand, pn); g.position.set(0, Y + 1.04, 12.28); g.rotation.y = Math.PI; g.visible = false;
    G.shipG.add(g);
    desk = { g: g, c: c.getContext('2d', { willReadFrequently: true }), tex: tex };      // 셈으로 그리는 그림판: 그림을 올릴 때 그래픽 칩을 기다리지 않는다
    base = document.createElement('canvas'); base.width = base.height = 288;
    ground();
  }
  /* 섬 그림은 불러올 때 한 번 줄여 둔다. 판이 시작될 때 큰 지도 그림을 읽으면 첫 프레임이 끊긴다 */
  function ground() {
    if (base.done || !G.chart) return;
    base.done = true; base.getContext('2d', { willReadFrequently: true }).drawImage(G.chart, 0, 0, 288, 288);
  }
  function drawDesk(dt, st) {
    if (!desk) return;
    const on = F.on && st === 'play' && P.alive && P.ride;
    if (desk.g.visible !== on) { desk.g.visible = on; deskT = 9; ground(); }
    if (!on || (deskT += dt) < 0.5) return;
    deskT = 0;
    const g = desk.c, k = 288 / G.MAPRES, X = (v) => G.w2m(v) * k, S = (m) => (m / G.cfg.SIZE) * 288, open = F.gate;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#101a20'; g.fillRect(0, 0, 512, 320);
    g.save(); g.translate(16, 16); g.beginPath(); g.rect(0, 0, 288, 288); g.clip(); g.drawImage(base, 0, 0); G.drawFlight(g, 288, X, X, S, true);
    g.restore(); g.strokeStyle = '#eef3f1'; g.lineWidth = 2; g.strokeRect(16, 16, 288, 288);
    g.fillStyle = '#eef3f1'; g.textAlign = 'left'; g.font = '700 21px ' + G.FB; g.fillText(open ? '남은 시간' : '강하문 열림까지', 322, 48);
    g.font = "700 76px 'Martian Mono',Consolas,monospace"; g.fillText(Math.ceil(Math.max(0, open ? F.left : F.open - F.t)), 320, 124);
    g.font = '700 22px ' + G.FB; g.fillText('탄 사람 ' + F.aboard + '명', 322, 172);
    g.fillStyle = open ? '#eef3f1' : '#26343c'; g.fillRect(322, 226, 174, 76); g.fillStyle = open ? '#101a20' : '#93a2a6'; g.font = '800 25px ' + G.FB; g.fillText(G.inVR ? vrKey() + ' 단추' : key(), 336, 258); g.font = '700 21px ' + G.FB; g.fillText(open ? '뛰어내리기' : '기다리세요', 336, 288);
    desk.tex.needsUpdate = true;
  }

  G.on('init', () => { P = G.player; build(); makeDesk(); G.on('tick', tick);
    G.on('jump', () => { if (G.inVR) G.vrToast('보는 곳으로 떨어집니다 · ' + vrKey() + ' 단추: 날개 펴기', 'pick'); });
    G.on('wing', () => { if (G.inVR) G.vrToast('날개 · 보는 곳으로 내려앉습니다', 'pick'); });
  });
})();
