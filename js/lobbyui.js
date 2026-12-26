/* 잿빛 고리 · lobbyui — 개인 대기실 화면: 위쪽 메뉴, 출격 칸(방식·출격·임무·다음 보상), 꾸미기, 섬 지도, 소식 한 줄, 캐릭터 돌려 보기. 전적은 records.js, 설정은 menu.js, 도움말은 help.js가 맡는다 */
(function () {
  'use strict';
  const G = window.G, $ = (id) => document.getElementById(id), PR = G.profile, sw = [];
  const TABS = ['Go', 'Look', 'Stats', 'Map', 'Opts', 'Help'];
  const hex = (c) => '#' + ('00000' + c.toString(16)).slice(-6);
  const mk = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  const num = (v) => Math.floor(v).toLocaleString('ko-KR');
  G.keyHint = (a, d) => (G.keyName && G.keyName(a)) || d;      // 안내 문구에 적을 단추 이름(단추 배치 파일이 없으면 기본 단추)

  const opened = {};
  /* 탭을 바꾼다. 꾸미기까지는 캐릭터가 보이는 좁은 판, 나머지는 넓은 판을 쓴다(style.css의 #title[data-tab]) */
  G.lobbyTab = function (name) {
    if (TABS.indexOf(name) < 0) return;
    $('title').dataset.tab = name;
    for (const t of TABS) { const b = $('tab' + t), on = t === name; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; $('pane' + t).hidden = !on; }
    $('pane' + name).scrollTop = 0;
    opened[name] = true;
    G.emit('lobbytab', name);
  };
  function chip() {
    const lv = G.levelOf(PR.st.xp), t = G.titleName();
    $('meLv').textContent = lv.lv; $('meName').textContent = PR.name || '이름 없는 생존자';
    $('meXp').style.width = (lv.into / lv.need) * 100 + '%';
    $('meXpTxt').textContent = (t ? t + ' · ' : '') + '다음 레벨까지 ' + num(lv.need - lv.into);
    $('meChip').className = 'lb-me' + (PR.plate ? ' plate-' + PR.plate : '');
    const r = G.nextReward(lv.lv), b = $('nextReward');
    b.textContent = '';
    mk('i', 'rw-sw' + (r && r[1] === 'plate' ? ' plate-' + r[2] : ' rw-title'), b);
    const s = mk('span', '', b);
    mk('b', '', s, r ? '레벨 ' + r[0] + ' 보상 · ' + G.rewardName(r) : '모든 레벨 보상을 받았습니다');
    let need = r ? -lv.into : 0;
    if (r) for (let i = lv.lv; i < r[0]; i++) need += 400 + (i - 1) * 150;
    mk('small', '', s, r ? '경험치 ' + num(need) + ' 남음' : '훈장을 모아 새 칭호를 얻어 보세요');
  }
  /* 오늘의 임무 세 줄: 내용, 진행 막대, 보상 */
  function missions() {
    const ul = $('missions'), n = new Date(), m = Math.ceil((new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n) / 60000);
    ul.textContent = '';
    for (const q of G.missions()) {
      const li = mk('li', q.done ? 'done' : '', ul), box = mk('i', 'ms-box', li);
      box.setAttribute('aria-hidden', 'true');
      mk('span', '', li, q.text); mk('b', '', li, q.done ? '완료' : num(q.prog) + ' / ' + num(q.goal)); mk('em', '', li, '+' + q.xp);
      mk('u', '', mk('i', 'ms-bar', li)).style.width = Math.min(1, q.prog / q.goal) * 100 + '%';
    }
    $('dailyLeft').textContent = (m >= 60 ? Math.floor(m / 60) + '시간 ' : '') + (m % 60) + '분 뒤 새로 바뀜';
  }

  /* 얼굴 단추의 작은 초상: 꾸미기를 처음 열면 한 사람씩 대표 머리를 하고 사진관 빛(lobby.js)에 서서 한 번 찍힌다. 찍은 것은 이 브라우저에 남겨 두고, 얼굴 자료가 바뀌었을 때만 다시 찍는다.
     몸은 카메라 뒤에서 pmavatar.js가 여러 프레임에 나눠 짓고, 살갗 그림은 256으로만 푼다(가까이서 볼 사람의 자리를 빼앗지 않게) */
  const PT = (G.PORT = { url: {}, el: {}, q: [], on: false, j: null, n: 0, ms: 0 }), PW = 176, PH = 208, KEY = 'ash-por2', PQ = 1;
  const psig = (f) => { const F = G.PFR, w = F && F.WHO && F.WHO[f], h = F && F.HAIRP && F.HAIRP[f]; return w ? [w.raw.col.length, w.raw.hgt.length, (w.raw.pos || '').length, h && h.img ? h.img.length : 0].join('.') : ''; };
  const paint = (f) => { const b = PT.el[f], u = PT.url[f]; if (!b || !u) return; b.style.backgroundImage = 'linear-gradient(transparent 66%,#14222b 76%),url(' + u + ')'; };
  function portraits() {                                         // 찍을 것을 줄 세운다. 지금 고른 얼굴부터
    const F = G.PFR; if (PT.on || !F || !F.real || !F.ready || !G.LB || !G.PF || !G.PF.castLook) return; PT.on = true;
    let o = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { o = {}; } PT.old = o; const me = G.lookOf(PR.look).face;
    for (const f of Object.keys(PT.el).map(Number).sort((a, b) => (b === me) - (a === me) || G.FACE_SEX[a] - G.FACE_SEX[b] || a - b)) { const e = o[f]; if (e && e[0] === psig(f)) { PT.url[f] = e[1]; paint(f); } else PT.q.push(f); }
  }
  const PSTILL = { speed: 0, crouch: false, air: false, aim: false, pitch: 0, headYaw: 0, look: null, weapon: null };
  function portraitStep() {
    const F = G.PFR; if (!PT.on || (!PT.q.length && !PT.j)) return; let j = PT.j;
    if (!j) {
      if ($('title').dataset.tab !== 'Look') return; const f = PT.q.shift(), w = F.WHO[f]; if (!w) return; j = PT.j = { f: f, w: w, n: 0, t: performance.now(), hold: null, up: true };
      j.hold = w.n > 1 ? Promise.resolve() : F.load(w, 256); j.hold.then(() => { if (w.n < 512 && !w.job) { j.lock = w.job = new Promise((ok) => { j.free = ok; }); } j.up = false; }); return;      // lock: 몸을 짓는 동안 큰 그림을 풀지 않게 막아 둔다
    }
    if (j.up) return;
    if (!j.a) { const L = G.PF.castLook(j.f); L.jacket = 0x4a525a; L.outfit = 0; L.acc = 0; j.a = G.makeAvatar(L.jacket, L); j.a.packLv = 0; j.a.heldId = 'pistol'; G.scene.add(j.a.root); }
    const a = j.a, c = G.camera, e = c.matrixWorld.elements, r = a.root; r.position.set(e[12] + e[8] * 34, e[13] - 1, e[14] + e[10] * 34); r.rotation.y = 0.16; r.visible = true; G.lodDist(a, PQ ? 20 : 9);
    const V = a.lv[PQ]; if (++j.n > 900) return done(j, false); if (!V || !V.ok || a.shown !== PQ || !V.head) return; if (!j.h) { j.h = 1; Promise.resolve(F.photoWait && F.photoWait(j.w.no)).then(() => { j.h = 2; }); } if (j.h < 2) return;
    a.face.still = true; G.poseAvatar(a, PSTILL, 0.016); for (const g of [a.held, a.back]) if (g) g.visible = false; if ((j.k = (j.k || 0) + 1) < 5) return; shoot(j); done(j, true);
  }
  function done(j, ok) { G.dropAvatar(j.a); const w = j.w; if (j.lock) { if (w.job === j.lock) w.job = null; j.free(); if (w.use > 0) G.PFR.load(w); } PT.j = null; PT.ms += performance.now() - j.t; if (!ok) return; PT.n++; PT.old[j.f] = [psig(j.f), PT.url[j.f]]; if (!PT.q.length || PT.n % 7 === 0) try { localStorage.setItem(KEY, JSON.stringify(PT.old)); } catch (e) { /* 자리가 없으면 다음에 다시 찍는다 */ } }
  const PBG = new THREE.Color(0.40, 0.46, 0.50), PG = new Uint8Array(256).map((v, i) => { const x = i / 255, y = x * x * (3 - 2 * x); return 255 * Math.pow(x + (y - x) * 0.3, 1.08); });      // 화면 마무리(post.js)의 대비에 맞춘다
  let prt = null, pcam = null, pcv = null;
  function shoot(j) {                                            // 7번 켜에 이 사람과 빛만 올려 작은 화면에 찍는다
    const R = G.renderer, a = j.a, L = [], T = a.T, k = a.root.scale.x || 1, y = a.root.position.y + (T.hed.y + 0.035) * k; if (!prt) { prt = new THREE.WebGLRenderTarget(PW, PH, { samples: 4, encoding: THREE.sRGBEncoding }); prt.isXRRenderTarget = true; prt.texture.internalFormat = 'RGBA8'; pcam = new THREE.PerspectiveCamera(14.5, PW / PH, 0.2, 20); pcam.layers.set(7); pcv = document.createElement('canvas'); pcv.width = PW; pcv.height = PH; }
    a.root.traverse((o) => { L.push([o, o.layers.mask]); o.layers.set(7); }); G.scene.traverse((o) => { if (o.isLight) { L.push([o, o.layers.mask]); o.layers.enable(7); } });
    const hx = a.root.position.x + (Math.cos(0.16) * T.hed.x + Math.sin(0.16) * T.hed.z) * k, hz = a.root.position.z; pcam.position.set(hx, y + 0.02, hz + 1.3); pcam.lookAt(hx, y, hz); pcam.updateMatrixWorld(true); a.root.updateMatrixWorld(true);
    const rt = R.getRenderTarget(), au = R.shadowMap.autoUpdate, cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(), px = new Uint8Array(PW * PH * 4), wx = R.shadowMap.needsUpdate, ex = R.toneMappingExposure, bg = G.scene.background; G.scene.background = null; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false;
    R.toneMappingExposure = ex * 0.72; try { R.setClearColor(PBG, 1); R.setRenderTarget(prt); R.clear(); R.render(G.scene, pcam); R.readRenderTargetPixels(prt, 0, 0, PW, PH, px); } finally { R.setRenderTarget(rt); R.toneMappingExposure = ex; G.scene.background = bg; R.setClearColor(cc, ca); R.shadowMap.autoUpdate = au; R.shadowMap.needsUpdate = wx; for (const [o, m] of L) o.layers.mask = m; }
    const g = pcv.getContext('2d'), im = g.createImageData(PW, PH), d = im.data;
    for (let q = 0; q < PH; q++) for (let x = 0; x < PW; x++) { const s = ((PH - 1 - q) * PW + x) * 4, o = (q * PW + x) * 4; for (let n = 0; n < 3; n++) d[o + n] = PG[px[s + n]]; d[o + 3] = 255; }
    g.putImageData(im, 0, 0); PT.url[j.f] = pcv.toDataURL('image/webp', 0.86); paint(j.f);
  }

  /* 꾸미기: 부위를 세 묶음으로 나누고, 부위마다 색(또는 모양) 단추 한 줄 */
  const GRP = [['얼굴과 몸', ['face', 'hat', 'hair', 'skin', 'acc', 'body']], ['옷', ['outfit', 'jacket', 'bottom', 'pants', 'vest', 'shoes']], ['장비 색', ['helm', 'pack']]];
  function looks() {
    if (G.lookNames) G.lookNames();
    const host = $('lookRows'), seg = $('lookSeg'), rows = {}, inG = (k) => { for (let i = 0; i < GRP.length; i++) if (GRP[i][1].indexOf(k) >= 0) return i; return GRP.length - 1; };
    G.LOOK_KEYS.forEach((k, i) => {
      const row = document.createElement('div'), cap = document.createElement('span'), box = document.createElement('div'), nm = G.LOOK_NAMES[k];
      const now = document.createElement('b'), names = G.LOOK_COLORS[k];
      row.className = 'swrow'; cap.textContent = nm + ' · '; cap.appendChild(now); box.className = 'sws'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', nm);
      const show = (j) => { now.textContent = names[j]; };       // 고른 색의 이름. 견본에 마우스를 올리거나 초점을 주면 그 색의 이름을 잠깐 보여 준다
      const turn = G.LOOKS[k].map((c, j) => j); if (k === 'face' && G.FACE_SEX) turn.sort((a, b) => (G.FACE_SEX[G.LOOKS.face[a]] | 0) - (G.FACE_SEX[G.LOOKS.face[b]] | 0) || a - b);      // 얼굴은 여자 열다섯, 남자 열셋 차례로
      turn.forEach((j) => {
        const c = G.LOOKS[k][j], b = document.createElement('button');
        b.type = 'button'; b.title = names[j]; b.setAttribute('aria-label', nm + ' ' + names[j]);
        if (G.LOOK_SHAPE && (G.LOOK_SHAPE[k] || (k === 'pants' && !c))) { b.className = 'sw swt'; b.textContent = names[j];
          if (k === 'face' && G.PF && G.PF.castLook) { PT.el[c] = b; const z = b.style; z.width = '5.5rem'; z.height = '7.6rem'; z.padding = '0 2px 3px'; z.alignItems = 'end'; z.fontSize = '.7rem'; z.color = '#fff'; z.backgroundColor = '#5c6972'; z.backgroundSize = '100% 100%,100% auto'; z.backgroundPosition = 'top'; z.backgroundRepeat = 'no-repeat'; z.textShadow = '0 1px 2px #0c1418'; b.textContent = String(names[j]).replace(/^[남여] · /, ''); } }   // 모양을 고르는 부위(머리): 이름을 적은 단추
        else {
          b.className = 'sw'; b.style.backgroundColor = hex(c & 0xffffff);
          if (c > 0xffffff) b.style.backgroundImage = 'linear-gradient(' + hex(c & 0xffffff) + ' 52%,' + hex(G.HAIR_TIPS[c >>> 24]) + ' 52%)';      // 두 가지 색 머리: 위는 바탕색, 아래는 끝 색
        }
        b.addEventListener('click', () => { if (k === 'face' && G.pickFace) G.pickFace(j); else PR.look[i] = j; G.saveProfile(); });
        b.addEventListener('pointerenter', () => show(j)); b.addEventListener('focus', () => show(j));
        b.addEventListener('pointerleave', () => show(PR.look[i])); b.addEventListener('blur', () => show(PR.look[i]));
        sw.push(() => { b.setAttribute('aria-pressed', String(PR.look[i] === j)); if (k === 'face') { b.style.outline = PR.look[i] === j ? '3px solid var(--ink)' : ''; b.style.outlineOffset = '2px'; } if (PR.look[i] === j) show(j); });
        box.appendChild(b);
      });
      row.appendChild(cap); row.appendChild(box); rows[k] = row;
    });
    const order = GRP.map(() => []);
    for (const k of G.LOOK_KEYS) order[inG(k)].push(k);
    order.forEach((l, i) => l.sort((a, b) => GRP[i][1].indexOf(a) - GRP[i][1].indexOf(b)).forEach((k) => host.appendChild(rows[k])));
    let seg0 = 0; const lens = (t) => { if (G.LB && G.LB.view) G.LB.view(t === 'Look' ? (seg0 ? 'body' : 'face') : t === 'Col' ? 'body' : 'group'); };      // 얼굴·머리를 고를 때는 얼굴 가까이, 옷과 장비는 전신
    const open = (n) => { seg0 = n; if ($('title').dataset.tab === 'Look') lens('Look'); for (const k in rows) rows[k].hidden = inG(k) !== n || k === 'skin' && !!G.PFR && G.PFR.real !== false; [].forEach.call(seg.children, (b, i) => b.setAttribute('aria-pressed', String(i === n))); };
    GRP.forEach((g, i) => { const b = mk('button', '', seg, g[0]); b.type = 'button'; b.addEventListener('click', () => open(i)); });
    open(0); G.on('lobbytab', lens); G.on('lobbytab', (t) => { if (t === 'Look') portraits(); }); if (G.LB) G.LB.after = portraitStep;
  }

  /* 섬 지도: 이름 붙은 곳들. 고르면 지도에 고리를 두른다. 물자 등급은 지도와 같은 마름모 세 개로 */
  function places() {
    const ul = $('mapPlaces'), S = G.cfg.SIZE, mark = $('mpMark'), list = G.POI.slice().sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    if (ul.children.length === list.length) return;
    ul.textContent = '';
    let keep = null;
    const show = (p) => { mark.hidden = !p; if (p) { mark.style.left = (p.x / S + 0.5) * 100 + '%'; mark.style.top = (p.z / S + 0.5) * 100 + '%'; mark.style.setProperty('--r', G.clamp(((p.r || 24) / S) * 260, 4, 14) + '%'); } };
    list.forEach((p) => {
      const b = mk('button', '', mk('li', '', ul)), n = p.tier || 1, been = !!PR.seen[p.id];
      b.type = 'button'; mk('b', '', b, G.gridRef(p.x, p.z)); mk('span', '', b, p.name);
      const l = mk('i', 'lootn', b); for (let q = 0; q < 3; q++) mk('u', q < n ? 'on' : '', l); l.title = '물자 ' + ['', '적음', '보통', '많음'][n];
      mk('em', '', b, been ? '가 봄' : ''); b.setAttribute('aria-label', p.name + ', ' + G.gridRef(p.x, p.z) + ', ' + l.title + (been ? ', 가 본 곳' : '')); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('pointerenter', () => show(p)); b.addEventListener('pointerleave', () => show(keep)); b.addEventListener('focus', () => show(p)); b.addEventListener('blur', () => show(keep));
      b.addEventListener('click', () => { keep = keep === p ? null : p; show(keep); [].forEach.call(ul.querySelectorAll('button'), (x) => x.setAttribute('aria-pressed', String(x === b && !!keep))); });
    });
    let cells = 1, c = G.gridRef(-S / 2 + 0.5, 0);              // 격자 한 칸의 크기는 칸 이름이 바뀌는 횟수로 센다(섬 크기가 달라져도 맞게)
    for (let x = -S / 2 + 1; x < S / 2; x += S / 240) { const q = G.gridRef(x, 0); if (q !== c) { c = q; cells++; } }
    const seen = list.filter((p) => PR.seen[p.id]).length;
    $('mapCap').textContent = '격자 한 칸 ' + Math.round(S / cells) + ' m · 이름 붙은 곳 ' + list.length + '군데, 가 본 곳 ' + seen + '군데. 찬 마름모가 많을수록 물자가 좋습니다.';
    $('chart').setAttribute('aria-label', '재오름 섬 지도: ' + list.map((p) => p.name).join(', '));
  }

  /* 소식 한 줄: 지난 경기, 거의 다 채운 훈장, 요령이 돌아가며 나온다. 마우스를 올려 두면 멈춘다 */
  const K = G.keyHint;
  const TIPS = [() => '보급 상자는 큰 소리와 함께 내려옵니다. 좋은 물자가 들었지만 모두가 그쪽을 봅니다.', () => K('map', 'M') + ' 키로 지도를 열어 다음 원까지의 거리를 자주 확인하세요.', () => '분대원이 쓰러지면 곁에서 ' + K('use', 'E') + ' 키를 누르고 있으세요. 폭풍 속에서는 더 서둘러야 합니다.',
    () => K('ping', 'V') + ' 키로 찍은 핑은 분대원 봇도 따라옵니다. 적에게 찍으면 함께 노립니다.', () => '달리다가 ' + K('crouch', 'C') + ' 키를 누르면 미끄러지며 몸을 낮춥니다.', () => '차는 빠르지만 소리가 멀리 갑니다. 마지막 원 가까이에서는 걸어 들어가세요.', () => '훈련장에서 아홉 가지 동작을 모두 해 보면 경험치 200을 받습니다.'];
  let ni = -1, nt = 0, hold = false, items = [];
  function newsList() {
    const h = PR.hist[0], out = [];
    if (h) out.push(['지난 경기', G.histMode(h) + '에서 ' + (h.w ? '우승했습니다' : h.n + G.histUnit(h) + ' 가운데 ' + h.r + '위') + ' · 처치 ' + h.k + '명']);
    else out.push(['처음이라면', '훈련장에서 쏘기와 움직이기를 먼저 익혀 보세요. 도움말에 모든 조작이 있습니다.']);
    let best = null, bk = 0;
    for (const m of G.MEDALS || []) { if (PR.md[m.id]) continue; const p = G.medalProg(m); if (p[2] > bk && p[2] < 1) { bk = p[2]; best = [m, p]; } }
    if (best) out.push(['훈장까지', '‘' + best[0].name + '’ ' + num(best[1][0]) + ' / ' + num(best[1][1]) + best[0].unit]);
    const s = Math.floor(Math.random() * TIPS.length);
    for (let i = 0; i < 4; i++) out.push(['요령', TIPS[(s + i) % TIPS.length]()]);
    return out;
  }
  function news(step) {
    const h = $('lbNews');
    if (!h.children.length) {
      mk('b', '', h); mk('p', '', h); const b = mk('button', '', h);
      b.type = 'button'; b.setAttribute('aria-label', '다음 소식'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'; b.addEventListener('click', () => news(1));
      h.addEventListener('pointerenter', () => { hold = true; }); h.addEventListener('pointerleave', () => { hold = false; });
      ni = -1; step = 1;
    }
    if (!step) return;
    if (ni < 0 || ni + 1 >= items.length) { items = newsList(); ni = -1; }
    ni++; nt = 0;
    h.children[0].textContent = items[ni][0]; h.children[1].textContent = items[ni][1];
  }

  G.initLobbyUI = function () {
    const name = $('netName'), st = $('lbStage');
    let drag = false, lx = 0;
    if ($('tabCol') && TABS.indexOf('Col') < 0) TABS.splice(2, 0, 'Col');      // 모음(skinui.js가 단추와 판을 만들어 두었으면)
    TABS.forEach((t) => { $('tab' + t).addEventListener('click', () => G.lobbyTab(t)); });
    looks();
    const sync = () => { chip(); missions(); sw.forEach((f) => f()); };
    G.refreshMissions = missions;
    sync(); G.onProfile(sync); news(1);
    $('meChip').addEventListener('click', () => { G.lobbyTab('Stats'); $('tabStats').focus({ preventScroll: true }); });
    $('nextReward').addEventListener('click', () => { G.lobbyTab('Stats'); if (G.recordsTab) G.recordsTab('me'); });
    $('btnLookRand').addEventListener('click', () => { if (G.rollLook) G.rollLook(); else G.LOOK_KEYS.forEach((k, i) => { PR.look[i] = (Math.random() * G.LOOKS[k].length) | 0; }); G.saveProfile(); });
    name.value = PR.name;
    name.addEventListener('change', () => { PR.name = name.value.trim().slice(0, 16); G.saveProfile(); });
    st.addEventListener('pointerdown', (e) => { drag = true; lx = e.clientX; try { st.setPointerCapture(e.pointerId); } catch (er) { /* 없어도 된다 */ } });
    st.addEventListener('pointermove', (e) => { if (drag) { G.lobbyTurn((e.clientX - lx) * 0.012); lx = e.clientX; } });
    const end = () => { drag = false; };
    st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    /* 경기 방식의 다섯 칸은 modes.js가 만든다. 여기 두 단추는 그 파일이 없을 때만 보인다 */
    const mq = $('modeSquad'), ms = $('modeSolo');
    const mode = () => {
      const q = !!G.opt.squad;
      mq.setAttribute('aria-pressed', String(q)); ms.setAttribute('aria-pressed', String(!q));
      $('lnMode').textContent = G.modeLabel ? G.modeLabel() : q ? '분대전' : '개인전'; $('lnSub').textContent = '상대 봇 ' + ['쉬움', '보통', '어려움'][G.opt.diff];
    };
    mq.addEventListener('click', () => G.setOpt('squad', true)); ms.addEventListener('click', () => G.setOpt('squad', false));
    const big = () => document.documentElement.classList.toggle('bigui', G.opt.ui > 1.1);      // 글자를 키웠을 때 위쪽 메뉴를 줄여 넘치지 않게
    G.onOpt((k) => { if (k === 'squad' || k === 'diff') mode(); if (k === 'ui') big(); });
    mode(); big();
    $('btnRange').addEventListener('click', () => G.enterRoom(true));
    $('btnRoom').addEventListener('click', () => G.enterRoom(false));
    G.on('lobbytab', (t) => { if (t === 'Map') { $('mapPlaces').textContent = ''; places(); } if (t === 'Go') missions(); });
    /* 고른 단추가 없을 때 Enter를 누르면 바로 출격 */
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Enter' || e.repeat || G.state !== 'title' || G.inVR || $('title').dataset.tab !== 'Go') return;
      const a = document.activeElement;
      if (a && a !== document.body && a !== $('tabGo') && !(a.closest('.mdpick, .mdsize') && a.getAttribute('aria-pressed') === 'true')) return;      // 이미 고른 방식 단추에 머물러 있어도 출격한다
      e.preventDefault(); if (!$('btnPC').disabled) $('btnPC').click();
    });
    G.on('title', () => { ni = -1; items = []; news(1); });
    G.on('tick', (dt, now, s) => { if (s === 'title' && !hold && (nt += dt) > 9) news(1); });
  };
})();
