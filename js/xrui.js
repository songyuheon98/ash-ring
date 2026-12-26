/* 잿빛 고리 · xrui — VR 화면의 바탕(G.XU): 색과 글꼴, 그림판과 단추, 두 손 가리키기·손끝 누르기, 한 장의 그림에서 찍어 내는 글자·도형, 뒤따라오는 알림
   그림판(캔버스)은 바뀔 때만 다시 그린다. 매 프레임 바뀌는 것(숫자·표시·고리)은 캔버스를 건드리지 않고, 미리 그려 둔 조각을 붙인 사각형을 옮겨서 그린다(그리기 호출 둘) */
(function () {
  'use strict';
  const G = window.G, P = G.player, U = (G.XU = {});
  const FB = (G.FB = "'Gothic A1','Malgun Gothic','Apple SD Gothic Neo',sans-serif"), FD = "'Gasoek One','Black Han Sans','Malgun Gothic',sans-serif", FM = "'Martian Mono',Consolas,monospace";
  U.FD = FD; U.FM = FM;
  /* 어두운 유리 · 따뜻한 종이색 글자 · 잉걸불 강조. 뜻은 늘 글자나 모양으로도 적는다 */
  const C = (U.C = { glass: 'rgba(15,20,23,0.95)', card: 'rgba(243,234,215,0.075)', card2: 'rgba(243,234,215,0.16)', line: 'rgba(243,234,215,0.3)', faint: 'rgba(243,234,215,0.17)',
    paper: '#f3ead7', dim: 'rgba(243,234,215,0.72)', ember: '#f2542d', hot: '#ff7d52', amber: '#ffc861', blue: '#9ccfff', ink: '#1a0e08', dark: '#0f1417' });

  /* ── 설정 ── opts.js에 아직 없는 VR 설정은 여기서 따로 기억한다(시험 화면에서는 저장하지 않는다) */
  const OWN = 'ash-ring-vr', DEF = (U.DEF = { vrText: 1, vrCap: false, vrVign: 2, vrReload: 1, vrSeat: false, vrCrouch: 0, vrTips: true, vrLaser: true, vrHaptic: 1 });
  let own = {};
  try { own = JSON.parse(window.localStorage.getItem(OWN) || '{}') || {}; } catch (e) { own = {}; }
  U.own = own;
  U.keep = function () { try { if (!G.mute) window.localStorage.setItem(OWN, JSON.stringify(own)); } catch (e) { /* 저장 못 해도 이번에는 쓴다 */ } };
  for (const k in DEF) if (G.opt[k] === undefined && own.opt && typeof own.opt[k] === typeof DEF[k]) G.opt[k] = own.opt[k];
  U.opt = (k) => (G.opt[k] === undefined ? DEF[k] : G.opt[k]);
  U.setOpt = function (k, v) {
    if (G.opt[k] === v) return;
    G.setOpt(k, v);
    if (G.opt[k] !== v) { G.opt[k] = v; (own.opt = own.opt || {})[k] = v; U.keep(); G.emit('opt', k, v); }
  };
  const A = () => G.audio;
  /* 단추 소리: 소리 묶음에 ui가 있으면 그것을, 없으면 짧은 딸깍 */
  U.snd = function (k) { const a = A(); if (a.ui) a.ui(k); else if (k !== 'hover' && a.tick) a.tick(); };

  /* ── 그림 ── */
  U.rr = function (g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };
  /* 글자 한 줄. 칸(m)보다 길면 조금 줄이고, 그래도 길면 끝을 …으로 자른다(가로로 찌그러뜨리지 않는다). 그린 너비를 돌려준다 */
  U.tx = function (g, s, x, y, size, o) {
    o = o || {}; s = String(s);
    const face = (z) => (o.w || 700) + ' ' + z + 'px ' + (o.f || FB);
    g.font = face(size);
    let w = g.measureText(s).width;
    if (o.m && w > o.m) {
      const z = Math.max(size * 0.8, (size * o.m) / w);
      g.font = face(z); w = g.measureText(s).width;
      if (w > o.m + 1) { let t = s; while (t.length > 1 && g.measureText(t + '…').width > o.m) t = t.slice(0, -1); s = t + '…'; w = g.measureText(s).width; }
    }
    g.textAlign = o.a || 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = o.c || C.paper; g.fillText(s, x, y);
    return w;
  };
  /* 긴 글을 낱말 단위로 여러 줄에 적는다. 마지막 줄의 y를 돌려준다 */
  U.wrap = function (g, s, x, y, size, m, lh, o) {
    g.font = ((o && o.w) || 600) + ' ' + size + 'px ' + FB;
    let line = '';
    for (const w of String(s).split(' ')) {
      const t = line ? line + ' ' + w : w;
      if (g.measureText(t).width > m && line) { U.tx(g, line, x, y, size, Object.assign({ w: 600 }, o)); y += lh; line = w; g.font = ((o && o.w) || 600) + ' ' + size + 'px ' + FB; } else line = t;
    }
    if (line) U.tx(g, line, x, y, size, Object.assign({ w: 600 }, o));
    return y;
  };
  /* VR에서만 쓰는 그림(24×24). f 채움, s 선. 나머지는 hudicons.js의 그림을 쓴다 */
  function gear() {                                            // 이 여덟에 가운데가 빈 톱니바퀴
    let d = '';
    for (let i = 0; i < 8; i++) for (const q of [[-0.29, 7.4], [-0.19, 10.4], [0.19, 10.4], [0.29, 7.4]]) { const a = i * 0.7854 + q[0]; d += (d ? 'L' : 'M') + (12 + Math.sin(a) * q[1]).toFixed(2) + ' ' + (12 - Math.cos(a) * q[1]).toFixed(2); }
    return d + 'ZM12 8.4A3.6 3.6 0 1 0 12 15.6 3.6 3.6 0 1 0 12 8.4Z';
  }
  const PIC = {
    v_map: { s: 'M3 6 9 3.6 15 6 21 3.6V18L15 20.4 9 18 3 20.4ZM9 3.6V18M15 6V20.4' },
    v_bag: { s: 'M5 9.4Q5 6 8.4 6H15.6Q19 6 19 9.4V20.6H5ZM9 6V4.6Q9 3 10.6 3H13.4Q15 3 15 4.6V6M5 13.6H19M10 13.6V16.4H14V13.6' },
    v_squad: { f: 'M12 4A3 3 0 1 1 12 10 3 3 0 1 1 12 4ZM6.4 20Q6.4 11.6 12 11.6T17.6 20ZM4.6 7A2.2 2.2 0 1 1 4.6 11.4 2.2 2.2 0 1 1 4.6 7ZM1 18.4Q1 12.6 5 12.6 4.6 15 4.6 18.4ZM19.4 7A2.2 2.2 0 1 1 19.4 11.4 2.2 2.2 0 1 1 19.4 7ZM23 18.4Q23 12.6 19 12.6 19.4 15 19.4 18.4Z' },
    v_one: { f: 'M12 2.6A4.4 4.4 0 1 1 12 11.4 4.4 4.4 0 1 1 12 2.6ZM3.6 21.6Q3.6 13 12 13T20.4 21.6Z' },
    v_goal: { s: 'M12 3A9 9 0 1 0 12 21 9 9 0 1 0 12 3M12 7.4A4.6 4.6 0 1 0 12 16.6 4.6 4.6 0 1 0 12 7.4', f: 'M12 10.6A1.4 1.4 0 1 0 12 13.4 1.4 1.4 0 1 0 12 10.6Z' },
    v_menu: { s: 'M4 6.4H20M4 12H20M4 17.6H20' },
    v_up: { f: 'M12 3.4 21 14H15.4V20.6H8.6V14H3Z' }, v_down: { f: 'M12 20.6 3 10H8.6V3.4H15.4V10H21Z' }, v_same: { f: 'M4 7H20V10.4H4ZM4 13.6H20V17H4Z' },
    v_left: { s: 'M15 4.4 7.4 12 15 19.6' }, v_right: { s: 'M9 4.4 16.6 12 9 19.6' }, v_ptr: { f: 'M12 2 20.6 21 12 16.4 3.4 21Z' },
    v_storm: { s: 'M3 8.4H14.6A2.7 2.7 0 1 0 12 5M3 12.4H19A2.7 2.7 0 1 1 16.4 16M3 16.4H10.4A2.5 2.5 0 1 1 8 20' },
    v_warn: { f: 'M12 2.4 22.6 21H1.4ZM10.8 9V15.2H13.2V9ZM10.8 16.6V18.8H13.2V16.6Z' },
    v_rock: { f: 'M9 9.4 14.6 11.4 15.4 17 11 21.4 5 20.4 2.8 15 5 10.6Z', s: 'M13.4 8 19 2.4M16.6 11.4 21.6 6.4M17.6 15.6 21.6 12' },
    v_crate: { s: 'M4 10H20V21H4ZM4 14H20M9.6 10V21M14.4 10V21M12 9.4 5.6 4.6Q12 1 18.4 4.6L12 9.4' },
    v_heart: { f: 'M12 21 3.4 12.4A5.3 5.3 0 0 1 11 5L12 6 13 5A5.3 5.3 0 0 1 20.6 12.4Z' },
    v_shield: { f: 'M12 2.4 20.6 5.4V12Q20.6 18.4 12 21.8 3.4 18.4 3.4 12V5.4Z' },
    v_broken: { f: 'M10.8 2.8 3.4 5.4V12Q3.4 18 10 21L11 16 8.4 13.4 11.6 9.4 9.8 6.6ZM13.4 2.8 12.6 6.4 14.6 9.6 11.4 13.4 13.6 15.8 12.8 21.4Q20.6 18.4 20.6 12V5.4Z' },
    v_bolt: { f: 'M13.6 2 4.8 13.4H10.6L9.6 22 19.2 9.8H13Z' },
    v_check: { s: 'M4 12.6 9.6 18.4 20.4 6' }, v_x: { s: 'M5.4 5.4 18.6 18.6M18.6 5.4 5.4 18.6' }, v_plus: { s: 'M12 4.4V19.6M4.4 12H19.6' }, v_minus: { s: 'M4.4 12H19.6' },
    v_pin: { f: 'M6 2.6H8.2V4H19.4L16.4 8.4 19.4 12.8H8.2V21.4H6Z' }, v_eye: { s: 'M2 12Q7 5.4 12 5.4T22 12Q17 18.6 12 18.6T2 12ZM12 9A3 3 0 1 0 12 15 3 3 0 1 0 12 9' },
    v_gear: { f: gear() }, v_screen: { s: 'M3 5H21V16.4H3ZM8.4 20.4H15.6M12 16.4V20.4' }, v_flip: { s: 'M4 8.6H18M14 4.6 18 8.6 14 12.6M20 15.4H6M10 11.4 6 15.4 10 19.4' }, v_tag: { s: 'M3.6 5H13.4L20.8 12 13.4 19H3.6ZM8 12H8.2' }, v_undo: { s: 'M8.4 4.4 4 8.8 8.4 13.2M4 8.8H14A5.2 5.2 0 0 1 14 19.2H8' }, v_route: { s: 'M6 18.6C14 18.6 4 6 17 6M6 21A2.2 2.2 0 1 0 6 16.6 2.2 2.2 0 1 0 6 21M18.4 8.2A2.2 2.2 0 1 0 18.4 3.8 2.2 2.2 0 1 0 18.4 8.2' },
    v_star: { f: 'M12 1.8 15 8.8 22.6 9.5 16.9 14.5 18.6 22 12 18 5.4 22 7.1 14.5 1.4 9.5 9 8.8Z' }, v_play: { f: 'M6 3.4 20.6 12 6 20.6Z' }, v_exit: { s: 'M10 4H4V20H10M10 12H21M16.6 7.6 21 12 16.6 16.4' }, v_back: { s: 'M20 12H4.4M10.4 5.6 4 12 10.4 18.4' },
    v_look: { s: 'M8.4 3.6 3 7 5 11.4 7 10.4V20.6H17V10.4L19 11.4 21 7 15.6 3.6Q12 7.4 8.4 3.6Z' }, v_ear: { s: 'M4 9.4V14.6H8L13 19V5L8 9.4ZM16 9Q18 12 16 15M18.6 6.4Q22 12 18.6 17.6' },
    v_clock: { s: 'M12 3A9 9 0 1 0 12 21 9 9 0 1 0 12 3M12 7V12L15.4 14.2' }, v_trash: { s: 'M5 7H19M9.4 7V4.4H14.6V7M6.6 7 7.6 20.4H16.4L17.4 7M10.4 10.6V17M13.6 10.6V17' },
    v_turn: { s: 'M19.4 13.4A7.6 7.6 0 1 1 17 7M17.6 2.6V7.4H12.8' }, v_book: { s: 'M12 6.4Q8.4 3.6 3 4.4V18.6Q8.4 17.8 12 20.6 15.6 17.8 21 18.6V4.4Q15.6 3.6 12 6.4V20.6' },
    v_go: { f: 'M12 1.8 21.4 12 12 22.2 2.6 12ZM12 6.6 8 11H10.7V16.4H13.3V11H16Z' }, v_help: { f: 'M9.4 3H14.6V9.4H21V14.6H14.6V21H9.4V14.6H3V9.4H9.4Z' },
    v_say: { s: 'M3.4 4.6H20.6V16H11L6.4 20.4V16H3.4Z' }, v_bang: { f: 'M10.4 3H13.6L13 14.6H11ZM10.4 17H13.6V20.4H10.4Z' }, v_car: { f: 'M6.4 5.4H17.6L19.8 11 21.6 12V18H19.6V20.4H16.8V18H7.2V20.4H4.4V18H2.4V12L4.2 11ZM8 7.4 6.8 11H17.2L16 7.4ZM5 13V15.2H8V13ZM16 13V15.2H19V13Z' },
    v_kill: { s: 'M4 4 20 20M20 4 4 20M12 2V6M12 18V22M2 12H6M18 12H22' }, v_mode: { f: 'M3 5H7.4V19H3ZM9.8 5H14.2V19H9.8ZM16.6 5H21V19H16.6Z' }, v_run: { s: 'M4 7H12M2 12H10M5 17H12M13 5.6 20 12 13 18.4' }, v_hand: { s: 'M7.4 12.6V6.4A1.6 1.6 0 0 1 10.6 6.4V11M10.6 10.4V4.4A1.6 1.6 0 0 1 13.8 4.4V11M13.8 10.4V5.8A1.6 1.6 0 0 1 17 5.8V14.4Q17 21 12 21 8.8 21 7 18L4 13.4A1.5 1.5 0 0 1 6.6 12L7.4 13' }
  };
  const PATHS = {};
  function pic(kind) {
    if (PATHS[kind]) return PATHS[kind];
    const out = [], I = PIC[kind];
    if (I) { if (I.f) out.push({ p: new Path2D(I.f), f: '' }); if (I.s) out.push({ p: new Path2D(I.s), s: '', w: 2 }); }
    else if (G.icon) {                                         // hudicons.js가 주는 글에서 길만 뽑아 쓴다
      const re = /<path d="([^"]+)" fill="([^"]+)"(?:[^>]*? stroke="([^"]+)" stroke-width="([\d.]+)")?/g, s = G.icon(kind);
      let m;
      while ((m = re.exec(s))) { const o = { p: new Path2D(m[1]) }; if (m[2] !== 'none') o.f = m[2] === 'currentColor' ? '' : m[2]; if (m[3]) { o.s = m[3] === 'currentColor' ? '' : m[3]; o.w = +m[4]; } out.push(o); }
    }
    return (PATHS[kind] = out);
  }
  U.ic = function (g, kind, cx, cy, size, col) {
    g.save(); g.translate(cx - size / 2, cy - size / 2); g.scale(size / 24, size / 24); g.lineCap = g.lineJoin = 'round';
    for (const o of pic(kind)) { if (o.f !== undefined) { g.fillStyle = o.f || col; g.fill(o.p, 'evenodd'); } if (o.s !== undefined) { g.strokeStyle = o.s || col; g.lineWidth = o.w; g.stroke(o.p); } }
    g.restore();
  };
  /* 총 옆모습을 (x, y)에서 너비 w 안에 그린다 */
  let gunC = null;
  U.gun = function (g, id, x, y, w) {
    if (!gunC) { gunC = document.createElement('canvas'); gunC.width = 300; gunC.height = 96; }
    G.drawWeaponIcon(gunC.getContext('2d'), id); g.drawImage(gunC, x, y, w, (w * 96) / 300);
  };
  U.bar = function (g, x, y, w, h, k, col, marks) {
    k = G.clamp(k || 0, 0, 1);
    g.fillStyle = C.faint; U.rr(g, x, y, w, h, h / 2); g.fill();
    if (k > 0) { g.save(); U.rr(g, x, y, w, h, h / 2); g.clip(); g.fillStyle = col; g.fillRect(x, y, w * k, h); g.restore(); }
    if (marks) { g.fillStyle = C.dark; for (const m of marks) g.fillRect(x + w * m - 1.5, y, 3, h); }
  };

  /* ── 그림판 ── 캔버스를 붙인 평면 하나(배의 명단판도 이것을 쓴다) */
  G.sheet = function (cw, ch, w, h) {
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const tex = new THREE.CanvasTexture(c);
    tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false, toneMapped: false }));
    m.userData = { g: c.getContext('2d'), tex: tex };
    return m;
  };
  const all = (U.panels = []);
  /* 누를 수 있는 판. draw(g, p)가 부를 때마다 단추 자리(p.hot)를 다시 적는다. ray: 가리켜서 누르기, touch: 손끝으로 누르기, scroll(dx, dy, hand): 가리킨 채 스틱을 움직일 때 */
  U.panel = function (o) {
    const m = G.sheet(o.W, o.H, o.w, o.h), p = Object.assign({ name: '', ray: true, touch: true, scroll: null, dirty: true, at: -9, open: false, hot: [], k: 0, scale: 1 }, o);
    p.mesh = m; p.g = m.userData.g; p.tex = m.userData.tex;
    m.visible = false; m.renderOrder = o.order || 20; m.material.depthWrite = false; m.name = 'vr-' + p.name;
    m.userData.panel = p;
    if (!o.onHand) G.scene.add(m);                             // 손목판은 컨트롤러에 붙는다(xr.js)
    all.push(p);
    return p;
  };
  U.open = function (p, on) {
    on = on !== false;
    if (p.open === on) return;
    p.open = on; p.mesh.visible = on; p.k = 0;
    if (on) { if (!p.warm) p.dirty = true; p.at = -9; } else for (const h of HANDS) if (PT[h].p === p) { PT[h].p = null; PT[h].hot = null; PT[h].drag = null; }
  };
  /* 단추 하나를 그리고 누르는 자리로 적는다. o: { t 글, s 작은 글, ic 그림, main 으뜸 단추, on 고른 것, off 쓸 수 없음, act, size, id } */
  U.btn = function (p, x, y, w, h, o) {
    const g = p.g, main = o.main, sel = o.on, z = o.size || Math.min(34, h * 0.4), r = Math.min(16, h * 0.2);
    g.globalAlpha = o.off ? 0.38 : 1;
    U.rr(g, x, y, w, h, r); g.fillStyle = main ? C.ember : sel ? C.paper : C.card; g.fill();
    g.lineWidth = o.mark ? 5 : 2.5; g.strokeStyle = o.mark ? C.amber : main ? C.hot : sel ? C.paper : C.line; g.stroke();
    const col = main || sel ? C.ink : C.paper, dim = main || sel ? 'rgba(26,14,8,0.82)' : C.dim, iw = o.ic ? Math.min(h * 0.56, z * 1.5) : 0;
    if (o.ic && !o.t) U.ic(g, o.ic, x + w / 2, y + h / 2, Math.min(w, h) * 0.56, col);
    else if (o.a === 'left' || o.s) {
      const tx = x + (o.ic ? iw + h * 0.36 : h * 0.26), m = x + w - tx - h * 0.16;
      if (o.ic) U.ic(g, o.ic, x + h * 0.2 + iw / 2, y + h / 2, iw, col);
      U.tx(g, o.t, tx, y + h / 2 + (o.s ? -z * 0.12 : z * 0.36), z, { w: 800, c: col, m: m });
      if (o.s) U.tx(g, o.s, tx, y + h / 2 + z * 0.92, Math.max(z * 0.68, o.sz || 22), { w: 600, c: dim, m: m });
    } else {
      g.font = '800 ' + z + 'px ' + FB;
      const tw = Math.min(g.measureText(o.t).width, w - h * 0.24 - (iw ? iw + z * 0.3 : 0)), full = tw + (iw ? iw + z * 0.3 : 0), sx = x + (w - full) / 2;
      if (iw) U.ic(g, o.ic, sx + iw / 2, y + h / 2, iw, col);
      U.tx(g, o.t, sx + (iw ? iw + z * 0.3 : 0), y + h / 2 + z * 0.36, z, { w: 800, c: col, m: tw + 1 });
    }
    g.globalAlpha = 1;
    return U.hot(p, x, y, w, h, o);
  };
  U.hot = function (p, x, y, w, h, o) {
    const q = { x: x, y: y, w: w, h: h, act: o.act || null, off: !!o.off, drag: o.drag || null, id: o.id || o.t || o.ic || '', flat: !!o.flat, tip: o.tip || '' };
    p.hot.push(q);
    return q;
  };
  /* 밀어서 고르는 막대: 방아쇠를 당긴 채(또는 손끝을 댄 채) 옆으로 민다 */
  U.slider = function (p, x, y, w, h, k, o) {
    const g = p.g, cy = y + h / 2, kx = x + h / 2 + (w - h) * G.clamp(k, 0, 1);
    U.bar(g, x + h * 0.3, cy - h * 0.09, w - h * 0.6, h * 0.18, k, C.amber);
    for (let i = 0; i <= (o.n || 0); i++) { g.fillStyle = C.line; g.fillRect(x + h / 2 + ((w - h) * i) / o.n - 1.5, cy + h * 0.2, 3, h * 0.16); }
    U.rr(g, kx - h * 0.16, cy - h * 0.34, h * 0.32, h * 0.68, h * 0.12); g.fillStyle = C.paper; g.fill();
    U.hot(p, x, y, w, h, { flat: true, id: o.id, drag: (u) => { const v = G.clamp((u - x - h / 2) / (w - h), 0, 1); o.set(o.n ? Math.round(v * o.n) / o.n : v); } });
  };
  /* 판 바탕: 어두운 유리와 위쪽 잉걸불 띠 */
  U.glass = function (p, hgt, strip) {
    const g = p.g, H = hgt || p.H;
    g.clearRect(0, 0, p.W, p.H);
    U.rr(g, 2, 2, p.W - 4, H - 4, 26); g.fillStyle = C.glass; g.fill(); g.lineWidth = 3; g.strokeStyle = C.line; g.stroke();
    if (strip !== false) { g.save(); U.rr(g, 2, 2, p.W - 4, H - 4, 26); g.clip(); g.fillStyle = C.ember; g.fillRect(2, 2, p.W - 4, 8); g.restore(); }
  };
  /* 바뀐 판을 다시 그린다. 그림을 그래픽 칩에 올리는 일이 비싸므로 한 프레임에 하나, 판마다 1초에 네 번까지만(누른 직후는 바로) */
  U.redraw = function (p, now) { p.dirty = true; if (now) p.at = -9; };
  U.paints = 0;
  let warmT = 0;
  U.warmNext = () => { warmT = 1; };                           // 지금은 한가하다: 다음 프레임에 접힌 판 하나를 그려도 좋다(xrbag.js)
  function paint() {
    let best = null;
    for (const p of all) if (p.open && p.dirty && p.mesh.visible && G.now - p.at > 0.24 && (!best || p.at < best.at)) best = p;
    if (!best) {                                               // 할 일이 없는 프레임: 접혀 있는 배낭 판을 한 장씩 미리 그려 둔다(펼 때 세 장을 잇달아 그리느라 끊기지 않게)
      if (!(warmT > 0)) return;
      warmT = 0; for (const p of all) if (p.warm && !p.open && p.dirty) { best = p; break; }
      if (!best) return;
    }
    best.dirty = false; best.at = G.now; best.hot.length = 0; best.g.setTransform(1, 0, 0, 1, 0, 0); best.g.globalAlpha = 1;
    best.draw(best.g, best); best.tex.needsUpdate = true; U.paints++;
    if (!best.open && G.renderer.initTexture) G.renderer.initTexture(best.tex);      // 미리 그린 판은 그래픽 기억 장치에도 지금 올려 둔다(펴는 프레임에 세 장을 한꺼번에 올리지 않게)
    for (const h of HANDS) if (PT[h].p === best && PT[h].hot) PT[h].hot = same(best, PT[h].hot);     // 다시 그려도 가리키던 단추는 그대로
  }
  const same = (p, q) => { for (const r of p.hot) if (r.x === q.x && r.y === q.y && r.id === q.id) return r; return null; };

  /* 판을 앞에 세운다: dist m 앞(벽이 가까우면 그만큼 당기고 줄여서 같은 크기로 보이게), yaw 옆으로 비낀 각, dy 눈높이에서 위아래.
     당기고 줄여도 눈에서 본 각은 그대로이므로, 눈에서 판의 가운데와 네 귀로 쏜 빛줄기 가운데 가장 먼저 막히는 몫만큼 당기면 판이 통째로 벽 앞에 선다.
     turn을 주면(메뉴처럼 하나만 서는 판) 벽에 바싹 붙어 있을 때 트인 쪽으로 조금 돌려 세운다 */
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), inv = new THREE.Matrix4(), q1 = new THREE.Quaternion();
  function clear(a, dist, dy, hw, up, dn) {                        // 이쪽으로 세울 때 막히지 않는 거리
    const dx = Math.sin(a), dz = Math.cos(a), nl = Math.hypot(dist, dy) || 1, sp = -dy / nl, cp = dist / nl;      // 판은 눈을 바라보게 기운다: 위쪽 방향 (sp·앞, cp)
    let k = 1;
    for (let i = 0; i < 5; i++) {
      const sx = i ? (i & 1 ? hw : -hw) : 0, sy = i ? (i < 3 ? up : dn) : (up + dn) / 2, f = dist + sp * sy, x = dx * f - dz * sx, y = dy + cp * sy, z = dz * f + dx * sx, l = Math.hypot(x, y, z);
      k = Math.min(k, (G.rayWorld(P.hx, P.hy, P.hz, x / l, y / l, z / l, l + 0.12) - 0.12) / l);
    }
    return k * dist;
  }
  U.place = function (p, dist, yaw, dy, turn) {
    const s = p.fixed ? 1 : U.opt('vrText'), hw = (p.w / 2) * s, up = (p.h / 2) * s, dn = up - p.h * s * (p.hgt ? p.hgt / p.H : 1);
    dy = dy || 0;
    let a = Math.atan2(P.fx, P.fz) + (yaw || 0), d = G.rayWorld ? clear(a, dist, dy, hw, up, dn) : dist;
    if (turn && d < 0.75) { let b = d, c = a; for (let i = 0; i < 4; i++) { const t = a + (i & 1 ? -1 : 1) * 0.36 * (1 + (i >> 1)), e = clear(t, dist, dy, hw, up, dn); if (e > b + 0.12) { b = e; c = t; if (e > 0.9) break; } } a = c; d = b; }
    d = G.clamp(d, 0.5, dist);
    const dx = Math.sin(a), dz = Math.cos(a), k = (d / dist) * s;
    p.scale = k; p.yaw = a;
    p.mesh.position.set(P.hx + dx * d, P.hy + dy * (d / dist), P.hz + dz * d); p.mesh.up.set(0, 1, 0); p.mesh.lookAt(P.hx, P.hy, P.hz); p.mesh.scale.setScalar(k);
  };

  /* 단추가 없는 판(되짚기)을 a 방향 dist m 앞에 세운다. 결과판과 함께 앞을 가린 것 위에 덮어 그린다 */
  const wing = { m: null, w: 0, h: 0 };
  U.stand = function (m, w, h, dist, a, dy) {
    wing.m = m; wing.w = w; wing.h = h;
    const d = G.rayWorld ? G.clamp(clear(a, dist, dy, w / 2, h / 2, -h / 2), 0.5, dist) : dist;
    m.position.set(P.hx + Math.sin(a) * d, P.hy + dy * (d / dist), P.hz + Math.cos(a) * d); m.up.set(0, 1, 0); m.lookAt(P.hx, P.hy, P.hz); m.scale.setScalar(d / dist);
    m.renderOrder = 43.8; m.material.depthFunc = THREE.AlwaysDepth; m.material.depthWrite = true;
  };

  /* ── 두 손 ── R 총 든 손, L 지도 든 손(왼손잡이는 서로 바뀐다). 컨트롤러가 가리키는 쪽으로 빛줄기를 쏘고, 검지 끝으로 누른다 */
  const HANDS = ['R', 'L'], ctl = [];
  const PT = (U.ptr = {});
  for (const h of HANDS) PT[h] = { h: h, c: null, o: new THREE.Vector3(), d: new THREE.Vector3(), tip: new THREE.Vector3(), pos: new THREE.Vector3(), last: new THREE.Vector3(), vel: new THREE.Vector3(), p: null, x: 0, y: 0, t: 0, hot: null, drag: null, press: 0, lift: 0, touch: false, was: 9, near: 0, wait: 0 };
  const side = (h) => (h === 'R') !== !!G.opt.lefty ? 'right' : 'left';      // 실제로 어느 쪽 손인지
  U.side = side;
  const TIP = { R: [0, -0.02, -0.1], L: [0, -0.02, -0.1] };
  U.busy = (h) => (G.xrHand && G.xrHand[h] && G.xrHand[h].busy) || '';
  U.setBusy = function (h, w) { const X = G.xrHand && G.xrHand[h]; if (X && (!X.busy || X.busy === w || w === '')) X.busy = w; };
  function hands(dt) {
    if (!ctl.length) for (let i = 0; i < 2; i++) ctl.push(G.renderer.xr.getController(i));
    for (const h of HANDS) {
      const q = PT[h], want = side(h);
      q.c = ctl[0].userData.hand === want ? ctl[0] : ctl[1].userData.hand === want ? ctl[1] : null;
      if (!q.c) { q.p = null; q.hot = null; continue; }
      q.c.updateWorldMatrix(true, false);
      q.last.copy(q.pos); q.pos.setFromMatrixPosition(q.c.matrixWorld);
      if (dt > 0) { const k = 1 - Math.exp(-18 * dt); q.vel.x += ((q.pos.x - q.last.x) / dt - q.vel.x) * k; q.vel.y += ((q.pos.y - q.last.y) / dt - q.vel.y) * k; q.vel.z += ((q.pos.z - q.last.z) / dt - q.vel.z) * k; }
      q.tip.set(TIP[h][0], TIP[h][1], TIP[h][2]).applyMatrix4(q.c.matrixWorld);
      if (h === 'R' && !q.point && G.gun && G.gun.parent && G.gun.parent !== G.camera && !P.down) { G.getAim(q.o, q.d); const k = v1.copy(q.pos).sub(q.o).dot(q.d); q.back = Math.max(0, -k); q.o.addScaledVector(q.d, Math.min(0, k)); }      // 긴 총은 총구가 손목판을 지나쳐 있다: 빛줄기는 손에서부터 잰다
      else { q.back = 0; q.o.copy(q.pos); q1.setFromRotationMatrix(v3m.extractRotation(q.c.matrixWorld)); q.d.set(0, h === 'R' ? -0.03 : 0, -1).normalize().applyQuaternion(q1); }      // 총을 거둔 손은 손 방향 그대로(총은 무게 때문에 손보다 늦게 따라온다)
    }
  }
  const v3m = new THREE.Matrix4();
  /* 판 위의 어디를 가리키는가. 손끝이 판 가까이에 있으면(4 cm 안) 손끝이 먼저다 */
  function find(q) {
    let bp = null, bt = 99, bx = 0, by = 0, touch = false, near = 9;
    for (const p of all) {
      if (!p.open || !p.mesh.visible) continue;
      if (p.onHand === q.h) continue;                          // 제 손목에 찬 판은 제 손으로 누를 수 없다
      p.mesh.updateWorldMatrix(true, false); inv.copy(p.mesh.matrixWorld).invert();
      const sc = p.mesh.matrixWorld.getMaxScaleOnAxis();
      if (p.touch) {
        v1.copy(q.tip).applyMatrix4(inv);
        const z = v1.z * sc, m = 0.02 / sc;
        if (Math.abs(v1.x) < p.w / 2 + m && Math.abs(v1.y) < p.h / 2 + m && z < 0.16 && z > -0.07) {
          if (z < near) near = z;
          if (z < 0.055) { bp = p; bt = 0; touch = true; bx = v1.x; by = v1.y; near = z; break; }
        }
      }
      if (!p.ray || (p.rayFor && !p.rayFor(q.h))) continue;
      v1.copy(q.o).applyMatrix4(inv); v2.copy(q.d).transformDirection(inv);
      if (v2.z > -1e-3 || v1.z < 0) continue;
      const t = -v1.z / v2.z, x = v1.x + v2.x * t, y = v1.y + v2.y * t, d = t * sc;
      if (d < Math.min(bt, 14) && Math.abs(x) < p.w / 2 && Math.abs(y) < p.h / 2 && (!p.hgt || (0.5 - y / p.h) * p.H < p.hgt)) { bp = p; bt = d; bx = x; by = y; }
    }
    q.touch = touch; q.near = near;
    if (!bp) return null;
    q.t = bt; q.x = (bx / bp.w + 0.5) * bp.W; q.y = (0.5 - by / bp.h) * bp.H;
    return bp;
  }
  function hotAt(p, x, y) { for (let i = p.hot.length - 1; i >= 0; i--) { const r = p.hot[i]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r; } return null; }
  function fire(q, p) {
    const r = q.hot;
    q.press = 1;
    if (p.down && p.down(q.x, q.y, q)) return true;            // 지도처럼 스스로 다루는 판
    if (!r || r.off) { if (r) { U.snd('hover'); G.haptic(HK(q.h), 0.15, 15); } return !!r; }
    G.haptic(HK(q.h), 0.75, 35);
    if (r.drag) { q.drag = r; r.drag(q.x, q.y); p.dirty = true; return true; }
    U.snd('click');
    U.lastHand = q.h;
    if (r.act) r.act(q);
    p.dirty = true; p.at = -9;
    return true;
  }
  const HK = (h) => (h === 'R' ? 'right' : 'left');            // G.haptic은 구실로 부른다: right 총 든 손, left 지도 든 손
  U.hk = HK;
  /* 가리키기와 누르기. I는 xr.js의 입력(G.xrIn 또는 멈춘 동안 스스로 읽은 것). 쓴 단추는 I.use에 적는다 */
  let doneF = -1;
  U.input = function (dt, I) {
    if (doneF === G.now) return;                               // 한 프레임에 한 번만
    doneF = G.now;
    hands(dt);
    if (U.tab && U.tab.pre) U.tab.pre(I);
    for (const h of HANDS) {
      const q = PT[h], tk = h === 'R' ? 'rt' : 'lt', sk = h === 'R' ? 'rstick' : 'lstick';
      if (q.wait > 0) q.wait -= dt;
      const was = q.p, p = q.c && !U.off ? (q.drag && I.now[tk] && !q.touch ? was && (find(q), was) : find(q)) : null;
      q.p = p;
      const r = p ? hotAt(p, q.x, q.y) : null;
      if (r !== q.hot && !q.drag) {
        if (r && !r.off && (p !== was || !q.hot || r.id !== q.hot.id || r.x !== q.hot.x || r.y !== q.hot.y)) { q.lift = 0; if (!r.flat) { G.haptic(HK(h), 0.22, 12); U.snd('hover'); } }
        q.hot = r;
      }
      if (!p) { q.drag = null; q.was = 9; q.press = 0; continue; }
      if (q.touch) {                                           // 손끝: 판을 지나 들어가는 순간 눌린다
        if (q.near < 0.004 && q.was >= 0.004 && q.wait <= 0) { q.wait = 0.22; fire(q, p); }
        else if (q.near < 0.012 && q.drag) { q.drag.drag(q.x, q.y); p.dirty = true; }
        if (q.near >= 0.012) q.drag = null;
        q.press = G.clamp(1 - q.near / 0.05, 0, 1); q.was = q.near;
        if (p.held && q.near < 0.012) p.held(q.x, q.y, q); else if (p.free) p.free(q);
      } else {
        q.was = 9;
        if (I.now[tk]) {
          if (I.hit(tk)) { if (fire(q, p)) I.use[tk] = true; }
          else if (q.drag) { q.drag.drag(q.x, q.y); p.dirty = true; }
          else if (p.held) p.held(q.x, q.y, q);
          q.press = Math.min(1, q.press + dt * 14);
        } else { q.drag = null; q.press = Math.max(0, q.press - dt * 9); if (p.free) p.free(q); }
      }
      const sx = h === 'R' ? I.rx : I.lx, sy = h === 'R' ? I.ry : I.ly;
      if (p.scroll && (Math.abs(sx) > 0.25 || Math.abs(sy) > 0.25)) { p.scroll(sx, sy, dt, q); I.use[sk] = true; }
      else if (p.scroll && p.stick) I.use[sk] = true;          // 판을 보는 동안은 스틱이 몸을 돌리지 않는다
    }
  };
  G.vrPointing = () => !!(PT.R.p && !PT.R.touch && PT.R.p.block !== false);

  /* ── 찍어 내는 글자와 도형 ── 큰 그림 한 장(2048×1024)에 도형·숫자를 미리 그려 두고, 새 글은 빈칸에 그 조각만 올린다 */
  const AW = 2048, AH = 1024, TOP = 208, cells = {}, rows = [], strs = { s: new Map(), m: new Map(), i: new Map(), g: new Map() }, pads = {};
  let atlas, ready = false, budget = 0;
  const HT = { s: 44, m: 60, i: 64, g: 64 };                   // 칸 높이: s 작은 글(글자 30px), m 큰 글(42px), i 그림, g 총 옆모습(너비 192)
  function shapes() {
    const c = document.createElement('canvas'); c.width = AW; c.height = AH;
    const g = c.getContext('2d');
    let x = 2;
    const put = (n, w, h, fn) => { g.save(); g.translate(x, 2); fn(g, w, h); g.restore(); cells[n] = { u0: x / AW, v0: 2 / AH, u1: (x + w) / AW, v1: (2 + h) / AH, w: w, h: h }; x += w + 6; };
    const W = '#ffffff';
    put('box', 16, 16, (g) => { g.fillStyle = W; g.fillRect(-2, -2, 20, 20); });
    cells.box = { u0: 6 / AW, v0: 6 / AH, u1: 12 / AW, v1: 12 / AH, w: 6, h: 6 };
    put('plate', 64, 64, (g) => { g.fillStyle = W; U.rr(g, 0, 0, 64, 64, 20); g.fill(); });
    put('frame', 64, 64, (g) => { g.strokeStyle = W; g.lineWidth = 6; U.rr(g, 4, 4, 56, 56, 17); g.stroke(); });
    put('disc', 64, 64, (g) => { g.fillStyle = W; g.beginPath(); g.arc(32, 32, 31, 0, 6.2832); g.fill(); });
    put('ring', 96, 96, (g) => { g.lineWidth = 15; g.strokeStyle = 'rgba(0,0,0,0.7)'; g.beginPath(); g.arc(48, 48, 38, 0, 6.2832); g.stroke(); g.strokeStyle = W; g.lineWidth = 8; g.stroke(); });
    put('tick', 24, 64, (g) => { g.lineCap = 'round'; g.lineWidth = 18; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.beginPath(); g.moveTo(12, 11); g.lineTo(12, 53); g.stroke(); g.lineWidth = 9; g.strokeStyle = W; g.stroke(); });
    put('tri', 64, 64, (g) => { g.lineJoin = 'round'; g.beginPath(); g.moveTo(32, 9); g.lineTo(55, 54); g.lineTo(32, 43); g.lineTo(9, 54); g.closePath(); g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.stroke(); g.fillStyle = W; g.fill(); });
    put('arw', 64, 64, (g) => { g.lineJoin = 'round'; g.beginPath(); g.moveTo(32, 5); g.lineTo(52, 31); g.lineTo(39.5, 31); g.lineTo(39.5, 58); g.lineTo(24.5, 58); g.lineTo(24.5, 31); g.lineTo(12, 31); g.closePath(); g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.stroke(); g.fillStyle = W; g.fill(); });      // 어느 쪽인지 가리키는 화살표: 자루가 있어 비스듬히 돌려도 어디가 머리인지 안다
    put('dia', 64, 64, (g) => { g.lineJoin = 'round'; g.beginPath(); g.moveTo(32, 7); g.lineTo(57, 32); g.lineTo(32, 57); g.lineTo(7, 32); g.closePath(); g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.stroke(); g.fillStyle = W; g.fill(); });
    put('seg', 20, 48, (g) => { g.lineCap = 'butt'; g.fillStyle = W; U.rr(g, 1, 1, 18, 46, 5); g.fill(); });
    put('arc', 256, 96, (g) => {                               // 맞은 방향: 가운데가 굵은 활 모양과 안쪽 화살촉
      g.translate(128, 250); g.lineCap = 'round';
      for (const k of [0, 1]) { g.strokeStyle = k ? W : 'rgba(0,0,0,0.7)'; g.lineWidth = k ? 14 : 26; g.beginPath(); g.arc(0, 0, 218, -Math.PI / 2 - 0.46, -Math.PI / 2 + 0.46); g.stroke(); }
      g.fillStyle = W; g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, -246); g.lineTo(30, -205); g.lineTo(-30, -205); g.closePath(); g.stroke(); g.fill();
    });
    put('glow', 128, 128, (g) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.35, 'rgba(255,255,255,0.32)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    /* 숫자: 너비가 같은 글꼴이라 자리마다 하나씩 붙이면 된다 */
    g.font = '700 60px ' + FM; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    x = 2;
    for (const ch of '0123456789/:.-+%') {
      g.lineWidth = 12; g.strokeStyle = 'rgba(8,11,13,0.9)'; g.strokeText(ch, x + 24, 188); g.fillStyle = W; g.fillText(ch, x + 24, 188);
      cells['#' + ch] = { u0: x / AW, v0: 134 / AH, u1: (x + 48) / AW, v1: 204 / AH, w: 48, h: 70 }; x += 52;
    }
    atlas = new THREE.CanvasTexture(c); atlas.flipY = false; atlas.generateMipmaps = false; atlas.minFilter = THREE.LinearFilter; atlas.encoding = THREE.sRGBEncoding; atlas.anisotropy = 2;
    U.atlas = atlas; U.cells = cells;
  }
  let nextY = TOP;
  function room(w, h) {                                        // 줄마다 왼쪽부터 채운다. 가득 차면 모두 비우고 다시 채운다(지금 보이는 글은 곧 다시 올라온다)
    for (const r of rows) if (r.h === h && r.x + w <= AW) { const x = r.x; r.x += w; return [x, r.y]; }
    if (nextY + h > AH) { for (const k in strs) strs[k].clear(); rows.length = 0; nextY = TOP; U.wipes = (U.wipes || 0) + 1; }
    rows.push({ y: nextY, h: h, x: w }); nextY += h;
    return [0, nextY - h];
  }
  function cell(style, key, paintFn, wide) {
    const M = strs[style];
    let c = M.get(key);
    if (c) return c;
    if (budget <= 0 || !ready) return null;
    budget--;
    const h = HT[style], w = Math.min(AW, Math.ceil(wide / 64) * 64), id = w + 'x' + h;
    let pad = pads[id];
    if (!pad) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; pad = pads[id] = { g: cv.getContext('2d'), t: new THREE.CanvasTexture(cv) }; pad.t.encoding = THREE.sRGBEncoding; }
    pad.g.clearRect(0, 0, w, h); paintFn(pad.g, w, h);
    const at = room(w, h);
    v2d.set(at[0], at[1]); G.renderer.copyTextureToTexture(v2d, pad.t, atlas);
    c = { u0: at[0] / AW, v0: (at[1] + 0.5) / AH, u1: (at[0] + wide) / AW, v1: (at[1] + h - 0.5) / AH, w: wide, h: h };
    M.set(key, c); U.ups = (U.ups || 0) + 1;
    return c;
  }
  const v2d = new THREE.Vector2();
  let ruler = null;
  const SZ = { s: 30, m: 42 };
  U.str = function (style, text) {                             // 글 한 줄의 조각(아직 못 올렸으면 null)
    const M = strs[style].get(text);
    if (M) return M;
    if (!ruler) ruler = document.createElement('canvas').getContext('2d');
    const z = SZ[style], f = (style === 'm' ? '800 ' : '700 ') + z + 'px ' + FB;
    ruler.font = f;
    const w = Math.min(AW - 64, Math.ceil(ruler.measureText(text).width) + 14);
    return cell(style, text, (g, cw, h) => { g.font = f; g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round'; g.lineWidth = z * 0.24; g.strokeStyle = 'rgba(8,11,13,0.88)'; g.strokeText(text, 7, h * 0.53); g.fillStyle = '#ffffff'; g.fillText(text, 7, h * 0.53); }, w);
  };
  U.icon = (kind) => strs.i.get(kind) || cell('i', kind, (g) => { g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 7; U.ic(g, kind, 32, 32, 50, '#ffffff'); U.ic(g, kind, 32, 32, 50, '#ffffff'); }, 64);

  U.side3 = (id) => strs.g.get(id) || cell('g', id, (g) => U.gun(g, id, 0, 1, 192), 192);      // 총 옆모습(3:1)

  /* 사각형 묶음. 자리는 틀(F: 원점 3, 오른쪽 3, 위 3)에 얹어 적는다. 원점은 머리 자리(B.o)에서 잰 값이라 섬 끝에서도 떨리지 않는다 */
  const base = new THREE.Vector3();
  function Batch(max, depth, order) {
    const pos = new Float32Array(max * 12), uv = new Float32Array(max * 8), col = new Float32Array(max * 16), idx = new Uint16Array(max * 6), g = new THREE.BufferGeometry();
    for (let i = 0; i < max; i++) { const a = i * 4, b = i * 6; idx[b] = a; idx[b + 1] = a + 3; idx[b + 2] = a + 1; idx[b + 3] = a + 1; idx[b + 4] = a + 3; idx[b + 5] = a + 2; }
    const at = (arr, n) => { const t = new THREE.BufferAttribute(arr, n); t.setUsage(THREE.DynamicDrawUsage); return t; };
    const pa = at(pos, 3), ua = at(uv, 2), ca = at(col, 4);
    g.setAttribute('position', pa); g.setAttribute('uv', ua); g.setAttribute('color', ca); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setDrawRange(0, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true, transparent: true, depthTest: depth, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.renderOrder = order; m.name = 'vr-batch'; m.visible = false; G.scene.add(m);
    const B = { mesh: m, n: 0, max: max };
    B.q = function (F, x, y, w, h, c, k, a, rot) {
      if (!c || B.n >= max || a <= 0.003) return;
      let i = B.n * 12, j = B.n * 8, e = B.n * 16; B.n++;
      const hw = w / 2, hh = h / 2, cs = rot ? Math.cos(rot) : 1, sn = rot ? Math.sin(rot) : 0;
      for (let n = 0; n < 4; n++) {
        const lx = n === 0 || n === 3 ? -hw : hw, ly = n < 2 ? hh : -hh, X = x + lx * cs - ly * sn, Y = y + lx * sn + ly * cs;
        pos[i++] = F[0] + F[3] * X + F[6] * Y; pos[i++] = F[1] + F[4] * X + F[7] * Y; pos[i++] = F[2] + F[5] * X + F[8] * Y;
        uv[j++] = n === 0 || n === 3 ? c.u0 : c.u1; uv[j++] = n < 2 ? c.v0 : c.v1;
        col[e++] = k[0]; col[e++] = k[1]; col[e++] = k[2]; col[e++] = a;
      }
    };
    B.flush = function () {
      m.visible = B.n > 0;
      if (B.n) { m.position.copy(base); g.setDrawRange(0, B.n * 6); pa.updateRange.count = B.n * 12; ua.updateRange.count = B.n * 8; ca.updateRange.count = B.n * 16; pa.needsUpdate = ua.needsUpdate = ca.needsUpdate = true; }
      B.last = B.n; B.n = 0;
    };
    return B;
  }
  const nine = { u0: 0, v0: 0, u1: 0, v1: 0 };
  /* 모서리가 둥근 판(9조각). name: plate 채운 판, frame 테두리 */
  U.plate = function (B, F, x, y, w, h, r, k, a, name) {
    const c = cells[name || 'plate'], du = (c.u1 - c.u0) * 0.34, dv = (c.v1 - c.v0) * 0.34;
    r = Math.min(r, w / 2, h / 2);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      if (name === 'frame' && i === 1 && j === 1) continue;
      const cw = i === 1 ? w - r * 2 : r, ch = j === 1 ? h - r * 2 : r;
      if (cw <= 0 || ch <= 0) continue;
      nine.u0 = i === 0 ? c.u0 : i === 1 ? c.u0 + du : c.u1 - du; nine.u1 = i === 0 ? c.u0 + du : i === 1 ? c.u1 - du : c.u1;
      nine.v0 = j === 0 ? c.v0 : j === 1 ? c.v0 + dv : c.v1 - dv; nine.v1 = j === 0 ? c.v0 + dv : j === 1 ? c.v1 - dv : c.v1;
      B.q(F, x + (i === 0 ? -w / 2 + r / 2 : i === 1 ? 0 : w / 2 - r / 2), y + (j === 0 ? h / 2 - r / 2 : j === 1 ? 0 : -h / 2 + r / 2), cw, ch, nine, k, a, 0);
    }
  };
  /* 글 한 줄: H는 글자 크기(칸 높이가 아니라 글자). al 0 왼쪽 맞춤, 0.5 가운데, 1 오른쪽. 그린 너비를 돌려준다 */
  U.say = function (B, F, x, y, H, text, k, a, al, style) {
    style = style || (H > 1.35 ? 'm' : 's');
    const c = U.str(style, text);
    if (!c) return 0;
    const h = (H * HT[style]) / SZ[style], w = (h * c.w) / c.h;
    B.q(F, x + w * (0.5 - (al || 0)), y, w, h, c, k, a, 0);
    return w;
  };
  U.wide = function (H, text, style) { style = style || (H > 1.35 ? 'm' : 's'); const c = U.str(style, text); return c ? (H * c.w) / SZ[style] : 0; };
  /* 정수(또는 분:초)를 숫자 조각으로. 글자 높이 H */
  const digs = new Int8Array(8);
  U.num = function (B, F, x, y, H, n, k, a, al, pad) {
    n = Math.max(0, Math.round(n));
    let m = 0;
    do { digs[m++] = n % 10; n = (n / 10) | 0; } while (n > 0 && m < 7);
    while (pad && m < pad) digs[m++] = 0;
    const w = H * 0.82, tot = w * m;
    let X = x - tot * (al || 0) + w / 2;
    for (let i = m - 1; i >= 0; i--) { B.q(F, X, y, H * 1.05, H * 1.53, cells[DK[digs[i]]], k, a, 0); X += w; }
    return tot;
  };
  const DK = '0123456789'.split('').map((d) => '#' + d);
  U.sym = function (B, F, x, y, H, ch, k, a) { B.q(F, x, y, H * 1.05, H * 1.53, cells[ch], k, a, 0); };
  U.time = function (B, F, x, y, H, s, k, a) { s = Math.max(0, Math.ceil(s)); const m = (s / 60) | 0, w = U.num(B, F, x, y, H, m, k, a, 0); U.sym(B, F, x + w + H * 0.28, y, H, '#:', k, a); U.num(B, F, x + w + H * 0.56, y, H, s % 60, k, a, 0, 2); return w + H * 2.2; };
  /* 색(선형 값). 자주 쓰는 것은 이름으로 */
  const cache = {};
  U.rgb = function (hex) { let c = cache[hex]; if (!c) { const v = parseInt(hex.slice(1), 16); c = cache[hex] = G.hexRGB(v); } return c; };
  const K = (U.K = { paper: U.rgb('#f3ead7'), white: [1, 1, 1], ink: U.rgb('#0e1316'), ember: U.rgb('#f2542d'), amber: U.rgb('#ffc861'), blue: U.rgb('#9ccfff'), dim: U.rgb('#b9b2a2'), hot: U.rgb('#ff8a5c') });

  /* 틀 만들기: 길이 1이 눈에서 1도가 되게 한다(글자 크기를 각도로 적는다) */
  const DEG = Math.tan(Math.PI / 180);
  U.F = () => new Float64Array(9);
  U.face = function (F, x, y, z, unit) {                       // (x, y, z)에서 나를 보는 틀. unit이 없으면 1도
    let nx = P.hx - x, ny = P.hy - y, nz = P.hz - z;
    const d = Math.hypot(nx, ny, nz) || 1, s = unit || d * DEG * U.opt('vrText');
    nx /= d; ny /= d; nz /= d;
    let rx = nz, rz = -nx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;       // 오른쪽 = 위 × 앞
    F[0] = x - base.x; F[1] = y - base.y; F[2] = z - base.z; F[3] = rx * s; F[4] = 0; F[5] = rz * s;
    F[6] = (ny * rz) * s; F[7] = (nz * rx - nx * rz) * s; F[8] = (-ny * rx) * s;
    return d;
  };
  /* 물체에 붙는 틀: 행렬 M의 (lx, ly, lz)에서 오른쪽·위 방향(물체 기준)을 따른다 */
  U.onto = function (F, M, lx, ly, lz, rx, ry, rz, ux, uy, uz) {
    v1.set(lx, ly, lz).applyMatrix4(M); const e = M.elements;
    F[0] = v1.x - base.x; F[1] = v1.y - base.y; F[2] = v1.z - base.z;
    F[3] = e[0] * rx + e[4] * ry + e[8] * rz; F[4] = e[1] * rx + e[5] * ry + e[9] * rz; F[5] = e[2] * rx + e[6] * ry + e[10] * rz;
    F[6] = e[0] * ux + e[4] * uy + e[8] * uz; F[7] = e[1] * ux + e[5] * uy + e[9] * uz; F[8] = e[2] * ux + e[6] * uy + e[10] * uz;
  };

  /* ── 뒤따라오는 자리 ── 머리에 붙지 않는다: 고개를 조금 돌리는 동안은 제자리에 있고, 많이 돌리면 천천히 따라온다 */
  const LZ = (U.lazy = { yaw: 0, pitch: 0, go: false, rig: 0, x: 0, y: 1.6, z: 0, on: false });
  function lazy(dt) {
    const hy = Math.atan2(P.fx, P.fz), hp = Math.asin(G.clamp(v1.setFromMatrixColumn(G.camera.matrixWorld, 2).y * -1, -1, 1)), R = G.rig;
    G.camera.getWorldPosition(v2);
    if (!LZ.on) { LZ.on = true; LZ.yaw = hy; LZ.pitch = 0; LZ.rig = R.rotation.y; }
    LZ.yaw += R.rotation.y - LZ.rig; LZ.rig = R.rotation.y;    // 몸을 끊어 돌리면 그만큼 같이 돈다(휩쓸려 오지 않게)
    const dy = G.angDiff(LZ.yaw, hy), dp = G.clamp(hp, -0.6, 0.5) - LZ.pitch;
    if (Math.abs(dy) > 0.3 || Math.abs(dp) > 0.42) LZ.go = true; else if (Math.abs(dy) < 0.04 && Math.abs(dp) < 0.25) LZ.go = false;
    if (LZ.go) { const k = 1 - Math.exp(-4.2 * dt); LZ.yaw += dy * k; if (Math.abs(dp) > 0.25) LZ.pitch += dp * k; }
    LZ.x = v2.x; LZ.z = v2.z; LZ.y += (v2.y - LZ.y) * (Math.abs(v2.y - LZ.y) > 0.4 ? 1 : 1 - Math.exp(-7 * dt));
  }
  /* 뒤따라오는 자리에서 yaw(오른쪽 +)·pitch(위 +)도 비낀 곳, 1.5 m 앞 */
  U.at = function (F, yaw, pitch, dist) {
    const a = LZ.yaw - (yaw * Math.PI) / 180, b = LZ.pitch + (pitch * Math.PI) / 180, d = dist || 1.5, c = Math.cos(b);
    U.face(F, LZ.x + Math.sin(a) * c * d, LZ.y + Math.sin(b) * d, LZ.z + Math.cos(a) * c * d);
  };

  /* ── 알림 ── 눈 아래쪽(-17도)에 두 줄까지. 같은 종류가 잇따르면 앞의 것을 밀어 올린다 */
  const TK = { pick: ['v_plus', K.paper], kill: ['v_kill', K.amber], knock: ['v_kill', K.amber], zone: ['v_storm', K.amber], dead: ['v_warn', K.hot], warn: ['v_warn', K.amber], tip: ['v_hand', K.blue] };
  const toasts = [], TF = U.F();
  G.vrToast = function (text, kind) {
    if (!G.inVR) return;
    text = String(text);
    if (/▸/.test(text) || (kind === 'zone' && G.now - hushT < 2.5)) return;      // 처치 소식은 낮은 줄에, 구역·투하 소식은 큰 경보에 이미 나온다
    if (P.down && /^(쓰러졌다|기절했다|동료가 일으켜)/.test(text)) return;      // 가운데 판이 이미 말한다
    if (G.sq.revTarget && /일으켜 (세움|세웁니다|세우는 중)/.test(text)) return;      // 쓰러진 동료 위의 고리에 같은 말과 나아간 정도가 떠 있다
    const last = toasts[toasts.length - 1], head = text.split(' · ')[0];
    if (last && (last.s === text || (last.head === head && head !== text))) { last.s = text; last.t = G.now; return; }      // 진행률처럼 같은 말이 이어지면 그 자리에서 바뀐다
    toasts.push({ s: text, head: head, k: TK[kind] || TK.pick, t: G.now, t0: G.now, y: -1.6 });
    if (toasts.length > 3) toasts.shift();
  };
  let hushT = -9;
  U.hush = function () { hushT = G.now; for (let i = toasts.length - 1; i >= 0; i--) if (toasts[i].k === TK.zone) toasts.splice(i, 1); };
  U.toasts = toasts;
  G.on('over', () => { toasts.length = 0; });                // '기어가세요' 같은 앞 상황의 말이 결과판에 남지 않게
  function drawToasts(dt) {
    while (toasts.length && G.now - toasts[0].t > 2.8) toasts.shift();
    if (!toasts.length || U.quiet) return;                     // 바퀴를 고르는 동안은 비켜 준다
    const D = U.dial;                                          // 차 계기가 떠 있으면 그 바로 위(차마다 계기의 높이가 다르다)
    if (G.vrBagOpen) U.bagTop(TF, 0.265); else if (U.tab && U.tab.see) U.tab.above(TF);
    else if (D && P.vehicle && G.now - D.t < 0.1) { U.face(TF, P.hx + D.x, P.hy + D.y, P.hz + D.z); for (let i = 0; i < 3; i++) TF[i] += TF[6 + i] * 5.6; }
    else U.at(TF, 0, P.down ? -20.5 : U.front ? -5.6 - (Math.atan(0.05 + 0.3 * U.opt('vrText')) * 180) / Math.PI : -17);      // 쓰러졌을 때는 '쓰러졌다' 판 아래로, 결과판이 서 있으면 그 아래로
    for (let i = toasts.length - 1, n = 0; i >= 0; i--, n++) {
      const q = toasts[i], a = Math.min(1, (G.now - q.t0) * 7) * G.clamp((2.8 - (G.now - q.t)) * 3, 0, 1) * (n ? 0.8 : 1), y = n * 2.25;
      q.y += (y - q.y) * (1 - Math.exp(-14 * dt));
      const w = U.wide(1.25, q.s, 's');
      if (!w) continue;
      U.plate(U.Bo, TF, 0, q.y, w + 3.1, 2.05, 0.6, K.ink, 0.8 * a);
      U.Bo.q(TF, -w / 2 - 0.45, q.y, 1.7, 1.7, U.icon(q.k[0]), q.k[1], a, 0);
      U.say(U.Bo, TF, -w / 2 + 0.6, q.y - 0.02, 1.25, q.s, n ? K.paper : K.white, a, 0, 's');
    }
  }

  /* ── 가리킨 단추가 떠오른다 ── 판의 그 부분을 한 장 더 띄워 올리고 테를 두른다(캔버스는 다시 그리지 않는다) */
  const LF = U.F();
  function mkLift(q) {
    const geo = new THREE.PlaneGeometry(1, 1), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: all[0] ? all[0].tex : null, transparent: true, fog: false, toneMapped: false, depthWrite: false }));
    m.visible = false; m.renderOrder = 21; m.frustumCulled = false; m.name = 'vr-lift'; G.scene.add(m); q.m = m; q.sr = null;
  }
  function lifts(dt) {
    for (const h of HANDS) {
      const q = PT[h], p = q.p, r = q.hot, on = !!(p && r && p.open);
      if (!q.m) mkLift(q);
      q.m.visible = on && !r.flat && !r.off;
      if (!p) continue;
      q.lift += (1 - q.lift) * (1 - Math.exp(-18 * dt));
      p.mesh.updateWorldMatrix(true, false);
      const M = p.mesh.matrixWorld, sx = p.w / p.W, z = r && !r.flat && !r.off ? 0.013 * q.lift * (1 - 0.85 * q.press) : 0.0015;
      if (on) {
        const cx = (r.x + r.w / 2 - p.W / 2) * sx, cy = (p.H / 2 - r.y - r.h / 2) * sx, w = r.w * sx, hh = r.h * sx;
        if (q.m.visible) {
          if (q.sr !== r) { q.sr = r; const u = q.m.geometry.attributes.uv, u0 = r.x / p.W, u1 = (r.x + r.w) / p.W, v0 = 1 - r.y / p.H, v1 = 1 - (r.y + r.h) / p.H; u.setXY(0, u0, v0); u.setXY(1, u1, v0); u.setXY(2, u0, v1); u.setXY(3, u1, v1); u.needsUpdate = true; }
          q.m.material.map = p.tex;
          q.m.matrixAutoUpdate = false; q.m.matrix.makeScale(w * 1.012, hh * 1.012, 1).setPosition(cx, cy, z).premultiply(M); q.m.matrixWorldNeedsUpdate = true;
          q.m.renderOrder = p.mesh.renderOrder + 1;
        }
        if (!r.off) { U.onto(LF, M, cx, cy, z + 0.0015, 1, 0, 0, 0, 1, 0); U.plate(U.Bz, LF, 0, 0, w * 1.012 + 0.006, hh * 1.012 + 0.006, Math.min(0.02, hh * 0.3), K.amber, 0.95, 'frame'); }
      }
      if (!q.touch) {                                          // 가리킨 점: 고리와 가운데 점(누르면 조여든다)
        const cx = (q.x - p.W / 2) * sx, cy = (p.H / 2 - q.y) * sx, s = Math.max(0.012, q.t * 0.017) / p.mesh.matrixWorld.getMaxScaleOnAxis();
        U.onto(LF, M, cx, cy, z + 0.004, 1, 0, 0, 0, 1, 0);
        U.Bz.q(LF, 0, 0, s * (1.5 - 0.6 * q.press), s * (1.5 - 0.6 * q.press), cells.ring, K.paper, 0.95, 0); U.Bz.q(LF, 0, 0, s * 0.34, s * 0.34, cells.disc, K.ember, 1, 0);
      }
    }
  }

  /* ── 맨 앞에 그리는 판 ── 결과·멈춤·지켜보기 판은 어디에 서든 다 읽혀야 한다. 나뭇잎은 빛줄기로 알 수 없으므로 앞을 가린 것 위에 덮어 그린다.
     깊이를 늘 새로 적으며 그리고(그 자리의 깊이가 판의 깊이가 된다) 두 손은 그다음에 그리므로, 손은 여전히 판 앞에서는 보이고 판 뒤로 들어가면 가려진다.
     재질의 transparent만 바꾸는 것은 그리는 차례를 바꿀 뿐 셰이더를 다시 만들지 않는다 */
  U.front = false;
  function order(m, on) { if (!m) return; m.renderOrder = on ? 45 : 0; if (m.material) m.material.transparent = on; }
  function front() {
    const p = U.menu, on = !!(p && p.open && p.top && p.top());
    if (on === U.front) return;
    U.front = on; p.mesh.material.depthFunc = on ? THREE.AlwaysDepth : THREE.LessEqualDepth; p.mesh.material.depthWrite = on;
    for (const h of HANDS) { order(PT[h].fing, on); const g = G.vrh && G.vrh[h].glove; if (g) { order(g.mesh, on); order(g.fore, on); order(g.upper, on); } }
  }
  /* 머리에서 (x, y, z)를 보는 눈길이 열려 있는 메뉴를 지나는가(이름표가 판의 글을 덮지 않게) */
  U.behind = function (x, y, z) {
    const p = U.menu, q = wing.m; if (!p || !p.open || !p.mesh.visible) return false;
    return hits(p.mesh, x, y, z, p.w / 2 + 0.12, p.h / 2 + 0.06, p.h / 2 - p.h * (p.hgt ? p.hgt / p.H : 1) - 0.16) || (!!q && q.visible && hits(q, x, y, z, wing.w / 2 + 0.05, wing.h / 2 + 0.05, -wing.h / 2 - 0.16));
  };
  function hits(m, x, y, z, hw, up, dn) {
    inv.copy(m.matrixWorld).invert(); v1.set(P.hx, P.hy, P.hz).applyMatrix4(inv); v2.set(x, y, z).applyMatrix4(inv).sub(v1);
    if (v2.z > -1e-4) return false;
    const t = -v1.z / v2.z, X = v1.x + v2.x * t, Y = v1.y + v2.y * t;
    return Math.abs(X) < hw && Y < up && Y > dn;
  }

  /* 빈손의 빛줄기: 판을 가리킬 때만 검지 끝에서 나온다 */
  const beam = {};
  function ray() {
    for (const h of HANDS) {
      const q = PT[h], b = beam[h], on = !!(q.p && !q.touch) && (h === 'L' || !G.gun.visible || G.gun.parent === G.camera);      // 총을 들고 있으면 총이 빛줄기를 쏜다(xrhud.js)
      b.visible = on;
      if (!on) continue;
      b.position.copy(q.tip); v2.copy(q.o).addScaledVector(q.d, q.t); b.lookAt(v2); b.scale.set(1, 1, Math.max(0.02, q.tip.distanceTo(v2) - 0.01));
    }
  }

  /* ── 손끝 ── 손이 누를 수 있는 판에 다가가면 총을 거두고 검지를 편 손을 보인다 */
  function pointing(h, dt) {
    const q = PT[h], at = (G.vrBagOpen && U.bagAhead && U.bagAhead(q)) || !!(q.p && q.touch) || q.near < 0.15 || !!(q.p && q.p.close && q.t < 0.9) || G.paused || (h === 'R' && G.state === 'over');      // 손목판·배낭은 가까워서 총이 글을 가린다: 가리키기만 해도 거둔다. 판이 끝난 뒤(결과·지켜보기)에도 빈손이다
    q.linger = at ? 0.25 : Math.max(0, (q.linger || 0) - dt); const near = q.linger > 0 && !!q.c;
    if (near !== !!q.point) { q.point = near; U.setBusy(h, near ? 'panel' : ''); if (!near && U.busy(h) === 'panel') U.setBusy(h, ''); if (G.vrPointPose) G.vrPointPose(h, near); }
    if (!q.fing) return;
    const show = near && !!q.c && (!G.vrPointPose || G.paused);      // 멈춘 동안은 손을 맡은 파일도 쉬므로 여기서 두 손을 다 그린다
    if (G.paused && G.vrh && G.vrh.root) G.vrh.root.visible = false;
    if (show && q.fing.parent !== q.c) q.c.add(q.fing);
    q.fing.visible = show; q.fing.scale.x = side(h) === 'left' ? 1 : -1;
    if (h === 'R' && near && G.gun && (!G.vrPointPose || G.paused)) G.gun.visible = false;
    if (h === 'L' && show) { if (G.offGlove) G.offGlove.visible = false; if (G.offFist) G.offFist.visible = false; }
  }
  function fingers() {
    if (!G.fingerParts || !G.handBuild) return;
    const F = G.fingerParts, GL = 0x2a2a2c, SL = 0x4d5340;
    const hand = [['sph', GL, 0, -0.024, 0.004, 0.041, 0.027, 0.042], ['sph', GL, 0.002, -0.014, 0.058, 0.03, 0.021, 0.03]].concat(F([0.03, -0.026, 0.012], [0.026, -0.044, -0.02], [0.006, -0.05, -0.034], 0.0115));
    [-0.03, -0.01, 0.01].forEach((x, k) => { hand.push.apply(hand, F([x, -0.018, -0.03], [x, -0.05, -0.026], [x * 0.9, -0.05, 0.002], k ? 0.0098 : 0.0088)); });
    hand.push.apply(hand, F([0.022, -0.016, -0.032], [0.012, -0.017, -0.068], [0.001, -0.02, -0.097], 0.0098));      // 검지는 앞으로 편다
    for (const h of HANDS) {
      const m = new THREE.Mesh(G.handBuild([['box', 0x1c1c1e, 0, 0.003, 0.034, 0.078, 0.008, 0.028]], hand.concat([['bone', SL, 0, -0.014, 0.06, 0, -0.06, 0.28, 0.04, 0.05]])), G.offGlove ? G.offGlove.material : new THREE.MeshLambertMaterial({ vertexColors: true }));
      m.visible = false; PT[h].fing = m;
    }
    if (G.dressHands) G.dressHands();
  }

  /* ── 멈춘 동안의 입력 ── 혼자 하는 판을 멈추면 xr.js가 쉬므로 단추를 스스로 읽는다 */
  const raw = { now: {}, prev: {}, lx: 0, ly: 0, rx: 0, ry: 0, use: {}, hit: (k) => !!raw.now[k] && !raw.prev[k], up: (k) => !raw.now[k] && !!raw.prev[k] };
  U.poll = function () {
    const s = G.renderer.xr.getSession(), t = raw.prev;
    raw.prev = raw.now; raw.now = t; for (const k in t) t[k] = false;
    raw.lx = raw.ly = raw.rx = raw.ry = 0; raw.use = {};
    if (s) for (const src of s.inputSources) {
      const gp = src.gamepad;
      if (!gp) continue;
      const R = src.handedness === side('R'), b = gp.buttons, on = (i) => !!(b[i] && b[i].pressed), ax = gp.axes, x = (ax.length >= 4 ? ax[2] : ax[0]) || 0, y = (ax.length >= 4 ? ax[3] : ax[1]) || 0;
      if (R) { raw.rx = x; raw.ry = y; t.rt = on(0) || !!(b[0] && b[0].value > 0.5); t.rg = on(1); t.rs = on(3); t.a = on(4); t.b = on(5); } else { raw.lx = x; raw.ly = y; t.lt = on(0); t.lg = on(1); t.ls = on(3); t.x = on(4); t.y = on(5); }
    }
    return raw;
  };

  /* ── 시작과 매 프레임 ── */
  G.initXRUI = function () {
    shapes();
    U.Bz = Batch(420, true, 45.5); U.Bo = Batch(560, false, 46);  // 앞의 것은 물체에 가려진다(손에 든 표시), 뒤의 것은 늘 보인다(알림·표식)
    const lg = new THREE.BoxGeometry(0.0022, 0.0022, 1); lg.translate(0, 0, -0.5); lg.rotateY(Math.PI);
    const lm = new THREE.MeshBasicMaterial({ color: 0x9ccfff, transparent: true, opacity: 0.4, fog: false, depthWrite: false, toneMapped: false });
    for (const h of HANDS) { const b = (beam[h] = new THREE.Mesh(lg, lm)); b.visible = false; b.frustumCulled = false; G.scene.add(b); }
    G.initXRHud();
    for (const f of ['initXRTab', 'initXRBag', 'initXRWheel', 'initXRMenu', 'initXRGuide']) if (G[f]) G[f]();
    fingers();
    const buzz = G.haptic; G.haptic = function (hand, power, ms) { const k = U.opt('vrHaptic'); if (k > 0) buzz(hand, Math.min(1, power * k), ms); };      // 설정한 진동 세기
    G.xrTake.unshift(function (dt, I) { U.input(dt, I); for (const f of U.takes) f(dt, I); });      // 바퀴·판이 단추를 가장 먼저 본다
    G.on('init', () => { ready = true; budget = 40; for (const s of ['0초', '재장전', '빈 탄창', '단발', '연사', '점사']) U.str('s', s); });
    G.on('xr', (on) => { LZ.on = false; toasts.length = 0; if (!on) { for (const p of all) if (!p.keep) U.open(p, false); G.paused = false; U.quiet = false; for (const h of HANDS) { U.setBusy(h, ''); beam[h].visible = false; if (PT[h].fing) PT[h].fing.visible = false; PT[h].p = null; PT[h].linger = 0; } for (const o of G.scene.children) if (/^vr-/.test(o.name)) o.visible = false; G.hudOff(); } });      // 헤드셋을 벗으면 화면에 남기지 않는다
  };
  U.takes = [];                                                // (dt, I): 배낭·바퀴·손목판이 단추를 받는 자리
  U.ticks = [];                                                // (dt): 매 프레임 그리기
  G.updateXRUI = function (dt) {
    base.set(P.hx, P.hy, P.hz); budget = 5;
    if (G.paused && (G.solo || !G.net.on)) { const I = U.poll(); U.input(dt, I); for (const f of U.takes) f(dt, I); }
    else if (G.state === 'over' || G.state === 'lobby') { U.input(dt, G.xrIn); for (const f of U.takes) f(dt, G.xrIn); }      // 이 두 화면에서는 xrTake가 불리지 않는다
    G.camera.updateMatrixWorld(true);
    lazy(dt);
    pointing('R', dt); pointing('L', dt); front();
    G.updateXRHud(dt);
    for (const f of U.ticks) f(dt);
    drawToasts(dt); lifts(dt); ray(); paint();
    U.Bz.flush(); U.Bo.flush();
  };
})();
