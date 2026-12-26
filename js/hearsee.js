/* 잿빛 고리 · hearsee — 소리 고리: 귀가 잘 안 들리거나 소리를 끄고 하는 사람을 위해, 들리는 소리를 눈으로 보여 준다(설정 '소리 고리').
   소리 파일이 소리를 틀 때 부르는 A.onHear(갈래, 자리, 크기, 높은 소리의 끝) 하나로만 알게 되므로, 귀로 들을 수 없는 것은 절대 보이지 않는다(벽·거리·날씨까지 셈한 크기가 문턱을 넘어야 한다).
   멀거나 벽에 막힌 소리는 방향도 흐릿하게(45도 칸으로) 알려 준다. 갈래는 모양으로 나눈다: 발자국 발소리, 겨눔 총성, 바퀴 탈것, 불꽃 폭발, 손 그 밖의 움직임. 색은 거들 뿐이다
   PC·터치: 화면 가운데 둘레의 고리. VR: 가슴 앞에 떠서 몸을 천천히 따라오는 작은 판(머리에 붙어 다니지 않는다). 그림은 한 장, 그리기 호출은 하나 */
(function () {
  'use strict';
  const G = window.G, A = G.audio;
  const KIND = ['step', 'shot', 'veh', 'boom', 'act'], LIFE = { step: 1.2, shot: 1.5, veh: 0.7, boom: 2.2, act: 1.2 }, N = 10;
  const COL = { step: '#ffffff', shot: '#ffd23f', veh: '#8fc7ff', boom: '#ffb347', act: '#d9e2e6' };
  const M = (G.hearsee = { marks: [], seen: 0 }), marks = M.marks;
  for (let i = 0; i < N; i++) marks.push({ k: '', t: -9, who: null, x: 0, y: 0, z: 0, known: false, a: 0, s: 0, v: 0, blur: 0, sx: 0, sy: 0 });
  const mode = () => A.opt('sndRing') | 0;
  /* 귀에 닿는 크기(어림한 dB)를 0~1로: 0이면 겨우 들리는 정도, 1이면 바로 곁 */
  const FLOOR = -40;
  A.onHear = function (k, L, vol, lp) {
    const m = mode(); if (!m || (m === 1 && k === 'act' && !(L.who && L.who.alive !== false)) || G.state !== 'play') return;      // 1은 적의 소리만: 문이나 유리처럼 누가 냈는지 모르는 것은 뺀다
    const P = G.player; if (!P || !P.alive || !(L.real > 1.2)) return;
    if (L.who && G.mate && G.mate(L.who, P)) return;
    const db = 20 * Math.log10(vol + 1e-6) - Math.max(0, Math.log2(4000 / Math.max(200, lp))) * 3.5; if (db < FLOOR) return;
    const now = G.now, s = Math.min(1, (db - FLOOR) / 32), E = A.E;
    const fl = Math.hypot(E.fx, E.fz) || 1, ang = L.known ? Math.atan2(L.x + L.ox - E.x, -(L.z + L.oz - E.z)) : Math.atan2(E.fx, -E.fz) + Math.atan2(L.rx, L.rf);      // 북쪽에서 시계 방향으로 잰 방향
    if (!(fl > 0)) return;
    let c = null, old = marks[0];
    for (let i = 0; i < N; i++) { const q = marks[i]; if (q.t < old.t) old = q; if (q.k !== k || now - q.t > LIFE[k] || now < q.t) continue; let d = Math.abs(q.a - ang) % 6.2832; if (d > 3.1416) d = 6.2832 - d; if (q.who && q.who === L.who ? d < 1 : d < 0.42) { c = q; break; } }
    if (!c) { c = old; c.s = 0; }
    const same = now - c.t < 0.4 && c.k === k; c.k = k; c.who = L.who; c.t = now; c.s = same ? Math.max(s, c.s * 0.8) : s; c.known = L.known;
    c.blur = L.hid >= 2 || s < 0.16 ? 1 : 0;
    c.a = c.blur ? Math.round(ang / 0.7854) * 0.7854 : ang;
    const dy = L.y - E.y, fd = Math.hypot(L.x - E.x, L.z - E.z), low = L.who || k === 'step' ? 1.2 : 0;      // 발소리는 발밑에서 나므로 귀 높이에 맞춰 견준다
    c.v = L.known && fd < 32 ? (dy + low > 2 ? 1 : dy + low < -2 ? -1 : 0) : 0;
    M.seen++;
  };

  /* ==== 그림 ==== 한 칸에 하나씩: 아이콘(갈래 다섯 × 같은 높이·위·아래)과 세기를 나타내는 호(갈래 다섯 × 1~3개). 아이콘은 언제나 바로 서 있고 호만 소리 쪽으로 돈다. 처음 켤 때 한 번 그린다 */
  const CELL = 96, COLS = 6, ROWS = 6;
  function icon(c, k, r) {                                    // 가운데가 원점, 반지름 r 안에
    const p = Math.PI; c.beginPath();
    if (k === 'step') { for (const s of [-1, 1]) { c.save(); c.translate(s * r * 0.36, s * r * 0.2); c.moveTo(r * 0.27, -r * 0.3); c.ellipse(0, -r * 0.28, r * 0.27, r * 0.42, 0, 0, 2 * p); c.moveTo(r * 0.2, r * 0.42); c.ellipse(0, r * 0.42, r * 0.2, r * 0.19, 0, 0, 2 * p); c.restore(); } c.fill(); }
    else if (k === 'shot') { c.arc(0, 0, r * 0.56, 0, 2 * p); for (let i = 0; i < 4; i++) { const a = i * p / 2; c.moveTo(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.lineWidth = r * 0.24; c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.17, 0, 2 * p); c.fill(); }
    else if (k === 'veh') { c.arc(0, 0, r * 0.74, 0, 2 * p); c.lineWidth = r * 0.34; c.stroke(); c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * p * 2 / 3 - p / 2; c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); } c.lineWidth = r * 0.18; c.stroke(); }
    else if (k === 'boom') { for (let i = 0; i < 16; i++) { const a = i * p / 8 - p / 2, q = i & 1 ? r * 0.5 : r * 1.02; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); }
    else {                                                     // 편 손: 손바닥과 손가락 넷, 엄지
      const f = [[-0.42, -0.5], [-0.14, -0.82], [0.15, -0.8], [0.42, -0.52]];
      for (const q of f) { c.moveTo(q[0] * r * 0.92, r * 0.3); c.lineTo(q[0] * r, q[1] * r); } c.moveTo(-r * 0.3, r * 0.52); c.lineTo(-r * 0.82, r * 0.06); c.lineWidth = r * 0.25; c.stroke();
      c.beginPath(); c.ellipse(0, r * 0.45, r * 0.52, r * 0.47, 0, 0, 2 * p); c.fill();
    }
  }
  /* 먼저 어두운 테, 그 위에 밝은 그림: 눈밭과 하늘에서도 보인다. str이 0이면 아이콘(과 위·아래 세모), 아니면 호 */
  function cell(c, k, str, v) {
    const r = CELL * 0.2;
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = c.fillStyle = pass ? COL[k] : 'rgba(8,14,18,0.85)'; c.lineCap = 'round'; c.lineJoin = 'round';
      c.save(); c.translate(CELL / 2, CELL / 2);
      if (!str) {
        if (!pass) { c.shadowColor = 'rgba(8,14,18,0.95)'; c.shadowBlur = CELL * 0.05; } icon(c, k, r * (pass ? 1 : 1.16)); c.shadowBlur = 0;
        if (v) { const y = -v * r * 1.72, w = r * 0.72; c.beginPath(); c.moveTo(-w, y + v * w * 0.42); c.lineTo(0, y - v * w * 0.5); c.lineTo(w, y + v * w * 0.42); c.closePath(); if (!pass) { c.lineWidth = CELL * 0.05; c.stroke(); } c.fill(); }
      }
      for (let i = 0; i < str; i++) { c.beginPath(); c.arc(0, CELL * 0.62, CELL * (0.62 + i * 0.13), -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42); c.lineWidth = CELL * (pass ? 0.055 : 0.11); c.stroke(); }
      c.restore();
    }
  }
  const at = (k, str, v) => KIND.indexOf(k) * COLS + (str ? 2 + str : v > 0 ? 1 : v < 0 ? 2 : 0);
  let sheet = null;
  function atlas() {
    if (sheet) return sheet;
    sheet = document.createElement('canvas'); sheet.width = CELL * COLS; sheet.height = CELL * ROWS; const c = sheet.getContext('2d');
    for (const k of KIND) for (let q = 0; q < 6; q++) { const s = q > 2 ? q - 2 : 0, v = q === 1 ? 1 : q === 2 ? -1 : 0, i = at(k, s, v); c.save(); c.translate((i % COLS) * CELL, ((i / COLS) | 0) * CELL); c.beginPath(); c.rect(0, 0, CELL, CELL); c.clip(); cell(c, k, s, v); c.restore(); }
    c.save(); c.translate(0, CELL * 5); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3; c.beginPath(); c.arc(CELL / 2, CELL / 2, CELL * 0.4, 0, 6.2832); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(CELL / 2, 3); c.lineTo(CELL / 2 + 7, 15); c.lineTo(CELL / 2 - 7, 15); c.closePath(); c.fill(); c.restore();      // VR 판의 테두리와 앞쪽 표시
    return sheet;
  }
  const heading = () => Math.atan2(A.E.fx, -A.E.fz);
  const strong = (s) => (s > 0.78 ? 3 : s > 0.45 ? 2 : 1);

  /* ==== PC·터치 ==== 화면 가운데를 두른 캔버스 하나. 보일 것이 있을 때만 1초에 30번 다시 그린다 */
  let cv = null, cx = null, W = 0, drawn = false, acc = 0, dpr = 1, near = 0;
  function flatRing(now, dt) {
    let any = false; for (let i = 0; i < N; i++) if (marks[i].k && now - marks[i].t < LIFE[marks[i].k] && now >= marks[i].t) { any = true; break; }
    if (!any) { if (drawn) { cx.clearRect(0, 0, W, W); drawn = false; cv.style.display = 'none'; } return; }
    if ((acc += dt) < 0.033) return; acc = 0;
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'hearRing'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;z-index:4'; document.body.appendChild(cv); cx = cv.getContext('2d'); }
    const box = Math.round(Math.min(window.innerWidth, window.innerHeight) * (window.innerHeight < 480 ? 0.58 : 0.6)), low = window.innerHeight < 480 ? 0.66 : 1;      // 위의 알림 두 줄과 아래쪽 줍기 소식에 닿지 않는 크기. 휴대폰에서는 뒤쪽(아래 반원)을 납작하게
    dpr = Math.min(2, window.devicePixelRatio || 1);
    if (near !== box * dpr) { near = box * dpr; W = cv.width = cv.height = Math.round(box * dpr); cv.style.width = cv.style.height = box + 'px'; }
    if (!drawn) { cv.style.display = 'block'; drawn = true; }
    cx.clearRect(0, 0, W, W);
    const ui = (G.opt && G.opt.ui) || 1, sz = Math.min(W * 0.16, 62 * dpr * ui), R = W / 2 - sz * 0.95, h = heading(), src = atlas();
    for (let i = 0; i < N; i++) {
      const q = marks[i], L = LIFE[q.k], age = now - q.t; if (!q.k || age > L || age < 0) continue;
      const a = q.a - h, f = Math.min(1, (L - age) / (L * 0.45)), pop = age < 0.09 ? 1.18 - age * 2 : 1, n = at(q.k, 0, q.v), m = at(q.k, strong(q.s), 0), s = sz * (0.7 + 0.42 * q.s) * pop;
      cx.save(); const cy = -Math.cos(a) * R; cx.translate(W / 2 + Math.sin(a) * R, W / 2 + (cy > 0 ? cy * low : cy)); cx.rotate(a); cx.globalAlpha = f * (0.62 + 0.38 * q.s);
      if (q.blur) { cx.strokeStyle = COL[q.k]; cx.lineWidth = 2.4 * dpr; cx.setLineDash([3 * dpr, 6 * dpr]); cx.beginPath(); cx.arc(0, R, R + s * 0.42, -Math.PI / 2 - 0.36, -Math.PI / 2 + 0.36); cx.stroke(); cx.setLineDash([]); }      // 방향이 흐릿한 소리: 점선으로 넓게
      if (!q.blur) cx.drawImage(src, (m % COLS) * CELL, ((m / COLS) | 0) * CELL, CELL, CELL, -s / 2, -s * 0.92, s, s);
      cx.rotate(-a); cx.drawImage(src, (n % COLS) * CELL, ((n / COLS) | 0) * CELL, CELL, CELL, -s / 2, -s / 2, s, s); cx.restore();
    }
  }

  /* ==== VR ==== 가슴 앞 0.52 m, 눈보다 0.36 m 아래에 눕혀 띄운 반지름 9 cm의 판. 몸이 25도 넘게 돌면 부드럽게 따라온다 */
  const T = window.THREE; let mesh = null, uv = null, al = null, yaw = 0, lit = 0; const RR = 0.088;
  function build() {
    const g = new T.InstancedBufferGeometry(), b = new T.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
    uv = new T.InstancedBufferAttribute(new Float32Array((N * 2 + 1) * 4), 4); al = new T.InstancedBufferAttribute(new Float32Array((N * 2 + 1) * 4), 4); uv.setUsage(T.DynamicDrawUsage); al.setUsage(T.DynamicDrawUsage); g.setAttribute('aCell', uv); g.setAttribute('aPut', al); g.instanceCount = 0;
    const tex = new T.CanvasTexture(atlas()); tex.generateMipmaps = true; tex.anisotropy = 4;
    /* aCell: 칸의 가로·세로, 크기, 진하기 · aPut: 판 위의 자리 x·y, 돌린 각의 사인·코사인 */
    const m = new T.ShaderMaterial({ uniforms: { map: { value: tex } }, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false,
      vertexShader: 'attribute vec4 aCell; attribute vec4 aPut; varying vec2 vU; varying float vA; void main(){ vU = (aCell.xy + vec2(uv.x, 1.0 - uv.y)) / vec2(' + COLS + '.0, ' + ROWS + '.0); vU.y = 1.0 - vU.y; vA = aCell.w; vec2 q = position.xy * aCell.z; q = vec2(q.x * aPut.w + q.y * aPut.z, q.y * aPut.w - q.x * aPut.z) + aPut.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D map; varying vec2 vU; varying float vA; void main(){ vec4 c = texture2D(map, vU); if (c.a * vA < 0.02) discard; gl_FragColor = vec4(c.rgb, c.a * vA); }' });
    mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 60; mesh.visible = false; mesh.name = 'hearRing'; G.scene.add(mesh); M.mesh = mesh;
  }
  const put = (i, n, x, y, size, a, al0) => { const u = uv.array, p = al.array, j = i * 4; u[j] = n % COLS; u[j + 1] = (n / COLS) | 0; u[j + 2] = size; u[j + 3] = al0; p[j] = x; p[j + 1] = y; p[j + 2] = Math.sin(a); p[j + 3] = Math.cos(a); };
  function dial(now, dt) {
    let n = 1; if (!mesh) build();
    const h = heading(), E = A.E; let d = h - yaw; d -= Math.round(d / 6.2832) * 6.2832;
    if (Math.abs(d) > 0.44 || !mesh.visible) yaw += mesh.visible ? d * (1 - Math.exp(-dt * 5)) : d;
    for (let i = 0; i < N; i++) {
      const q = marks[i], L = LIFE[q.k], age = now - q.t; if (!q.k || age > L || age < 0) continue;
      const a = q.a - yaw, f = Math.min(1, (L - age) / (L * 0.45)); const sz = 0.05 + 0.012 * q.s, r2 = RR + sz * 0.44; put(n++, at(q.k, 0, q.v), Math.sin(a) * RR, Math.cos(a) * RR, sz, 0, f * (q.blur ? 0.7 : 0.95)); put(n++, at(q.k, q.blur ? 1 : strong(q.s), 0), Math.sin(a) * r2, Math.cos(a) * r2, sz * (q.blur ? 1.7 : 1), a, f * (q.blur ? 0.35 : 0.95));
    }
    lit = n > 1 ? Math.min(1, lit + dt * 6) : Math.max(0, lit - dt * 2.5);
    mesh.visible = lit > 0; if (!mesh.visible) return;
    put(0, 5 * COLS, 0, 0, 0.1, h - yaw, 0.4 * lit);
    mesh.position.set(E.x + Math.sin(yaw) * 0.56, E.y - 0.32, E.z - Math.cos(yaw) * 0.56); mesh.rotation.set(-0.8, -yaw, 0, 'YXZ');      // 자리는 몸을 그대로 따라오고(달리거나 차를 타도 뒤처지지 않는다) 방향만 늦게 돈다
    uv.needsUpdate = al.needsUpdate = true; mesh.geometry.instanceCount = n;
  }
  A.each.push((dt) => {
    const m = mode(), on = m > 0 && G.state === 'play';
    if (!on) { if (drawn) { cx.clearRect(0, 0, W, W); drawn = false; cv.style.display = 'none'; } if (mesh) mesh.visible = false; return; }
    if (G.inVR) { if (drawn) { cv.style.display = 'none'; drawn = false; } dial(G.now, Math.min(dt, 0.05)); } else { if (mesh) mesh.visible = false; flatRing(G.now, dt); }
  });
  if (G.on) G.on('match', () => { for (const q of marks) q.t = -9; });

  /* ==== 설정 화면 ==== 갈래별 크기 막대를 전체 소리 바로 아래에, 나머지 셋을 그 뒤에 둔다 */
  if (G.MENU_PAGES) {
    const g = G.MENU_PAGES.find((q) => q.id === 'snd'), pct = (v) => Math.round(v * 100) + '%', bar = (k, label, note) => ({ k: k, def: 1, label: label, note: note, min: 0, max: 1, step: 0.05, fmt: pct });
    if (g && !g.rows.some((q) => q.k === 'sndRing')) g.rows.push(
      bar('volFx', '효과음', '총성, 발소리, 폭발, 탈것처럼 경기를 읽는 데 필요한 소리입니다. 크게 두는 편이 좋습니다.'),
      bar('volAmb', '바람과 바다', '바람, 비, 파도, 새소리처럼 둘레에서 이어지는 소리입니다.'),
      bar('volUi', '단추와 알림', '메뉴 단추, 명중 알림, 폭풍 경보입니다.'),
      bar('volMusic', '음악', '대기실, 비행선, 마지막 원, 승패 때 나오는 음악입니다.'),
      { k: 'musFight', def: 2, label: '싸우는 동안 음악', note: '비행선과 마지막 두 원에서 나옵니다. 자동은 VR에서만 끕니다. 적의 발소리가 나면 저절로 작아집니다.', opts: [[2, '자동'], [1, '켬'], [0, '끔']] },
      { k: 'sndHead', def: true, label: '듣는 방법', note: '헤드폰은 앞뒤와 위아래까지 구분되게 들려줍니다. 스피커는 좌우만 또렷하게 나눕니다.', opts: [[true, '헤드폰'], [false, '스피커']] },
      { k: 'sndRing', def: 0, label: '소리 고리', note: '들리는 소리의 방향과 종류를 그림으로 보여 줍니다. 휜 줄이 많고 그림이 클수록 큰 소리, 세모는 위나 아래, 점선은 방향이 흐릿한 소리입니다. 귀로 들을 수 없는 소리는 나오지 않습니다.', opts: [[0, '끔'], [1, '적의 소리'], [2, '모든 소리']] });
  }
  /* 설정의 소리 고리 줄 아래에 그림표: 경기에서 뜨는 그림 그대로 */
  M.legend = function (host) {
    const ul = document.createElement('ul'); ul.className = 'hears';
    const put = (t, fn) => { const li = document.createElement('li'), c = document.createElement('canvas'), s = document.createElement('span'); c.width = c.height = CELL; c.setAttribute('aria-hidden', 'true'); fn(c.getContext('2d')); s.textContent = t; li.appendChild(c); li.appendChild(s); ul.appendChild(li); };
    [['step', '발소리'], ['shot', '총소리'], ['veh', '탈것'], ['boom', '폭발'], ['act', '장전·회복']].forEach((q) => put(q[1], (c) => cell(c, q[0], 0, 0)));
    put('위쪽에서', (c) => cell(c, 'step', 0, 1)); put('작은 소리', (c) => { c.translate(0, CELL * 0.3); cell(c, 'shot', 1, 0); }); put('큰 소리', (c) => { c.translate(0, CELL * 0.3); cell(c, 'shot', 3, 0); });
    host.appendChild(ul);
  };
  /* 막대를 움직이면 그 갈래의 소리를 짧게 들려준다(대기실에서만. 음악은 이미 흐르고 있다) */
  let tryT = 0; const TRY = { volFx: () => { A.flat('s.stone', 0.16, 'step', 5, 'try', 2); setTimeout(() => A.flat('r.rifle.bolt', 0.26, 'sfx', 5, 'try', 2), 260); }, volAmb: () => { A.flat('bird0', 0.1, 'amb', 5, 'try', 2); }, volUi: () => A.flat('head', 0.2, 'game', 5, 'try', 2) };
  if (G.onOpt) G.onOpt((k) => { const f = TRY[k]; if (!f || G.state !== 'title') return; clearTimeout(tryT); tryT = setTimeout(f, 180); });
})();
