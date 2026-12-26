/* 잿빛 고리 · glass — 진짜 창유리: 모든 건물의 창에 얇은 유리를 끼운다. 총알에 금이 가고, 더 맞거나 몸·수류탄이 지나가면 깨져 쏟아지며 창틀에 들쭉날쭉한 조각이 남는다.
   유리는 눈을 가리지 않지만 하늘과 해가 비치고 재 먼지가 앉아 있다. 창살도 여기서 함께 그려, 유리가 깨지면 살도 부러져 밑동만 남는다. 가까운 창만 한 번에 그린다(그리기 1번, 창 하나에 세모 둘).
   이 파일이 하는 일
     G.panes            창 목록 { ax: x를 따라 놓임, f 벽 자리, a·b 가로, y0·y1 높이, out 바깥쪽(±1), st 0 온전·1 금감·2 깨짐, pre 처음부터 깨진 창 }
     G.glassHit(…)      7개: 자리·방향·거리, 6개: 두 점. 지나는 유리와 가벼운 물건(breakit.js)을 때린다. 새로 때린 것이 있으면 참
     G.breakPane · G.blastGlass · G.resetGlass · G.brokenPanes · G.applyBrokenPanes   places3.js의 것을 이어받는다
     G.bk               부서지는 것들이 함께 쓰는 작은 통신: G.bk.op(번호, 숫자 개수, 함수), G.bk.send(번호, 숫자…) */
(function () {
  'use strict';
  const G = window.G; if (!G || !window.THREE) return;
  const Q = !!G.isQuest, panes = (G.panes = G.panes || []);
  const hash = (i, k) => { let h = Math.imul(i + 1, 374761393) ^ Math.imul((k || 0) + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  G.bkHash = hash;
  const hyp = (G.bkHyp = (a, b, c, d) => Math.sqrt(a * a + b * b + (c === undefined ? 0 : c * c) + (d === undefined ? 0 : d * d)));      // Math.hypot은 부를 때마다 쓰레기를 만든다

  /* ── 칸 나눔 ── 창과 물건을 넓은 섬에서 빨리 찾는다. 찾은 번호는 L[0..n)에 담긴다(새 배열을 만들지 않는다) */
  G.bkGrid = function (S) {
    const M = new Map(), key = (x, z) => (Math.floor(x / S) + 512) * 1024 + Math.floor(z / S) + 512, g = { L: new Int32Array(1024), n: 0 };
    let mark = new Int32Array(4096), stamp = 0;
    const take = (c) => { if (!c) return; for (let i = 0; i < c.length; i++) { const v = c[i]; if (v >= mark.length) { const m = new Int32Array(v * 2); m.set(mark); mark = m; } if (mark[v] !== stamp && g.n < 1024) { mark[v] = stamp; g.L[g.n++] = v; } } };
    const each = (x0, x1, z0, z1, fn) => { for (let i = Math.floor(x0 / S); i <= Math.floor(x1 / S); i++) for (let j = Math.floor(z0 / S); j <= Math.floor(z1 / S); j++) fn((i + 512) * 1024 + j + 512); };
    g.add = (v, x0, x1, z0, z1) => each(x0, x1, z0, z1, (k) => { const c = M.get(k); if (!c) M.set(k, [v]); else if (c.indexOf(v) < 0) c.push(v); });
    g.del = (v, x0, x1, z0, z1) => each(x0, x1, z0, z1, (k) => { const c = M.get(k), i = c ? c.indexOf(v) : -1; if (i >= 0) c.splice(i, 1); });
    g.near = (x0, x1, z0, z1) => { stamp++; g.n = 0; for (let i = Math.floor(x0 / S); i <= Math.floor(x1 / S); i++) for (let j = Math.floor(z0 / S); j <= Math.floor(z1 / S); j++) take(M.get((i + 512) * 1024 + j + 512)); return g.n; };
    /* 선분이 지나는 칸을 차례로 밟는다 */
    g.ray = (ox, oz, dx, dz, t) => {
      stamp++; g.n = 0;
      let i = Math.floor(ox / S), j = Math.floor(oz / S); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, ax = Math.abs(dx) < 1e-9 ? 1e9 : Math.abs(1 / dx), az = Math.abs(dz) < 1e-9 ? 1e9 : Math.abs(1 / dz);
      let ti = (dx > 0 ? (i + 1) * S - ox : ox - i * S) * ax, tj = (dz > 0 ? (j + 1) * S - oz : oz - j * S) * az;
      for (let k = 0; k < 90; k++) { take(M.get((i + 512) * 1024 + j + 512)); if (ti < tj) { if (ti > t) break; i += si; ti += S * ax; } else { if (tj > t) break; j += sj; tj += S * az; } }
      return g.n;
    };
    g.at = (x, z) => M.get(key(x, z));
    return g;
  };
  const grid = G.bkGrid(16);

  /* ── 함께 쓰는 통신 ── 한 프레임에 생긴 일을 숫자 한 줄로 묶어 보낸다. 받는 쪽은 개수와 범위를 모두 따진다 */
  const ops = {}, out = [];
  const inMatch = () => !!(G.net && G.net.inGame && G.net.inGame());
  const bk = (G.bk = {
    op: (id, n, fn) => { ops[id] = [n, fn]; },
    send: function () { if (!inMatch()) return; for (let i = 0; i < arguments.length; i++) { const v = +arguments[i]; out.push(Number.isFinite(v) ? Math.round(v) : 0); } if (out.length > 340) flush(); },
    host: () => !inMatch() || !!G.net.isHost,
    /* 받은 줄을 푼다. late: 늦게 들어와 한꺼번에 받는 것(소리·조각 없이) */
    read: function (a, late, p) {
      if (!Array.isArray(a) || a.length > (late ? 40000 : 1200)) return;                   // 늦게 온 사람은 섬 전체를 한 번에 받는다
      for (let i = 0; i < a.length;) {
        const o = ops[a[i]]; if (!o || i + o[0] > a.length - 1) return;
        for (let k = 1; k <= o[0]; k++) if (!Number.isFinite(a[i + k]) || Math.abs(a[i + k]) > 4e6) return;
        o[1](a, i + 1, late, p); i += o[0] + 1;
      }
    }
  });
  let flT = 0;
  function flush() { if (!out.length) return; const a = out.slice(); out.length = 0; flT = 0; if (G.netOut) G.netOut('bk', { a: a }); else G.net.send({ t: 'bk', a: a }); }
  if (G.netOn) { if (G.netType) G.netType('bk', { a: 'l:400' }); G.netOn('bk', (d, p) => { if (inMatch()) bk.read(d.a, false, p); }); }
  else if (G.net && G.net.handlers) G.net.handlers.bk = (d, p) => { if (inMatch()) bk.read(d.a, false, p); };

  /* 창살 셋까지와 빛깔을 수 넷에 담는다: 방향(세로 0·가로 1) · 자리 0~511 · 시작과 끝 0~31 */
  function packBars(L, sg, w, h) {
    if (!L.length) return null; const o = [0, 0, 0, L[4]], hw = w / 2, c1 = (v, n) => Math.max(0, Math.min(n, Math.round(v * n)));
    for (let i = 0, k = 0; i < L.length && k < 3; i += 5, k++) {
      const a = Math.min(L[i] * sg, L[i + 1] * sg), b = Math.max(L[i] * sg, L[i + 1] * sg), y0 = L[i + 2], y1 = L[i + 3], flat = b - a > y1 - y0;
      o[k] = flat ? 524288 + c1((y0 + y1) / 2 / h, 511) * 1024 + c1((a + hw) / w, 31) * 32 + c1((b + hw) / w, 31) : c1(((a + b) / 2 + hw) / w, 511) * 1024 + c1(y0 / h, 31) * 32 + c1(y1 / h, 31);
    }
    return o;
  }

  /* ── 창을 모은다 ── 건물 짜맞추개(kitlook.js)가 창을 그릴 때 그 자리를 적어 둔다. 유리 조각을 그리는 차례의 난수는 그대로 써서 다른 생김새가 바뀌지 않게 한다 */
  const K = G.kit;
  if (K && K.window) {
    const win0 = K.window, TT = K.TH || 0;
    K.window = function (P, a, q, st, r, f) {
      let n = 0, full = false, bust = false; const bars = [];
      /* 처음부터 깨져 있던 창 가운데 반은 성한 유리로 둔다: 쏘아 깰 창이 많아야 유리가 살아난다 */
      const w = () => { const v = r(); n++; if (n === 1) full = v < st.board; else if (!full && n === 3 && v < st.glass) { bust = hash(panes.length, 8) < 0.5; r(); r(); return 1; } return v; };
      /* 창살은 건물에 굳히지 않고 유리와 함께 그린다(셰이더). 그래야 유리와 같이 부러진다 */
      const Pq = Object.create(P); Pq.panel = function (a0, a1, y0, y1, b, col) { if (Math.abs(b + 0.13) < 1e-6 && arguments[8] && !(P.M && P.M.dry)) { bars.push(a0 - a, a1 - a, y0 - q.y0, y1 - q.y0, col); if (P.M) P.M.m += 4; return; } return P.panel.apply(P, arguments); };
      const back = win0.call(this, Pq, a, q, st, w, f);
      if (!full && !(P.M && P.M.dry)) {
        const c = P.at(a, -0.145, 0), nz = Math.abs(P.c) > 0.5, hw = q.w / 2 - 0.005, m = nz ? c[0] : c[2], c2 = P.at(a + 1, -0.145, 0), sg = (nz ? c2[0] - c[0] : c2[2] - c[2]) > 0 ? 1 : -1;
        panes.push({ bar: packBars(bars, sg, q.w, q.y1 - q.y0), ax: nz, f: nz ? c[2] : c[0], a: m - hw, b: m + hw, y0: P.y + q.y0, y1: P.y + q.y1, v: -1, out: (nz ? P.c : P.s) > 0 ? 1 : -1, pre: bust, broken: bust, st: bust ? 2 : 0 });
      }
      return back;
    };
  }

  /* 장소 연장(places11.js)의 그림뿐이던 유리도 진짜 유리로 바꾼다 */
  const kit11 = G.kit11;
  if (kit11) G.kit11 = function () {
    const K1 = kit11.apply(this, arguments);
    if (K1 && K1.glass) K1.glass = (x, y, z, dir, w, h, kind) => {
      const nz = dir === 'n' || dir === 's', X = K1.X + x, Y = K1.Y + y, Z = K1.Z + z, c = nz ? X : Z, bust = kind === 'shard';
      panes.push({ ax: nz, f: nz ? Z : X, a: c - w / 2, b: c + w / 2, y0: Y - h / 2, y1: Y + h / 2, v: -1, out: dir === 's' || dir === 'e' ? 1 : -1, pre: bust, broken: bust, st: bust ? 2 : 0 });
    };
    return K1;
  };

  /* ── 그리기 ── */
  const CAP = Q ? 200 : 512, FAR = Q ? 62 : 84, FARB = Q ? 84 : 128;
  let mesh = null, U = null, aP, aS, aH, aB, fx = 1e9, fz = 1e9, dirty = true, shown = 0;
  const eye = new THREE.Vector3(), AT = [];
  const VS = ['attribute vec4 aP, aS, aH, aB; flat varying vec4 vB; varying vec2 vP; varying vec4 vS, vH; varying vec3 vW, vO; varying float vFa; uniform vec2 far;', '#include <common>', '#include <fog_pars_vertex>', 'void main() {',
    '  float k = aP.w; vec3 t = k > 1.5 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0); vO = k > 2.5 ? vec3(0.0, 0.0, -1.0) : k > 1.5 ? vec3(0.0, 0.0, 1.0) : k > 0.5 ? vec3(-1.0, 0.0, 0.0) : vec3(1.0, 0.0, 0.0);',
    '  vP = position.xy * 2.0 * aS.xy; vS = aS; vH = aH; vB = aB; vW = aP.xyz + t * vP.x + vec3(0.0, vP.y, 0.0);',
    '  float fr = aS.x * aS.y > 0.55 ? far.y : far.x; vFa = 1.0 - smoothstep(fr * 0.78, fr, distance(aP.xyz, cameraPosition));',
    '  vec4 mvPosition = viewMatrix * vec4(vW, 1.0); gl_Position = projectionMatrix * mvPosition;', '  #include <fog_vertex>', '}'].join('\n');
  const FS = ['uniform sampler2D map; uniform vec3 hz, md, zn, sunDir, sunCol, amb, gnd; varying vec2 vP; varying vec4 vS, vH; varying vec3 vW, vO; varying float vFa; flat varying vec4 vB;', '#include <common>', '#include <fog_pars_fragment>',
    'float h1(float n) { return fract(sin(n * 12.9898 + 4.1) * 43758.5453); }',
    /* 유리에 비치는 하늘과 먼 나무 줄 */
    'vec3 skyAt(vec3 r) { float h = r.y; vec3 c = mix(hz, md, smoothstep(0.0, 0.22, h)); c = mix(c, zn, smoothstep(0.2, 0.85, h));',
    '  float a = atan(r.z, r.x), n = texture2D(map, vec2(a * 0.35, 0.37)).b * 0.6 + texture2D(map, vec2(a * 1.7, 0.71)).b * 0.4, cl = texture2D(map, r.xz / (abs(h) + 0.25) * 0.22).b;',
    '  c += amb * 0.5 * smoothstep(0.5, 0.78, cl) * smoothstep(0.02, 0.3, h); float l = n * 0.2 - 0.03; return mix(gnd * (0.6 + 0.6 * cl), c, smoothstep(l - 0.012, l + 0.03, h)); }',
    /* 창틀 한 변에 남은 조각의 높이: 세모 이가 들쭉날쭉 늘어선다 */
    'float tooth(float s, float w, float k) { float i = floor(s / w), f = s / w - i, a = h1(i + k), b = h1(i + k + 31.7), p = 0.15 + 0.7 * h1(i + k + 77.1); float H = a < 0.3 ? 0.012 : (0.03 + 0.2 * b * b) * (a > 0.86 ? 1.7 : 1.0); return H * (f < p ? f / p : (1.0 - f) / (1.0 - p)); }',
    'float webs(vec2 d, float seed, float R, float px, out float hole) {',
    '  float r = length(d), a = atan(d.y, d.x) / 6.28318 + 0.5, N = 9.0 + floor(h1(seed) * 5.0), s = a * N, i = floor(s), f = s - i;',
    '  float j0 = h1(i + seed) * 0.5 + 0.02, l0 = R * (0.45 + 0.75 * h1(i * 3.1 + seed)), g = abs(f - j0) / N * 6.28318 * r + 0.0016 * (h1(floor(r * 34.0) + i * 9.0 + seed) - 0.5) * smoothstep(0.03, 0.1, r);',
    '  float w = 0.0014 + px * 0.6, c = (1.0 - smoothstep(w * 0.4, w * 1.6, g)) * smoothstep(l0, l0 * 0.55, r);',
    '  for (int k = 0; k < 3; k++) { float R0 = R * (0.13 + 0.2 * float(k)) * (0.8 + 0.4 * h1(i + float(k) * 13.0 + seed)); float t = abs(r - R0 * (1.0 + 0.12 * abs(f - 0.5))); c = max(c, (1.0 - smoothstep(w * 0.3, w * 1.5, t)) * step(0.34 + 0.16 * float(k), h1(i * 1.7 + float(k) * 5.0 + seed)) * 0.85); }',
    '  hole = 0.011 + 0.012 * h1(i + seed + 3.0) * (1.0 - abs(f - 0.5)) - r; c = max(c, smoothstep(0.075, 0.012, r) * 0.55); return c; }',
    /* 창살: x 앞면을 덮은 정도, y 옆면(두께)까지 더한 정도. 깨진 창에서는 창틀에 붙은 밑동만 남는다 */
    'vec2 barAt(float c, vec2 p, float px, float par, float bust, float seed) {',
    '  float o = floor(c / 524288.0); c -= o * 524288.0; float q = floor(c / 1024.0); c -= q * 1024.0; float a = floor(c / 32.0) / 31.0, b = mod(c, 32.0) / 31.0; vec2 n = p / vS.xy * 0.5 + 0.5;',
    '  float t = o < 0.5 ? n.y : n.x, L = o < 0.5 ? vS.y * 2.0 : vS.x * 2.0, d = o < 0.5 ? p.x - (q / 255.5 - 1.0) * vS.x : p.y - (q / 255.5 - 1.0) * vS.y, w = o < 0.5 ? 0.027 : 0.021, aa = px * 0.7 + 0.0005;',
    '  if (bust > 0.5) { float j = (h1(floor(d / 0.009) + seed) - 0.5) * 0.05, l = 0.05 + 0.3 * h1(seed + 2.0), r = 0.05 + 0.3 * h1(seed + 5.0); if (min(a > 0.05 ? 1.0 : (t - a) * L - l * (b - a) * L, b < 0.95 ? 1.0 : (b - t) * L - r * (b - a) * L) + j > 0.0) return vec2(0.0); }',
    '  if (t < a || t > b) return vec2(0.0); float s = o < 0.5 ? par : 0.0, f = 1.0 - smoothstep(w - aa, w + aa, abs(d)), e = 1.0 - smoothstep(w - aa, w + aa, abs(d + s * 0.5) - abs(s) * 0.5); return vec2(f, max(f, e)); }',
    'float slit(float k, float y, float s) { return (k + (h1(k * 1.7 + s) - 0.5) * 0.55) * 0.2 + (h1(k * 3.3 + s * 2.0) - 0.5) * 0.18 * y; }',
    'void main() {',
    '  if (vFa < 0.004) discard;',
    '  vec3 V = cameraPosition - vW; float D = length(V); V /= D; float sd = dot(V, vO), inn = sd < 0.0 ? 1.0 : 0.0; vec3 N = inn > 0.5 ? -vO : vO;',
    '  vec2 e2 = vS.xy - abs(vP); float e = min(e2.x, e2.y), px = max(length(dFdx(vP)), length(dFdy(vP))), sdv = floor(vS.w * 512.0 + 0.5) / 512.0, rim = 0.0, cr = 0.0, vfl = 0.0, gone = 0.0; vec2 ba = vec2(0.0);',
    '  if (vB.x > 0.5) { float bu = step(1.5, vS.z), par = -dot(V, vec3(abs(vO.z), 0.0, abs(vO.x))) / max(abs(sd), 0.12) * 0.035; ba = barAt(vB.x, vP, px, par, bu, sdv * 31.0); if (vB.y > 0.5) ba = max(ba, barAt(vB.y, vP, px, par, bu, sdv * 31.0 + 7.0)); if (vB.z > 0.5) ba = max(ba, barAt(vB.z, vP, px, par, bu, sdv * 31.0 + 13.0)); }',
    '  vec2 tu = vP * 0.55 + vec2(sdv * 7.13, sdv * 3.7); vec4 T = texture2D(map, tu);',
    '  if (vS.z > 1.5) {',
    '    float H = max(max(tooth(vP.x + 9.0, 0.21, sdv * 50.0) - (vS.y + vP.y), tooth(vP.x + 9.0, 0.27, sdv * 50.0 + 9.0) * 0.9 - (vS.y - vP.y)), max(tooth(vP.y + 9.0, 0.24, sdv * 50.0 + 19.0) - (vS.x + vP.x), tooth(vP.y + 9.0, 0.19, sdv * 50.0 + 29.0) - (vS.x - vP.x)));',
    /* 막 깨진 반 초 동안은 조각들이 줄줄이 미끄러져 쏟아진다 */
    '    float ft = vS.z - 2.0; if (H < 0.0) { if (ft < 0.01 && ba.y < 0.02) discard; float s = sdv * 40.0, c0 = floor(vP.x / 0.2); bool ok = false;',
    '      for (int k = -1; k < 2; k++) { float c = c0 + float(k), hc = h1(c + sdv * 91.0), d0 = max(0.0, ft * 0.62 - 0.13 * hc), dr = d0 * d0 * (4.0 + 4.2 * hc); vec2 p = vec2(vP.x - (hc - 0.5) * dr * 0.14, vP.y + dr);',
    '        float a = p.x - slit(c, p.y, s), b = slit(c + 1.0, p.y, s) - p.x; if (ok || a < 0.0 || b < 0.0 || p.y > vS.y - 0.03) continue;',
    '        float q = (p.y + p.x * (hc - 0.5) * 1.5) / (0.18 + 0.18 * hc) + hc * 7.0, rw = floor(q), fq = fract(q); if (h1(c * 7.3 + rw + sdv * 13.0) < ft * 0.8) continue;',
    '        ok = true; rim = (1.0 - smoothstep(px * 0.3, 0.0025 + px * 1.2, min(min(a, b), min(fq, 1.0 - fq) * 0.24))) * 0.8; vfl = (h1(c + rw * 3.0) - 0.5) * (0.15 + ft * 1.8); }',
    '      if (!ok) { if (ba.y < 0.02) discard; gone = 1.0; } }',
    '    else rim = 1.0 - smoothstep(0.002 + px * 0.5, 0.008 + px * 1.6, H);',
    '  } else if (vS.z > 0.5) {',
    '    float ho, h2; cr = webs(vP - vH.xy, sdv * 90.0, min(0.85, vS.x + 0.2), px, ho); if (ho > 0.0) { if (ba.y < 0.02) discard; gone = 1.0; } rim = smoothstep(-0.006, 0.0, ho) * 0.7;',
    '    if (vH.z < 8.0) { cr = max(cr, webs(vP - vH.zw, sdv * 90.0 + 17.0, min(0.7, vS.x), px, h2)); if (h2 > 0.0) { if (ba.y < 0.02) discard; gone = 1.0; } }',
    '  }',
    /* 옛 유리는 판판하지 않다: 창마다 조금 기울고 물결친다 */
    '  vec2 wob = (T.rg - 0.5) * 0.05 + vec2(h1(sdv * 71.0) - 0.5, h1(sdv * 37.0) - 0.5) * 0.045 + cr * 0.05; vec3 n2 = normalize(N + vec3(vO.z, 0.0, vO.x) * wob.x + vec3(0.0, wob.y + vfl, 0.0)), R = reflect(-V, n2);',
    '  float c5 = 1.0 - clamp(dot(V, n2), 0.0, 1.0), F = 0.075 + 0.8 * c5 * c5 * c5 * c5 * sqrt(c5), dk = inn > 0.5 ? 0.3 : 1.0;',
    '  vec3 refl = skyAt(R) * dk; float sg = max(dot(R, sunDir), 0.0); if (inn < 0.5) refl += sunCol * (pow(sg, 900.0) * 90.0 + pow(sg, 60.0) * 0.9);',
    /* 먼지: 얼룩과 빗물 자국, 창틀 둘레에 쌓인 재 */
    '  float dA = 0.03 + 0.2 * smoothstep(0.45, 0.8, T.r) + 0.16 * T.g * smoothstep(-vS.y, vS.y, vP.y + 0.3) + 0.4 * exp(-e * 15.0) * (0.5 + T.b) + 0.25 * exp(-(vS.y + vP.y) * 6.0) * T.r; dA *= vS.z > 1.5 ? 0.75 : 1.0;',
    '  float bk = max(dot(-V, sunDir), 0.0); vec3 dC = vec3(0.52, 0.49, 0.45) * (amb * 0.75 + sunCol * (0.22 * max(dot(N, sunDir), 0.0) + 0.1 + 0.5 * bk * bk * bk * inn));',
    '  float tA = 0.1, A = 1.0 - (1.0 - F * dk) * (1.0 - dA) * (1.0 - tA); vec3 c = refl * F + dC * dA * (1.0 - F * dk) + vec3(0.012, 0.022, 0.022) * tA;',
    /* 금과 조각의 모서리는 빛을 받아 희게 보인다 */
    '  float ln = max(cr * 0.62, rim * 0.8); vec3 lc = (amb * 0.9 + sunCol * 0.18) * vec3(0.8, 0.93, 0.95); c = mix(c, lc, ln); A = mix(A, 1.0, ln); if (gone > 0.5) { c = vec3(0.0); A = 0.0; }',
    '  if (ba.y > 0.0) { vec3 k = vec3(floor(vB.w / 65536.0), mod(floor(vB.w / 256.0), 256.0), mod(vB.w, 256.0)) / 255.0; k *= k * (0.78 + 0.4 * T.r); k *= amb * (inn > 0.5 ? 0.4 : 0.85) + sunCol * (0.95 * max(dot(N, sunDir), 0.0) + 0.06); k *= ba.x > 0.5 ? 1.0 : 0.6; c = mix(c, k, ba.y); A = mix(A, 1.0, ba.y); }',
    '  gl_FragColor = vec4(c / max(A, 0.02), 1.0);', '  #include <tonemapping_fragment>', '  #include <encodings_fragment>', '  #include <fog_fragment>',
    '  A *= vFa; gl_FragColor.rgb *= A; gl_FragColor.a = A;', '}'].join('\n');

  function dust() {                                           // 무늬 한 장: r 얼룩, g 흘러내린 자국, b 잔 물결(되풀이된다)
    const S = 128, px = new Uint8Array(S * S * 4), v = (x, y, f, k) => { const a = x / S, b = y / S, n = (p, q) => G.noise2(p * f + k, q * f + k * 1.7); return (n(a, b) * (1 - a) + n(a - 1, b) * a) * (1 - b) + (n(a, b - 1) * (1 - a) + n(a - 1, b - 1) * a) * b; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const k = (y * S + x) * 4, a = v(x, y, 5, 3), b = v(x, y, 17, 9), d = G.noise2(((x * 7) % S) * 0.9 + 40, 3.3) * 0.7 + G.noise2(x * 0.37, y * 0.05 + 7) * 0.5;
      px[k] = G.clamp((a * 0.5 + 0.5) * 0.65 + (b * 0.5 + 0.5) * 0.35, 0, 1) * 255; px[k + 1] = G.clamp(d * 1.4 - 0.1, 0, 1) * 255; px[k + 2] = G.clamp(v(x, y, 9, 21) * 0.75 + 0.5, 0, 1) * 255; px[k + 3] = 255;
    }
    const t = new THREE.DataTexture(px, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  G.on('init', function () {
    if (G.glassMesh) { G.glassMesh.visible = false; G.scene.remove(G.glassMesh); }      // places3.js의 납작한 유리는 쓰지 않는다
    panes.forEach((p, i) => {
      if (p.st === undefined) {
        p.st = 0; p.pre = false; p.out = 1; const cu = (p.a + p.b) / 2, x = p.ax ? cu : p.f, z = p.ax ? p.f : cu;
        for (const H of G.houses) if (Math.abs(x - H.cx) < H.w / 2 + 0.4 && Math.abs(z - H.cz) < H.d / 2 + 0.4) p.out = (p.ax ? z - H.cz : x - H.cx) > 0 ? 1 : -1;
        if (hash(i, 5) < 0.22) { p.pre = true; p.st = 2; p.broken = true; }
      }
      p.u1 = p.v1 = 0; p.u2 = 9; p.v2 = 0; p.hits = 0; p.ft = 1; p.dir = 0; p.tk = -1; p.w = p.b - p.a; p.h = p.y1 - p.y0; p.big = p.w * p.h; p.sd = hash(i, 1);
      p.max = p.big < 0.75 ? 1 + (hash(i, 2) < 0.45 ? 1 : 0) : p.big < 2.4 ? 2 : 3;      // 작은 창은 한두 발, 가게 큰 창은 세 발
      if (p.ax) grid.add(i, p.a, p.b, p.f, p.f); else grid.add(i, p.f, p.f, p.a, p.b);
    });
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position);
    const at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    aP = at('aP'); aS = at('aS'); aH = at('aH'); aB = at('aB'); AT.push(aP, aS, aH, aB); g.instanceCount = 0;
    const col = () => ({ value: new THREE.Color() });
    U = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { far: { value: new THREE.Vector2(FAR, FARB) }, hz: col(), md: col(), zn: col(), sunCol: col(), amb: col(), gnd: col(), sunDir: { value: new THREE.Vector3(0, 1, 0) }, map: { value: null } }]);
    U.map.value = dust();
    mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, extensions: { derivatives: true },
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }));
    mesh.frustumCulled = false; mesh.renderOrder = 1; G.scene.add(mesh); G.paneMesh = mesh;
  });

  let skyWas = -1;
  function sky() {
    skyWas = G.skyIdx; const S = G.SKIES && G.SKIES[G.skyIdx]; if (!S) return; const n = S.night ? 0.5 : 1;
    U.hz.value.setHex(S.hz).multiplyScalar(n); U.md.value.setHex(S.md === undefined ? S.zn : S.md).multiplyScalar(n); U.zn.value.setHex(S.zn).multiplyScalar(n); U.sunCol.value.setHex(S.sunC).multiplyScalar(S.sunI * 0.5);
    U.amb.value.setHex(S.hs === undefined ? 0xcfe1ee : S.hs).multiplyScalar(S.hemi * 0.8 + 0.1); U.gnd.value.setHex(0x3c4233).multiplyScalar(S.hemi * 0.7 + 0.06);
  }
  /* 가까운 창만 다시 채운다 */
  function fill() {
    fx = eye.x; fz = eye.z; dirty = false; let n = 0; const P = aP.array, S = aS.array, H = aH.array, W = aB.array, r1 = FAR + 5, r2 = FARB + 5;
    for (let i = 0; i < panes.length && n < CAP; i++) {
      const p = panes[i], cu = (p.a + p.b) / 2, x = p.ax ? cu : p.f, z = p.ax ? p.f : cu, dx = x - fx, dz = z - fz, r = p.big > 2.2 ? r2 : r1;
      if (dx * dx + dz * dz > r * r) continue;
      const o = n * 4; n++; P[o] = x; P[o + 1] = (p.y0 + p.y1) / 2; P[o + 2] = z; P[o + 3] = p.ax ? (p.out > 0 ? 2 : 3) : p.out > 0 ? 0 : 1;
      S[o] = p.w / 2; S[o + 1] = p.h / 2; S[o + 2] = p.st + (p.st === 2 && p.ft < 1 ? p.ft : 0); S[o + 3] = p.sd; H[o] = p.u1; H[o + 1] = p.v1; H[o + 2] = p.u2; H[o + 3] = p.v2; const b = p.bar; W[o] = b ? b[0] : 0; W[o + 1] = b ? b[1] : 0; W[o + 2] = b ? b[2] : 0; W[o + 3] = b ? b[3] : 0;
    }
    shown = n; mesh.geometry.instanceCount = n; mesh.visible = n > 0;
    for (const a of AT) { a.updateRange.offset = 0; a.updateRange.count = n * 4; a.needsUpdate = true; }
  }

  /* ── 깨지기 ── */
  const PP = { x: 0, y: 0, z: 0 }, falls = [];
  const mid = (p) => { const u = (p.a + p.b) / 2; PP.x = p.ax ? u : p.f; PP.y = (p.y0 + p.y1) / 2; PP.z = p.ax ? p.f : u; return PP; };
  const far2 = (x, z) => { const P = G.player, a = eye.x - x, b = eye.z - z, c = P.hx - x, d = P.hz - z; return Math.sqrt(Math.min(a * a + b * b, c * c + d * d)); };
  const pan = (x, z) => (G.panTo ? G.panTo(x, z) : 0);
  function crack(i, u, v, quiet, who) {
    const p = panes[i]; if (!p || p.st > 1) return;
    u = G.clamp(u, -p.w / 2 + 0.03, p.w / 2 - 0.03); v = G.clamp(v, -p.h / 2 + 0.03, p.h / 2 - 0.03);
    if (p.st === 0) { p.u1 = u; p.v1 = v; p.u2 = 9; p.v2 = 0; } else { p.u2 = u; p.v2 = v; }
    p.st = 1; dirty = true; mid(p); const D = far2(PP.x, PP.z), cu = p.ax ? PP.x : PP.z;
    if (D < 60 && G.audio.play) G.audio.play('g.crack', 0.42, 6, 70, D, pan(PP.x, PP.z), 5, 'gls', 4);
    if (D < 45 && G.puff) G.puff(p.ax ? cu + u : p.f, PP.y + v, p.ax ? p.f : cu + u, 0.82, 0.88, 0.9, 3, 1.4);
    noise(PP.x, PP.z, 26, who);
    if (!quiet) bk.send(9, i, 1, u * 100, v * 100);
  }
  function shatter(i, quiet, hx, hy, hz, dx, dz, who) {
    const p = panes[i]; if (!p || p.st > 1) return;
    p.st = 2; p.broken = true; dirty = true; mid(p); const D = far2(PP.x, PP.z); p.ft = D < 70 ? 0.02 : 1; if (p.ft < 1) falls.push(p);
    if (!(hx === hx) || hx === undefined) { hx = PP.x; hy = PP.y; hz = PP.z; }
    let s = p.ax ? Math.sign(dz) : Math.sign(dx); if (!s) s = p.out;
    if (D < 75) {
      if (G.shards) { G.shards(p, hx, hy, hz, p.ax ? 0 : s, p.ax ? s : 0); if (!Q) G.shards(p, hx, hy, hz, p.ax ? 0 : s, p.ax ? s : 0); }
      if (G.puff && D < 40) G.puff(hx, hy, hz, 0.85, 0.9, 0.92, 5, 1.8);
    }
    if (G.audio.glass) G.audio.glass(D, pan(PP.x, PP.z));
    noise(PP.x, PP.z, 42, who);
    if (!quiet) bk.send(9, i, 2, 0, 0);
  }
  /* 깨지는 소리에 봇이 돌아본다(봇을 움직이는 쪽에서만) */
  function noise(x, z, r, who) { if (bk.host() && G.state === 'play' && G.BA && G.BA.noise) G.BA.noise(x, z, r, who === undefined ? G.player : who); }
  G.bkNoise = noise;
  bk.op(9, 4, (a, i, late) => {
    const p = panes[a[i]], s = a[i + 1]; if (!p || p.pre) return;
    if (late) { if (s === 2) { p.st = 2; p.broken = true; } else if (s === 1 && p.st === 0) { p.st = 1; p.u1 = a[i + 2] / 100; p.v1 = a[i + 3] / 100; } dirty = true; }
    else if (s === 1) crack(a[i], a[i + 2] / 100, a[i + 3] / 100, true, null); else if (s === 2) shatter(a[i], true, undefined, 0, 0, 0, 0, null);
  });
  G.crackPane = crack;
  G.breakPane = (i, quiet, hx, hy, hz, dx, dz) => shatter(i, quiet, hx, hy, hz, dx, dz);
  G.brokenPanes = () => panes.reduce((a, p, i) => { if (p.broken && !p.pre) a.push(i); return a; }, []);
  G.applyBrokenPanes = function (list) { for (const i of Array.isArray(list) ? list : []) { const p = panes[i]; if (p && !p.pre) { p.st = 2; p.broken = true; } } dirty = true; };
  G.paneState = (a) => { panes.forEach((p, i) => { if (!p.pre && p.st) a.push(9, i, p.st, Math.round(p.u1 * 100), Math.round(p.v1 * 100)); }); return a; };
  G.resetGlass = function () { for (const p of panes) { p.st = p.pre ? 2 : 0; p.broken = !!p.pre; p.hits = 0; p.u2 = 9; p.ft = 1; } falls.length = 0; dirty = true; out.length = 0; if (G.resetBreakables) G.resetBreakables(); };

  /* 도끼·개머리판을 휘두르는 동안에만 참: 총알의 짧은 토막을 날로 잘못 알지 않게 한다 */
  let blade = false; G.bkBlade = () => blade;
  G.on('init', () => { const m0 = G.meleeTick; if (m0) G.meleeTick = function (dt, held) { blade = true; try { return m0.call(this, dt, held); } finally { blade = false; } }; });
  /* 한 줄의 탄도(또는 휘두른 날)가 지나는 유리를 모두 때린다. 같은 총알을 여러 번 물어도 한 번만 센다 */
  let tick = 0;
  G.glassHit = function (ox, oy, oz, dx, dy, dz, tmax) {
    if (tmax === undefined) { dx -= ox; dy -= oy; dz -= oz; tmax = hyp(dx, dy, dz); if (tmax < 1e-6) return false; dx /= tmax; dy /= tmax; dz /= tmax; }
    if (!(tmax > 0)) return false;
    const n = grid.ray(ox, oz, dx, dz, tmax), key = dx * 3.1 + dy * 7.7 + dz * 13.3; let any = false;
    for (let k = 0; k < n; k++) {
      const i = grid.L[k], p = panes[i]; if (p.st > 1) continue;
      const dn = p.ax ? dz : dx; if (Math.abs(dn) < 1e-5) continue;
      const t = (p.f - (p.ax ? oz : ox)) / dn; if (t <= 0.02 || t >= tmax) continue;
      const u = p.ax ? ox + dx * t : oz + dz * t, y = oy + dy * t; if (u < p.a || u > p.b || y < p.y0 || y > p.y1) continue;
      if (p.tk === tick && Math.abs(p.dir - key) < 1e-6) continue;
      p.tk = tick; p.dir = key; any = true;
      const cu = (p.a + p.b) / 2, cy = (p.y0 + p.y1) / 2;
      if (++p.hits >= p.max || blade) shatter(i, false, ox + dx * t, y, oz + dz * t, dx, dz); else crack(i, u - cu, y - cy);
    }
    if (G.propRay && G.propRay(ox, oy, oz, dx, dy, dz, tmax, tick, key)) any = true;
    return any;
  };
  /* 폭발: 가까운 유리는 깨지고 조금 먼 유리는 금이 간다. G.explode가 어느 화면에서나 부르므로 알리지 않는다 */
  G.blastGlass = function (x, y, z, r, quiet) {
    r = r || 4.5; const R = r * 1.9, n = grid.near(x - R, x + R, z - R, z + R), L = Array.from(grid.L.subarray(0, n));
    for (const i of L) {
      const p = panes[i]; if (p.st > 1) continue; mid(p); const dx = PP.x - x, dz = PP.z - z, d = hyp(dx, PP.y - y, dz);
      if (d < r * 1.25) shatter(i, true, undefined, 0, 0, dx, dz, null); else if (d < R && p.st === 0 && hash(i, 9) < 0.6) crack(i, (hash(i, 11) - 0.5) * p.w * 0.7, (hash(i, 12) - 0.5) * p.h * 0.7, true, null); else continue;
      if (bk.host()) bk.send(9, i, p.st, p.u1 * 100, p.v1 * 100);      // 폭발은 저마다 셈하고, 방장이 결과를 한 번 더 알린다
    }
    if (G.blastProps) G.blastProps(x, y, z, r);
  };

  /* ── 창으로 넘어 들어가기 ── 원래 오르기(mantle.js)는 선 키가 다 들어가는 자리만 넘는다. 창은 몸을 웅크려 넘게 해 준다(널로 막힌 창은 유리 목록에 없어 넘지 못한다) */
  const WL = { over: true, drop: false, lx: 0, ly: 0, lz: 0, h: 0, top: 0 }, wq = { x: 0, z: 0 };
  function winLedge(reach) {
    const P = G.player, fx = P.fx, fz = P.fz, n = grid.near(P.bx - reach, P.bx + reach, P.bz - reach, P.bz + reach); let bt = reach, got = false;
    for (let i = 0; i < n; i++) {
      const p = panes[grid.L[i]], s = p.y0 - P.y; if (s < 0.4 || s > 1.75 || p.h < 0.8 || p.w < 0.75) continue;
      const vf = p.ax ? fz : fx, t = (p.f - (p.ax ? P.bz : P.bx)) / (vf || 1e-9); if (Math.abs(vf) < 0.55 || t < 0.05 || t > bt) continue;
      const c0 = (p.ax ? P.bx + fx * t : P.bz + fz * t); if (c0 < p.a - 0.1 || c0 > p.b + 0.1) continue; const c = Math.max(p.a + 0.3, Math.min(p.b - 0.3, c0)), sg = vf > 0 ? 1 : -1;
      if (G.rayBoxes(p.ax ? c : p.f - sg * 0.32, p.y0 + 0.35, p.ax ? p.f - sg * 0.32 : c, p.ax ? 0 : sg, 0, p.ax ? sg : 0, 0.7) < 0.69) continue;                         // 창 앞뒤가 장이나 판자로 막혔다
      for (const d of [0.8, 0.62, 1.0]) {
        const lx = p.ax ? c : p.f + sg * d, lz = p.ax ? p.f + sg * d : c, fl = G.standAt(lx, lz, p.y0 + 0.2); wq.x = lx; wq.z = lz; if (fl > p.y0 + 0.21 || G.pushOut(wq, fl, 0.26)) continue;
        WL.drop = fl < P.y - 0.6; WL.lx = lx; WL.lz = lz; WL.ly = WL.drop ? P.y : fl; WL.h = s; WL.top = p.y0 - 0.32; bt = t; got = true; break;
      }
    }
    return got ? WL : null;
  }
  G.on('init', function () {
    const M = G.mantle, tm = G.tryMantle, sc = G.scanLedge, P = G.player; if (!M || !tm) return;
    const can = () => !M.on && P.alive && !P.down && !P.vehicle && !P.glide && !P.prone && !P.swim && (G.state === 'play' || G.state === 'room' || G.state === 'title');
    G.tryMantle = function () {
      if (tm.apply(this, arguments)) return true; if (!can()) return false; const L = winLedge(1.0); if (!L) return false;
      Object.assign(M, { on: true, t: 0, T: 0.5 + 0.18 * L.h, over: true, drop: L.drop, x0: P.bx, y0: P.y, z0: P.bz, x1: L.lx, y1: L.ly, z1: L.lz, top: L.top, side: 1 });
      P.air = true; P.vx = P.vy = P.vz = 0; P.thrust = false; P.slideT = 0; P.low = ''; if (G.audio.mantle) G.audio.mantle(); if (G.haptic) { G.haptic('left', 0.7, 70); G.haptic('right', 0.5, 70); }
      return true;
    };
    if (sc) G.scanLedge = function () { sc.apply(this, arguments); if (!G.ledge && !P.air && can()) G.ledge = winLedge(1.0); };
  });

  /* ── 몸과 던진 것이 유리를 지날 때 ── 창틀을 넘으려고 다가서면 먼저 깨진다 */
  function cross(o, x, y, z, h, mine) {
    const px = o._gx, pz = o._gz; o._gx = x; o._gz = z;
    if (px === undefined || Math.abs(px - x) + Math.abs(pz - z) > 6) return;
    const L = grid.at(x, z); if (!L) return;
    for (let k = 0; k < L.length; k++) {
      const p = panes[L[k]]; if (p.st > 1 || y > p.y1 - 0.1 || y + h < p.y0 + 0.25) continue;
      const c = p.ax ? x : z; if (c < p.a - 0.12 || c > p.b + 0.12) continue;
      const q0 = (p.ax ? pz : px) - p.f, q1 = (p.ax ? z : x) - p.f; if (!(q0 * q1 < 0 || (Math.abs(q1) < (h < 0.3 ? 0.06 : 0.26) && Math.abs(q1) < Math.abs(q0)))) continue;
      shatter(L[k], !mine, x, Math.max(p.y0, Math.min(p.y1, y + h * 0.6)), z, x - px, z - pz, h < 0.3 ? null : o);
      if (h < 0.3) { o.vx *= 0.72; o.vz *= 0.72; }
      if (o === G.player) { if (G.haptic) { G.haptic('left', 0.7, 60); G.haptic('right', 0.7, 60); } if (G.shake) G.shake(0.12); }
      return;
    }
  }
  /* 헤드셋: 빠르게 휘두른 손(이나 손에 쥔 것)이 유리에 닿으면 깨진다. 천천히 댄 손은 그대로 둔다 */
  function fist(s, P) {
    const h = G.xrHand[s]; if (!h.on || G.now < (h.gkT || 0) || h.busy === 'panel' || h.busy === 'steer' || h.busy === 'climb') return;
    const v = h.vel, q = h.pos; if (v.x * v.x + v.y * v.y + v.z * v.z < 5.8 || Math.abs(q.x - P.hx) + Math.abs(q.z - P.hz) > 2.5) return;
    const L = grid.at(q.x, q.z); if (!L) return;
    for (let k = 0; k < L.length; k++) {
      const p = panes[L[k]]; if (p.st > 1 || q.y < p.y0 || q.y > p.y1) continue;
      const c = p.ax ? q.x : q.z, d = (p.ax ? q.z : q.x) - p.f, w = p.ax ? v.z : v.x; if (c < p.a || c > p.b || Math.abs(d) > 0.2 || Math.abs(w) < 1.6 || (d * w > 0 && Math.abs(d) > 0.1)) continue;
      shatter(L[k], false, q.x, q.y, q.z, v.x, v.z, P); h.gkT = G.now + 0.3;
      if (G.haptic) G.haptic(G.opt.lefty ? (s === 'R' ? 'left' : 'right') : s === 'R' ? 'right' : 'left', 0.8, 70);
      return;
    }
  }
  G.on('tick', G.paneTick = function (dt) {
    tick++;
    if (!mesh) return;
    if (skyWas !== G.skyIdx) sky();
    U.sunDir.value.copy(G.sunDir); G.camera.getWorldPosition(eye);
    for (let i = falls.length - 1; i >= 0; i--) { const p = falls[i]; dirty = true; if (p.st < 2 || (p.ft += dt / 0.6) >= 1) { p.ft = 1; falls[i] = falls[falls.length - 1]; falls.length--; } }
    const dx = eye.x - fx, dz = eye.z - fz; if (dirty || dx * dx + dz * dz > 9) fill();
    if (out.length && (flT += dt) > 0.08) flush();
    if (G.state !== 'play') return;
    const P = G.player, host = bk.host();
    if (P.alive && !P.vehicle && !P.ride && !P.fall) cross(P, P.hx, P.y, P.hz, P.crouch ? 1.1 : 1.6, true);
    if (G.inVR && G.xrHand && P.alive && !P.vehicle && !P.down) { fist('R', P); fist('L', P); }
    for (const b of G.bots) if (b.alive && !b.ride && !b.fall && !b.drop && !b.hide) cross(b, b.x, b.y, b.z, 1.5, host);
    for (const q of G.others) if (q.alive && q.seen) cross(q, q.x, q.y, q.z, 1.5, false);
    for (const g of G.nadeList) if (g.on && g.vx !== undefined) cross(g, g.x, g.y, g.z, 0.1, !g.ghost); else g._gx = undefined;
  });
  G.paneInfo = () => ({ all: panes.length, pre: panes.filter((p) => p.pre).length, shown: shown, broken: panes.filter((p) => p.st > 1 && !p.pre).length, cracked: panes.filter((p) => p.st === 1).length });
})();
