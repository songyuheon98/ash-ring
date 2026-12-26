/* 잿빛 고리 · mapbig — 미니맵(확대 단계, 보는 쪽 위)과 화면 가득한 큰 지도.
   큰 지도: 휠로 커서 자리를 확대, 끌어 옮기기, 두 번 눌러 내 자리로, 눌러 핀, 오른쪽 클릭 위험 표시. 터치는 두 손가락으로 확대한다.
   마우스가 잠긴 채로 열린다(잠금을 풀면 멈춤 메뉴가 뜬다): 움직인 만큼 지도 위의 십자 커서를 옮긴다. 걷기와 달리기는 지도를 연 채로도 된다 */
(function () {
  'use strict';
  const G = window.G, SIZE = G.cfg.SIZE, STORE = 'ash-ring-map';
  G.bigMap = false;
  const $ = (id) => document.getElementById(id);
  let mini, mctx, big, bctx, titleC, root, lastT = 0, titleVer = -1, P, Q;      // Q 지도의 임자(관전할 때는 따라다니는 사람)

  /* ── 고른 것 ── mini 미니맵 확대 단계, head 보는 쪽이 위, legend 표식 설명 펴기. 설정 화면에 같은 이름(mapStep·mapHead)이 있으면 그쪽을 따른다 */
  const SPAN = [[110, '가까이'], [185, '보통'], [320, '넓게'], [600, '아주 넓게']], set = { step: 1, head: false, legend: window.innerWidth > 900 };
  try { const s = JSON.parse(window.localStorage.getItem(STORE) || '{}'); if (SPAN[s.step]) set.step = s.step; if (typeof s.head === 'boolean') set.head = s.head; if (typeof s.legend === 'boolean') set.legend = s.legend; } catch (e) { /* 저장소를 못 쓰면 기본값으로 */ }
  const keep = () => { try { if (!G.mute) window.localStorage.setItem(STORE, JSON.stringify(set)); } catch (e) { /* 이번에만 적용된다 */ } };
  const opt = (k, own) => (G.opt[k] === undefined ? own : G.opt[k]);
  const step = () => G.clamp(opt('mapStep', set.step) | 0, 0, 3), head = () => !!opt('mapHead', set.head);
  let say = '', sayT = -9;
  G.miniZoom = function (d) {                                  // 미니맵을 한 단계 넓게(+)·가까이(-). 0이면 차례로 돈다
    const n = d ? G.clamp(step() + d, 0, 3) : (step() + 1) % 4;
    if (G.opt.mapStep !== undefined) G.setOpt('mapStep', n); else { set.step = n; keep(); }
    say = SPAN[n][1] + ' · 폭 ' + SPAN[n][0] + ' m'; sayT = G.now; lastT = 0; panelT = 0;
  };
  G.miniHead = function (on) {
    const v = on === undefined ? !head() : !!on;
    if (G.opt.mapHead !== undefined) G.setOpt('mapHead', v); else { set.head = v; keep(); }
    say = v ? '보는 쪽이 위' : '북쪽이 위'; sayT = G.now; lastT = 0; panelT = 0;
  };

  /* ── 미니맵 ── 움직이거나 돌았을 때만, 많아야 1초에 30번 그린다 */
  const m = { w: 0, u: 10, span: 185, x: 1e9, z: 0, a: 0, ver: -1, t: 0, sizeT: -9 };
  function miniSize(now) {
    m.sizeT = now;
    const c = mini.clientWidth || 176, r = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), w = Math.round(c * r);
    if (w !== mini.width) { mini.width = mini.height = w; m.t = 0; }
    m.w = w; m.u = Math.max(8, w / 25);
  }
  function drawMini(now) {
    if (now - m.sizeT > 1 || now < m.sizeT) miniSize(now);
    const s = step(), want = SPAN[s][0] * (P.vehicle ? (s < 2 ? 1.75 : 1.25) : P.glide || P.deploy || P.ride || P.fall ? (s < 2 ? 2.35 : 1.5) : 1);      // 차를 몰거나 하늘에서는 넓게
    if (Math.abs(want - m.span) > 0.5) { m.span += (want - m.span) * 0.16; m.x = 1e9; }
    const a = Math.atan2(Q.fx, Q.fz), px = (Math.abs(Q.hx - m.x) + Math.abs(Q.hz - m.z)) * (m.w / m.span), dt = now - m.t;
    if (dt >= 0 && dt < 0.032) return;
    if (dt >= 0 && dt < 0.12 && px < 0.5 && Math.abs(a - m.a) < 0.012 && m.ver === G.mapVer) return;
    m.x = Q.hx; m.z = Q.hz; m.a = a; m.ver = G.mapVer; m.t = now;
    G.mapMini(mctx, m.w, m.w, m.span, head(), m.u, now - sayT < 1.6 && now >= sayT ? say : '');
  }

  /* ── 큰 지도 ── v는 지금 보이는 자리, to는 가려는 자리(부드럽게 따라간다) */
  const v = { W: 0, H: 0, ox: 0, oy: 0, cx: 0, cz: 0, k: 0, U: 12, edges: true }, to = { cx: 0, cz: 0, k: 0 }, an = { on: false, x: 0, y: 0, wx: 0, wz: 0 };
  let dpr = 1, kFit = 1, follow = true, dirty = true, drawT = 0, prev = 0, ver = -1, ui = {}, panelT = 0, vx0 = 0, vz0 = 0;
  const cur = { x: 0, y: 0, on: false, locked: false };
  let wasSmall = false, topH = 0;
  function layout() {
    const w = window.innerWidth, h = window.innerHeight, touch = w < 760, small = touch || h < 560;
    if (small !== wasSmall) { wasSmall = small; const s = set.legend; fold(small ? false : s); set.legend = small ? false : s; }      // 작은 화면에서는 표식 설명을 접고 시작한다(고른 것은 저장해 두지 않는다)
    dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1)); if (w * h * dpr * dpr > 6e6) dpr = Math.sqrt(6e6 / (w * h));
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (big.width !== W || big.height !== H) { big.width = W; big.height = H; }
    v.W = W; v.H = H; v.U = 11.5 * dpr * G.clamp(Math.min(w, h) / 860, 0.86, 1.3) * (G.opt.ui || 1); v.F = v.U * (touch ? 1.08 : 1.24);
    const side = touch ? 0 : Math.min(ui.panel ? ui.panel.offsetWidth + 16 : 250, w * 0.3) * dpr;      // 오른쪽 안내판이 가리지 않는 넓이의 가운데에 섬을 둔다
    const room = W - side, leg = !touch && set.legend && ui.leg ? Math.min((ui.leg.offsetWidth + 14) * dpr, Math.max(0, room - H * 0.98)) : 0;
    topH = touch ? ui.panel.offsetHeight : 0;                  // 세로로 긴 화면에서는 안내판이 위쪽 띠가 된다
    const top = topH * dpr;
    v.ox = (leg + room) / 2; v.oy = top + (H - top) / 2;
    kFit = Math.min(room * 0.985, (H - top) * 0.985) / (SIZE * 0.865); dirty = true;
  }
  const kMax = () => 10 * dpr;
  function fence(o, k) {                                       // 섬에서 너무 멀리 벗어나지 않게
    const t = SIZE * 0.43, hx = v.ox / k, hz = v.oy / k, lx = Math.max(0, t - hx) + (k > kFit * 1.03 ? 90 : 0), lz = Math.max(0, t - hz) + (k > kFit * 1.03 ? 90 : 0);
    o.cx = G.clamp(o.cx, -lx, lx); o.cz = G.clamp(o.cz, -lz, lz);
  }
  const wx = (x) => v.cx + (x - v.ox) / v.k, wz = (y) => v.cz + (y - v.oy) / v.k;
  function zoomBy(f, x, y) {                                   // 화면의 (x, y) 아래 땅이 그 자리에 남게
    if (!an.on || Math.abs(an.x - x) + Math.abs(an.y - y) > 2) { an.x = x; an.y = y; an.wx = wx(x); an.wz = wz(y); }
    an.on = true; to.k = G.clamp(to.k * f, kFit, kMax()); vx0 = vz0 = 0;
    const me = Math.hypot(an.wx - Q.hx, an.wz - Q.hz) * v.k < v.U * 2.2;      // 내 화살표 위에서 굴리면 계속 나를 따라간다
    follow = me || to.k <= kFit * 1.02; if (me) an.on = false;
  }
  function centre(f) { follow = true; an.on = false; vx0 = vz0 = 0; if (f || to.k < kFit * 2.4) to.k = Math.max(to.k, G.clamp((v.H / 520), kFit, kMax())); }
  function goto(x, z) { to.cx = x; to.cz = z; to.k = Math.max(to.k, G.clamp(kFit * 2.6, kFit, kMax())); follow = an.on = false; vx0 = vz0 = 0; }      // 그 자리로 미끄러져 간다
  function pan(dx, dy) { v.cx -= dx / v.k; v.cz -= dy / v.k; fence(v, v.k); to.cx = v.cx; to.cz = v.cz; to.k = v.k; follow = an.on = false; dirty = true; }
  function move(dt) {
    let on = false;
    if (follow) { to.cx = Q.hx; to.cz = Q.hz; if (to.k <= kFit * 1.02) to.cx = to.cz = 0; }
    if (Math.abs(to.k / v.k - 1) > 0.002) { v.k *= Math.pow(to.k / v.k, 1 - Math.exp(-15 * dt)); on = true; if (an.on) { v.cx = an.wx - (an.x - v.ox) / v.k; v.cz = an.wz - (an.y - v.oy) / v.k; fence(v, v.k); to.cx = v.cx; to.cz = v.cz; } } else { v.k = to.k; an.on = false; }
    if (!an.on) {
      if (!drag.on && (Math.abs(vx0) > 8 || Math.abs(vz0) > 8)) { to.cx = v.cx -= (vx0 * dt) / v.k; to.cz = v.cz -= (vz0 * dt) / v.k; const f = Math.exp(-5 * dt); vx0 *= f; vz0 *= f; fence(v, v.k); to.cx = v.cx; to.cz = v.cz; on = true; }      // 놓은 뒤 조금 미끄러진다
      fence(to, v.k);
      const e = 1 - Math.exp(-13 * dt), ax = to.cx - v.cx, az = to.cz - v.cz;
      if (Math.abs(ax) + Math.abs(az) > 0.3 / v.k) { v.cx += ax * e; v.cz += az * e; on = true; }
    }
    return on;
  }
  function drawBig(now) {
    const dt = G.clamp(now - prev, 0, 0.1);
    prev = now;
    if (now - panelT > 0.2 || now < panelT) { if (Math.abs(big.width - window.innerWidth * dpr) > 1 || Math.abs(big.height - window.innerHeight * dpr) > 1 || (topH && Math.abs(ui.panel.offsetHeight - topH) > 6)) { layout(); to.k = Math.max(to.k, kFit); } panel(now); }
    if (cur.locked !== !!document.pointerLockElement) cursor();
    if (move(dt)) { dirty = true; hover(); }
    if (!dirty && ver === G.mapVer && now - drawT < 0.1 && now >= drawT) return;
    dirty = false; ver = G.mapVer; drawT = now;
    G.mapScene(bctx, v);
  }

  /* ── 화면 틀 ── */
  const CSS = `
#bigmap.bm{display:block;padding:0;pointer-events:auto;background:#96b8ca;color:var(--hud);touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
#bigmap.bm[hidden]{display:none}
#bigmap.bm .bigbox{display:contents}#bigmap.bm .bigbox>.maplegend{display:none}
#bigmap.bm canvas#big{position:absolute;inset:0;width:100%;height:100%;aspect-ratio:auto;border:0;box-shadow:none;cursor:crosshair}
.bm-card{position:absolute;background:rgba(12,20,26,.87);border:1px solid rgba(238,243,241,.2);font-size:.8rem;line-height:1.45;font-variant-numeric:tabular-nums}
.bm-side{right:max(12px,env(safe-area-inset-right,0px));top:max(12px,env(safe-area-inset-top,0px));width:15.5rem;box-sizing:border-box;padding:.7rem .85rem .75rem;display:flex;flex-direction:column;gap:.62rem}
.bm-side section{display:flex;flex-direction:column;gap:.1rem;border-top:1px solid rgba(238,243,241,.16);padding-top:.55rem}
.bm-side h2{margin:0;font-size:1.02rem;font-weight:800;display:flex;justify-content:space-between;align-items:center}
.bm-side h3{margin:0;font-size:.7rem;font-weight:700;color:rgba(238,243,241,.72);display:flex;justify-content:space-between;align-items:center;gap:.4rem}
.bm-side b{font-weight:800;font-size:.95rem}.bm-side b i{font-style:normal;font-family:var(--data);font-size:1.08rem}
.bm-side small{font-size:.76rem;color:rgba(238,243,241,.86)}.bm-side .late{color:#ffd65c;font-weight:800}
.bm-bar{height:4px;background:rgba(238,243,241,.22);margin:.25rem 0}.bm-bar u{display:block;height:100%;width:0;background:#eef3f1}
.bm-btn{background:rgba(238,243,241,.1);color:inherit;border:1px solid rgba(238,243,241,.42);padding:.24rem .55rem;font:700 .74rem/1.3 inherit;font-family:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:.35rem;justify-content:center}
.bm-btn:hover,.bm-btn.hov{background:#eef3f1;color:#14222b}.bm-btn:focus-visible{outline:2px solid #ffd65c;outline-offset:2px}
.bm-btn[aria-pressed="true"]{background:#eef3f1;color:#14222b}
.bm-row{display:flex;gap:.35rem;flex-wrap:wrap}.bm-row .bm-btn{flex:1 1 auto;min-height:1.9rem}
.bm-leg{left:max(12px,env(safe-area-inset-left,0px));top:max(12px,env(safe-area-inset-top,0px));padding:.5rem .7rem .55rem;max-width:12.4rem}
.bm-leg ul{list-style:none;margin:.45rem 0 0;padding:0;display:grid;gap:.24rem}.bm-leg.shut ul{display:none}
.bm-leg li{display:flex;align-items:center;gap:.5rem;font-size:.76rem;font-weight:600;white-space:nowrap}
.bm-leg svg{flex:none;width:1.45rem;height:1.45rem}
.bm-keys{left:50%;bottom:max(10px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);padding:.3rem .8rem;font-size:.74rem;white-space:nowrap}
.bm-keys[hidden]{display:none}.bm-keys b{font-weight:800;color:#ffd65c}
.bm-mate.bm-btn{display:grid;grid-template-columns:4.1rem 1fr auto;gap:.45rem;align-items:center;padding:.16rem .4rem;font-size:.74rem;text-align:left;border-color:rgba(238,243,241,.2)}.bm-mate.bm-btn[hidden]{display:none}
.bm-mate .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:800}.bm-mate .ds{font-weight:600;font-variant-numeric:tabular-nums}.bm-mate .hp{height:5px;background:rgba(238,243,241,.24)}.bm-mate .hp u{display:block;height:100%;background:#5fb2ff}
.bm-mate.down .hp{background:repeating-linear-gradient(135deg,var(--bad,#ff9a26) 0 4px,transparent 4px 8px)}.bm-btn:hover .hp,.bm-btn.hov .hp{background:rgba(20,34,43,.25)}.bm-btn:hover .hp u,.bm-btn.hov .hp u{background:#1f5f9c}
.bm-side section[hidden]{display:none}.bm-side .cursec{min-height:4.9rem}
.bm-scale{display:flex;align-items:flex-end;gap:.5rem;margin-top:.5rem;font-size:.74rem;font-weight:700;line-height:1}.bm-scale svg{width:1.3rem;height:1.3rem}.bm-scale i{display:block;height:6px;border:2px solid #eef3f1;border-top:0;box-sizing:border-box}
.bm-tip{position:absolute;left:0;top:0;pointer-events:none;background:#eef3f1;color:#14222b;border:2px solid #14222b;padding:.28rem .55rem;font-size:.8rem;line-height:1.4;white-space:nowrap;display:flex;flex-direction:column;font-variant-numeric:tabular-nums;z-index:2}.bm-tip[hidden]{display:none}.bm-tip b{font-weight:800}
.bm-cur{position:absolute;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;pointer-events:none;will-change:transform}
#hud.mapfull>*:not(.h-bottom){visibility:hidden}#hud.mapfull>*:not(.h-bottom) *{visibility:hidden}#hud.mapfull .h-bottom .ustack,#hud.mapfull #zoneBox{visibility:hidden}
@media (max-height:840px){.bm-side .opt2{display:none}}
@media (max-width:759px){.bm-side{left:0;right:0;top:0;width:auto;flex-flow:row wrap;gap:.4rem .9rem;padding:max(.5rem,env(safe-area-inset-top,0px)) .7rem .6rem;border-width:0 0 1px}.bm-side h2{flex:1 0 100%}.bm-side section{flex:1 1 9rem;min-width:0;padding-top:.35rem}.bm-side .opt2,.bm-side .cursec,.bm-scale,.bm-mate.bm-btn,.bm-side section:has(.bm-mate),.bm-keys{display:none}.bm-side section:last-of-type,.bm-side section:nth-last-of-type(2){flex-basis:100%}.bm-side .bm-row{flex-wrap:nowrap}.bm-side .bm-row+.bm-row{margin-top:.3rem}.bm-leg{top:auto;bottom:max(12px,env(safe-area-inset-bottom,0px))}#hud.mapfull .h-bottom,#hud.mapfull .h-bottom *{visibility:hidden}}
@media (pointer:coarse){.bm-keys{display:none}}
@media (max-height:560px){.bm-keys{display:none}.bm-side{padding:.45rem .6rem;gap:.32rem;max-height:calc(100vh - 20px);overflow:auto}.bm-side section{padding-top:.3rem}.bm-side h2{font-size:.9rem}.bm-side section[hidden]{display:none}.bm-mate.bm-btn{padding:.05rem .35rem}.bm-row{gap:.25rem}.bm-row .bm-btn{min-height:1.7rem}.bm-side .cursec,.bm-side .opt2,.bm-scale{display:none}.bm-leg ul{max-height:calc(100vh - 5.6rem);overflow:auto}#hud.mapfull .h-bottom,#hud.mapfull .h-bottom *{visibility:hidden}}`;
  const el = (tag, cls, host, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; if (host) host.appendChild(e); return e; };
  const put = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  const K = 'fill="#fff" stroke="#14222b" stroke-width="2" stroke-linejoin="round"', LEG = [
    ['<path d="M12 3l6 16-6-3.6L6 19z" fill="#14222b" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>', '나'],
    ['<circle cx="12" cy="12" r="6.5" fill="#3d8fe0" stroke="#fff" stroke-width="2.4"/>', '분대원 · 세모는 나보다 위·아래'],
    ['<path d="M9.4 4h5.2v5.4H20v5.2h-5.4V20H9.4v-5.4H4V9.4h5.4z" fill="var(--bad,#ff9a26)" stroke="#14222b" stroke-width="1.6"/>', '기절한 분대원'],
    ['<path d="M12 22L7.6 13h8.8z" fill="#ffd65c" stroke="#14222b" stroke-width="1.6"/><circle cx="12" cy="8.6" r="6.4" fill="#ffd65c" stroke="#14222b" stroke-width="2"/><path d="M11 6l1.6-.9V12" fill="none" stroke="#14222b" stroke-width="1.8"/>', '핀 · 숫자와 모양은 사람마다'],
    ['<path d="M8.6 3h6.8L21 8.6v6.8L15.4 21H8.6L3 15.4V8.6z" fill="#ffb400" stroke="#14222b" stroke-width="2"/><path d="M8.6 8.6l6.8 6.8M15.4 8.6l-6.8 6.8" stroke="#14222b" stroke-width="2.6" stroke-linecap="round"/>', '위험 표시'],
    ['<path d="M4 5h16l-8 15z" fill="#ffb400" stroke="#14222b" stroke-width="2" stroke-linejoin="round"/>', '분대원이 본 적'],
    ['<circle cx="12" cy="12" r="8" fill="none" stroke="#14222b" stroke-width="4.4"/><circle cx="12" cy="12" r="8" fill="none" stroke="#ffb400" stroke-width="2.2"/><circle cx="12" cy="12" r="2.4" fill="#eef3f1"/>', '가까운 총성'],
    ['<rect x="5" y="5" width="14" height="14" fill="#e2b53c" stroke="#14222b" stroke-width="2"/><path d="M5 12h14M12 5v14" stroke="#14222b" stroke-width="2.4"/>', '보급 상자'],
    ['<rect x="7.4" y="3" width="9.2" height="18" ' + K + '/><rect x="9.2" y="8" width="5.6" height="3.4" fill="#14222b"/>', '내가 본 차'],
    ['<rect x="7.6" y="4" width="8.8" height="16" fill="none" stroke="#fff" stroke-width="1.8"/>', '차가 설 만한 자리'],
    ['<path d="M3 21L21 3M3 13L13 3M11 21L21 11" stroke="#fff" stroke-width="2"/><rect x="3" y="3" width="18" height="18" fill="rgba(206,72,40,.5)" stroke="#ff7a4a" stroke-width="2"/>', '재 폭풍'],
    ['<circle cx="12" cy="12" r="8.4" fill="none" stroke="#fff" stroke-width="2.6" stroke-dasharray="4 2.8"/>', '다음 안전 구역'],
    ['<path d="M3 20C8 18 7 9 13 9s4-4 8-5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-dasharray=".1 4.6"/>', '내가 지나온 길'],
    ['<path d="M3 19l6-8 6 3 6-9" fill="none" stroke="#ffd65c" stroke-width="3" stroke-dasharray="4.6 2.2"/>', '내 핀까지 가는 길'],
    ['<path d="M5 8l3.4 4L5 16l-3.4-4zM12 8l3.4 4L12 16l-3.4-4z" fill="#fff"/><path d="M19 8l3.4 4L19 16l-3.4-4z" fill="none" stroke="#fff" stroke-width="1.4"/>', '물자 등급 · 많을수록 좋다'],
    ['<path d="M12 6l6 11H6z" fill="#b08a64" stroke="#fff" stroke-width="1.6"/>', '봉우리와 높이(m)']
  ];
  const FIRE = ['<path d="M12 2c.8 3.4 6.6 6 6.6 11.6A6.6 6.6 0 0 1 12 21a6.4 6.4 0 0 1-6.6-6.4c1.6.4 2.6-.4 2.8-1.6C8.6 9 10.4 6.4 12 2z" fill="#fff" stroke="#14222b" stroke-width="2" stroke-linejoin="round"/>', '봉화대'];
  function build() {
    const st = el('style', '', document.head); st.textContent = CSS;
    root.classList.add('bm');
    $('hud').parentNode.insertBefore(root, $('hud'));           // 체력과 탄약은 지도 위에 그대로 보이게 화면 표시보다 아래에 둔다
    const L = (ui.leg = el('div', 'bm-card bm-leg', root)), lb = (ui.legBtn = el('button', 'bm-btn', L, '표식 설명')), ul = el('ul', '', L);
    lb.type = 'button'; ul.id = 'bmLegend'; lb.setAttribute('aria-controls', 'bmLegend');
    if (G.fireMode) LEG.splice(LEG.length - 2, 0, FIRE);      // 봉화(rally.js)가 있을 때만
    for (const q of LEG) { const li = el('li', '', ul); li.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + q[0] + '</svg>'; el('span', '', li, q[1]); }
    lb.addEventListener('click', () => fold());
    const S = (ui.panel = el('div', 'bm-card bm-side', root)), h = el('h2', '', S, '재오름 섬'), x = el('button', 'bm-btn', h, '닫기'); x.type = 'button'; x.addEventListener('click', () => G.toggleBigMap(false)); ui.close = x;
    const s1 = (ui.st = el('section', '', S)), h1 = el('h3', '', s1, '재 폭풍'); ui.phase = el('span', '', h1); ui.storm = el('b', '', s1); ui.bar = el('u', '', el('div', 'bm-bar', s1)); ui.dist = el('small', '', s1); ui.late = el('small', 'late', s1);
    const s6 = (ui.sq = el('section', '', S)); el('h3', '', s6, '분대'); ui.rows = [];
    for (let i = 0; i < 3; i++) {
      const b = el('button', 'bm-mate bm-btn', s6), r = { b: b, who: null }; b.type = 'button'; b.hidden = true;
      r.n = el('span', 'nm', b); r.hp = el('u', '', el('span', 'hp', b)); r.d = el('span', 'ds', b);
      b.addEventListener('click', () => { if (r.who) goto(r.who.x, r.who.z); });
      ui.rows.push(r);
    }
    const s2 = el('section', '', S), h2 = el('h3', '', s2, '내 핀'); ui.unpin = el('button', 'bm-btn', h2, '빼기'); ui.unpin.type = 'button'; ui.unpin.addEventListener('click', () => { G.clearPin(); dirty = true; panelT = 0; }); ui.pin = el('b', '', s2); ui.way = el('small', '', s2);
    const s3 = el('section', 'cursec', S); ui.curH = el('h3', '', s3, '커서'); ui.at = el('b', '', s3); ui.atd = el('small', '', s3); ui.ats = el('small', '', s3);
    const s4 = el('section', '', S), r = el('div', 'bm-row', s4), btn = (t, fn, host) => { const b = el('button', 'bm-btn', host || r, t); b.type = 'button'; b.addEventListener('click', fn); return b; };
    ui.me = btn('내 자리', () => centre(true)); btn('섬 전체', () => { to.k = kFit; follow = true; an.on = false; });
    const zr = el('div', 'bm-row', s4); btn('＋ 확대', () => zoomBy(1.6, v.ox, v.oy), zr); btn('－ 축소', () => zoomBy(1 / 1.6, v.ox, v.oy), zr);
    const sc = el('div', 'bm-scale', s4); sc.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l5 11-5-2.6L7 13z" fill="#eef3f1"/><path d="M8.6 22v-6.4l6.8 6.4v-6.4" fill="none" stroke="#eef3f1" stroke-width="2"/></svg>'; ui.sbar = el('i', '', sc); ui.stxt = el('span', '', sc);
    const s5 = el('section', 'opt2', S); el('h3', '', s5, '미니맵'); const r2 = el('div', 'bm-row', s5); ui.head = btn('보는 쪽이 위', () => G.miniHead(), r2); ui.step = btn('', () => G.miniZoom(0), r2);
    ui.keys = el('div', 'bm-card bm-keys', root);
    ui.tip = el('div', 'bm-tip', root); ui.tipA = el('b', '', ui.tip); ui.tipB = el('span', '', ui.tip); ui.tip.hidden = true;
    ui.cur = el('div', 'bm-cur', root); ui.cur.innerHTML = '<svg viewBox="0 0 34 34" width="34" height="34" aria-hidden="true"><path d="M17 2v10M17 22v10M2 17h10M22 17h10" stroke="#14222b" stroke-width="5" stroke-linecap="round"/><path d="M17 2v10M17 22v10M2 17h10M22 17h10" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="17" cy="17" r="2" fill="#fff" stroke="#14222b"/></svg>';
    fold(set.legend);
  }
  function fold(on) { set.legend = on === undefined ? !set.legend : on; ui.leg.classList.toggle('shut', !set.legend); ui.legBtn.setAttribute('aria-expanded', set.legend); ui.legBtn.textContent = set.legend ? '표식 설명 접기' : '표식 설명'; if (on === undefined) { keep(); if (G.bigMap) layout(); } }

  const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'], T = G.mapText, dir = (x, z) => DIRS[Math.round(((Math.atan2(x - Q.hx, -(z - Q.hz)) * 4) / Math.PI + 8)) % 8] + '쪽';
  const team = [];
  function squad() {                                           // 살아 있는 분대원(나와 관전 상대는 뺀다)
    team.length = 0;
    if (!G.sq.on) return team;
    for (const b of G.bots) if (b.team === P.team && b.alive && !b.hide && b !== Q.who) team.push(b);
    if (!G.solo) for (const b of G.others) if (b.team === P.team && b.alive && !b.hide && b !== Q.who) team.push(b);
    return team;
  }
  function mates() {
    const L = squad();
    ui.sq.hidden = !L.length;
    for (let i = 0; i < 3; i++) {
      const r = ui.rows[i], b = (r.who = L[i] || null);
      r.b.hidden = !b;
      if (!b) continue;
      const hp = G.clamp(b.hp === undefined ? 100 : b.hp, 0, 100), e = Math.round(b.y - Q.y);
      put(r.n, b.name); r.hp.style.width = (b.down ? 0 : hp).toFixed(0) + '%'; r.b.classList.toggle('down', !!b.down);
      put(r.d, b.down ? '기절 · ' + T.meters(Math.hypot(b.x - Q.hx, b.z - Q.hz)) : dir(b.x, b.z) + ' ' + T.meters(Math.hypot(b.x - Q.hx, b.z - Q.hz)) + (Math.abs(e) < 4 ? '' : e > 0 ? ' ▲' + e : ' ▼' + -e));
      r.b.title = b.name + ' 자리로 지도를 옮깁니다';
    }
  }
  let scK = 0;
  function rule() {                                            // 축척 막대: 안내판 너비 안에서 끊어 떨어지는 가장 긴 길이
    if (Math.abs(scK / v.k - 1) < 0.004) return;
    scK = v.k;
    const mx = 118 * dpr;
    let n = 500; for (const q of [200, 100, 50, 20, 10, 5]) { if (n * v.k <= mx) break; n = q; }
    ui.sbar.style.width = ((n * v.k) / dpr).toFixed(1) + 'px'; put(ui.stxt, n + ' m');
  }
  function panel(now) {
    panelT = now; mates(); rule(); hover();
    const Z = G.zone, play = G.state === 'play' && P.alive, d = G.nextZoneDist(), run = G.runTime(d), left = Z.state === 'wait' ? Z.t : 0;
    ui.st.hidden = G.state === 'room';                         // 훈련장에는 폭풍이 없다
    put(ui.phase, Z.state === 'done' ? '' : (Z.phase + 1) + '번째 수축');
    const s = Z.state === 'done' ? '마지막 구역' : (Z.state === 'wait' ? '수축까지 ' : '수축 중 ') + T.clock(Z.t);
    put(ui.storm, s); ui.bar.style.width = (Z.total ? (1 - Z.t / Z.total) * 100 : 100).toFixed(1) + '%';
    put(ui.dist, !play ? '' : d > 0 ? '구역까지 ' + T.meters(d) + ' · ' + dir(Z.ncx, Z.ncz) + ' · 달려서 ' + T.clock(run) : Z.state === 'done' ? '' : '다음 구역 안에 있습니다');
    const tight = play && d > 0 && run > left - 20;
    put(ui.late, !tight ? '' : run > left && Z.state === 'wait' ? '지금 달려도 수축이 먼저 시작됩니다' : Z.state === 'wait' ? '지금 출발해야 닿습니다' : '폭풍이 다가옵니다');
    const q = G.myPin(), R = G.mapRoute;
    put(ui.pin, q ? G.gridRef(q.x, q.z) + ' · ' + T.meters(Math.hypot(q.x - P.hx, q.z - P.hz)) : '없음'); ui.unpin.style.visibility = q ? '' : 'hidden';
    put(ui.way, !q ? (G.state === 'over' ? '' : cur.touch ? '지도를 누르면 꽂힙니다' : '지도를 클릭하면 꽂힙니다') : dir(q.x, q.z) + (R && R.n && play ? ' · 길로 ' + T.meters(R.len) + (R.car ? ' · 차로 ' : ' · 달려서 ') + T.clock(R.t) : ''));
    const x = wx(cur.x * dpr), z = wz(cur.y * dpr), half = SIZE / 2, on = cur.on && Math.abs(x) < half && Math.abs(z) < half;
    if (on) {
      let near = null, nd = 1e9;
      for (const p of G.POI) { const e = Math.hypot(p.x - x, p.z - z); if (e < (p.r || 14) + 22 && e < nd) { nd = e; near = p; } }
      const y = G.heightAt(x, z);
      put(ui.at, G.gridRef(x, z) + (near ? ' ' + near.name : '')); put(ui.atd, (near ? '물자 등급 ' + near.tier + ' · ' : '') + (y < 0 ? '물' : '높이 ' + Math.round(y) + ' m') + ' · ' + T.meters(Math.hypot(x - Q.hx, z - Q.hz)));
      const o = Math.hypot(x - Z.ncx, z - Z.ncz) - Z.nr, i = Math.hypot(x - Z.cx, z - Z.cz) - Z.r;      // 그 자리가 폭풍에 드는가
      put(ui.ats, Z.state === 'done' ? (i > 0 ? '폭풍 속' : '안전 구역 안') : i > 0 ? '지금 폭풍 속 · 구역까지 ' + T.meters(o) : o > 0 ? '다음 구역 밖 · ' + T.meters(o) : '다음 구역 안');
    } else { put(ui.at, '–'); put(ui.atd, ''); put(ui.ats, ''); }
    ui.head.setAttribute('aria-pressed', head()); put(ui.step, '폭 ' + SPAN[step()][0] + ' m');
    put(ui.me, Q.who ? '보는 사람' : '내 자리'); ui.keys.hidden = !!Q.who;
    ui.me.setAttribute('aria-pressed', follow && to.k > kFit * 1.02);
    const kn = (a, f) => (G.keyName && G.keyName(a)) || f, tx = [['클릭', '핀 꽂기·빼기'], ['오른쪽 클릭', '위험 표시'], ['휠', '확대'], ['끌기', '옮기기'], ['두 번 클릭', '내 자리'], ['L', '설명'], [kn('map', 'M'), '닫기']];
    if (!ui.keys.firstChild || ui.keysN !== kn('map', 'M')) { ui.keysN = kn('map', 'M'); ui.keys.textContent = ''; tx.forEach((a, i) => { el('b', '', ui.keys, a[0]); ui.keys.appendChild(document.createTextNode(' ' + a[1] + (i < tx.length - 1 ? '  ·  ' : ''))); }); }
  }

  /* ── 손놀림 ── 마우스가 잠겨 있으면 움직인 만큼, 풀려 있으면 그 자리 그대로 커서를 옮긴다 */
  const drag = { on: false, x: 0, y: 0, x0: 0, y0: 0, far: false, t: 0 }, tap = { t: -9, x: 0, y: 0, pin: null };
  const open = () => G.bigMap && !G.inVR && !G.paused;
  const eat = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  let hov = null;
  function cursor() {
    cur.locked = !!document.pointerLockElement;
    ui.cur.style.display = cur.locked ? '' : 'none';
    ui.cur.style.transform = 'translate(' + cur.x + 'px,' + cur.y + 'px)';
    const b = cur.locked ? button(cur.x, cur.y) : null;
    overCard = cur.locked ? !!onTop(cur.x, cur.y) : overCard; hover();
    if (b !== hov) { if (hov) hov.classList.remove('hov'); if (b) b.classList.add('hov'); hov = b; }
  }
  /* 커서가 가리키는 표식: 핀·위험·보급·분대원·차, 아니면 지명. 이름과 거리를 커서 곁에 띄운다 */
  const hot = { x: 0, z: 0, dy: 0 }, H = { d: 0, s: '', t: '' };
  const walk = (d) => T.meters(d) + (d > 15 && G.state === 'play' ? ' · 달려서 ' + T.clock(G.runTime(d)) : '');
  function near(x, z, dy, s, t) {
    const d = Math.hypot((x - v.cx) * v.k + v.ox - cur.x * dpr, (z - v.cz) * v.k + v.oy + dy * v.U - cur.y * dpr);
    if (d >= H.d) return;
    H.d = d; H.s = s; H.t = t; hot.x = x; hot.z = z; hot.dy = dy; v.hot = hot;
  }
  function hover() {
    const was = v.hot, wx0 = hot.x, wz0 = hot.z;
    v.hot = null; H.d = v.U * 1.7; H.s = '';
    if (cur.on && !cur.touch && !drag.far && !overCard && G.state !== 'title') {
      const far = (x, z) => walk(Math.hypot(x - Q.hx, z - Q.hz)), up = (y) => { const e = Math.round(y - Q.y); return Math.abs(e) < 4 ? '' : e > 0 ? ' · ' + e + ' m 위' : ' · ' + -e + ' m 아래'; };
      for (const q of G.pins || []) near(q.x, q.z, -1.5, q.mine ? '내 핀' : q.who + ' 핀', far(q.x, q.z));
      for (const q of G.dangers || []) near(q.x, q.z, 0, q.mine ? '내가 남긴 위험 표시' : q.who + ' · 위험 표시', far(q.x, q.z));
      for (const a of G.airdrops || []) if (a.on && !a.opened) near(a.x, a.z, 0, a.landed ? '보급 상자' : '보급 상자 · 내려오는 중', far(a.x, a.z));
      for (const b of squad()) near(b.x, b.z, 0, b.name + (b.down ? ' · 기절' : ' · 체력 ' + Math.ceil(b.hp === undefined ? 100 : b.hp)), far(b.x, b.z) + up(b.y));
      for (const c of G.vehicles) if (!c.dead && c.mapT !== undefined && c !== P.vehicle) near(c.mapX, c.mapZ, 0, c.K && c.K.name ? c.K.name : '차', far(c.mapX, c.mapZ) + (G.now - c.mapT > 5 ? ' · ' + T.clock(G.now - c.mapT) + ' 전에 봄' : ''));
      if (!H.s) { H.d = v.U * 2.4; for (const p of G.POI) near(p.x, p.z, 0, p.name + ' · ' + G.gridRef(p.x, p.z), '물자 등급 ' + p.tier + ' (' + ['', '적음', '보통', '많음'][p.tier] + ') · ' + far(p.x, p.z)); v.hot = null; }
    }
    if (H.s) {
      put(ui.tipA, H.s); put(ui.tipB, H.t); ui.tip.hidden = false;
      const w = ui.tip.offsetWidth, h = ui.tip.offsetHeight, x = cur.x + 20 + w > window.innerWidth - 8 ? cur.x - 20 - w : cur.x + 20, y = G.clamp(cur.y + 18, 8, window.innerHeight - h - 8);
      ui.tip.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    } else ui.tip.hidden = true;
    if (was !== v.hot || (v.hot && (hot.x !== wx0 || hot.z !== wz0))) dirty = true;
  }
  let overCard = false;
  const button = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest ? e.closest('.bm-btn') : null; };
  const onTop = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest ? e.closest('.bm-card') : null; };
  const onCard = (e) => !cur.locked && e.target && e.target.closest && e.target.closest('.bm-card');
  function press(x, y) { drag.on = true; drag.far = false; drag.x = drag.x0 = x; drag.y = drag.y0 = y; drag.t = performance.now(); vx0 = vz0 = 0; an.on = false; }
  function slide(x, y) {
    if (!drag.on) return;
    if (!drag.far && Math.hypot(x - drag.x0, y - drag.y0) < 5) return;
    const dx = (x - drag.x) * dpr, dy = (y - drag.y) * dpr, t = performance.now(), dt = Math.max(4, t - drag.t) / 1000;
    drag.far = true; pan(dx, dy); vx0 = vx0 * 0.5 + (dx / dt) * 0.5; vz0 = vz0 * 0.5 + (dy / dt) * 0.5; drag.x = x; drag.y = y; drag.t = t;
  }
  function lift(x, y) {
    if (!drag.on) return;
    drag.on = false;
    if (drag.far) { if (performance.now() - drag.t > 70) vx0 = vz0 = 0; return; }
    const t = performance.now();
    if (t - tap.t < 320 && Math.hypot(x - tap.x, y - tap.y) < 12) {      // 두 번 누르기: 첫 번째 누름이 바꾼 핀을 되돌리고 내 자리로
      const q = G.myPin(), a = tap.pin;
      if (a && (!q || q.x !== a.x || q.z !== a.z)) G.setPin(a.x, a.z, 0.01); else if (!a && q) G.clearPin();
      tap.t = -9; centre(true); return;
    }
    const q = G.myPin();
    tap.pin = q ? { x: q.x, z: q.z } : null; tap.t = t; tap.x = x; tap.y = y;
    G.setPin(wx(x * dpr), wz(y * dpr), (16 * dpr) / v.k); dirty = true; panelT = 0;
  }
  function bind() {
    window.addEventListener('mousemove', (e) => {
      if (!open()) return;
      if (document.pointerLockElement) { cur.x = G.clamp(cur.x + e.movementX, 0, window.innerWidth - 1); cur.y = G.clamp(cur.y + e.movementY, 0, window.innerHeight - 1); eat(e); }
      else { cur.x = e.clientX; cur.y = e.clientY; e.stopImmediatePropagation(); }
      cur.on = true; cur.touch = false; if (!document.pointerLockElement) overCard = !!onCard(e); slide(cur.x, cur.y); cursor();
    }, true);
    window.addEventListener('mousedown', (e) => {
      if (!open()) return;
      if (!document.pointerLockElement && e.target && e.target.nodeType === 1 && !root.contains(e.target)) return;      // 관전 단추처럼 지도 위에 뜬 다른 것
      if (onCard(e)) { e.stopImmediatePropagation(); return; }
      eat(e);
      if (document.pointerLockElement) { const b = button(cur.x, cur.y); if (b) { if (e.button === 0) b.click(); return; } if (onTop(cur.x, cur.y)) return; } else { cur.x = e.clientX; cur.y = e.clientY; }
      if (e.button === 0) press(cur.x, cur.y);
      else if (e.button === 2) { G.setDanger(wx(cur.x * dpr), wz(cur.y * dpr), (16 * dpr) / v.k); dirty = true; }
    }, true);
    window.addEventListener('mouseup', (e) => { if (open() && e.button === 0) lift(cur.x, cur.y); else drag.on = false; }, true);
    window.addEventListener('contextmenu', (e) => { if (open()) e.preventDefault(); }, true);
    window.addEventListener('wheel', (e) => {
      if (!open()) return;
      eat(e);
      if (!document.pointerLockElement) { cur.x = e.clientX; cur.y = e.clientY; cur.on = true; }
      const d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      zoomBy(Math.pow(1.0022, -G.clamp(d, -300, 300)), cur.on ? cur.x * dpr : v.ox, cur.on ? cur.y * dpr : v.oy);
    }, { capture: true, passive: false });
    window.addEventListener('keydown', (e) => {
      const t = e.target;
      if (G.inVR || G.paused || (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) || e.ctrlKey || e.metaKey) return;
      const c = e.code, act = G.state === 'play' || G.state === 'room', key = (a, d) => (G.KEY && G.KEY[a]) || d;
      if (!open()) {
        if (!act || e.repeat) return;
        if (c === key('mapWide', 'BracketRight')) G.miniZoom(1); else if (c === key('mapNear', 'BracketLeft')) G.miniZoom(-1); else if (c === key('mapHead', 'Backslash')) G.miniHead();
        return;
      }
      if (c === 'Escape') { eat(e); G.toggleBigMap(false); }
      else if (c === 'Equal' || c === 'NumpadAdd') { eat(e); zoomBy(1.35, cur.on ? cur.x * dpr : v.ox, cur.on ? cur.y * dpr : v.oy); }
      else if (c === 'Minus' || c === 'NumpadSubtract') { eat(e); zoomBy(1 / 1.35, cur.on ? cur.x * dpr : v.ox, cur.on ? cur.y * dpr : v.oy); }
      else if (c === 'KeyN' || c === 'Home') { eat(e); centre(true); }
      else if (c === 'KeyL') { eat(e); if (!e.repeat) fold(); }
      else if (c === key('mapHead', 'Backslash')) { eat(e); if (!e.repeat) G.miniHead(); }
      else if (c === 'Delete' || c === 'Backspace') { eat(e); G.clearPin(); dirty = true; }
    }, true);
    /* 터치: 한 손가락 끌기·누르기, 두 손가락 확대와 옮기기 */
    let d0 = 0, mx = 0, my = 0, two = false;
    const mid = (e) => { const a = e.touches[0], b = e.touches[1]; mx = (a.clientX + b.clientX) / 2; my = (a.clientY + b.clientY) / 2; return Math.max(20, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)); };
    root.addEventListener('touchstart', (e) => {
      if (!open() || (e.target.closest && e.target.closest('.bm-card'))) return;
      e.preventDefault(); cur.touch = true;
      if (e.touches.length === 2) { drag.on = false; two = true; d0 = mid(e); } else if (e.touches.length === 1) { two = false; const t = e.touches[0]; cur.x = t.clientX; cur.y = t.clientY; cur.on = true; press(cur.x, cur.y); }
    }, { passive: false });
    root.addEventListener('touchmove', (e) => {
      if (!open() || (e.target.closest && e.target.closest('.bm-card'))) return;
      e.preventDefault();
      if (e.touches.length === 2) {
        const ox = mx, oy = my, d = mid(e), x = ox * dpr, y = oy * dpr, ax = wx(x), az = wz(y);
        v.k = to.k = G.clamp((v.k * d) / d0, kFit, kMax()); d0 = d; v.cx = ax - (mx * dpr - v.ox) / v.k; v.cz = az - (my * dpr - v.oy) / v.k; fence(v, v.k); to.cx = v.cx; to.cz = v.cz; follow = an.on = false; dirty = true;
      } else if (!two && e.touches.length === 1) { const t = e.touches[0]; cur.x = t.clientX; cur.y = t.clientY; slide(cur.x, cur.y); }
    }, { passive: false });
    const end = (e) => { if (!open()) { drag.on = false; return; } if (e.touches.length === 0) { if (!two) lift(cur.x, cur.y); two = false; } };
    root.addEventListener('touchend', end); root.addEventListener('touchcancel', () => { drag.on = false; two = false; });
  }

  G.initMapUI = function () {
    P = G.player; Q = G.mapMe();
    mini = $('mini'); mctx = mini.getContext('2d', { alpha: false });
    big = $('big'); bctx = big.getContext('2d', { alpha: false });
    titleC = $('chart'); root = $('bigmap');
    build(); bind();
    G.on('match', () => { v.k = to.k = 0; follow = true; });
  };
  let wasLock = false;
  G.toggleBigMap = function (on) {
    on = on === undefined ? !G.bigMap : !!on;
    if (on && (G.inVR || (G.state !== 'play' && G.state !== 'room' && !(G.state === 'over' && G.spec)))) on = false;      // 쓰러진 뒤 관전하면서도 본다
    if (on === G.bigMap) return;
    G.bigMap = on; root.hidden = !on; $('hud').classList.toggle('mapfull', on); drag.on = false;
    lastT = 0; m.x = 1e9;
    if (!on) { if (wasLock && !document.pointerLockElement && !G.paused && (G.state === 'play' || G.state === 'room') && G.lockPointer) G.lockPointer(); return; }
    wasLock = !!document.pointerLockElement; P.trig = false; Q = G.mapMe();
    const k0 = v.k, f0 = kFit;
    layout();
    v.k = to.k = k0 ? G.clamp((k0 / f0) * kFit, kFit, kMax()) : kFit; follow = true; an.on = false; vx0 = vz0 = 0;      // 다시 열면 지난번 배율로, 내 둘레부터
    v.cx = v.k > kFit * 1.02 ? Q.hx : 0; v.cz = v.k > kFit * 1.02 ? Q.hz : 0; fence(v, v.k); to.cx = v.cx; to.cz = v.cz;
    cur.x = (v.ox + (Q.hx - v.cx) * v.k) / dpr + 26; cur.y = (v.oy + (Q.hz - v.cz) * v.k) / dpr - 26; cur.x = G.clamp(cur.x, 20, window.innerWidth - 20); cur.y = G.clamp(cur.y, 20, window.innerHeight - 20); cur.on = wasLock;
    cursor(); prev = G.now; panelT = 0; dirty = true;
  };
  G.mapView = v;                                               // 시험용

  G.updateMap = function (now) {
    if (G.inVR) {
      if (now - lastT < 0.25 && now >= lastT) { G.mapWork(0.8); return; }
      lastT = now;
      if (G.drawTablet) G.drawTablet();
      return;
    }
    if (G.state === 'title') {                                 // 첫 화면의 섬 지도는 바뀔 때만
      if (titleVer !== G.chartVer) { titleVer = G.chartVer; G.drawMap(titleC.getContext('2d'), titleC.width, 1); }
      return;
    }
    Q = G.mapMe();
    G.mapWork(G.bigMap ? 5 : 1.6);
    if (G.bigMap) drawBig(now); else drawMini(now);
  };
})();
