/* 잿빛 고리 · reportui — 경기 보고서: 순위 고리, 경험치, 동선 지도, 총마다 준 피해, 맞은 곳 그림, 분대. 지도와 표는 지난 경기 화면(records.js)도 함께 쓴다 */
(function () {
  'use strict';
  const G = window.G, $ = (id) => document.getElementById(id), INK = '#14222b', EMBER = '#f2542d';
  const mk = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  const calm = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches);
  const km = (m) => (m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(m < 10000 ? 2 : 1) + ' km'), num = (v) => Math.round(v).toLocaleString('ko-KR');
  const mmss = (t) => ((t / 60) | 0) + ':' + ('0' + ((t | 0) % 60)).slice(-2);
  const WN = { nade: '수류탄', blast: '폭발', fire: '화염병', vehicle: '차', car: '차', melee: '근접 공격', etc: '그 밖' }, ZN = { head: '머리', body: '몸통', limb: '팔다리', blast: '폭발' };
  const wname = (w) => (G.WEAPONS[w] ? G.WEAPONS[w].name : WN[w] || (G.lootName ? G.lootName(w) : w));
  const MODE = ['걷는 중', '하늘', '차', '기절', '헤엄'], DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
  const dirOf = (dx, dz) => DIRS[Math.round(((Math.atan2(dx, -dz) + 6.2832) % 6.2832) / 0.7854) % 8];
  /* 가장 가까운 이름 붙은 곳(없으면 빈 문자열) */
  function placeAt(x, z) {
    let best = '', bd = 1e9;
    for (const p of G.POI) { const d = Math.hypot(p.x - x, p.z - z) - (p.r || 24); if (d < 40 && d < bd) { bd = d; best = p.name; } }
    return best;
  }
  const where = (x, z) => { const p = placeAt(x, z); return G.gridRef(x, z) + (p ? ' ' + p : ''); };

  /* ---- 동선 지도 ----
     M = { size 섬 크기, n, x[], z[], mode[], hp[], cx[], cz[], cr[](없어도 된다), T 걸린 시간, land, end, win, kills [{x, z, n, t}], zones [[cx, cz, r]], next, foe {x, z, n} } */
  G.routeMap = function (host, plain) {
    const box = mk('div', 'rm', host), cv = mk('canvas', 'rm-cv', box), g = cv.getContext('2d');
    const bar = mk('div', 'rm-bar', box), play = mk('button', 'btn rm-play', bar), rail = mk('div', 'rm-rail', bar), rng = mk('input', '', rail), marks = mk('div', 'rm-marks', rail), zoom = mk('button', 'btn rm-zoom', bar);
    const line = mk('p', 'rm-line', box);
    let M = null, at = -1, hov = -1, whole = false, W = 0, view = [0, 0, 1], run = 0;
    cv.setAttribute('role', 'img'); play.type = zoom.type = 'button'; rng.type = 'range'; rng.min = 0; rng.step = 1; rng.setAttribute('aria-label', '시간 되짚기'); marks.setAttribute('aria-hidden', 'true');
    line.setAttribute('aria-live', 'off');
    const icon = (on) => { play.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (on ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M7 4.5v15l12-7.5z') + '"/></svg>'; play.setAttribute('aria-label', on ? '멈춤' : '동선 재생'); };
    icon(false);
    const X = (x) => (x - view[0]) * view[2], Y = (z) => (z - view[1]) * view[2];

    function frame() {                                        // 보여 줄 네모: 섬 전체, 또는 동선이 꽉 차게
      const S = M.size;
      let s = S, cx = 0, cz = 0;
      if (!whole && M.n) {
        let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
        const put = (x, z) => { x = G.clamp(x, -S / 2, S / 2); z = G.clamp(z, -S / 2, S / 2); a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); };
        for (let i = 0; i < M.n; i++) if (M.mode[i] !== 1 || !M.land) put(M.x[i], M.z[i]);
        for (const k of M.kills) put(k.x, k.z);
        if (M.land) put(M.land[0], M.land[1]);
        if (M.end) put(M.end[0], M.end[1]);
        if (M.foe) put(M.foe.x, M.foe.z);
        s = Math.min(S, Math.max(S * 0.26, Math.max(b - a, d - c) * 1.3)); cx = (a + b) / 2; cz = (c + d) / 2;
      }
      const h = S / 2 - s / 2;
      view = [G.clamp(cx, -h, h) - s / 2, G.clamp(cz, -h, h) - s / 2, W / s, s];
      names();
    }
    /* 이름 붙은 곳: 큰 섬의 지도 그림에는 이름이 박혀 있지 않으므로(G.chartVer) 여기서 적는다. 큰 곳부터, 서로 겹치지 않는 것만 */
    let NM = [];
    function names() {
      NM = [];
      if (G.chartVer === undefined || M.size !== G.cfg.SIZE) return;
      g.font = '700 12px ' + (G.FB || 'sans-serif');
      for (const p of G.POI.slice().sort((a, b) => (b.r || 24) - (a.r || 24))) {
        const x = X(p.x), y = Y(p.z), w = g.measureText(p.name).width / 2 + 5;
        if (x < w || x > W - w || y < 10 || y > W - 10 || NM.some((q) => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y) < 17)) continue;
        NM.push([x, y, w, p.name]);
      }
    }
    function tag(x, y, text, side) {                          // 흰 테를 두른 글씨
      g.font = '800 12px ' + (G.FB || 'sans-serif'); g.textAlign = side || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      const w = g.measureText(text).width / 2 + 4;
      x = side ? x : G.clamp(x, w, W - w); y = G.clamp(y, 9, W - 9);
      g.strokeStyle = 'rgba(238,243,241,.95)'; g.lineWidth = 4; g.strokeText(text, x, y); g.fillStyle = INK; g.fillText(text, x, y);
    }
    function ring(cx, cz, r, w, col, dash) {
      if (r <= 0) return;
      g.beginPath(); g.arc(X(cx), Y(cz), r * view[2], 0, 6.2832); g.setLineDash([]); g.strokeStyle = 'rgba(238,243,241,.8)'; g.lineWidth = w + 2.4; g.stroke();
      g.setLineDash(dash || []); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.setLineDash([]);
    }
    function draw() {
      if (!M || !W) return;
      const RES = G.MAPRES, S = M.size, k = RES / S, i0 = hov >= 0 ? hov : at, i = G.clamp(i0, 0, Math.max(0, M.n - 1)), dpr = cv.width / W;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, W);
      g.imageSmoothingQuality = 'high';
      if (G.chart && S === G.cfg.SIZE) g.drawImage(G.chart, (view[0] + S / 2) * k, (view[1] + S / 2) * k, view[3] * k, view[3] * k, 0, 0, W, W);
      else { g.fillStyle = '#cfdad9'; g.fillRect(0, 0, W, W); }
      g.fillStyle = 'rgba(223,230,227,.34)'; g.fillRect(0, 0, W, W);      // 동선이 도드라지게 바탕을 한 겹 옅게
      if (NM.length) {
        g.font = '700 12px ' + (G.FB || 'sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 3.4; g.strokeStyle = 'rgba(238,243,241,.85)'; g.fillStyle = '#3c4e58';
        for (const q of NM) { g.strokeText(q[3], q[0], q[1]); g.fillText(q[3], q[0], q[1]); }
      }
      /* 폭풍: 멈췄던 원마다 가는 줄과 번호, 지금 시각의 원은 굵은 줄과 빗금 */
      (M.zones || []).forEach((z, q) => { if (q || M.zones.length < 2) ring(z[0], z[1], z[2], 1, 'rgba(20,34,43,.62)'); });
      if (M.next) ring(M.next[0], M.next[1], M.next[2], 1.3, INK, [6, 5]);
      const cr = M.cr ? M.cr[i] : 0;
      if (cr > 0) {
        g.save(); g.beginPath(); g.rect(0, 0, W, W); g.arc(X(M.cx[i]), Y(M.cz[i]), cr * view[2], 0, 6.2832, true); g.fillStyle = 'rgba(242,84,45,.13)'; g.fill('evenodd'); g.clip('evenodd');
        g.strokeStyle = 'rgba(20,34,43,.26)'; g.lineWidth = 1; g.beginPath(); for (let q = -W; q < W; q += 13) { g.moveTo(q, 0); g.lineTo(q + W, W); } g.stroke(); g.restore();
        ring(M.cx[i], M.cz[i], cr, 2.2, EMBER);
      }
      (M.zones || []).forEach((z, q) => {                     // 번호는 원의 위쪽(화면 밖이면 아래쪽)에
        if (!q) return;
        const y = Y(z[1] - z[2]), y2 = Y(z[1] + z[2]), yy = y > 12 ? y : y2, x = X(z[0]);
        if (yy < 8 || yy > W - 8 || x < 8 || x > W - 8) return;
        g.beginPath(); g.arc(x, yy, 8, 0, 6.2832); g.fillStyle = '#eef3f1'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = INK; g.stroke();
        g.font = "700 10px 'Martian Mono',Consolas,monospace"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(q, x, yy + 0.5);
      });
      /* 동선: 어두운 테 위에 걷기는 흰 줄, 차는 노란 긴 토막줄, 하늘은 흰 점선 */
      g.lineCap = g.lineJoin = 'round';
      for (let pass = 0; pass < 2; pass++) for (let q = 0, e; q < M.n - 1; q = e) {
        const m = M.mode[q + 1];
        for (e = q + 1; e < M.n - 1 && M.mode[e + 1] === m; e++);
        g.beginPath(); g.moveTo(X(M.x[q]), Y(M.z[q]));
        for (let j = q + 1; j <= e; j++) g.lineTo(X(M.x[j]), Y(M.z[j]));
        if (!pass) { g.setLineDash([]); g.strokeStyle = m === 1 ? 'rgba(20,34,43,.42)' : 'rgba(20,34,43,.92)'; g.lineWidth = m === 1 ? 4 : 5.6; }
        else { g.setLineDash(m === 1 ? [1, 7] : m === 2 ? [11, 6] : []); g.strokeStyle = m === 2 ? '#ffd84a' : '#ffffff'; g.lineWidth = m === 1 ? 2.6 : 2.6; }
        g.stroke();
      }
      g.setLineDash([]);
      let run0 = 26;                                          // 가는 쪽을 알려 주는 작은 화살촉
      for (let q = 1; q < M.n; q++) {
        const x0 = X(M.x[q - 1]), y0 = Y(M.z[q - 1]), x1 = X(M.x[q]), y1 = Y(M.z[q]), d = Math.hypot(x1 - x0, y1 - y0);
        if (M.mode[q] !== 1 && (run0 += d) > 62 && d > 1.5) { run0 = 0; g.save(); g.translate(x1, y1); g.rotate(Math.atan2(y1 - y0, x1 - x0)); g.beginPath(); g.moveTo(5.5, 0); g.lineTo(-4, -5); g.lineTo(-1.8, 0); g.lineTo(-4, 5); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); g.fill(); g.restore(); }
      }
      /* 처치: 번호를 단 동그라미. 겹치면 비켜 놓고 가는 줄로 잇는다 */
      const put = [];
      M.kills.forEach((q, n) => {
        const x = X(q.x), y = Y(q.z);
        let a = x, b = y;
        for (let t = 0; t < 10 && put.some((p) => Math.hypot(p[0] - a, p[1] - b) < 20); t++) { a = x + Math.cos(t * 0.9 - 1.2) * (18 + t * 3); b = y + Math.sin(t * 0.9 - 1.2) * (18 + t * 3); }
        put.push([a, b]);
        if (a !== x) { g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(); }
        g.beginPath(); g.arc(a, b, 9.5, 0, 6.2832); g.fillStyle = INK; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
        g.font = "700 11px 'Martian Mono',Consolas,monospace"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(n + 1, a, b + 0.5);
      });
      if (M.land) { const x = X(M.land[0]), y = Y(M.land[1]); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 8, y - 14); g.lineTo(x + 8, y - 14); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(); g.fill(); tag(x, y - 24, '착지'); }
      if (M.end) {
        const x = X(M.end[0]), y = Y(M.end[1]);
        if (M.foe) {                                          // 나를 쓰러뜨린 상대: 세모와 이쪽으로 난 점선
          const a = X(M.foe.x), b = Y(M.foe.z);
          for (let q = 0; q < 2; q++) { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.setLineDash(q ? [5, 6] : []); g.strokeStyle = q ? '#fff' : 'rgba(20,34,43,.75)'; g.lineWidth = q ? 2 : 4.4; g.stroke(); }
          g.setLineDash([]); g.beginPath(); g.moveTo(a - 8.5, b - 7); g.lineTo(a + 8.5, b - 7); g.lineTo(a, b + 8.5); g.closePath(); g.fillStyle = G.pal().foe; g.strokeStyle = INK; g.lineWidth = 2.2; g.fill(); g.stroke(); tag(a, b - 17, M.foe.n);
        }
        if (M.win) { g.beginPath(); for (let q = 0; q < 10; q++) { const t = q * 0.62832 - 1.5708, r = q % 2 ? 5.2 : 12; g.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); } g.closePath(); g.fillStyle = '#ffd84a'; g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(); g.fill(); tag(x, y + 22, '마지막에 선 곳'); }
        else { g.lineCap = 'round'; for (let q = 0; q < 2; q++) { g.beginPath(); g.moveTo(x - 7, y - 7); g.lineTo(x + 7, y + 7); g.moveTo(x + 7, y - 7); g.lineTo(x - 7, y + 7); g.strokeStyle = q ? '#fff' : INK; g.lineWidth = q ? 3 : 7.5; g.stroke(); } tag(x, y + 20, '쓰러진 곳'); }
      }
      if (M.n && i0 >= 0) {                                   // 되짚는 시각의 내 자리
        const x = X(M.x[i]), y = Y(M.z[i]);
        g.beginPath(); g.arc(x, y, 8, 0, 6.2832); g.fillStyle = EMBER; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.arc(x, y, 10, 0, 6.2832); g.lineWidth = 1.6; g.strokeStyle = INK; g.stroke();
      }
    }
    const tOf = (i) => (M.n > 1 ? (M.T * i) / (M.n - 1) : 0);
    function label() {
      if (!M || !M.n) { line.textContent = '동선 기록이 없습니다.'; return; }
      const i = G.clamp(hov >= 0 ? hov : at, 0, M.n - 1), a = [mmss(tOf(i)), where(M.x[i], M.z[i]), MODE[M.mode[i]] || ''];
      if (M.hp && M.mode[i] !== 3) a.push('체력 ' + Math.round(M.hp[i]));
      if (M.cr && M.cr[i] && Math.hypot(M.x[i] - M.cx[i], M.z[i] - M.cz[i]) > M.cr[i]) a.push('폭풍 속');
      line.textContent = ''; a.forEach((s, q) => { if (s) mk(q ? 'span' : 'b', '', line, s); });
      rng.setAttribute('aria-valuetext', a.join(', '));
    }
    function set(i) { at = i; rng.value = i; rng.style.setProperty('--v', M && M.n > 1 ? (i / (M.n - 1)) * 100 + '%' : '0%'); label(); draw(); }
    function stop() { if (run) { cancelAnimationFrame(run); run = 0; icon(false); } }
    function fit() {
      const w = Math.round(cv.clientWidth);
      if (!w || !M) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = w; if (cv.width !== Math.round(w * dpr)) cv.width = cv.height = Math.round(w * dpr);
      frame(); draw();
    }
    if (window.ResizeObserver) new ResizeObserver(fit).observe(cv); else window.addEventListener('resize', fit);
    rng.addEventListener('input', () => { stop(); hov = -1; set(+rng.value); });
    zoom.addEventListener('click', () => { whole = !whole; zoom.textContent = whole ? '동선만 크게' : '섬 전체'; frame(); draw(); });
    play.addEventListener('click', () => {
      if (run) { stop(); return; }
      if (!M || M.n < 2) return;
      const from = at >= M.n - 1 ? 0 : at, t0 = performance.now(), len = Math.max(1500, 9000 * (1 - from / (M.n - 1)));
      icon(true);
      const f = () => { const k = Math.min(1, (performance.now() - t0) / len); set(Math.round(G.lerp(from, M.n - 1, k))); if (k < 1 && cv.isConnected) run = requestAnimationFrame(f); else stop(); };
      run = requestAnimationFrame(f);
    });
    cv.addEventListener('pointermove', (e) => {               // 지도 위에 마우스를 올리면 가장 가까운 때를 보여 준다
      if (!M || run) return;
      const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * W;
      let best = -1, bd = 22;
      for (let i = 0; i < M.n; i++) { const d = Math.hypot(X(M.x[i]) - x, Y(M.z[i]) - y); if (d < bd) { bd = d; best = i; } }
      if (best !== hov) { hov = best; label(); draw(); }
    });
    cv.addEventListener('pointerleave', () => { if (hov >= 0) { hov = -1; label(); draw(); } });
    return {
      box: box,
      set(m) {
        stop(); M = m; hov = -1; whole = false; zoom.textContent = '섬 전체'; bar.hidden = !(m.n > 1); marks.textContent = '';
        rng.max = Math.max(0, m.n - 1);
        if (!plain) (m.marks || []).forEach((q) => { const i = mk('i', 'mk-' + q.k, marks); i.style.left = G.clamp((q.t / Math.max(1, m.T)) * 100, 0, 100) + '%'; });
        cv.setAttribute('aria-label', '섬 지도: ' + (m.land ? where(m.land[0], m.land[1]) + '에 내려 ' : '') + (m.end ? where(m.end[0], m.end[1]) + (m.win ? '에서 이김' : '에서 쓰러짐') : '') + ', 처치 ' + m.kills.length + '명');
        fit(); set(Math.max(0, m.n - 1));
      },
      seek(t) { stop(); if (M && M.n > 1) set(Math.round(G.clamp(t / Math.max(1, M.T), 0, 1) * (M.n - 1))); }
    };
  };
  /* 지도 표식 풀이 */
  G.routeLegend = function (host, foe) {
    const ul = mk('ul', 'rm-key', host), li = (svg, t) => { const n = mk('li', '', ul); n.innerHTML = '<svg viewBox="0 0 28 16" aria-hidden="true">' + svg + '</svg>'; n.appendChild(document.createTextNode(t)); };
    const L = (inner, d) => '<path d="M2 8h24" stroke="#14222b" stroke-width="6" stroke-linecap="round"/><path d="M2 8h24" stroke="' + inner + '" stroke-width="2.6" stroke-linecap="round"' + (d ? ' stroke-dasharray="' + d + '"' : '') + '/>';
    li(L('#fff'), '걷기'); li(L('#ffd84a', '7 5'), '차'); li(L('#fff', '.5 5'), '하늘');
    li('<circle cx="14" cy="8" r="7" fill="#14222b"/><text x="14" y="11.4" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff">1</text>', '처치한 곳');
    if (foe) li('<path d="M6 2h16l-8 12z" fill="' + G.pal().foe + '" stroke="#14222b" stroke-width="1.6"/>', '나를 쓰러뜨린 상대');
    li('<circle cx="14" cy="8" r="6.8" fill="#eef3f1" stroke="#14222b" stroke-width="1.4"/><text x="14" y="11.4" text-anchor="middle" font-size="9.5" font-weight="700" fill="#14222b">2</text>', '폭풍이 멈춘 원');
  };
  /* 저장된 기록(profile.js의 hist 한 줄) → 지도 자료 */
  G.routeOf = function (h) {
    const x = [], z = [], m = [], R = h.rt || [];
    for (let i = 0; i + 1 < R.length; i += 2) { x.push(R[i]); z.push(R[i + 1]); m.push(+(h.md || '')[i / 2] || 0); }
    return { size: h.sz || G.cfg.SIZE, n: x.length, x: x, z: z, mode: m, T: h.s || 1, land: h.ln, end: x.length ? [x[x.length - 1], z[x.length - 1]] : null, win: !!h.w, kills: (h.ks || []).map((k) => ({ x: k[0], z: k[1] })), zones: h.zn || [] };
  };

  /* ---- 총마다 준 피해: 막대와 숫자를 함께 적은 표. rows = [[이름표, 피해, 처치, 쏜 수, 맞힌 수]] ---- */
  G.gunTable = function (host, rows, cap) {
    if (!rows.length) { mk('p', 'none', host, '아직 쏜 기록이 없습니다.'); return; }
    const t = mk('table', 'guns', host), top = Math.max(1, rows[0][1]);
    mk('caption', 'sr', t, cap || '총마다 준 피해');
    const hr = mk('tr', '', mk('thead', '', t));
    ['무기', '준 피해', '처치', '명중률'].forEach((s) => { mk('th', '', hr, s).scope = 'col'; });
    const tb = mk('tbody', '', t);
    for (const r of rows) {
      const tr = mk('tr', '', tb), a = mk('th', '', tr), b = mk('td', 'gbar', tr);
      a.scope = 'row'; a.innerHTML = G.gunPic(r[0]); mk('span', '', a, wname(r[0]));
      const i = mk('i', '', b); mk('u', '', i).style.width = Math.max(r[1] ? 2 : 0, (r[1] / top) * 100) + '%'; mk('b', '', b, num(r[1]));
      mk('td', '', tr, r[2] || '0');
      const c = mk('td', '', tr, r[3] ? Math.round((r[4] / r[3]) * 100) + '%' : '–'); if (r[3]) c.title = num(r[3]) + '발 가운데 ' + num(r[4]) + '발';
    }
  };
  /* ---- 몸 그림: 맞힌(맞은) 곳마다 얼마나 되는지 진하기와 숫자로. z = [머리, 몸통, 팔다리, 폭발] ---- */
  G.bodyFig = function (host, title, z, d) {
    const s = z[0] + z[1] + z[2], f = mk('figure', 'body', host), op = (i) => (s ? 0.1 + 0.9 * (z[i] / s) : 0.06).toFixed(2), pc = (i) => (s ? Math.round((z[i] / s) * 100) + '%' : '');
    const lab = (i, y, x, t) => '<path class="bd-ln" d="M' + x + ' ' + y + 'H132"/><text x="136" y="' + (y - 3) + '" class="bd-n">' + z[i] + '</text><text x="136" y="' + (y + 11) + '" class="bd-t">' + t + ' ' + pc(i) + '</text>';
    f.innerHTML = '<svg viewBox="0 0 212 200" role="img" aria-label="' + title + ': 머리 ' + z[0] + ', 몸통 ' + z[1] + ', 팔다리 ' + z[2] + '">' +
      '<g class="bd-z" style="fill-opacity:' + op(2) + '"><path d="M37 50c-6 2-10 6-11 13l-6 39c-.6 5 6.5 7 8.5 2l8.5-31zM83 50c6 2 10 6 11 13l6 39c.6 5-6.5 7-8.5 2L83 73z"/><path d="M40 106h18l-2 40-2 42c0 5-11 5-12 0l-3-42zM80 106H62l2 40 2 42c0 5 11 5 12 0l3-42z"/></g>' +
      '<path class="bd-z" style="fill-opacity:' + op(1) + '" d="M50 45h20c8 1 13 4 13 9l-3 48H40l-3-48c0-5 5-8 13-9z"/>' +
      '<path class="bd-z" style="fill-opacity:' + op(0) + '" d="M60 8c9 0 14 6 14 15 0 10-6 18-14 18s-14-8-14-18c0-9 5-15 14-15z"/>' + lab(0, 24, 76, '머리') + lab(1, 78, 84, '몸통') + lab(2, 146, 80, '팔다리') + '</svg>';
    mk('figcaption', '', f, title); 
    if (z[3]) mk('p', 'fine', f, '폭발 ' + z[3] + '번' + (d && d[3] ? ' · 피해 ' + num(d[3]) : ''));
  };
  /* 총 옆모습을 글자색으로(계기판의 총 그림을 오려 낸 모양으로 쓴다). 총이 아니면 물자 그림 */
  const pics = {};
  G.gunPic = function (id) {
    if (pics[id] !== undefined) return pics[id];
    if (!(G.WEAPONS && G.WEAPONS[id]) || !G.drawWeaponIcon) return (pics[id] = G.icon ? G.icon(id) : '');
    const c = document.createElement('canvas'); c.width = 300; c.height = 96; G.drawWeaponIcon(c.getContext('2d'), id);
    const u = "url('" + c.toDataURL() + "')";
    return (pics[id] = '<i class="gpic" aria-hidden="true" style="-webkit-mask-image:' + u + ';mask-image:' + u + '"></i>');
  };
  G.fmtKm = km; G.wname = wname; G.placeAt = placeAt;

  /* ---- 결과 화면 ---- */
  let tab = 'map', map = null, dirty = 0, live = false, played = false, raf = 0, liveT = 0, lock = 0;
  const TABS = [['map', '동선'], ['fight', '전투'], ['team', '분대'], ['all', '모든 수치']];
  function model(R) {
    const L = G.log, F = !R.win && L.last && !L.last.storm && (L.last.x || L.last.z) ? { x: L.last.x, z: L.last.z, n: L.last.name } : null;
    return { size: G.cfg.SIZE, n: L.n, x: L.x, z: L.z, hp: L.hp, cx: L.cx, cz: L.cz, cr: L.cr, mode: L.mode, T: Math.max(1, L.end ? L.end[2] : R.time), land: L.land, end: L.end, win: R.win, foe: F, zones: L.zones, next: R.win ? null : L.next,
      kills: L.ev.filter((e) => e.k === 'kill' && e.x !== undefined).map((e) => ({ x: e.x, z: e.z, n: e.n })), marks: L.ev.filter((e) => /^(kill|down|dead|crate)$/.test(e.k)).concat(L.land ? [{ k: 'land', t: L.land[2] }] : []) };
  }
  const EV = {
    kill: (e, n) => ['처치 ' + n + ' · ' + e.n, [e.w ? wname(e.w) : '', ZN[e.zone] && e.zone !== 'body' && e.zone !== 'blast' ? ZN[e.zone] : '', e.d ? e.d + ' m' : ''].filter(Boolean).join(', ')], knock: (e) => ['기절시킴 · ' + e.n, e.w ? wname(e.w) : ''], down: (e) => ['내가 기절', e.n ? e.n + '에게' : ''], up: () => ['다시 일어섬', ''],
    dead: (e) => ['쓰러짐', e.n || ''], crate: () => ['보급 상자를 열었다', ''], mdead: (e) => ['분대원 ' + e.n + ' 쓰러짐', e.by || ''], mkill: (e) => [e.by + ' 처치 · ' + e.n, e.w ? wname(e.w) : ''], land: () => ['착지', ''], back: () => ['내가 돌아옴', '하늘에서 다시 내려왔다'], mback: (e) => ['분대원 ' + e.n + ' 돌아옴', '']
  };
  function paneMap(p, R) {
    const L = G.log, l = mk('div', 'rp-l', p), r = mk('div', 'rp-r', p);
    map = G.routeMap(l); map.set(model(R)); G.routeLegend(l, !R.win && L.last && !L.last.storm);
    const dl = mk('dl', 'rp-dist', r), sum = L.mv[0] + L.mv[1] + L.mv[2];
    [['걷기', L.mv[0]], ['차', L.mv[2]], ['하늘', L.mv[1]], ['모두', sum]].forEach((a) => { const d = mk('div', '', dl); mk('dt', '', d, a[0]); mk('dd', '', d, km(a[1])); });
    mk('h3', '', r, '지나온 일');
    const ol = mk('ol', 'rp-log', r), list = L.ev.concat(L.land ? [{ k: 'land', t: L.land[2], x: L.land[0], z: L.land[1] }] : []).sort((a, b) => a.t - b.t);
    let n = 0;
    for (const e of list) {
      if (!EV[e.k]) continue;
      const v = EV[e.k](e, e.k === 'kill' ? ++n : 0), li = mk('li', 'lg-' + e.k, ol), b = mk('button', '', li);
      b.type = 'button'; mk('time', '', b, mmss(e.t)); const s = mk('span', '', b); mk('b', '', s, v[0]);
      mk('small', '', s, [v[1], e.x !== undefined ? where(e.x, e.z) : ''].filter(Boolean).join(' · '));
      b.addEventListener('click', () => map.seek(e.t));
    }
    if (!list.length) mk('li', 'none', ol, '적어 둔 일이 없습니다.');
  }
  /* 체력이 오르내린 길: 가로는 시각, 세로는 체력. 폭풍 속은 빗금, 처치는 번호, 기절과 끝은 X. 색을 보지 않아도 읽힌다 */
  function hpChart(host) {
    const L = G.log, n = L.n, T = L.end ? L.end[2] : G.matchT;
    if (n < 3 || !(T > 0)) return;
    const X = (t) => (30 + (t / T) * 300).toFixed(1), Y = (h) => (78 - G.clamp(h, 0, 100) * 0.6).toFixed(1), at = (i) => (T * i) / (n - 1);
    let d = '', st = '', a = -1;
    for (let i = 0; i < n; i++) {
      d += (i ? 'L' : 'M') + X(at(i)) + ' ' + Y(L.hp[i]);
      const o = L.cr[i] > 0 && Math.hypot(L.x[i] - L.cx[i], L.z[i] - L.cz[i]) > L.cr[i];
      if (o && a < 0) a = i;
      if (a >= 0 && (!o || i === n - 1)) { st += '<rect x="' + X(at(a)) + '" y="18" width="' + Math.max(2, X(at(i)) - X(at(a))).toFixed(1) + '" height="60" fill="url(#hpst)"/>'; a = -1; }
    }
    let k = 0, last = -99, up = 0, mk2 = '';
    for (const e of L.ev) {
      const x = +X(e.t);
      if (e.k === 'kill') { k++; up = x - last < 15 ? 1 - up : 0; last = x; mk2 += '<path d="M' + x + ' 18V78" class="hc-k"/><circle cx="' + x + '" cy="' + (up ? 24 : 9) + '" r="7"/><text x="' + x + '" y="' + (up ? 27.2 : 12.2) + '" class="hc-n">' + k + '</text>'; }
      else if (e.k === 'down' || e.k === 'dead') mk2 += '<path d="M' + (x - 4) + ' 74l8 8M' + (x + 4) + ' 74l-8 8" class="hc-x"/>';
    }
    const f = mk('figure', 'hpc', host);
    mk('h3', '', f, '체력이 오르내린 길');
    const b = mk('div', '', f);
    b.innerHTML = '<svg viewBox="0 0 340 98" role="img" aria-label="시각마다의 체력. 처치 ' + k + '번"><defs><pattern id="hpst" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#14222b" stroke-width="1" opacity=".5"/></pattern></defs>' +
      '<path d="M30 18H330M30 48H330" class="hc-g"/><path d="M30 78H330" class="hc-b"/>' + st + '<path d="' + d + 'V78H30Z" class="hc-f"/><path d="' + d + '" class="hc-l"/>' + mk2 +
      '<text x="25" y="21" class="hc-a">100</text><text x="25" y="51" class="hc-a">50</text><text x="25" y="81" class="hc-a">0</text><text x="30" y="94">0:00</text><text x="330" y="94" class="hc-a">' + mmss(T) + '</text></svg>';
    mk('p', 'fine', f, '번호는 처치' + (st ? ', 빗금은 폭풍 속' : '') + (R0() ? ', X는 쓰러진 때' : '') + '입니다.');
  }
  const R0 = () => G.log.ev.some((e) => e.k === 'down' || e.k === 'dead');
  function paneFight(p, R) {
    const L = G.log, l = mk('div', 'rp-l', p), r = mk('div', 'rp-r', p);
    mk('h3', '', l, '총마다 준 피해'); G.gunTable(l, L.guns());
    if (!R.win) {                                             // 누구에게, 무엇으로, 어디서
      mk('h3', '', l, '마지막 순간');
      const c = mk('div', 'rp-foe', l), K = L.last;
      if (K && !K.storm) {
        const b = mk('div', '', c); b.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2.5 4h15L10 17.500z" class="lg-foe"/></svg>'; mk('strong', '', b, K.name);
        const dx = K.x - L.end[0], dz = K.z - L.end[1];
        mk('p', '', c, [K.how, K.dist ? dirOf(dx, dz) + '쪽 ' + K.dist + ' m' : '', ZN[K.zone] ? ZN[K.zone] + ' 명중' : ''].filter(Boolean).join(' · '));
        mk('p', 'fine', c, (K.dist ? '이 상대에게 ' : '') + '받은 피해 ' + num(L.foes[K.name] || K.dmg) + (K.left > 0 ? ' · 상대에게 남아 있던 체력 ' + K.left : ''));
      } else mk('p', '', c, (R.by || '재 폭풍') + (R.how && (R.by || '').indexOf(R.how) < 0 ? ' · ' + R.how : ''));
      const ol = mk('ol', 'rp-hits', l);
      for (const h of L.recap || []) { const li = mk('li', '', ol); mk('time', '', li, h.t >= L.end[2] - 0.05 ? '끝' : '-' + (L.end[2] - h.t).toFixed(1) + '초'); mk('span', '', li, h.name + (h.how ? ' · ' + h.how : '') + (ZN[h.zone] ? ' · ' + ZN[h.zone] : '')); mk('b', '', li, '-' + Math.max(1, Math.round(h.dmg))); mk('small', '', li, '체력 ' + Math.round(h.hp)); }
    }
    const f = mk('div', 'bodies', r); mk('h3', '', r); r.firstChild.before(r.lastChild); r.firstChild.textContent = '맞힌 곳과 맞은 곳';
    G.bodyFig(f, '내가 맞힌 곳', L.out, L.outD); G.bodyFig(f, '내가 맞은 곳', L.got, L.gotD);
    hpChart(r);
    const D = L.duels(), top = Math.max(1, ...D.map((d) => Math.max(d[1], d[2])));
    if (D.length) {
      mk('h3', '', r, '맞붙은 상대');
      const t = mk('table', 'duels', r), hr = mk('tr', '', mk('thead', '', t)), tb = mk('tbody', '', t);
      mk('caption', 'sr', t, '상대마다 주고받은 피해'); ['준 피해', '상대', '받은 피해'].forEach((s) => { mk('th', '', hr, s).scope = 'col'; });
      for (const d of D.slice(0, 8)) {
        const tr = mk('tr', d[3] < 0 ? 'lost' : d[3] ? 'won' : '', tb), bar = (v) => { const c = mk('td', '', tr), i = mk('i', '', c); mk('u', '', i).style.width = (v / top) * 100 + '%'; mk('b', '', c, v ? num(v) : '–'); };
        bar(d[1]); const th = mk('th', '', tr); th.scope = 'row'; mk('span', '', th, d[0]); if (d[3]) mk('small', '', th, d[3] > 0 ? '처치' : '나를 처치'); bar(d[2]);
      }
      if (D.length > 8) mk('p', 'fine', r, '이 밖에 ' + (D.length - 8) + '명');
    }
  }
  const ST = (m) => (m.alive ? (m.down ? ['down', '기절'] : ['up', '생존']) : ['out', '쓰러짐']);
  function paneTeam(p) {
    const T = G.log.team(), t = mk('table', 'team', p), hr = mk('tr', '', mk('thead', '', t)), tb = mk('tbody', '', t), top = Math.max(1, ...T.map((m) => m.dealt || 0));
    const H = honors(T), cs = mk('div', 'tm-cards'); p.insertBefore(cs, t);
    T.forEach((m, i) => { const c = mk('div', m.me ? 'me' : '', cs), s0 = ST(m); mk('small', '', c, m.name + (m.me && m.name !== '나' ? ' (나)' : '') + ' · ' + s0[1]); mk('b', '', c, H[i][0]); mk('span', '', c, H[i][1]); });
    mk('caption', 'sr', t, '우리 분대의 기록');
    ['이름', '상태', '처치', '준 피해', '기절시킴', '일으킴', '버틴 시간'].forEach((s) => { mk('th', '', hr, s).scope = 'col'; });
    const v = (n) => (n === null || n === undefined ? '–' : num(n));
    for (const m of T) {
      const tr = mk('tr', m.me ? 'me' : '', tb), a = mk('th', '', tr), s = ST(m), b = mk('td', 'st-' + s[0], tr), d = document.createElement('td');
      a.scope = 'row'; mk('span', '', a, m.name); if (m.name !== '나' && (m.me || m.bot)) mk('small', '', a, m.me ? '나' : '봇');
      b.innerHTML = { up: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6.5" class="lg-mate"/></svg>', down: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.4 2h5.200v5.400H18v5.200h-5.400V18H7.400v-5.400H2V7.400h5.400z" class="lg-down"/></svg>', out: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" fill="none" stroke="#14222b" stroke-width="3" stroke-linecap="round"/></svg>' }[s[0]]; mk('span', '', b, s[1]);
      mk('td', '', tr, v(m.kills)); tr.appendChild(d); d.className = 'gbar';
      if (m.dealt === null) d.textContent = '–'; else { const i = mk('i', '', d); mk('u', '', i).style.width = (m.dealt / top) * 100 + '%'; mk('b', '', d, num(m.dealt)); }
      mk('td', '', tr, v(m.knocks)); mk('td', '', tr, v(m.revives)); mk('td', '', tr, m.t !== null ? mmss(m.t) : !m.alive ? '–' : G.result && G.result.pending ? '버티는 중' : '끝까지');
    }
    mk('p', 'fine', p, '다른 사람과 봇에게서 알 수 없는 값은 줄표(–)로 적습니다.');
    const E = G.log.ev.filter((e) => /^(kill|mkill|mdead|mback|down|up|dead|back|crate)$/.test(e.k)).sort((a, b) => a.t - b.t);
    mk('h3', '', p, '분대가 지나온 일');
    if (!E.length) { mk('p', 'none', p, '아직 적어 둔 일이 없습니다.'); return; }
    const ol = mk('ol', 'tm-log', p);
    let n = 0;
    for (const e of E) {
      const v = EV[e.k](e, e.k === 'kill' ? ++n : 0), li = mk('li', 'tl-' + (/kill/.test(e.k) ? 'win' : /dead|down/.test(e.k) ? 'bad' : 'etc'), ol);
      mk('time', '', li, mmss(e.t)); const s = mk('span', '', li); mk('b', '', s, v[0]); mk('small', '', s, [v[1], e.x !== undefined ? where(e.x, e.z) : ''].filter(Boolean).join(' · '));
    }
  }
  function paneAll(p, R) {
    const L = G.log, P = G.player, grid = mk('div', 'rp-grid', p);
    const grp = (t, rows) => { const s = mk('section', '', grid); mk('h3', '', s, t); const dl = mk('dl', '', s); for (const r of rows) { const d = mk('div', '', dl); mk('dt', '', d, r[0]); mk('dd', '', d, r[1]); } };
    grp('싸움', [['처치', R.kills + '명'], ['머리로 처치', (P.headKills || 0) + '명'], ['가장 먼 처치', P.longKill ? P.longKill + ' m' : '–'], ['명중률', R.shots ? R.acc + '%' : '–'], ['쏜 탄', num(R.shots || 0)], ['준 피해', num(R.dealt)], ['부순 방탄구', L.broke + '개']].concat(R.sq ? [['기절시킴', R.knocks + '명'], ['일으켜 세움', R.revives + '번']] : []));
    grp('버티기', [['버틴 시간', mmss(R.time)], ['받은 피해', num(L.taken)], ['회복한 체력', num(L.healed)], ['구급상자', L.used[0] + '개'], ['붕대', L.used[1] + '개'], ['회복 물약', L.used[2] + '개'], ['폭풍 속', Math.round(L.storm) + '초']]);
    grp('섬', [['걸은 거리', km(L.mv[0])], ['차로 간 거리', km(L.mv[2])], ['난 거리', km(L.mv[1])], ['짚고 넘은 담', L.vaults + '번'], ['연 보급 상자', L.crates + '개'], ['내린 곳', L.land ? where(L.land[0], L.land[1]) : '–'], ['날씨', L.wx || (G.SKIES && G.SKIES[L.sky] ? G.SKIES[L.sky].name : '–')]]);
    if (L.places.length) mk('p', 'rp-new', p, '처음 가 본 곳 · ' + L.places.join(', '));
  }
  const PANE = { map: paneMap, fight: paneFight, team: paneTeam, all: paneAll };
  function more(R) {
    const m = $('rpMore'), bar = mk('div', 'rp-tabs'), p = mk('div', 'rp-pane');
    m.textContent = ''; m.appendChild(bar); m.appendChild(p); map = null;
    bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', '자세한 기록'); p.setAttribute('role', 'tabpanel'); p.id = 'rpPane';
    if (tab === 'team' && !R.sq) tab = 'map';
    for (const t of TABS) {
      if (t[0] === 'team' && !R.sq) continue;
      const b = mk('button', '', bar, t[1]);
      b.type = 'button'; b.id = 'rpt-' + t[0]; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'rpPane'); b.setAttribute('aria-selected', String(t[0] === tab)); b.tabIndex = t[0] === tab ? 0 : -1;
      b.addEventListener('click', () => { if (tab === t[0]) return; tab = t[0]; more(R); $('rpt-' + tab).focus({ preventScroll: true }); });
    }
    p.setAttribute('aria-labelledby', 'rpt-' + tab); p.className = 'rp-pane rp-' + tab;
    PANE[tab](p, R);
  }
  /* 순위 고리: 제친 상대의 몫만큼 고리가 채워지고, 숫자는 전체 수에서 내 순위까지 내려온다 */
  const C = 2 * Math.PI * 52;
  function place(R, k) {
    const h = $('rpPlace');
    if (R.pending) {
      const left = G.squadsAlive ? G.squadsAlive() : 0;
      h.innerHTML = '<svg viewBox="0 0 128 128" aria-hidden="true"><circle class="pr-bg" cx="64" cy="64" r="52"/><circle class="pr-wait" cx="64" cy="64" r="52"/></svg><p><b>' + left + '</b><span>' + G.teamWord(R.size) + ' 남음</span></p>'; return;
    }
    const f = R.total > 1 ? (R.total - R.rank) / (R.total - 1) : 1, n = R.win ? 1 : Math.round(G.lerp(R.total, R.rank, k));
    if (!h.querySelector('.pr-arc')) h.innerHTML = '<svg viewBox="0 0 128 128" aria-hidden="true"><circle class="pr-bg" cx="64" cy="64" r="52"/><circle class="pr-arc" cx="64" cy="64" r="52" transform="rotate(-90 64 64)"/><circle class="pr-out" cx="64" cy="64" r="61"/></svg><p><b></b><span></span></p>';
    const arc = h.querySelector('.pr-arc'), out = h.querySelector('.pr-out');
    arc.style.strokeDasharray = C * f * k + ' ' + C; out.style.opacity = R.win ? k : 0; out.style.transform = 'scale(' + (1.35 - 0.35 * k) + ')';
    h.querySelector('b').textContent = n + '위'; h.querySelector('span').textContent = R.total + (R.sq ? (R.size === 2 ? '조' : '분대') : '명') + ' 중';
  }
  /* 내 평소: 같은 방식(혼자·분대)으로 치른 지난 판들의 평균. 세 판은 쌓여야 견준다 */
  function usual(R) {
    const H = G.profile.hist.slice(R.gain ? 1 : 0).filter((h) => !!h.q === !!R.sq && h.s > 0).slice(0, 20), av = (f, L) => { const q = (L || H).map(f).filter((x) => x !== undefined && x !== null && isFinite(x)); return q.length ? q.reduce((a, b) => a + b, 0) / q.length : null; };
    return H.length < 3 ? null : { n: H.length, v: [av((h) => h.k), av((h) => h.d), av((h) => h.a), av((h) => h.s), av((h) => (h.mv ? h.mv[0] + h.mv[1] + h.mv[2] : null))] };
  }
  let U0 = null;
  function big(R, k) {
    const h = $('rpBig'), mv = G.log.mv, way = mv[0] + mv[1] + mv[2], v = [['처치', Math.round(R.kills * k), '명', R.kills, (x) => x.toFixed(1)], ['준 피해', num(R.dealt * k), '', R.dealt, num], ['명중률', R.shots ? Math.round(R.acc * k) : '–', R.shots ? '%' : '', R.shots ? R.acc : null, (x) => Math.round(x) + '%'], ['버틴 시간', mmss(R.time * k), '', R.time, mmss], ['움직인 거리', km(way * k), '', way, km]];
    if (h.children.length !== 5) {
      h.textContent = ''; U0 = usual(R); h.title = U0 ? '작은 글씨는 지난 ' + U0.n + '판의 평균' : '';
      v.forEach((r, i) => { const d = mk('div', '', h), u = U0 && U0.v[i]; mk('dt', '', d, r[0]); mk('dd', '', d); if (u !== null && u !== undefined && u !== false && r[3] !== null) { const s = Math.abs(r[3] - u) < Math.max(0.05, u * 0.05) ? '=' : r[3] > u ? '▲' : '▽'; mk('small', 'rp-av', d, s + ' 평소 ' + r[4](u)); } });
    }
    v.forEach((r, i) => { const s = r[1] + r[2], d = h.children[i].querySelector('dd'); if (d.textContent !== s) d.textContent = s; });
  }
  /* 이 판에서 가장 좋았던 순간 하나: [점수, 제목, 설명, 시각] */
  function best(R) {
    const E = G.log.ev, K = E.filter((e) => e.k === 'kill'), B = [], put = (p, t, s, at) => B.push([p, t, s, at]);
    for (let i = 0; i < K.length; i++) { let n = 1; while (K[i + n] && K[i + n].t - K[i].t < 15) n++; if (n > 1) put(20 + n * 22, Math.max(1, Math.round(K[i + n - 1].t - K[i].t)) + '초 동안 ' + n + '명', K.slice(i, i + n).map((e) => e.n).join(', '), K[i].t); }
    for (const e of K) { if (e.d > 60) put(20 + e.d * 0.32, e.d + ' m 밖에서 한 발', e.n + (e.w ? ' · ' + wname(e.w) : ''), e.t); if (e.zone === 'head') put(34, '머리를 맞힌 한 발', e.n + (e.w ? ' · ' + wname(e.w) : ''), e.t); }
    if (R.win && K.length) { const e = K[K.length - 1]; put(58, '마지막 상대를 넘었다', e.n + (e.w ? ' · ' + wname(e.w) : ''), e.t); }
    E.forEach((e, i) => { if (e.k === 'up') { const d = E.slice(0, i).reverse().find((q) => q.k === 'down'); put(40, '다시 일어섰다', d ? Math.round(e.t - d.t) + '초 만에' : '', e.t); } });
    if (R.revives) put(30 + 12 * R.revives, '동료를 ' + R.revives + '번 일으켰다', '', null); const c = E.find((e) => e.k === 'crate'); if (c) put(26, '보급 상자를 열었다', where(c.x, c.z), c.t); if (K[0]) put(18, '첫 처치', K[0].n, K[0].t);
    const L = G.log.land; put(5, R.time > 420 ? '오래 버텼다' : '섬에 내렸다', R.time > 420 ? mmss(R.time) + ' 동안' : L ? where(L[0], L[1]) : '', R.time > 420 || !L ? null : L[2]); return B.sort((a, b) => b[0] - a[0])[0];
  }
  function bestBox(R) {
    let b = $('rpBest'); if (!b) { b = mk('button', '', null); b.id = 'rpBest'; b.type = 'button'; $('rpBig').after(b); b.addEventListener('click', () => { const t = b.dataset.t; if (t === '' || !G.result) return; const s = $('rp'); if (s.classList.contains('slim')) $('rpOpen').click(); if (tab !== 'map') { tab = 'map'; more(G.result); } if (map) map.seek(+t); }); }
    const q = best(R); b.textContent = ''; b.dataset.t = q[3] === null || q[3] === undefined ? '' : q[3]; b.disabled = b.dataset.t === ''; mk('small', '', b, '이 판의 순간' + (b.dataset.t ? ' · ' + mmss(q[3]) : '')); mk('b', '', b, q[1]); if (q[2]) mk('span', '', b, q[2]); b.hidden = !!R.pending;
  }
  /* 분대원마다 한 일에 맞는 이름 하나씩(겹치지 않게): 가장 뚜렷한 몫부터 나눈다 */
  function honors(T) {
    const mostK = Math.max(...T.map((m) => m.kills || 0)), mostD = Math.max(...T.map((m) => m.dealt || 0)), got = T.map(() => null), top = (f, min) => { let b = -1, v = min; T.forEach((m, i) => { const x = f(m); if (!got[i] && x !== null && x !== undefined && x >= v && (b < 0 || x > f(T[b]))) { b = i; v = x; } }); return b; };
    const give = (f, min, t, s) => { const i = top(f, min); if (i >= 0) got[i] = [t, s(T[i])]; };
    give((m) => (m.kills === mostK ? m.kills * 1e4 + (m.dealt || 0) : null), 1, '앞장선 사람', (m) => '분대에서 가장 많은 처치 ' + m.kills); give((m) => m.revives, 1, '손 내민 사람', (m) => '동료를 ' + m.revives + '번 일으켰다'); give((m) => (m.dealt === mostD ? m.dealt : null), 60, '화력을 맡은 사람', (m) => '분대에서 가장 많은 피해 ' + num(m.dealt)); give((m) => m.knocks, 1, '발을 묶은 사람', (m) => m.knocks + '명을 기절시켰다');
    give((m) => m.kills, 1, '제 몫을 한 사람', (m) => '처치 ' + m.kills); give((m) => m.dealt, 1, '뒤를 받친 사람', (m) => '준 피해 ' + num(m.dealt)); give((m) => (m.alive ? 1 : 0), 1, '끝까지 선 사람', () => '마지막까지 곁에 있었다'); give((m) => m.t, 1, '길을 연 사람', (m) => mmss(m.t) + ' 동안 함께 싸웠다');
    return got.map((g) => g || ['함께 뛴 사람', '분대의 한 자리를 지켰다']);
  }
  /* 경험치: 판을 시작할 때의 막대에서 지금 막대까지 차오른다. 레벨이 오르면 그 자리에서 받은 보상을 알려 준다 */
  function xpBuild(R) {
    const h = $('rpXp'), gn = R.gain, L = G.log;
    h.textContent = ''; h.hidden = !gn && !R.pending;
    if (!gn) { if (R.pending) mk('p', 'fine', h, '순위와 경험치는 분대의 경기가 끝나면 정해집니다. 관전하며 기다리거나 바로 나가도 됩니다.'); return; }
    const row = mk('div', 'lvrow', h); mk('b', 'lv', row).id = 'rpLv';
    const w = mk('div', 'who', row), s = mk('strong', '', w); s.id = 'rpGain'; mk('u', '', mk('i', 'xp', w)).id = 'rpBar'; mk('small', '', w).id = 'rpNeed';
    const ul = mk('ul', 'rp-parts', h), line = (a, b, c) => { const li = mk('li', c || '', ul); mk('span', '', li, a); mk('b', '', li, '+' + num(b)); };
    for (const p of gn.parts || []) line(p[0], p[1]);
    for (const m of L.done) line('임무 · ' + m[0], m[1], 'ms');
    for (const m of L.medals) { const li = mk('li', 'md', ul); li.innerHTML = G.medalIcon(m); mk('span', '', li, '훈장 · ' + m.name); mk('b', '', li, '+' + m.xp); }
    const a = G.levelOf(L.xp0).lv, got = G.REWARDS.filter((r) => r[0] > a && r[0] <= gn.lv);
    for (const r of got) { const li = mk('li', 'rw', ul); mk('span', '', li, '레벨 ' + r[0] + ' 보상 · ' + G.rewardName(r)); }
  }
  function xpSet(R, k) {
    const gn = R.gain, L = G.log;
    if (!gn || !$('rpLv')) return;
    const x1 = G.profile.st.xp, x = Math.round(G.lerp(Math.min(L.xp0, x1), x1, k)), l = G.levelOf(x);
    $('rpLv').textContent = l.lv; $('rpBar').style.width = (l.into / l.need) * 100 + '%'; $('rpGain').textContent = '경험치 +' + num(x - Math.min(L.xp0, x1)); $('rpNeed').textContent = '레벨 ' + (l.lv + 1) + '까지 ' + num(l.need - l.into);
  }
  /* 한 프레임에 모두 그리면 쓰러지는 순간 화면이 멎는다: 앞 판의 글은 바로 지우고, 요약과 자세한 기록(지도)은 프레임을 나눠 만든다 */
  function blank() { for (const k of ['rpPlace', 'rpBig', 'rpXp', 'rpMore']) $(k).textContent = ''; map = null; dirty = 2; }
  function render(R) {
    const o = $('over');
    o.classList.toggle('pending', !!R.pending);
    $('rpPlace').textContent = ''; $('rpBig').textContent = ''; bestBox(R); xpBuild(R);
    const slim = !!R.win; $('rp').classList.toggle('slim', slim); bigBtn(slim);
    if (calm()) { frame(R, 1); played = true; } else { frame(R, 0); played = false; }
  }
  function frame(R, k) { place(R, k); big(R, k); xpSet(R, k); }
  function bigBtn(slim) {                                     // 이긴 판은 환호하는 장면이 보이게 요약만 펴고, 자세한 기록은 눌러서 연다
    let b = $('rpOpen');
    if (!b) { b = mk('button', 'btn', null, ''); b.id = 'rpOpen'; b.type = 'button'; $('rp').querySelector('.rp-go').appendChild(b); b.addEventListener('click', () => { const s = $('rp').classList.toggle('slim'); b.textContent = s ? '자세한 기록' : '기록 접기'; b.setAttribute('aria-expanded', String(!s)); }); }
    b.hidden = !(G.result && G.result.win); b.textContent = slim ? '자세한 기록' : '기록 접기'; b.setAttribute('aria-expanded', String(!slim));
  }
  function play(R) {
    const t0 = performance.now();
    cancelAnimationFrame(raf);
    const f = () => { const q = Math.min(1, (performance.now() - t0) / 1500), k = 1 - Math.pow(1 - q, 3); frame(R, k); if (q < 1 && G.result === R && G.state === 'over') raf = requestAnimationFrame(f); };
    f();
  }
  G.on('init', () => { const s = mk('style'); s.textContent = '@media (min-height:521px){#overTitle{font-size:1.75rem}}@media (min-width:901px){.rp-rail{overflow-x:hidden}}@media (max-width:700px){.rp-rail>.nmbar{display:none}}body:has(#over.win .rp:not(.slim)) .nmwin{visibility:hidden}.rp-big{grid-template-columns:repeat(3,auto);gap:8px 14px}.rp-big dd{font-size:1.3rem;white-space:nowrap}.rp-av{display:block;font-size:.72rem;font-weight:700;color:var(--ink-soft);white-space:nowrap}#rpBest{display:grid;grid-template-columns:minmax(0,1fr);gap:1px;text-align:left;border:0;border-left:5px solid var(--ember);background:var(--tint);padding:8px 12px;cursor:pointer;color:var(--ink);font:inherit}#rpBest[hidden]{display:none}#rpBest:disabled{cursor:default}#rpBest:not(:disabled):hover{background:rgba(20,34,43,.14)}#rpBest small{font-size:.74rem;font-weight:700;color:var(--ink-soft)}#rpBest b{font-size:1.02rem;font-weight:800}#rpBest span{font-size:.8rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.tm-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(9.5rem,1fr));gap:10px;margin-bottom:14px}.tm-cards>div{display:grid;gap:3px;align-content:start;border:2px solid var(--ink);padding:10px 12px;background:var(--chart-hi)}.tm-cards>.me{background:var(--ink);color:#fff}.tm-cards small{font-size:.78rem;font-weight:700;opacity:.85}.tm-cards b{font-size:1.08rem;font-weight:800;line-height:1.25}.tm-cards span{font-size:.8rem;line-height:1.4}'; document.head.appendChild(s); });
  G.on('match', () => { tab = 'map'; dirty = 0; live = false; U0 = null; const b = $('rpBest'); if (b) b.textContent = ''; });
  G.on('over', blank); G.on('recorded', () => { dirty = 2; });
  G.on('tick', (dt, now, s) => {
    const R = G.result, o = $('over');
    if (s !== 'over' || !R || G.inVR) { if (map) { map = null; $('rpMore').textContent = ''; } return; }
    if (dirty) { if (--dirty) render(R); else more(R); }
    if (o.hidden) { live = false; return; }
    if (!live) { live = true; lock = performance.now(); o.classList.add('hold'); }      // 막 떴을 때 0.7초는 누르지 못하게 한다(쏘던 손가락이 단추를 누르지 않게)
    else if (lock && performance.now() - lock > 700) { lock = 0; o.classList.remove('hold'); }
    if (!played && !dirty) { played = true; if (map) map.set(model(R)); play(R); }
    if (R.pending && now - liveT > 1) { liveT = now; place(R, 1); if (tab === 'team') { const p = $('rpPane'); p.textContent = ''; paneTeam(p); } }
  });
})();
