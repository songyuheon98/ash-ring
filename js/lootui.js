/* 잿빛 고리 · lootui — 보고 있는 물자의 이름표(이름, 지금 것과 견준 말, 할 수 있는 일)와, 시간이 걸리는 일(수선·연료·금고 열기)의 막대.
   화면에서는 이름표가 물자 곁에 뜬다. VR의 물자 카드는 xrhud.js가 그리고, 여기서는 막대만 눈앞 아래에 작은 판으로 띄운다 (hud.js 다음에 읽는다) */
(function () {
  'use strict';
  const G = window.G, P = G.player, v = new THREE.Vector3(), f = new THREE.Vector3(), c = new THREE.Vector3();
  let row = null, rs = '', rt = 0, tb = null, tag, tn, ta, tc, th, bar, bn, bf, bt, panel = null, pc = null, pt = 0, pick = 0, sig = '';
  G.lootFocus = null;
  function build() {
    const css = document.createElement('style');
    css.textContent = '#lootTag{position:fixed;left:0;top:0;z-index:7;pointer-events:none;max-width:min(260px,62vw);padding:5px 10px 6px;background:rgba(10,18,23,.8);border-left:3px solid #ffd65c;border-radius:3px;color:#f3efe2;font-size:13px;line-height:1.35;text-shadow:0 1px 2px #000;will-change:transform}' +
      '#lootTag b{display:block;font-size:14px}#lootTag i{font-style:normal;font-weight:700;display:inline-block;min-width:1.1em}#lootTag em{font-style:normal;display:block;color:#c9d2d4;font-size:12px}' +
      '#workBar{position:fixed;left:50%;bottom:25%;z-index:8;transform:translateX(-50%);width:min(280px,70vw);padding:7px 12px 9px;background:rgba(10,18,23,.82);border-radius:4px;color:#f3efe2;font-size:14px;pointer-events:none;text-shadow:0 1px 2px #000}' +
      '#workBar div{display:flex;justify-content:space-between;margin-bottom:5px}#workBar s{display:block;height:7px;background:rgba(255,255,255,.18);border-radius:3px;overflow:hidden}#workBar u{display:block;height:100%;background:#ffd65c;transform-origin:0 0}#lootTag[hidden],#workBar[hidden],#tTool[hidden]{display:none!important}#touch #tTool{position:fixed;left:12px;top:47%;width:52px;height:52px;grid-area:auto;pointer-events:auto}' +
      '.vitals{position:relative}#toolRow{position:absolute;left:0;bottom:calc(100% + .3rem);display:flex;align-items:center;gap:.12rem;padding:.12rem .45rem .12rem .4rem;background:var(--pane);transition:opacity .5s}#toolRow[hidden]{display:none}#toolRow.dim{opacity:.55}#toolRow .itc{height:1.5rem}#toolRow i{font-style:normal;font-weight:600;font-size:var(--t1);color:var(--hud);margin-left:.3rem}';
    document.head.appendChild(css);
    const el = (t, p) => { const e = document.createElement(t); p.appendChild(e); return e; };
    tag = el('div', document.body); tag.id = 'lootTag'; tag.hidden = true; tn = el('b', tag); const l = el('span', tag); ta = el('i', l); tc = el('span', l); th = el('em', tag);
    /* 터치: 도구를 가졌을 때만 왼쪽 가장자리에 뜨는 단추. 짧게 누르면 알맞은 것을 쓰고, 누른 채 밀면 고른다(wheel.js의 돌림판) */
    if (G.HUDK && G.HUDK.COARSE && G.WHEELS && G.toolList) { tb = el('button', document.getElementById('touch') || document.body); tb.type = 'button'; tb.id = 'tTool'; tb.dataset.wheel = 'tool'; tb.hidden = true; tb.innerHTML = G.HUDK.icon('patch') + '<span>도구</span>'; }
    /* 화면(PC): 가진 도구와 열쇠를 체력 상자 위에 한 줄로. 앞에 도구 키를 적는다 */
    const vt = document.querySelector('.vitals');
    if (vt && !(G.HUDK && G.HUDK.COARSE) && G.TOOLS) { row = el('div', vt); row.id = 'toolRow'; row.hidden = true; }
    bar = el('div', document.body); bar.id = 'workBar'; bar.hidden = true; const r = el('div', bar); bn = el('span', r); bt = el('span', r); bf = el('u', el('s', bar));
  }
  const key = (a, d) => { const H = G.HUDK; try { return H && H.key ? H.key(a) : d; } catch (e) { return d; } };
  /* 보고 있는 물자: 8 m 안에서 시선에 가장 가까운 것(가까울수록 너그럽게) */
  function look() {
    G.camera.getWorldPosition(c); G.camera.getWorldDirection(f);
    let best = null, bs = 1;
    for (let i = 0; i < G.items.length; i++) {
      const it = G.items[i], dx = it.x - c.x, dz = it.z - c.z;
      if (dx > 8 || dx < -8 || dz > 8 || dz < -8) continue;
      const dy = it.y + 0.1 - c.y, d = Math.hypot(dx, dy, dz);
      if (d > 8 || d < 0.2) continue;
      const a = Math.acos(G.clamp((dx * f.x + dy * f.y + dz * f.z) / d, -1, 1)), s = a / (0.055 + 0.34 / (d + 0.6));
      if (s < bs && (it.y > c.y - 3)) { bs = s; best = it; }
    }
    if (best && best !== G.lootFocus && !G.los(c.x, c.y, c.z, best.x, best.y + 0.2, best.z)) best = null;
    G.lootFocus = best;
  }
  function draw(it) {
    const q = G.lootCmp(it), d = Math.hypot(P.x - it.x, P.z - it.z), near = G.nearLoot.find((e) => e.id === it.id);
    let n = G.lootName(it.kind), h = '';
    if (it.kind === 'bag') n = '가방';
    if (it.loot) h = q.a === '×' ? '' : d < 3.6 ? key('use', 'E') + ' 필요한 것만 챙기기' : '다가가면 필요한 것만 챙긴다';
    else if (near && near.swap) h = d < 2.3 ? key('use', 'E') + ' 맞바꾸기' : '다가가서 맞바꾼다';
    else if (near && near.held) h = '배낭 화면에서 줍기';
    else if (near && near.note) h = near.note;
    else if (q.a === '▲' || q.a === '+') h = d > 1.5 ? '다가가면 줍는다' : '';
    const s = n + q.a + q.t + h;
    if (s !== sig) { sig = s; tn.textContent = n; ta.textContent = q.a ? q.a + ' ' : ''; tc.textContent = q.t; th.textContent = h; th.style.display = h ? '' : 'none'; }
  }
  function tools(now) {
    let s = G.keyName ? G.keyName('tool') : 'U';
    for (const t of G.TOOLS) s += '|' + (P[t.prop] | 0);
    if (s === rs) { const d = now - rt > 6 && !G.work; if (row.classList.contains('dim') !== d) row.classList.toggle('dim', d); return; }
    rs = s; rt = now; row.classList.remove('dim');
    const L = G.toolList();
    row.hidden = !L.length;
    row.innerHTML = (L.some((t) => t.use) ? '<kbd class="gkey">' + (s.split('|')[0] || 'U') + '</kbd>' : '') + L.map((t) => '<div class="itc" title="' + t.name + '">' + G.icon(t.id) + (t.max > 1 ? '<b>' + t.n + '</b>' : '') + '</div>').join('') + (L.some((t) => !t.use) ? '<i>열쇠</i>' : '');
  }
  function vrBar(w, now) {
    if (!panel) {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; pc = cv.getContext('2d');
      panel = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.075), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false, fog: false, toneMapped: false }));
      panel.renderOrder = 60; panel.position.set(0, -0.2, -0.85); G.camera.add(panel);
    }
    panel.visible = true;
    if (now - pt < 0.1 && now >= pt) return;
    pt = now; const g = pc, k = Math.min(1, w.t / w.T);
    g.clearRect(0, 0, 256, 64); g.fillStyle = 'rgba(10,18,23,0.85)'; g.fillRect(0, 0, 256, 64); g.font = '700 23px "Malgun Gothic","Noto Sans KR",sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#f3efe2'; g.textAlign = 'left'; g.fillText(w.name, 10, 21, 180); g.textAlign = 'right'; g.fillText(Math.max(0, w.T - w.t).toFixed(1), 246, 21);
    g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(10, 42, 236, 11); g.fillStyle = '#ffd65c'; g.fillRect(10, 42, 236 * k, 11); panel.material.map.needsUpdate = true;
  }
  G.on('init', build);
  /* 사용 키: 보고 있는 가방에서 필요한 것만 한꺼번에 */
  window.addEventListener('keydown', (e) => {
    const it = G.lootFocus, K = (G.KEY && G.KEY.use) || 'KeyE';
    if (e.repeat || !it || !it.loot || G.inVR || G.paused || G.invOpen || G.state !== 'play' || (Array.isArray(K) ? K.indexOf(e.code) < 0 : e.code !== K) || (G.sq && G.sq.revTarget)) return;
    const n = G.lootAll(it.id);
    if (n) { G.feed('가방에서 ' + n + '가지를 챙겼다', 'pick'); e.stopImmediatePropagation(); }      // 같은 키의 맞바꾸기까지 같이 되지 않게
  }, true);
  G.on('tick', (dt, now) => {
    if (!tag) return;
    const w = G.work, on = G.state === 'play' && P.alive;
    if (G.inVR) { if (on && w) vrBar(w, now); else if (panel) panel.visible = false; } else if (panel) panel.visible = false;
    const wb = !!w && on && !G.inVR;
    if (bar.hidden === wb) bar.hidden = !wb;
    if (wb) { if (bn._t !== w.name) { bn.textContent = bn._t = w.name; } const s = Math.max(0, w.T - w.t).toFixed(1) + '초'; if (bt._t !== s) bt.textContent = bt._t = s; bf.style.transform = 'scaleX(' + Math.min(1, w.t / w.T).toFixed(3) + ')'; }
    const show = on && !G.inVR && !P.down && !P.vehicle && !P.glide && !P.deploy && !P.air && !G.wheelOpen && !G.invOpen && !G.bigMap && !G.paused;
    if (tb && pick - dt <= 0) { const h = !on || !G.toolList().some((t) => t.use); if (tb.hidden !== h) tb.hidden = h; }
    if (row && pick - dt <= 0 && !G.inVR) tools(now);
    if ((pick -= dt) <= 0 || (G.lootFocus && !G.lootFocus.alive)) { pick = 0.1; if (show || (on && G.inVR)) look(); else G.lootFocus = null; if (show && G.lootFocus) draw(G.lootFocus); }
    const it = show && !(P.ads > 0.4) ? G.lootFocus : null;
    if (tag.hidden === !!it) tag.hidden = !it;
    if (!it) return;
    v.set(it.x, it.y + 0.32, it.z).project(G.camera);
    if (v.z > 1) { tag.hidden = true; return; }
    const W = window.innerWidth, H = window.innerHeight, R = G.HUDK && G.HUDK.COARSE, x = R ? G.clamp((v.x * 0.5 + 0.5) * W + 26, 8, W - 190) : G.clamp((v.x * 0.5 + 0.5) * W - 30, 210, W - 8), y = G.clamp((0.5 - v.y * 0.5) * H - 58, 8, H - 90);
    tag.style.transform = (R ? '' : 'translate(-100%,0) ') + 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px)';
  });
  for (const e of ['title', 'over']) G.on(e, () => { G.lootFocus = null; if (tag) { tag.hidden = true; bar.hidden = true; } });
})();
