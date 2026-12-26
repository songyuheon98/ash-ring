/* 잿빛 고리 · mapdraw — 바탕 지도 위에 격자, 지명, 폭풍과 다음 구역, 낙하 구역, 보급, 총성, 분대원, 차, 핀, 발자취, 나를 겹쳐 그린다.
   큰 지도(mapbig.js), 미니맵, VR 손목 지도(G.drawMap)가 모두 이 그림 하나를 쓴다. 뜻은 색이 아니라 모양·무늬·글자로 가른다.
   매 프레임 부르므로 새 물건을 만들지 않는다(글자 너비·숫자 글·무늬·부채꼴은 만들어 두고 돌려 쓴다) */
(function () {
  'use strict';
  const G = window.G, SIZE = G.cfg.SIZE, HALF = SIZE / 2, INK = '#14222b', TAU = 6.2832;
  const FB = "'Gothic A1','Malgun Gothic','Apple SD Gothic Neo',sans-serif", FM = "'Martian Mono',Consolas,monospace";

  /* ── 보는 자리 ── 땅의 (cx, cz)가 화면의 (ox, oy)에 오고, 1 m가 k 픽셀, rot만큼 돌아 있다. U는 표식 크기의 단위(나를 그리는 화살촉의 반 길이), F는 글자 크기의 단위(큰 지도에서는 글자만 더 크다) */
  let g = null, W = 0, H = 0, ox = 0, oy = 0, cx = 0, cz = 0, k = 1, rot = 0, co = 1, si = 0, U = 10, F = 10, P = null;
  const X = (x, z) => ox + ((x - cx) * co - (z - cz) * si) * k, Y = (x, z) => oy + ((x - cx) * si + (z - cz) * co) * k;
  const X1 = (x) => ox + (x - cx) * k, Y1 = (z) => oy + (z - cz) * k, S1 = (m) => m * k;      // 돌리지 않은 그림에서만: 좌표 하나씩
  const turn = (vx, vz) => Math.atan2(vx * co - vz * si, -(vx * si + vz * co));               // 땅의 방향 → 화면에서 위를 0으로 한 각

  /* 지도의 임자: 보통은 나. 쓰러진 뒤 관전할 때는 따라다니는 사람 */
  const Q = { hx: 0, hz: 0, y: 0, fx: 0, fz: 1, who: null };
  G.mapMe = function () {
    const p = G.player, s = G.state === 'over' ? G.spec : null;
    Q.who = s;
    if (s) { Q.hx = s.x; Q.hz = s.z; Q.y = s.y; Q.fx = Math.sin(s.yaw); Q.fz = Math.cos(s.yaw); } else { Q.hx = p.hx; Q.hz = p.hz; Q.y = p.y; Q.fx = p.fx; Q.fz = p.fz; }
    return Q;
  };

  /* ── 글자 ── 같은 글과 숫자는 만들어 둔 것을 다시 쓴다 */
  const fonts = new Map(), METER = [], CLOCK = [], NUM = [];
  function font(px, w, mono) { const key = (px | 0) * 100 + (w / 100) * 2 + (mono ? 1 : 0); let f = fonts.get(key); if (!f) fonts.set(key, (f = w + ' ' + (px | 0) + 'px ' + (mono ? FM : FB))); g.font = f; }
  const meters = (d) => { let n = Math.max(0, Math.round(d)); if (n >= 1000) n = Math.round(n / 50) * 50; else if (n > 100) n = Math.round(n / 5) * 5; return METER[n] || (METER[n] = n < 1000 ? n + ' m' : (n / 1000).toFixed(n % 100 ? 2 : 1) + ' km'); };
  const clock = (s) => { const n = Math.max(0, Math.ceil(s)); return CLOCK[n] || (CLOCK[n] = ((n / 60) | 0) + ':' + ('0' + (n % 60)).slice(-2)); };
  const num = (n) => NUM[n + 500] || (NUM[n + 500] = (n > 0 ? '+' : '') + n);
  G.mapText = { meters: meters, clock: clock };
  function word(s, x, y, light, w) { g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = light ? 'rgba(16,26,32,0.92)' : 'rgba(238,241,232,0.94)'; g.fillStyle = light ? '#ffffff' : INK; g.strokeText(s, x, y); g.fillText(s, x, y); }

  /* ── 돌려 쓰는 무늬 ── 폭풍 빗금과 시야 부채꼴 */
  const hatch = new Map(), cones = new Map();
  function stormFill() {
    const p = Math.max(8, Math.round(U * 1.7));
    let h = hatch.get(p);
    if (!h) {
      const c = document.createElement('canvas'), q = c.getContext('2d');
      c.width = c.height = p; q.fillStyle = 'rgba(206,72,40,0.27)'; q.fillRect(0, 0, p, p);
      q.strokeStyle = 'rgba(20,30,38,0.36)'; q.lineWidth = Math.max(1, p / 8);
      q.beginPath(); for (let i = -1; i < 2; i++) { q.moveTo(i * p - 2, -2); q.lineTo((i + 1) * p + 2, p + 2); } q.stroke();
      hatch.set(p, (h = q.createPattern(c, 'repeat')));
    }
    return h;
  }
  function cone(x, y, a, r, half, mate) {                       // 보는 쪽 부채꼴: 끝으로 갈수록 옅다
    const key = Math.round(r) * 2 + (mate ? 1 : 0);
    let c = cones.get(key);
    if (!c) {
      c = document.createElement('canvas'); c.width = c.height = Math.ceil(r * 2);
      const q = c.getContext('2d'), m = c.width / 2, gr = q.createRadialGradient(m, m, 0, m, m, m), rgb = mate ? '95,178,255' : '255,255,255';
      gr.addColorStop(0, 'rgba(' + rgb + ',0.75)'); gr.addColorStop(0.55, 'rgba(' + rgb + ',0.34)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
      q.fillStyle = gr; q.beginPath(); q.moveTo(m, m); q.arc(m, m, m, -Math.PI / 2 - half, -Math.PI / 2 + half); q.closePath(); q.fill();
      q.strokeStyle = 'rgba(20,34,43,0.35)'; q.lineWidth = 1; q.stroke();
      if (cones.size > 24) cones.clear();
      cones.set(key, c);
    }
    g.save(); g.translate(x, y); g.rotate(a); g.drawImage(c, -r, -r, r * 2, r * 2); g.restore();
  }

  /* ── 격자 ── 한 칸 200 m(가로 A~L, 세로 1~12). 확대하면 100 m, 50 m 잔금이 더 나온다. 이름은 화면 가장자리에 늘 붙어 있다 */
  function gridLines(step, skip) {
    const r = rot ? Math.hypot(W, H) / k : 0, x0 = Math.max(-HALF, rot ? cx - r : cx - ox / k), x1 = Math.min(HALF, rot ? cx + r : cx + (W - ox) / k), z0 = Math.max(-HALF, rot ? cz - r : cz - oy / k), z1 = Math.min(HALF, rot ? cz + r : cz + (H - oy) / k);
    g.beginPath();
    for (let i = Math.ceil((x0 + HALF) / step); i * step - HALF <= x1; i++) { if (skip && i % skip === 0) continue; const v = i * step - HALF, a = X(v, z0), b = X(v, z1), s = rot ? 0 : Math.round(a) + 0.5 - a; g.moveTo(a + s, Y(v, z0)); g.lineTo(b + s, Y(v, z1)); }
    for (let i = Math.ceil((z0 + HALF) / step); i * step - HALF <= z1; i++) { if (skip && i % skip === 0) continue; const v = i * step - HALF, a = Y(x0, v), b = Y(x1, v), s = rot ? 0 : Math.round(a) + 0.5 - a; g.moveTo(X(x0, v), a + s); g.lineTo(X(x1, v), b + s); }
    g.stroke();
  }
  const LET = 'ABCDEFGHIJKLMNOP'.split(''), DIG = LET.map((c, i) => String(i + 1));
  function grid(labels) {
    const n = G.GRID, step = SIZE / n, cell = step * k;
    if (cell > U * 26) { g.strokeStyle = 'rgba(20,34,43,0.13)'; g.lineWidth = 1; gridLines(step / 4, 2); }
    if (cell > U * 11) { g.strokeStyle = 'rgba(20,34,43,0.17)'; g.lineWidth = 1; gridLines(step / 2, 2); }
    g.strokeStyle = 'rgba(20,34,43,0.33)'; g.lineWidth = Math.max(1, U / 11); gridLines(step, 0);
    if (!labels) return;
    const f = Math.max(9, F * 0.62), lw = f / 3.6;
    font(f, 700, true); g.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const c = -HALF + (i + 0.5) * step, x = X1(c), y = Y1(c), l = X1(c - step / 2), t = Y1(c - step / 2);
      g.textAlign = 'center'; if (x > -cell / 2 && x < W + cell / 2) word(LET[i], G.clamp(x, Math.min(f, l + cell - f), Math.max(W - f, l + f)), f * 0.95, false, lw);
      g.textAlign = 'left'; if (y > -cell / 2 && y < H + cell / 2) word(DIG[i], f * 0.5, G.clamp(y, Math.min(f * 2.5, t + cell - f), Math.max(H - f, t + f)), false, lw);
    }
    if (cell > U * 38) {                                        // 많이 확대하면 칸 이름을 칸 왼쪽 위에도 적는다
      g.textAlign = 'left'; g.textBaseline = 'top'; font(f * 0.95, 700, true);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = X1(-HALF + i * step), y = Y1(-HALF + j * step); if (x > -cell && x < W && y > -cell && y < H) { REF[i * n + j] = REF[i * n + j] || LET[i] + DIG[j]; word(REF[i * n + j], x + f * 0.4, y + f * 0.35, false, lw * 0.8); } }
    }
  }
  const REF = [];

  /* ── 지명 ── 값진 곳부터 놓고, 먼저 놓은 이름과 겹치면 자리를 바꿔 보고 그래도 겹치면 뺀다(확대하면 나온다). 이름 아래 마름모 셋은 물자 등급: 찬 것이 많을수록 좋다 */
  const boxes = [], order = [], wide = new Map(), SPOT = [[0, -1], [0, 1], [0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, -2], [0, 2], [1, -2], [-1, -2], [1, 2], [-1, 2]];      // SPOT: 이름을 놓아 볼 자리 [옆, 위아래]
  let bn = 0;
  const rank = (p) => p.tier * 2 + (p.big ? 1 : 0);
  function box(a, b, c, d) { let q = boxes[bn]; if (!q) q = boxes[bn] = [0, 0, 0, 0]; q[0] = a; q[1] = b; q[2] = c; q[3] = d; bn++; }
  function hits(a, b, c, d) { for (let i = 0; i < bn; i++) { const q = boxes[i]; if (Math.abs(q[0] - a) < q[2] + c && Math.abs(q[1] - b) < q[3] + d) return true; } return false; }
  function width(s, big) { let v = wide.get(s); if (!v) { font(100, big ? 800 : 700); v = g.measureText(s).width / 100; if (G.chartVer > 1) wide.set(s, v); } return v; }
  function pips(x, y, n, s) {
    g.lineJoin = 'miter'; g.lineWidth = Math.max(1, s * 0.34);
    for (let i = 0; i < 3; i++) {
      const a = x + (i - 1) * s * 2.35;
      g.beginPath(); g.moveTo(a, y - s); g.lineTo(a + s, y); g.lineTo(a, y + s); g.lineTo(a - s, y); g.closePath();
      g.strokeStyle = 'rgba(238,241,232,0.94)'; g.lineWidth = Math.max(2, s * 0.95); g.stroke();
      g.fillStyle = i < n ? INK : 'rgba(238,241,232,0.95)'; g.strokeStyle = INK; g.lineWidth = Math.max(1, s * 0.3); g.fill(); g.stroke();
    }
  }
  function reserve() {                                          // 핀·위험 표시·내 자리는 글자가 가리지 않게 비워 둔다
    if (G.pins) for (let i = 0; i < G.pins.length; i++) { const q = G.pins[i]; box(X(q.x, q.z) + U * 0.9, Y(q.x, q.z) - U * 1.2, U * 2, U * 1.3); }
    if (G.dangers) for (let i = 0; i < G.dangers.length; i++) { const q = G.dangers[i]; box(X(q.x, q.z), Y(q.x, q.z) + U * 0.3, U * 0.9, U * 1.1); }
    box(X(Q.hx, Q.hz), Y(Q.hx, Q.hz), U, U);
  }
  function names(tight) {
    if (order.length !== G.POI.length) { order.length = 0; for (const p of G.POI) order.push(p); order.sort((a, b) => rank(b) - rank(a)); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (tight && G.state !== 'title') reserve();
    if (tight) { box(W - U * 4, H - U * 1.2, U * 4.6, U * 1.2); box(W - U * 1.4, U * 2.2, U * 1.2, U * 2.2); }      // 방위표와 축척 자리
    const near = G.clamp(1 + 0.15 * Math.log2((k * SIZE) / (U * 84)), 1, 1.5);      // 확대할수록 이름도 조금씩 커진다
    for (let i = 0; i < order.length; i++) {
      const p = order[i], x = X(p.x, p.z), y = Y(p.x, p.z), f = Math.round(F * (p.big ? 0.88 : p.tier > 1 ? 0.76 : 0.7) * near);
      if (x < -60 || y < -40 || x > W + 60 || y > H + 40) continue;
      const tw = width(p.name, p.big) * f * 0.5 + f * 0.2, th = f * 0.8, R = Math.min((p.r || 12) * k * 0.55, U * 2.6);
      let tx = tight ? G.clamp(x, tw + 2, W - tw - 2) : x;
      let ty = 0, ok = false;
      for (let q = 0; q < (tight ? SPOT.length : 3) && !ok; q++) {        // 자리: 위, 아래, 가운데. 큰 지도는 비켜난 자리도 본다(값진 곳의 이름이 빠지는 것보다 낫다)
        const s = SPOT[q];
        if (s[0]) tx = G.clamp(x + s[0] * tw, tw + 2, W - tw - 2); else if (tight) tx = G.clamp(x, tw + 2, W - tw - 2);
        ty = y + (s[1] < 0 ? -R - f * (s[1] < -1 ? 1.35 : 0.7) : s[1] > 0 ? R + f * (s[1] > 1 ? 1.4 : 0.75) : 0); ok = !(tight && (ty - th < f * 1.3 || ty + th > H)) && !hits(tx, ty + f * 0.24, tw, th);
      }
      if (!ok) continue;
      box(tx, ty + f * 0.24, tw, th);      // 글자와 그 아래 마름모까지
      font(f, p.big ? 800 : 700); word(p.name, tx, ty, false, f / 3.4);
      pips(tx, ty + f * 0.8, p.tier, f * 0.2);
    }
    if (k * SIZE > U * 80 && G.mapPeaks) {                       // 봉우리: 세모와 높이
      const f = Math.max(9, F * 0.58);
      font(f, 700, true); g.textAlign = 'left';
      for (let i = 0; i < G.mapPeaks.length; i++) {
        const p = G.mapPeaks[i], x = X(p.x, p.z), y = Y(p.x, p.z);
        if (x < 0 || y < 0 || x > W || y > H || hits(x + f, y, f * 1.6, f * 0.6)) continue;
        box(x + f, y, f * 1.6, f * 0.6);
        g.beginPath(); g.moveTo(x, y - f * 0.5); g.lineTo(x + f * 0.5, y + f * 0.4); g.lineTo(x - f * 0.5, y + f * 0.4); g.closePath(); g.lineWidth = f / 4; g.strokeStyle = 'rgba(238,241,232,0.94)'; g.stroke(); g.fillStyle = '#5a4632'; g.fill();
        word(p.t || (p.t = String(p.h)), x + f * 0.75, y + f * 0.05, false, f / 4);
      }
    }
  }
  /* 방위표와 축척 */
  function scale() {
    let m = 200;
    while (m * k > U * 9 && m > 10) m = m === 200 ? 100 : m === 100 ? 50 : m === 50 ? 20 : 10;
    const bar = m * k, q = U * 0.74, x = W - q * 1.9;
    g.fillStyle = INK; g.strokeStyle = 'rgba(236,240,232,0.9)'; g.lineWidth = q / 3; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x, q * 1.9); g.lineTo(x + q * 0.5, q * 3.4); g.lineTo(x, q * 3.05); g.lineTo(x - q * 0.5, q * 3.4); g.closePath(); g.stroke(); g.fill();
    font(q * 0.95, 700, true); g.textAlign = 'center'; g.textBaseline = 'middle'; word('N', x, q * 4.3, false, q / 3);
    g.fillStyle = INK; g.fillRect(W - q - bar, H - q, bar, q / 5); g.fillRect(W - q - bar, H - q * 1.3, q / 9, q * 0.5); g.fillRect(W - q - q / 9, H - q * 1.3, q / 9, q * 0.5);
    word(meters(m), W - q - bar / 2, H - q * 1.9, false, q / 3);
  }

  /* ── 폭풍 ── 지금 원 바깥은 빗금, 다음 구역은 흰 띠를 두른 점선. 내 자리에서 구역까지 가장 짧은 길과 거리·달리는 시간 */
  const dash = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], NO = [];
  const dashed = (i, a, b) => { dash[i][0] = a; dash[i][1] = b; g.setLineDash(dash[i]); };
  /* 큰 원은 화면에 걸친 만큼만 긋는다(점선은 원 둘레에 붙어 있게 시작 자리를 맞춘다). 화면에 닿지 않으면 false */
  function ring(x, y, r) {
    const nx = G.clamp(x, 0, W) - x, ny = G.clamp(y, 0, H) - y;
    if (Math.hypot(nx, ny) > r + U || Math.hypot(Math.max(Math.abs(x), Math.abs(W - x)), Math.max(Math.abs(y), Math.abs(H - y))) < r - U) return false;
    const d = Math.hypot(W, H) * 0.62;
    g.beginPath(); g.lineDashOffset = 0;
    if (r < d * 1.2) g.arc(x, y, r, 0, TAU);
    else { const a = Math.atan2(H / 2 - y, W / 2 - x), h = Math.min(Math.PI, (d / r) * 1.7); g.arc(x, y, r, a - h, a + h); g.lineDashOffset = (a - h) * r; }
    return true;
  }
  const ALONG = [0.5, 0.36, 0.64, 0.24, 0.78];
  G.runTime = (d) => d / (G.cfg.RUN * (G.speedK ? G.speedK() : 1));      // 달려서 걸리는 시간(초)
  function storm(mini, text) {
    const Z = G.zone, x = X(Z.cx, Z.cz), y = Y(Z.cx, Z.cz), r = Z.r * k;
    const far = Math.max(Math.hypot(x, y), Math.hypot(x - W, y), Math.hypot(x, y - H), Math.hypot(x - W, y - H));
    if (far > r) {
      g.beginPath(); g.rect(0, 0, W, H); g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU, true); g.fillStyle = stormFill(); g.fill('evenodd');
    }
    g.setLineDash(NO); g.strokeStyle = 'rgba(20,34,43,0.75)'; g.lineWidth = Math.max(3, U * 0.36);
    if (ring(x, y, r)) { g.stroke(); g.strokeStyle = '#ff7a4a'; g.lineWidth = Math.max(1.6, U * 0.18); g.stroke(); }
    if (Z.state === 'done') return;
    const nx = X(Z.ncx, Z.ncz), ny = Y(Z.ncx, Z.ncz), nr = Z.nr * k;
    g.strokeStyle = 'rgba(20,34,43,0.8)'; g.lineWidth = Math.max(2.6, U * 0.34);
    if (ring(nx, ny, nr)) { g.stroke(); dashed(0, U * 0.8, U * 0.5); g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1.4, U * 0.19); g.stroke(); g.setLineDash(NO); }
    g.lineDashOffset = 0;
    const dx = Z.ncx - Q.hx, dz = Z.ncz - Q.hz, d = Math.hypot(dx, dz), out = d - Z.nr;
    if (((G.state === 'play' && P.alive && !P.ride) || Q.who) && out > 2) {
      const q = out / d, ex = Q.hx + dx * q, ez = Q.hz + dz * q, ax = X(Q.hx, Q.hz), ay = Y(Q.hx, Q.hz), bx = X(ex, ez), by = Y(ex, ez);
      g.strokeStyle = 'rgba(20,34,43,0.6)'; g.lineWidth = Math.max(2.4, U * 0.3); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
      dashed(1, U * 0.45, U * 0.45); g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1.2, U * 0.14); g.stroke(); g.setLineDash(NO);
      g.beginPath(); g.arc(bx, by, U * 0.3, 0, TAU); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = INK; g.lineWidth = Math.max(1, U * 0.12); g.stroke();
      let t = 0.5;                                              // 다른 표식과 겹치면 길을 따라 옮긴다
      if (text) for (const e of ALONG) if (!hits(ax + (bx - ax) * e, ay + (by - ay) * e - F * 0.8, F * 4.4, F * 0.6)) { t = e; break; }
      const mx = ax + (bx - ax) * t, my = ay + (by - ay) * t;
      if (text && Math.hypot(bx - ax, by - ay) > U * 5 && mx > U * 4 && mx < W - U * 4 && my > U * 2 && my < H - U * 2) {
        if (rt.d !== Math.round(out)) { rt.d = Math.round(out); rt.s = meters(out) + ' · 달려서 ' + clock(G.runTime(out)); }
        font(F * 0.74, 800); g.textAlign = 'center'; g.textBaseline = 'middle'; word(rt.s, mx, my - F * 0.8, true, F * 0.26); box(mx, my - F * 0.8, F * 4.4, F * 0.6);
      }
    }
    if (text) {                                                 // 원마다 무엇인지와 남은 시간
      font(F * 0.74, 800); g.textAlign = 'center'; g.textBaseline = 'middle';
      const s = clock(Z.t);
      if (rt.t !== s || rt.p !== Z.state) { rt.t = s; rt.p = Z.state; rt.a = Z.state === 'wait' ? '다음 구역 · 수축까지 ' + s : '다음 구역 · 수축 끝까지 ' + s; }
      const up = ny - nr - U * 0.75, ty = up > U * 1.6 ? up : ny + nr + U * 0.9;
      if (nr > U * 1.5 && nx > 0 && nx < W && ty > U * 1.6 && ty < H - U) { const tx = G.clamp(nx, F * 6, W - F * 6); word(rt.a, tx, ty, true, F * 0.26); box(tx, ty, F * 5.4, F * 0.6); }
    }
  }
  const rt = { d: -1, s: '', t: '', p: '', a: '' };

  /* 화산탄 낙하 구역: 폭풍과 반대로 기운 빗금, 흰 테(경보 중에는 점선), 떨어지는 바위 그림, 남은 초 */
  const barTxt = { k: '', s: '' };
  function drawBarrage(small) {
    const B = G.barrage, x = X(B.x, B.z), y = Y(B.x, B.z), r = B.r * k, q = U * (small ? 1.5 : 1.25), gap = U * (small ? 1.2 : 0.9), bx = G.clamp(x, q * 2, W - q * 2), by = G.clamp(y, q * 2, H - q * 2);
    if (x + r < 0 || y + r < 0 || x - r > W || y - r > H) return;
    g.save();
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = 'rgba(20,34,43,0.3)'; g.fill();
    g.save(); g.clip();
    for (let j = 0; j < 2; j++) {                                // 어두운 줄 위에 밝은 줄: 어떤 땅 위에서도 보인다
      g.strokeStyle = j ? 'rgba(255,244,214,0.85)' : 'rgba(20,34,43,0.7)'; g.lineWidth = Math.max(1, U * 0.12) * (j ? 1 : 2.6);
      g.beginPath();
      for (let i = -r; i < r * 3; i += gap) { g.moveTo(x - r + i, y - r); g.lineTo(x - r + i - r * 2, y + r); }
      g.stroke();
    }
    g.restore();
    for (let j = 0; j < 2; j++) {
      if (j && B.warn) dashed(2, U * 0.85, U * 0.56); else g.setLineDash(NO);
      g.strokeStyle = j ? '#ffffff' : INK; g.lineWidth = Math.max(2, U * 0.2) * (j ? 1 : 2);
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    }
    g.setLineDash(NO); g.lineCap = g.lineJoin = 'round';
    for (let j = 0; j < 2; j++) {                                // 바위와 비스듬한 꼬리 세 줄
      g.strokeStyle = j ? '#ffd76a' : INK; g.lineWidth = q * (j ? 0.17 : 0.42);
      g.beginPath();
      g.moveTo(bx + q * 0.15, by - q * 0.55); g.lineTo(bx + q * 0.75, by - q * 1.35); g.moveTo(bx + q * 0.45, by - q * 0.3); g.lineTo(bx + q * 1.25, by - q * 1.2); g.moveTo(bx + q * 0.6, by); g.lineTo(bx + q * 1.35, by - q * 0.72);
      g.stroke();
    }
    g.beginPath();
    for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.3, e = q * (i % 2 ? 0.52 : 0.66); g.lineTo(bx - q * 0.15 + Math.cos(a) * e, by + q * 0.15 + Math.sin(a) * e); }
    g.closePath(); g.fillStyle = INK; g.strokeStyle = '#ffffff'; g.lineWidth = q * 0.15; g.fill(); g.stroke();
    const s = Math.ceil(B.left), key = (small ? 's' : B.warn ? 'w' : 'o') + s;      // 남은 초(큰 지도에는 무슨 시간인지도 적는다)
    if (barTxt.k !== key) { barTxt.k = key; barTxt.s = small ? s + '초' : (B.warn ? '화산탄 낙하까지 ' : '화산탄 낙하 중 ') + s + '초'; }
    font(small ? U * 1.6 : F * 0.8, 800); g.textAlign = 'center'; g.textBaseline = 'top'; word(barTxt.s, bx, by + q * 0.95, true, U * 0.32);
    g.restore();
  }

  /* ── 표식 모양 ── */
  const cvPoly = (p, x, y, s) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) { if (i) g.lineTo(x + p[i] * s, y + p[i + 1] * s); else g.moveTo(x + p[0] * s, y + p[1] * s); } g.closePath(); };
  const put = (fill, edge, w) => { g.lineJoin = 'round'; g.strokeStyle = edge; g.lineWidth = w; g.stroke(); g.fillStyle = fill; g.fill(); };
  const DIA = [0, -1, 1, 0, 0, 1, -1, 0], TRI = [0, -1, 1, 0.8, -1, 0.8], DOWN = [0, 1, -1, -0.8, 1, -0.8], ARROW = [0, -1, 0.62, 0.7, 0, 0.35, -0.62, 0.7], TIP = [0, -1.75, 0.62, -0.85, -0.62, -0.85];
  const OCT = [-0.42, -1, 0.42, -1, 1, -0.42, 1, 0.42, 0.42, 1, -0.42, 1, -1, 0.42, -1, -0.42];
  /* 핀 머리: 분대 번호마다 모양이 다르다(1 동그라미, 2 네모, 3 육각형, 4 방패). 끝이 가리키는 자리 */
  const SQR = [-0.86, -0.86, 0.86, -0.86, 0.86, 0.86, -0.86, 0.86], HEX = [0, -1.08, 0.95, -0.54, 0.95, 0.54, 0, 1.08, -0.95, 0.54, -0.95, -0.54], SHI = [-0.9, -0.9, 0, -1.12, 0.9, -0.9, 0.84, 0.3, 0, 1.12, -0.84, 0.3];
  function head(n, x, y, s) { if (n === 2) cvPoly(SQR, x, y, s); else if (n === 3) cvPoly(HEX, x, y, s); else if (n === 4) cvPoly(SHI, x, y, s); else { g.beginPath(); g.arc(x, y, s, 0, TAU); } }
  function badge(q, x, y, s) {
    const mine = q.mine, C = G.pal();
    head(q.n, x, y, s * 1.18); g.fillStyle = INK; g.fill(); if (mine) { g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1.4, s * 0.22); g.stroke(); }
    head(q.n, x, y, s * 0.94); g.fillStyle = mine ? '#ffd65c' : C.mate; g.fill();
    font(Math.max(8, s * 1.35), 800); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(DIG[(q.n || 1) - 1], x, y + s * 0.08);
  }
  G.pinBadge = function (ctx, n, mine, x, y, s) { const o = g; g = ctx; tmpPin.n = n; tmpPin.mine = mine; badge(tmpPin, x, y, s); g = o; };      // 다른 화면(나침반·세계 표식)에서 같은 모양을 쓸 때
  const tmpPin = { n: 1, mine: true };
  function pin(q, text) {
    const x = X(q.x, q.z), y = Y(q.x, q.z), s = U * 0.72, t = y - s * 2.1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - s * 0.72, t + s * 0.6); g.lineTo(x + s * 0.72, t + s * 0.6); g.closePath(); put(q.mine ? '#ffd65c' : G.pal().mate, INK, Math.max(2, s * 0.36));
    g.beginPath(); g.arc(x, y, Math.max(1.5, s * 0.2), 0, TAU); g.fillStyle = INK; g.fill();
    badge(q, x, t, s);
    if (text) { font(F * 0.74, 800); g.textAlign = 'left'; g.textBaseline = 'middle'; word(q.mine ? meters(Math.hypot(q.x - P.hx, q.z - P.hz)) : q.who, x + s * 1.5, t, true, F * 0.25); }
  }
  function vehicle(x, y, s, a, hollow) {                        // 위에서 본 차: 몸통과 앞유리, 바퀴 넷
    g.save(); g.translate(x, y); g.rotate(a);
    if (hollow) { g.beginPath(); g.rect(-s * 0.56, -s, s * 1.12, s * 2); g.strokeStyle = 'rgba(238,241,232,0.85)'; g.lineWidth = Math.max(2, s * 0.6); g.stroke(); g.strokeStyle = 'rgba(20,34,43,0.8)'; g.lineWidth = Math.max(1, s * 0.22); g.stroke(); }
    else {
      g.fillStyle = INK; g.fillRect(-s * 0.84, -s * 0.8, s * 1.68, s * 0.5); g.fillRect(-s * 0.84, s * 0.34, s * 1.68, s * 0.5);
      g.beginPath(); g.rect(-s * 0.6, -s * 1.08, s * 1.2, s * 2.16); put('#ffffff', INK, Math.max(1.4, s * 0.26)); g.fillStyle = INK; g.fillRect(-s * 0.42, -s * 0.5, s * 0.84, s * 0.42);
    }
    g.restore();
  }

  /* ── 분대원 ── 만들어 둔 목록을 다시 채운다 */
  const mates = [];
  function gather() {
    mates.length = 0;
    if (!G.sq.on) return;
    for (let i = 0; i < G.bots.length; i++) { const b = G.bots[i]; if (b.team === P.team && b.alive && !b.hide && b !== Q.who) mates.push(b); }
    if (!G.solo) for (let i = 0; i < G.others.length; i++) { const b = G.others[i]; if (b.team === P.team && b.alive && !b.hide && b !== Q.who) mates.push(b); }
  }
  function drawMates(text) {
    const C = G.pal();
    bn = 0; box(X(Q.hx, Q.hz), Y(Q.hx, Q.hz), U * 0.8, U * 0.8);      // 여기부터는 분대원 이름끼리만 겹침을 본다
    for (let i = 0; i < mates.length; i++) {
      const m = mates[i], x = X(m.x, m.z), y = Y(m.x, m.z), r = U * 0.55;
      if (x < -U || y < -U || x > W + U || y > H + U || (P.ride && Math.abs(m.x - Q.hx) + Math.abs(m.z - Q.hz) < 40)) continue;      // 비행선에 같이 탄 사람은 빼 둔다
      if (m.down) G.plusMark(g, x, y, r * 1.35, C.down, INK);
      else {
        const vx = Math.sin(m.yaw), vz = Math.cos(m.yaw);
        cone(x, y, turn(vx, vz), U * 3, 0.6, true);
        g.beginPath(); g.arc(x, y, r, 0, TAU); put('#3d8fe0', '#ffffff', Math.max(1.6, U * 0.24)); g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r + U * 0.12, 0, TAU); g.stroke();
      }
      const dy = Math.round(m.y - Q.y);
      if (Math.abs(dy) >= 4 && (G.state === 'play' || Q.who)) {            // 나보다 높은 데 있으면 위 세모, 낮으면 아래 세모와 높이 차이(m)
        const s = U * 0.3, tx = x + r * 1.9, ty = y - r * 0.2;
        cvPoly(dy > 0 ? TRI : DOWN, tx, ty, s); put('#ffffff', INK, Math.max(1.6, s * 0.7));
        if (Math.abs(dy) < 400) { font(Math.max(8, U * 0.55), 800); g.textAlign = 'left'; g.textBaseline = 'middle'; word(num(dy), tx + s * 1.5, ty, true, U * 0.2); }
      }
      if (text) {                                               // 가까이 모여 있으면 이름을 아래로 줄 세운다
        const f = F * 0.72, tw = width(m.name, true) * f * 0.5 + f * 0.2;
        let ty = y + r + f * 0.8;
        for (let q = 0; q < 4 && hits(x, ty, tw, f * 0.5); q++) ty += f * 1.05;
        box(x, ty, tw, f * 0.5);
        font(f, 800); g.textAlign = 'center'; g.textBaseline = 'middle'; word(m.name, x, ty, true, F * 0.25);
      }
    }
  }
  /* 화면 밖의 것은 가장자리에: 모양은 그대로 두고 바깥쪽을 가리키는 뾰족한 끝과 거리를 붙인다 */
  const E = { x: 0, y: 0, a: 0, out: false }, slot = new Float32Array(32);
  let sn = 0;
  function edge(wx, wz, pad) {
    const x = X(wx, wz), y = Y(wx, wz), dx = x - ox, dy = y - oy;
    E.x = x; E.y = y; E.out = x < pad || y < pad || x > W - pad || y > H - pad;
    if (!E.out) return false;
    let t = 1e9;
    if (dx) t = Math.min(t, ((dx > 0 ? W - pad : pad) - ox) / dx);
    if (dy) t = Math.min(t, ((dy > 0 ? H - pad : pad) - oy) / dy);
    E.x = ox + dx * t; E.y = oy + dy * t; E.a = Math.atan2(dx, -dy);
    /* 같은 쪽에 여럿이면 가장자리를 따라 비켜 놓는다 */
    const side = E.x < pad + 1 || E.x > W - pad - 1, gap = pad * 1.3, w = side ? (E.y > H / 2 ? -1 : 1) : E.x > W / 2 ? -1 : 1;
    for (let q = 0; q < 6; q++) {
      let i = 0;
      while (i < sn && (Math.abs(slot[i] - E.x) >= gap || Math.abs(slot[i + 1] - E.y) >= gap)) i += 2;
      if (i >= sn) break;
      if (side) E.y = slot[i + 1] + w * gap; else E.x = slot[i] + w * gap;
    }
    if (sn < 30) { slot[sn++] = E.x; slot[sn++] = E.y; }
    return true;
  }
  function point(s) { g.save(); g.translate(E.x, E.y); g.rotate(E.a); cvPoly(TIP, 0, 0, s); put('#ffffff', INK, Math.max(1.4, s * 0.3)); g.restore(); }
  function edgeText(d, s) { font(Math.max(8, F * 0.68), 800); g.textBaseline = 'middle'; g.textAlign = E.x > W * 0.6 ? 'right' : E.x < W * 0.4 ? 'left' : 'center'; const h = g.textAlign === 'right' ? -1 : g.textAlign === 'left' ? 1 : 0; word(meters(d), E.x + h * s * 1.5, h ? E.y : E.y + (E.y > H / 2 ? -s * 1.9 : s * 1.9), true, U * 0.22); }
  function edges() {
    sn = 0;
    const pad = U * 1.35, Z = G.zone, s = U * 0.62;
    if (((G.state === 'play' && P.alive) || Q.who) && Z.state !== 'done') {   // 다음 구역: 흰 고리
      const dx = Z.ncx - Q.hx, dz = Z.ncz - Q.hz, d = Math.hypot(dx, dz), o = d - Z.nr;
      if (o > 2 && edge(Q.hx + (dx * o) / d, Q.hz + (dz * o) / d, pad)) { point(s); g.beginPath(); g.arc(E.x, E.y, s * 0.72, 0, TAU); g.fillStyle = INK; g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1.6, s * 0.36); g.stroke(); edgeText(o, s); }
    }
    for (let i = 0; i < mates.length; i++) {
      const m = mates[i];
      if (!edge(m.x, m.z, pad)) continue;
      point(s);
      if (m.down) G.plusMark(g, E.x, E.y, s * 1.1, G.pal().down, INK); else { g.beginPath(); g.arc(E.x, E.y, s * 0.8, 0, TAU); put('#3d8fe0', '#ffffff', Math.max(1.4, s * 0.34)); }
    }
    const L = G.pins;
    if (L) for (let i = 0; i < L.length; i++) { const q = L[i]; if (edge(q.x, q.z, pad)) { point(s * 1.15); badge(q, E.x, E.y, s * 0.92); if (q.mine) edgeText(Math.hypot(q.x - P.hx, q.z - P.hz), s); } }
  }

  /* 내가 걸어온 길: 점선. 차·비행선으로 껑충 뛴 곳은 잇지 않는다 */
  function trail() {
    const T = G.mapTrail;
    if (!T || T.n < 2) return;
    g.beginPath();
    for (let i = 0, on = false; i < T.n; i++) {
      const j = ((T.at - T.n + i + T.max) % T.max) * 2, a = T.p[j], b = T.p[j + 1];
      if (a !== a) { on = false; continue; }
      if (on) g.lineTo(X(a, b), Y(a, b)); else g.moveTo(X(a, b), Y(a, b));
      on = true;
    }
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,34,43,0.55)'; g.lineWidth = Math.max(2.4, U * 0.3); g.stroke();
    dashed(3, 0.1, U * 0.5); g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1.6, U * 0.18); g.stroke(); g.setLineDash(NO); g.lineCap = 'butt';
  }
  /* 내 핀까지 가는 길(pins.js가 찾아 둔다): 어두운 띠 위의 노란 굵은 점선 */
  function route() {
    const R = G.mapRoute;
    if (!R || !R.n || G.state !== 'play') return;
    g.beginPath(); g.moveTo(X(P.hx, P.hz), Y(P.hx, P.hz));
    for (let i = R.i; i < R.n; i++) g.lineTo(X(R.p[i * 2], R.p[i * 2 + 1]), Y(R.p[i * 2], R.p[i * 2 + 1]));
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,34,43,0.75)'; g.lineWidth = Math.max(3, U * 0.42); g.stroke();
    dashed(4, U * 0.75, U * 0.38); g.strokeStyle = '#ffd65c'; g.lineWidth = Math.max(1.8, U * 0.24); g.stroke(); g.setLineDash(NO);
  }

  /* 겹쳐 그리는 것 전부. mini 미니맵, text 이름과 시간까지 적기, own 핀·항로를 부르는 쪽이 직접 그릴 때 끄기 */
  function overlay(mini, text, own) {
    const B = G.barrage, now = G.now, C = G.pal();
    gather();
    if (!mini) trail();
    route();
    if (B && B.on) drawBarrage(mini);
    if (own) {
      if (G.drawFlight) { if (rot) { g.save(); g.translate(ox, oy); g.rotate(rot); g.translate(-ox, -oy); } G.drawFlight(g, mini ? W : U * 34, X1, Y1, S1, !mini); if (rot) g.restore(); }      // 비행선의 항로(flightui.js)
      else flightLine();
    }
    if (!mini && k * 200 > U * 11 && G.carSpots) for (let i = 0; i < G.carSpots.length; i++) { const v = G.carSpots[i], x = X(v.x, v.z), y = Y(v.x, v.z); if (x > 0 && y > 0 && x < W && y < H) vehicle(x, y, U * 0.34, turn(Math.sin(v.a || 0), Math.cos(v.a || 0)), true); }      // 차가 서 있을 만한 자리
    for (let i = 0; i < G.vehicles.length; i++) {                // 내가 본 차: 마지막으로 본 자리
      const v = G.vehicles[i];
      if (v.dead || v.mapT === undefined || v === P.vehicle) continue;
      const x = X(v.mapX, v.mapZ), y = Y(v.mapX, v.mapZ);
      if (x > -U && y > -U && x < W + U && y < H + U) { g.globalAlpha = v.mapFoe && now - v.mapT > 3 ? 0.5 : 1; vehicle(x, y, U * 0.46, turn(Math.sin(v.mapA), Math.cos(v.mapA)), false); }
    }
    g.globalAlpha = 1;
    for (let i = 0; i < G.pings.length; i++) {                  // 160 m 안에서 난 총성: 퍼지는 고리
      const p = G.pings[i], a = Math.min(1, 1 - (now - p.t) / 3);
      if (a <= 0 || Math.hypot(p.x - Q.hx, p.z - Q.hz) > 160 * (p.q || 1)) continue;
      const x = X(p.x, p.z), y = Y(p.x, p.z), r = U * (0.55 + (1 - a) * 0.9);
      g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, TAU); g.strokeStyle = INK; g.lineWidth = Math.max(3, U * 0.34); g.stroke(); g.strokeStyle = C.foe; g.lineWidth = Math.max(1.5, U * 0.17); g.stroke();
      g.beginPath(); g.arc(x, y, U * 0.17, 0, TAU); g.fillStyle = INK; g.fill();
    }
    g.globalAlpha = 1;
    if (G.airdrops) for (let i = 0; i < G.airdrops.length; i++) {      // 보급 상자: 내려오는 동안은 낙하산, 내려앉으면 띠 두른 네모
      const a = G.airdrops[i];
      if (!a.on || a.opened) continue;
      const x = X(a.x, a.z), y = Y(a.x, a.z), q = U * 0.78;
      g.beginPath();
      if (a.landed) { g.rect(x - q * 0.72, y - q * 0.72, q * 1.44, q * 1.44); put('#e2b53c', INK, Math.max(1.6, U * 0.2)); g.fillStyle = INK; g.fillRect(x - q * 0.72, y - q * 0.12, q * 1.44, q * 0.24); g.fillRect(x - q * 0.12, y - q * 0.72, q * 0.24, q * 1.44); }
      else { g.moveTo(x - q, y - q * 0.2); g.arc(x, y - q * 0.2, q, Math.PI, 0); g.lineTo(x, y + q); g.closePath(); put('#e2b53c', INK, Math.max(1.6, U * 0.2)); g.beginPath(); g.moveTo(x - q * 0.34, y - q * 0.2); g.lineTo(x, y + q); g.lineTo(x + q * 0.34, y - q * 0.2); g.lineWidth = Math.max(1, U * 0.1); g.stroke(); }
      if (text) { font(F * 0.68, 800); g.textAlign = 'center'; g.textBaseline = 'top'; word(a.landed ? '보급 상자' : '보급 낙하 중', x, y + q * 1.2, true, U * 0.24); }
    }
    if (G.keyMarks && G.keyMark) for (const a of G.keyMarks()) G.keyMark(g, X(a.x, a.z), Y(a.x, a.z), U * 0.7);      // 열쇠를 가진 금고(vault.js)
    if (G.dangers) for (let i = 0; i < G.dangers.length; i++) {  // 위험 표시: 팔각 판에 가위표
      const q = G.dangers[i], x = X(q.x, q.z), y = Y(q.x, q.z), s = U * 0.72;
      g.beginPath(); g.arc(x, y, U * 1.9, 0, TAU); g.fillStyle = 'rgba(20,34,43,0.2)'; g.fill();
      cvPoly(OCT, x, y, s); put(C.foe, INK, Math.max(2, s * 0.34));
      g.beginPath(); g.moveTo(x - s * 0.42, y - s * 0.42); g.lineTo(x + s * 0.42, y + s * 0.42); g.moveTo(x + s * 0.42, y - s * 0.42); g.lineTo(x - s * 0.42, y + s * 0.42); g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = s * 0.34; g.stroke(); g.lineCap = 'butt';
      if (text) { font(F * 0.68, 800); g.textAlign = 'center'; g.textBaseline = 'top'; word(q.mine ? '위험' : '위험 · ' + q.who, x, y + s * 1.25, true, U * 0.24); }
    }
    if (G.sq.on) for (let i = 0; i < G.sq.spots.length; i++) {   // 분대원이 적을 본 자리: 아래를 가리키는 세모(4초 동안 옅어진다)
      const p = G.sq.spots[i], a = 1 - (now - p.t) / 4;
      if (a <= 0) continue;
      g.globalAlpha = Math.min(1, a); cvPoly(DOWN, X(p.x, p.z), Y(p.x, p.z), U * 0.66); put(C.foe, INK, Math.max(1.6, U * 0.24));
    }
    g.globalAlpha = 1;
    for (let i = 0; i < G.sq.pings.length; i++) {               // 분대 핑: 이리로는 마름모, 적은 느낌표가 든 세모
      const q = G.sq.pings[i], x = X(q.x, q.z), y = Y(q.x, q.z), s = U * 0.84;
      if (G.drawPing && G.drawPing(g, q.kind, x, y, s)) continue;      // 물자·도움 핑은 나침반과 같은 모양(상자, 십자)
      if (q.kind === 'foe') { cvPoly(TRI, x, y, s); put(C.foe, INK, Math.max(1.6, U * 0.26)); g.fillStyle = INK; g.fillRect(x - s * 0.1, y - s * 0.42, s * 0.2, s * 0.62); g.fillRect(x - s * 0.1, y + s * 0.36, s * 0.2, s * 0.2); }
      else { cvPoly(DIA, x, y, s); put('#3d9bf0', '#ffffff', Math.max(1.4, U * 0.2)); }
    }
    drawMates(text);
    if (own && G.pins) for (let i = 0; i < G.pins.length; i++) { const q = G.pins[i], x = X(q.x, q.z), y = Y(q.x, q.z); if (x > -U && y > -U && x < W + U && y < H + U * 3) pin(q, text); }
    /* 나: 보는 쪽 부채꼴과 화살촉 */
    const x = X(Q.hx, Q.hz), y = Y(Q.hx, Q.hz), a = turn(Q.fx, Q.fz), s = U, cam = G.camera;
    cone(x, y, a, U * (mini ? 4.6 : 4), G.inVR || !cam ? 0.75 : Math.round(Math.min(1.1, Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect)) * 10) / 10, false);
    g.save(); g.translate(x, y); g.rotate(a); cvPoly(ARROW, 0, 0, s); put(INK, '#ffffff', Math.max(1.8, U * 0.32)); g.restore();
  }
  /* flightui.js가 없을 때의 항로 */
  function flightLine() {
    const F = G.flight;
    if (!F || !F.on) return;
    g.beginPath(); g.moveTo(X(F.ax, F.az), Y(F.ax, F.az)); g.lineTo(X(F.bx, F.bz), Y(F.bx, F.bz)); g.strokeStyle = INK; g.lineWidth = U * 0.42; g.stroke(); dashed(2, U, U * 0.6); g.strokeStyle = '#ffffff'; g.lineWidth = U * 0.2; g.stroke(); g.setLineDash(NO);
    g.save(); g.translate(X(F.x, F.z), Y(F.x, F.z)); g.rotate(turn(F.bx - F.ax, F.bz - F.az)); cvPoly(ARROW, 0, 0, U * 1.1); put('#ffffff', INK, U * 0.2); g.restore();
  }

  function begin(ctx, w, h, ax, ay, wx, wz, kk, r, u, f) { g = ctx; P = G.player; G.mapMe(); F = f || u; W = w; H = h; ox = ax; oy = ay; cx = wx; cz = wz; k = kk; rot = r; co = r ? Math.cos(r) : 1; si = r ? Math.sin(r) : 0; U = u; bn = 0; }
  /* 큰 지도 한 장: v = { W, H, ox, oy, cx, cz, k, U 표식 단위, F 글자 단위, hot 커서가 가리키는 표식 { x, z, dy } } */
  G.mapScene = function (ctx, v) {
    begin(ctx, v.W, v.H, v.ox, v.oy, v.cx, v.cz, v.k, 0, v.U, v.F);
    g.save(); g.setLineDash(NO); g.globalAlpha = 1; g.lineCap = 'butt';
    G.mapGround(g, W, H, ox, oy, cx, cz, k, 0);
    grid(true);
    const live = G.state !== 'title';
    if (live) { reserve(); storm(false, true); }
    names(false);
    if (live) { overlay(false, true, true); if (v.edges) edges(); }
    if (v.hot) {                                                 // 커서가 가리키는 표식: 모서리 넷
      const x = X(v.hot.x, v.hot.z), y = Y(v.hot.x, v.hot.z) + (v.hot.dy || 0) * U, s = U * 1.5, c = s * 0.45;
      g.beginPath();
      for (let i = 0; i < 4; i++) { const a = i & 1 ? 1 : -1, b = i & 2 ? 1 : -1; g.moveTo(x + a * s, y + b * (s - c)); g.lineTo(x + a * s, y + b * s); g.lineTo(x + a * (s - c), y + b * s); }
      g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = U * 0.4; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = U * 0.18; g.stroke(); g.lineCap = 'butt';
    }
    g.restore();
  };

  /* g의 (0,0)~(w,w)에 그린다. zoom 1은 섬 전체, 크면 (cx, cz) 둘레(주지 않으면 내 둘레)를 확대한다. 북쪽이 위.
     첫 화면의 섬 지도와 VR 손목 지도가 부른다. G.POI를 비우고 부르면(손목판 xrtab.js) 지명·핀·항로는 그쪽이 그리므로 뺀다 */
  G.drawMap = function (ctx, w, zoom, x, z) {
    const h = HALF / zoom, me = G.mapMe(), own = G.POI.length > 0;
    x = zoom > 1 ? G.clamp(x === undefined ? me.hx : x, -HALF + h, HALF - h) : 0; z = zoom > 1 ? G.clamp(z === undefined ? me.hz : z, -HALF + h, HALF - h) : 0;
    begin(ctx, w, w, w / 2, w / 2, x, z, (w * zoom) / SIZE, 0, w / 34);
    g.save(); g.beginPath(); g.rect(0, 0, w, w); g.clip(); g.setLineDash(NO); g.globalAlpha = 1; g.lineCap = 'butt';
    G.mapGround(g, w, w, ox, oy, cx, cz, k, 0);
    grid(own && zoom < 6);
    if (G.state !== 'title') storm(zoom > 1, false);
    if (own && zoom < 9) { names(true); scale(); }
    if (G.state !== 'title') { overlay(zoom > 1 && w < 400, false, own); if (own && zoom > 1) edges(); }
    g.restore();
  };

  /* 미니맵: 내 둘레 span m. head면 보는 쪽이 위(내 자리는 조금 아래로 내려 앞을 더 넓게 본다) */
  G.mapMini = function (ctx, w, h, span, headUp, u, say) {
    const me = G.mapMe(), r = headUp ? Math.atan2(-me.fx, -me.fz) : 0;
    begin(ctx, w, h, w / 2, headUp ? h * 0.62 : h / 2, me.hx, me.hz, w / span, r, u);
    g.setLineDash(NO); g.globalAlpha = 1; g.lineCap = 'butt';
    G.mapGround(g, w, h, ox, oy, cx, cz, k, rot);
    grid(false);
    if (G.state !== 'title') {
      storm(true, false);
      if (span > 420) { reserve(); names(false); }
      overlay(true, false, true); edges();
    }
    if (headUp) {                                              // 북쪽: 가장자리의 N
      const vx = si, vy = -co, t = Math.min(Math.abs(vx) > 1e-4 ? (w / 2 - u * 0.9) / Math.abs(vx) : 1e9, Math.abs(vy) > 1e-4 ? ((vy < 0 ? oy : h - oy) - u * 0.9) / Math.abs(vy) : 1e9);
      g.beginPath(); g.arc(ox + vx * t, oy + vy * t, u * 0.72, 0, TAU); g.fillStyle = INK; g.fill(); font(u * 0.95, 800); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('N', ox + vx * t, oy + vy * t + u * 0.06);
    }
    if (say) { g.fillStyle = 'rgba(12,20,26,0.88)'; g.fillRect(0, h - u * 1.9, w, u * 1.9); font(u * 1.05, 800); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText(say, w / 2, h - u * 0.9); }
  };
})();
