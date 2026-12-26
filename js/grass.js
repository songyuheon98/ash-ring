/* 잿빛 고리 · grass — 발밑의 풀. 둘레를 네모 뙈기로 나눠 보이는 것만 그리고, 풀포기의 자리·높이·빛깔은 그래픽 칩이 두 장의 작은 지도(땅 빛깔·우거진 정도, 키·고사리·마른 정도)와
   땅 높이 그림에서 읽는다. 지도는 플레이어를 따라 도는 128×128칸짜리 두 겹이라, 걸을 때 새로 들어온 줄만 채우면 된다 */
(function () {
  'use strict';
  const G = window.G, L = G.lin, Q = !!G.isQuest, TAU = Math.PI * 2, SIZE = G.cfg.SIZE;
  /* 단계마다: 뙈기 한 변, 포기 사이 간격, 거리 띠(나타남 시작·끝, 사라짐 시작·끝), 판 수, 마디 수, 판 너비, 어느 지도를 읽나 */
  const RINGS = Q ? [{ P: 4, gap: 0.58, b: [0, 0, 7, 10], cards: 2, seg: 1, w: 0.5, map: 0 }, { P: 8, gap: 1.05, b: [7, 9.5, 19, 25], cards: 1, seg: 1, w: 0.9, map: 0 }, { P: 16, gap: 2.0, b: [19, 24, 44, 58], cards: 1, seg: 1, w: 1.7, map: 1 }]
    : [{ P: 4, gap: 0.37, b: [0, 0, 12, 16], cards: 3, seg: 2, w: 0.58, map: 0 }, { P: 8, gap: 0.54, b: [12, 15.5, 34, 42], cards: 2, seg: 1, w: 0.8, map: 0 }, { P: 16, gap: 1.3, b: [34, 41, 88, 112], cards: 1, seg: 1, w: 1.55, map: 1 }];
  const MN = 128, MC = [0.75, 3], maps = [], NP = Q ? 4 : 8, push = Array.from({ length: NP }, () => new THREE.Vector4());
  const U = { pushP: { value: push }, uQ: { value: 1 }, uH: { value: null } };
  let ready = false, S = null;

  function hash(a, b, s) {
    let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) + s * 1442695041;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  /* ── 그 자리의 풀 ── d 우거진 정도, h 키(m), f 고사리가 섞인 비율, y 마른 정도, p 자갈 */
  const C = { d: 0, h: 0, f: 0, y: 0, p: 0 };
  function cellAt(x, z) {
    const h = G.heightAt(x, z);
    C.d = C.f = C.y = C.p = 0; C.h = 0.2;
    if (h < 0.5) return C;
    if (h < 1.25) { C.p = 0.35; return C; }
    const fw = G.flatW(x, z), pd = G.pathD(x, z);
    if (pd < 2.2 || fw > 0.42) { C.p = G.under(x, z, 0.3) ? 0 : pd < 2.2 ? 0.6 : 0.3; return C; }
    if (G.under(x, z, 0.25)) return C;
    const mk = G.floraMask(x, z); if (mk > 0.7) { C.p = 0.15; return C; }      // 장소가 덧칠한 마당·포장·밭
    const slope = (Math.abs(G.heightAt(x + 1.5, z) - h) + Math.abs(G.heightAt(x, z + 1.5) - h)) / 1.5;
    if (slope > 0.95) { C.p = 0.3; return C; }
    /* 풍경의 경계가 칸 모양으로 끊기지 않게 묻는 자리를 조금씩 흩는다 */
    const ix = Math.floor(x), iz = Math.floor(z), k = G.floraSiteAt(x + (hash(ix, iz, 1) - 0.5) * 13, z + (hash(ix, iz, 2) - 0.5) * 13), b = k < 0 ? 0 : S.b[k], g = k < 0 ? 0 : S.g[k], n = G.fbm(x * 0.055 + 3, z * 0.055 + 8, 2);
    if (b === 1) { const v = G.crater(x, z); C.p = 0.25; if (v > 41) { C.d = 0.45 * G.clamp((n - 0.35) * 3, 0, 1); C.h = 0.3; C.y = 0.9; } return C; }
    if (b === 3) { const open = g < 0.48; C.d = open ? 0.97 : 0.14 + 0.66 * n; C.h = open ? 0.24 + 0.26 * n : 0.17 + 0.13 * n; C.f = open ? 0.04 : G.clamp((n - 0.4) * 2.4, 0, 0.55); C.y = 0.2; }
    else if (b === 2) { C.d = 1; C.h = 0.38 + 0.4 * n; C.y = 0.3; }
    else if (b === 4) { const t = G.clamp((n - 0.36) * 9, 0, 1); C.d = 1; C.h = 0.34 + 0.52 * t; C.y = 0.75 + 0.25 * t; }              // 마른 억새밭: 엎드리면 몸이 묻힌다
    else if (b === 5) { C.d = 0.95; C.h = 0.18 + 0.22 * n; C.y = 0.5; }
    else if (b === 0) { C.d = 0.5 * n; C.h = 0.3; C.y = 0.7; C.p = 0.2; }
    else { C.d = 1; C.h = 0.2 + 0.32 * n; C.f = g > 0.6 && n > 0.5 ? 0.05 : 0; C.y = 0.14; }
    C.d *= (1 - mk) * G.clamp((pd - 2.2) / 1.7, 0, 1) * G.clamp(1 - fw * 2.3, 0, 1) * G.clamp((1 - slope) * 4, 0, 1) * (h < 2 ? (h - 1.25) / 0.75 : 1);
    if (C.d < 0.3) C.p = Math.max(C.p, 0.12);
    return C;
  }
  /* 엎드린 몸이 묻히는 키 큰 풀밭인가 */
  G.tallGrass = function (x, z) { if (!S) return 0; cellAt(x, z); return C.d > 0.6 && C.h > 0.6 ? 1 : 0; };

  /* 놓인 물건 둘레의 풀은 눌려 있다: 0.75 m 칸 지도에서 그 칸의 키만 낮춘다(그리는 값은 그대로). 0.5초마다 45 m 안의 물건을 훑고, 놓이거나 사라진 칸만 다시 채운다 */
  const laid = new Map(), LK = (i, j) => (i + 4096) * 8192 + j + 4096; let layT = 0, layN = 0;
  function layItems() {
    if (G.now < layT && layT < G.now + 1) return; layT = G.now + 0.5; layN++;
    const L = G.items, P = G.player, m = maps[0], c = m.c; let ch = false; if (!L) return;
    const mark = (k) => { const i = Math.floor(k / 8192) - 4096, j = (k % 8192) - 4096; m.wi[(j & (MN - 1)) * MN + (i & (MN - 1))] = 1e9; ch = true; };
    const c2 = (x, z) => { const i0 = Math.floor(x / c - 0.5), j0 = Math.floor(z / c - 0.5); for (let q = 0; q < 4; q++) { const k = LK(i0 + (q & 1), j0 + (q >> 1)); if (!laid.has(k)) mark(k); laid.set(k, layN); } };
    for (let n = 0; n < L.length; n++) {
      const t = L[n]; if (!t.alive || Math.abs(t.x - P.hx) > 45 || Math.abs(t.z - P.hz) > 45 || Math.abs(t.y - G.heightAt(t.x, t.z)) > 0.3) continue;
      c2(t.x, t.z);
    }
    for (const a of G.airdrops || []) if (a.on && a.landed && Math.abs(a.x - P.hx) < 45 && Math.abs(a.z - P.hz) < 45) for (let q = 0; q < 4; q++) c2(a.x + (q & 1 ? 0.6 : -0.6), a.z + (q > 1 ? 0.6 : -0.6));      // 내려앉은 보급 상자 속으로 풀이 뚫고 나오지 않게
    const BE = G.alive && G.alive.beasts;
    if (BE) for (const g of BE.act) if (g.k === 'hare' || g.sort === 'frog') for (const b of g.b) if (!b.gone && b.act !== 2 && b.v < 0.05 && Math.abs(b.x - P.hx) < 45 && Math.abs(b.z - P.hz) < 45) c2(b.x, b.z);      // 토끼·개구리가 앉은 자리도 눌려 있다
    laid.forEach((v, k) => { if (v !== layN) { laid.delete(k); mark(k); } });
    if (ch) m.todo = true;
  }

  /* ── 따라 도는 지도 ── */
  function makeMap(c) {
    const a = new Uint8Array(MN * MN * 4), b = new Uint8Array(MN * MN * 4), t = [a, b].map((d) => { const q = new THREE.DataTexture(d, MN, MN, THREE.RGBAFormat); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.magFilter = q.minFilter = THREE.LinearFilter; q.needsUpdate = true; return q; });
    return { c: c, a: a, b: b, t: t, wi: new Int32Array(MN * MN).fill(1e9), wj: new Int32Array(MN * MN).fill(1e9), ci: 1e9, cj: 1e9, todo: true };
  }
  let spiral = null;                                         // 가까운 칸부터 채우는 차례
  function fillMap(m, px, pz, ms) {
    const ci = Math.floor(px / m.c), cj = Math.floor(pz / m.c);
    if (ci === m.ci && cj === m.cj && !m.todo) return;
    if (Math.abs(ci - m.ci) > MN / 2 || Math.abs(cj - m.cj) > MN / 2) { for (let i = 3; i < m.a.length; i += 4) m.a[i] = m.b[i] = 0; m.wi.fill(1e9); }      // 멀리 옮겨 갔으면 옛 풀을 지운다
    m.ci = ci; m.cj = cj;
    const end = performance.now() + ms;
    let n = 0, left = false;
    for (let q = 0; q < spiral.length; q += 2) {
      const i = ci + spiral[q], j = cj + spiral[q + 1], k = (j & (MN - 1)) * MN + (i & (MN - 1));
      if (m.wi[k] === i && m.wj[k] === j) continue;
      if ((n & 31) === 31 && performance.now() > end) { left = true; break; }
      n++; m.wi[k] = i; m.wj[k] = j;
      const x = (i + 0.5) * m.c, z = (j + 0.5) * m.c, o = k * 4;
      cellAt(x, z); if (m === maps[0] && laid.size && laid.has(LK(i, j))) { C.h = Math.min(0.13, C.h * 0.4); C.f = 0; }
      m.a[o + 3] = C.d * 255; m.b[o] = Math.min(255, (C.h / 1.2) * 255); m.b[o + 1] = C.f * 255; m.b[o + 2] = C.y * 255; m.b[o + 3] = C.p * 255;
      if (C.d > 0 || C.p > 0) { const g3 = G.groundRGB(x, z, G.heightAt(x, z), 0); m.a[o] = Math.min(255, Math.sqrt(L(g3[0])) * 255); m.a[o + 1] = Math.min(255, Math.sqrt(L(g3[1])) * 255); m.a[o + 2] = Math.min(255, Math.sqrt(L(g3[2])) * 255); }
    }
    m.todo = left;
    if (n) m.t[0].needsUpdate = m.t[1].needsUpdate = true;
  }

  /* ── 풀 그림 ── 4×2칸: 짧은 풀 둘, 이삭 달린 마른풀 둘, 고사리, 늪 풀, 토끼풀, 들꽃 섞인 풀. 풀은 밝기만 그리고 빛깔은 그 자리 땅에서 가져온다 */
  function sheet() {
    const css = (v, r, g, b) => 'rgb(' + Math.min(255, v * r | 0) + ',' + Math.min(255, v * g | 0) + ',' + Math.min(255, v * b | 0) + ')';
    const blades = (g, r, n, h0, h1, w, tall) => {
      for (let i = 0; i < n; i++) {
        const d = i / n, o = (r() * 2 - 1) * 0.6 + (r() + r() - 1) * 0.4, x = 128 + o * 110, h = (h0 + r() * (h1 - h0)) * (1 - 0.5 * o * o), lean = (r() - 0.5) * (tall ? 46 : 78) * (1 - 0.6 * o * o), v = (0.66 + 0.34 * d) * (0.86 + r() * 0.28), gr = g.createLinearGradient(0, 256, 0, 256 - h);
        gr.addColorStop(0, css(118 * v, 1, 1, 0.95)); gr.addColorStop(0.55, css(168 * v, 1, 1, 0.92)); gr.addColorStop(1, css(222 * v, 1.04, 1, 0.8));
        g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, 257); g.quadraticCurveTo(x - w * 0.8 + lean * 0.25, 256 - h * 0.6, x + lean, 256 - h); g.quadraticCurveTo(x + w * 0.9 + lean * 0.3, 256 - h * 0.55, x + w, 257); g.fill();
        if (tall && i % 3 === 0) { g.strokeStyle = css(232 * v, 1.05, 0.98, 0.78); g.lineWidth = 1.8; for (let j = 0; j < 9; j++) { const t = j / 9, X = x + lean * (1 - t * 0.12), Y = 256 - h + t * 30; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + (r() - 0.4) * 12, Y - 11); g.stroke(); } }
      }
    };
    return G.leafSheet([
      (g, r) => blades(g, r, 96, 70, 240, 3.0), (g, r) => blades(g, r, 80, 60, 248, 3.4),
      (g, r) => blades(g, r, 78, 130, 250, 2.6, true), (g, r) => blades(g, r, 66, 110, 252, 2.9, true),
      (g, r) => {                                            // 고사리 포기: 다섯 잎줄기
        for (let f = 0; f < 6; f++) { const a = -Math.PI / 2 + (f - 2.5) * 0.4 + (r() - 0.5) * 0.12, len = 205 - Math.abs(f - 2.5) * 16; let x = 128, y = 254, an = a; const fv = 0.74 + r() * 0.26; for (let i = 0; i < 27; i++) { const t = i / 27, l = 40 * Math.sin(Math.min(1, t * 1.05 + 0.12) * Math.PI) * (1 - t * 0.35), v = fv * (0.86 + 0.24 * t) * (0.94 + r() * 0.12); for (const s of [-1, 1]) { g.fillStyle = css(255 * v, 0.37, 0.45, 0.2); g.save(); g.translate(x, y); g.rotate(an + s * 1.02); g.beginPath(); g.moveTo(0, -2.5); g.quadraticCurveTo(l * 0.6, -2.9, l, 0); g.quadraticCurveTo(l * 0.6, 2.3, 0, 2.5); g.fill(); g.restore(); } g.strokeStyle = css(190, 0.45, 0.45, 0.2); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); an += (f - 2.5) * 0.01; x += Math.cos(an) * (len / 27); y += Math.sin(an) * (len / 27); g.lineTo(x, y); g.stroke(); } }
      },
      (g, r) => blades(g, r, 60, 110, 250, 4.4),
      (g, r) => { for (let i = 0; i < 70; i++) { const x = 16 + r() * 224, h = 30 + r() * 96, v = 0.55 + (i / 70) * 0.5; g.strokeStyle = css(120, 1, 1, 0.9); g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 3, 256 - h); g.stroke(); for (let k = 0; k < 3; k++) { g.fillStyle = css(205 * v, 1, 1.04, 0.86); g.beginPath(); g.ellipse(x + 3 + Math.cos(k * 2.1 - 1.5) * 8, 256 - h + Math.sin(k * 2.1 - 1.5) * 7, 8, 6, k * 2.1 - 1.5, 0, TAU); g.fill(); } } },
      (g, r) => { blades(g, r, 60, 60, 190, 3.0); for (let i = 0; i < 15; i++) { const x = 20 + r() * 216, h = 120 + r() * 116, c = i < 6 ? [1.05, 0.86, 0.2] : i < 11 ? [1, 0.98, 0.94] : [0.68, 0.56, 1]; g.strokeStyle = css(150, 0.8, 1, 0.6); g.lineWidth = 2; g.beginPath(); g.moveTo(x, 256); g.lineTo(x, 256 - h); g.stroke(); for (let k = 0; k < 6; k++) { g.fillStyle = css(240, c[0], c[1], c[2]); g.beginPath(); g.arc(x + Math.cos(k * 1.047) * 6, 256 - h + Math.sin(k * 1.047) * 5, 4.6, 0, TAU); g.fill(); } g.fillStyle = css(235, 0.95, 0.7, 0.2); g.beginPath(); g.arc(x, 256 - h, 3.4, 0, TAU); g.fill(); } }
    ], 4, 2, Q ? 256 : 512, 4711);
  }

  /* ── 재질 ── */
  const VS = [
    'attribute vec4 aR;\nattribute vec3 iP;\nuniform highp sampler2D uH;\nuniform sampler2D uA;\nuniform sampler2D uB;\nuniform vec4 uWind;\nuniform vec4 uEye;\nuniform vec4 uBand;\nuniform vec4 uP;\nuniform float uQ;\nuniform vec4 pushP[' + NP + '];\nvarying vec3 vTint;\nvarying vec2 vG;\nvarying float vLeaf;',
    'float gH(vec2 p) { vec2 f = clamp((p + ' + (SIZE / 2).toFixed(1) + ') / ' + (SIZE / G.cfg.SEG).toFixed(4) + ', 0.0, ' + (G.cfg.SEG - 0.001).toFixed(3) + '); ivec2 i = ivec2(f); vec2 u = f - vec2(i);',
    '  float a = texelFetch(uH, i, 0).r, b = texelFetch(uH, i + ivec2(1, 0), 0).r, c = texelFetch(uH, i + ivec2(0, 1), 0).r, d = texelFetch(uH, i + ivec2(1, 1), 0).r;',
    '  return u.x + u.y <= 1.0 ? a + u.x * (b - a) + u.y * (c - a) : d + (1.0 - u.x) * (c - d) + (1.0 - u.y) * (b - d); }',
    'vec3 gN(vec2 p) { ivec2 i = clamp(ivec2((p + ' + (SIZE / 2).toFixed(1) + ') / ' + (SIZE / G.cfg.SEG).toFixed(4) + ' + 0.5), ivec2(1), ivec2(' + (G.cfg.SEG - 1) + ')); return normalize(vec3(texelFetch(uH, i - ivec2(1, 0), 0).r - texelFetch(uH, i + ivec2(1, 0), 0).r, ' + (2 * SIZE / G.cfg.SEG).toFixed(4) + ', texelFetch(uH, i - ivec2(0, 1), 0).r - texelFetch(uH, i + ivec2(0, 1), 0).r)); }'      // 땅의 기울기: 풀도 땅과 같은 쪽으로 빛을 받는다
  ].join('\n');
  const ROOT = [                                             // 포기 자리: 뙈기를 넷 중 한 방향으로 돌려 놓아 되풀이가 눈에 띄지 않는다
    'vec2 rt = iP.z < 0.5 ? aR.xy : iP.z < 1.5 ? vec2(aR.y, 1.0 - aR.x) : iP.z < 2.5 ? 1.0 - aR.xy : vec2(1.0 - aR.y, aR.x);',
    'vec2 gw = iP.xy + rt * uP.x; vec4 ga = texture2D(uA, gw / (uP.y * 128.0)), gb = texture2D(uB, gw / (uP.y * 128.0));',
    'float gy = gH(gw), gd = distance(vec3(gw.x, gy, gw.y), uEye.xyz), sc = (uBand.y > 0.0 ? smoothstep(uBand.x, uBand.y, gd) : 1.0) * (1.0 - smoothstep(uBand.z, uBand.w, gd));',
    'float r1 = fract(aR.z + iP.z * 0.27 + iP.x * 0.137 + iP.y * 0.071), r2 = fract(aR.w + iP.x * 0.093 + iP.y * 0.173);'
  ].join('\n') + '\n';
  const GRASS_VS = ROOT + [
    'float on = step(r1, ga.a * uQ) * step(0.02, ga.a);',
    'bool fern = fract(r2 * 7.31) < gb.g; float hg = gb.r * 1.2;',
    'float tl = fern ? 4.0 : hg > 0.55 ? (r2 < 0.5 ? 2.0 : 3.0) : fract(r2 * 13.7) < 0.015 + 0.2 * smoothstep(0.35, 0.95, sin(gw.x * 0.13 + 1.7 * sin(gw.y * 0.05)) * sin(gw.y * 0.11 + 1.3)) && gb.b < 0.6 ? 7.0 : fract(r2 * 5.3) < 0.1 && gb.b < 0.4 ? 6.0 : hg > 0.42 && gb.b < 0.45 && r2 < 0.5 ? 5.0 : (r2 < 0.55 ? 0.0 : 1.0);',
    'float hh = (fern ? 0.55 : hg) * (0.68 + 0.62 * r2) * on * sc * uP.w, ww = (fern ? 1.05 : 0.8 + hg * 0.55) * on * sqrt(sc);',
    'float ya = r1 * 40.0, cy = cos(ya), sy = sin(ya); vec3 lp = vec3(position.x * cy + position.z * sy, position.y, position.z * cy - position.x * sy); lp.xz *= ww; lp.y *= hh;',
    'float gst = 0.55 + 0.45 * sin(uWind.z * 0.8 - dot(gw, uWind.xy) * 0.055), gp = uWind.z * 2.1 + gw.x * 0.6 + gw.y * 0.4, t2 = position.y * position.y * hh;',
    'lp.xz += uWind.xy * (t2 * uWind.w * (0.05 + 0.24 * gst + 0.1 * sin(gp)) * (0.7 + 0.6 * r2)); lp.xz += vec2(cos(ya * 1.7), sin(ya * 1.7)) * (t2 * 0.22);  lp.x += t2 * 0.1 * sin(gp * 1.7 + r2 * 9.0);',
    'for (int i = 0; i < ' + NP + '; i++) { vec2 dd = gw - pushP[i].xy; float dl = length(dd), k = (1.0 - smoothstep(pushP[i].z * 0.35, pushP[i].z, dl)) * pushP[i].w; lp.xz += (dl > 0.001 ? dd / dl : vec2(0.0, 1.0)) * (k * lp.y * 1.25); lp.y *= 1.0 - k * 0.74; }',      // 발밑에서 바깥으로 눕는다
    'vec3 transformed = vec3(gw.x + lp.x, gy - 0.03 + lp.y, gw.y + lp.z);',
    'vG = vec2((mod(tl, 4.0) + clamp(uv.x, 0.02, 0.98)) / 4.0, (floor(tl / 4.0) + clamp(1.0 - uv.y, 0.02, 0.985)) / 2.0);',
    /* 밑동은 땅과 같은 빛깔, 끝으로 갈수록 밝고 마른 곳일수록 누렇다 */
    'vec3 gc = ga.rgb * ga.rgb; float lum = dot(gc, vec3(0.3, 0.59, 0.11));',
    'vTint = fern ? mix(vec3(1.0), gc * 5.5, 0.45) * (0.8 + 0.5 * r2) * mix(0.6, 1.4, position.y) : mix(gc, vec3(lum * 1.45, lum * 1.16, lum * 0.6), gb.b * 0.55 * position.y) * mix(2.8, 2.65 - 0.35 * step(0.55, hg), position.y) * (0.86 + 0.28 * r2);',
    'vLeaf = 0.55 * position.y; vNormal = normalize(normalMatrix * mix(vec3(0.0, 1.0, 0.0), gN(gw), 0.85));'
  ].join('\n');
  const STONE_VS = ROOT + 'float on = step(r1, gb.a * uQ), s = (0.5 + 1.1 * r2 * r2) * on * sc;\nvec3 transformed = vec3(gw.x + position.x * s, gy + position.y * s, gw.y + position.z * s);\n' +
    'vec3 gc = ga.rgb * ga.rgb; vTint = mix(vec3(dot(gc, vec3(0.33))), gc, 0.45) * (0.62 + 0.5 * r2); vLeaf = 0.0; vG = vec2(0.0);';
  function material(ring, stone) {
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: stone ? THREE.FrontSide : THREE.DoubleSide, alphaToCoverage: !stone });
    if (!stone) mat.map = G.grassTex;
    mat.defines = stone ? { GR_STONE: 1 } : { GR_LEAF: 1 };
    const m = maps[ring.map], band = { value: new THREE.Vector4().fromArray(ring.b) }, P = { value: new THREE.Vector4(ring.P, m.c, 0, ring.map ? 1.12 : 1) };
    mat.onBeforeCompile = (sh) => {
      const u = sh.uniforms;
      u.uH = U.uH; u.uA = { value: m.t[0] }; u.uB = { value: m.t[1] }; u.uWind = G.floraU.wind; u.uEye = G.floraU.eye; u.uBand = band; u.uP = P; u.uQ = U.uQ; u.pushP = U.pushP; u.wetK = G.wetK;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VS)
        .replace('#include <beginnormal_vertex>', '#ifdef GR_STONE\nvec3 objectNormal = normal;\n#else\nvec3 objectNormal = vec3(0.0, 1.0, 0.0);\n#endif')
        .replace('#include <begin_vertex>', '#ifdef GR_STONE\n' + STONE_VS + '\n#else\n' + GRASS_VS + '\n#endif');
      /* 잎은 어느 쪽에서 보든 법선을 위로 두어 땅과 같은 밝기로 칠한다. 비 오는 날에는 풀도 젖어 조금 짙다 */
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float wetK;\nvarying vec3 vTint;\nvarying vec2 vG;\nvarying float vLeaf;')
        .replace('#include <map_fragment>', '#ifdef GR_LEAF\nvec4 tx = texture2D(map, vG);\nfloat ml = max(0.0, 0.5 * log2(max(dot(dFdx(vG), dFdx(vG)), dot(dFdy(vG), dFdy(vG))) * ' + (Q ? '524288.0' : '2097152.0') + '));\nfloat al = clamp((tx.a * (1.0 + min(ml, 4.0) * 0.26) - 0.42) / max(fwidth(tx.a), 0.02) + 0.5, 0.0, 1.0);\nif (al < 0.4) discard;\ndiffuseColor.rgb *= tx.rgb * vTint;\n#else\nfloat al = 1.0;\ndiffuseColor.rgb *= vTint;\n#endif\ndiffuseColor.rgb *= 1.0 - 0.15 * wetK;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(vNormal); geometryNormal = normal;')
        .replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + G.LEAF_LIGHT)
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = al;');
    };
    return G.cloudify(mat);
  }

  /* 뙈기 하나의 모양: 포기를 격자에 흩어 놓고, 포기마다 판 몇 장을 엇갈려 세운다 */
  function patch(ring, seed) {
    const r = G.mulberry(seed), p = [], u = [], q = [], I = [], n = Math.round(ring.P / ring.gap);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const rx = (i + 0.1 + r() * 0.8) / n, rz = (j + 0.1 + r() * 0.8) / n, a1 = r(), a2 = r(), a0 = r() * 3.14;
      for (let c = 0; c < ring.cards; c++) {
        const a = a0 + (c / ring.cards) * Math.PI, cx = Math.cos(a), cz = Math.sin(a), off = ring.cards > 1 ? (c - (ring.cards - 1) / 2) * 0.1 : 0, b = p.length / 3;
        for (let k = 0; k <= ring.seg; k++) for (const e of [-1, 1]) { p.push(cx * e * ring.w * 0.5 - cz * off, k / ring.seg, cz * e * ring.w * 0.5 + cx * off); u.push(e < 0 ? 0 : 1, k / ring.seg); q.push(rx, rz, a1, a2); }
        for (let k = 0; k < ring.seg; k++) I.push(b + k * 2, b + k * 2 + 1, b + k * 2 + 3, b + k * 2, b + k * 2 + 3, b + k * 2 + 2);
      }
    }
    return geo(p, u, q, I);
  }
  function stones(ring, seed) {                              // 자갈: 납작한 여덟 면짜리 돌
    const r = G.mulberry(seed), p = [], u = [], q = [], N = [], I = [];
    for (let i = 0; i < 13; i++) {                         // 땅에 반쯤 묻힌 둥근 조약돌: 오각 윗면과 옆면 두른 띠
      const rx = r(), rz = r(), a1 = r(), a2 = r(), R = 0.03 + r() * r() * 0.055, H = R * (0.5 + r() * 0.4), sx = 0.75 + r() * 0.5, a0 = r() * 6, b = p.length / 3;
      const add = (x, y, z, n) => { const l = Math.hypot(n[0], n[1], n[2]); p.push(x, y, z); N.push(n[0] / l, n[1] / l, n[2] / l); u.push(0, 0); q.push(rx, rz, a1, a2); };
      for (let k = 0; k < 6; k++) { const a = a0 + k * 1.0472, c = Math.cos(a), s = Math.sin(a), w = R * (0.85 + r() * 0.3); add(c * w * sx, -0.012, s * w, [c, 0.35, s]); add(c * w * sx * 0.62, H * (0.85 + r() * 0.3), s * w * 0.62, [c * 0.5, 1, s * 0.5]); }
      for (let k = 0; k < 6; k++) { const c = b + k * 2, d = b + ((k + 1) % 6) * 2; I.push(c, c + 1, d + 1, c, d + 1, d); if (k > 0 && k < 5) I.push(b + 1, d + 1, c + 1); }
    }
    return geo(p, u, q, I, N);
  }
  function geo(p, u, q, I, N) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aR', new THREE.Float32BufferAttribute(q, 4));
    if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setIndex(I.length > 65000 || p.length / 3 > 65000 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
    const ip = new THREE.InstancedBufferAttribute(new Float32Array(400 * 3), 3); ip.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', ip); g.instanceCount = 0;
    return g;
  }

  const layers = [];
  G.initGrass = function () {
    S = G.floraSites();
    G.grassTex = sheet();
    const ht = new THREE.DataTexture(G.hgrid, G.cfg.SEG + 1, G.cfg.SEG + 1, THREE.RedFormat, THREE.FloatType);
    ht.magFilter = ht.minFilter = THREE.NearestFilter; ht.needsUpdate = true; U.uH.value = ht;
    for (const c of MC) maps.push(makeMap(c));
    const o = []; for (let j = -MN / 2; j < MN / 2; j++) for (let i = -MN / 2; i < MN / 2; i++) o.push([i, j, i * i + j * j]);
    o.sort((a, b) => a[2] - b[2]); spiral = new Int16Array(o.length * 2); o.forEach((v, i) => { spiral[i * 2] = v[0]; spiral[i * 2 + 1] = v[1]; });
    RINGS.forEach((ring, i) => layers.push({ R: ring, m: new THREE.Mesh(patch(ring, 77 + i * 13), material(ring, false)) }));
    const sr = { P: 4, b: [0, 0, Q ? 10 : 20, Q ? 14 : 27], map: 0 };
    layers.push({ R: sr, m: new THREE.Mesh(stones(sr, 47), material(sr, true)), stone: true });
    for (const l of layers) { l.m.frustumCulled = false; l.m.matrixAutoUpdate = false; l.m.receiveShadow = l.R.map === 0; l.g = l.m.geometry; l.A = l.g.attributes.iP; l.tris = l.g.index.count / 3; G.scene.add(l.m); }
    ready = true;
  };

  /* 풀 헤치기: 발 둘레(차는 차체 둘레)의 풀이 바깥쪽으로 눕는다. 나(또는 내가 탄 차)와 가까운 캐릭터 셋의 자리를 넘긴다(x, z, 반지름) */
  const near = [null, null, null], nearD = [0, 0, 0], trail = [0, 1, 2, 3].map(() => ({ x: 0, z: 0, r: 0, t: -99 })); let ti = 0, lx = 1e9, lz = 1e9;      // trail: 지나온 자리의 풀은 3초에 걸쳐 도로 일어선다(PC만)
  function consider(b) {
    const P = G.player;
    if (!b || !b.alive || b.ride || b.air) return;
    const dx = b.x - P.hx, dz = b.z - P.hz, d2 = dx * dx + dz * dz;
    if (d2 > 900 || b.y - G.heightAt(b.x, b.z) > 0.6) return;
    for (let j = 0; j < 3; j++) if (!near[j] || d2 < nearD[j]) { for (let k = 2; k > j; k--) { near[k] = near[k - 1]; nearD[k] = nearD[k - 1]; } near[j] = b; nearD[j] = d2; return; }
  }
  function pushers() {
    const P = G.player;
    let n = 0;
    if (P.alive !== false) {
      if (P.vehicle) push[n++].set(P.vehicle.x, P.vehicle.z, 2.1, 1);
      else if (P.y - G.heightAt(P.hx, P.hz) < 0.6) push[n++].set(P.hx, P.hz, P.prone ? 1.3 : 0.95, 1);
      const w = P.vehicle ? 2 : P.prone ? 1.25 : 0.85, dx = P.hx - lx, dz = P.hz - lz;
      if (NP > 4 && P.y - G.heightAt(P.hx, P.hz) < 0.6 && dx * dx + dz * dz > w * w * 0.8) { const q = trail[ti = (ti + 1) & 3]; q.x = lx === 1e9 ? P.hx : lx; q.z = lz === 1e9 ? P.hz : lz; q.r = w; q.t = G.now; lx = P.hx; lz = P.hz; }
    }
    near[0] = near[1] = near[2] = null;
    const B = G.bots || [], O = G.others || [];
    for (let i = 0; i < B.length; i++) consider(B[i]);
    for (let i = 0; i < O.length; i++) consider(O[i]);
    for (let j = 0; j < 3 && n < 4; j++) if (near[j]) push[n++].set(near[j].x, near[j].z, near[j].prone ? 1.2 : 0.85, 1);
    if (NP > 4) for (let j = 0; j < 4; j++) { const q = trail[j], k = Math.min(1, 1 - (G.now - q.t) / 3); if (k > 0) push[n++].set(q.x, q.z, q.r, k * k * (3 - 2 * k) * 0.8); }
    for (; n < NP; n++) push[n].set(0, 0, 0, 0);
  }
  const stats = (G.grassStats = { tris: 0, calls: 0, ms: 0 });

  G.updateGrass = function () {
    if (!ready) return;
    const P = G.player, up = P.hy - G.heightAt(P.hx, P.hz);
    if (up < 120) { const t0 = performance.now(); layItems(); fillMap(maps[0], P.hx, P.hz, Q ? 0.5 : 0.8); fillMap(maps[1], P.hx, P.hz, Q ? 0.4 : 0.6); stats.ms = performance.now() - t0; }
    if (up < 60) pushers();
  };
  /* 그리기 직전, 이번 시야로 보이는 뙈기만 고른다(flora5의 추리기 다음에 불린다) */
  G.cullGrass = function (cp, view, fog) {
    if (!ready) return;
    const gh = G.heightAt(cp.x, cp.z), up = cp.y - gh, q = G.q ? G.q.grass : 1;
    U.uQ.value = q; stats.tris = stats.calls = 0;
    for (const l of layers) {
      const R = l.R, W = R.P, far = Math.min(R.b[3], fog), nr = R.b[0], A = l.A.array, m = maps[R.map], cap = A.length / 3;
      let n = 0;
      if (up < Math.min(60, far) && q > 0 && cp.y > gh - 3) {
        const i0 = Math.floor((cp.x - far) / W), i1 = Math.floor((cp.x + far) / W), j1 = Math.floor((cp.z + far) / W);
        for (let j = Math.floor((cp.z - far) / W); j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = (i + 0.5) * W, z = (j + 0.5) * W, dx = Math.max(0, Math.abs(x - cp.x) - W / 2), dz = Math.max(0, Math.abs(z - cp.z) - W / 2);
          if (dx * dx + dz * dz > far * far) continue;
          const fx = Math.abs(x - cp.x) + W / 2, fz = Math.abs(z - cp.z) + W / 2;
          if (fx * fx + fz * fz < nr * nr) continue;                          // 더 촘촘한 단계가 다 덮는 자리
          if (view(x, G.heightAt(x, z) + 0.3, z, W * 0.72 + 0.8) < 0) continue;
          /* 풀이 하나도 없는 뙈기(길·마당·물)는 건너뛴다 */
          const c = m.c, k = Math.max(1, Math.round(W / c / 5)), arr = l.stone ? m.b : m.a, a0 = Math.floor((i * W) / c), b0 = Math.floor((j * W) / c), e = Math.ceil(W / c);
          let any = 0;
          for (let b = 0; b <= e && !any; b += k) for (let a = 0; a <= e; a += k) if (arr[(((b0 + b) & (MN - 1)) * MN + ((a0 + a) & (MN - 1))) * 4 + 3] > 6) { any = 1; break; }
          if (!any || n >= cap) continue;
          A[n * 3] = i * W; A[n * 3 + 1] = j * W; A[n * 3 + 2] = (hash(i, j, 5) * 4) | 0; n++;
        }
      }
      l.g.instanceCount = n; l.m.visible = n > 0;
      if (n) { l.A.updateRange.offset = 0; l.A.updateRange.count = n * 3; l.A.needsUpdate = true; stats.tris += n * l.tris; stats.calls++; }
    }
  };
})();
