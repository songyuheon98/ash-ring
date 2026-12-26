/* 잿빛 고리 · pfrhair — 진짜처럼 보이는 머리카락. 자료 pfrh1.js(기준 머리 위에서 길러 구운 올 묶음 + 올 그림)를 아무 얼굴에나 입힌다
   pfhgen·pfhstyle·pfhmen·pfhwomen·pfhat 뒤에 싣는다. 모자·헬멧·흔들림·장신구는 옛 연결(H.wear)을 그대로 쓴다. G.PF.real === false면 아무것도 바꾸지 않는다
   묶음 한 장: 마디마다 자리(머리 가운데 C에서, 0.02 mm)와 그늘. 기준 머리의 살갗과 지금 얼굴의 살갗의 차이(같은 쪽에서 잰 거리)만큼 밀어 얹는다
   MAP: 머리 번호(look.hat) → 여·남의 머리. 자료의 형식: docs/face-data.md */
(function () {
  'use strict';
  const G = window.G, H = G.PFH; if (!H || (G.PF && G.PF.real === false)) return; let Z = G.PFRH;
  /* 자료가 아직 없으면 스스로 부른다(페이지에 pfrh1.js 줄이 있으면 바로 시작한다) */
  if (Z) start(); else G.PP.wait.push(new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/pfrh1.js?' + Date.now(); s.onload = () => { Z = G.PFRH; const n = G.PP.wait.length; start(); Promise.all(G.PP.wait.slice(n)).then(ok, no); }; s.onerror = () => no(new Error('pfrh1.js가 없다')); document.head.appendChild(s); }));
  function start() {
  const Q = !!G.isQuest, ST = H.STYLES, D = Math.PI / 180, { sm, mix, cl, C } = H, CY = C[1], CZ = C[2], NA = 120, NE = 68;
  const b64 = (s) => { const b = atob(s), n = b.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = b.charCodeAt(i); return a; };
  const inflate = (s) => new Response(new Blob([b64(s)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  let RAW = null, REF = null; const R = (G.PFR = G.PFR || {});
  /* G.PFR.hair(look, q, w) → { parts, helm, life, dispose }. w = G.PFR.WHO의 한 사람. 나누어 지을 때는 G.PFR.hair.steps */
  const GREY = { 14: 0.9, 16: 0.55 };      // 센 머리 올의 몫
  /* 사진 속 이마 선과 기준 선의 차이, 도. 낮은 쪽만 따라가고 1.5도 더 덮는다 */
  const HL = [-3.2,-4.5,-1.5,-6.3,-1.5,-1.5,-1.5,-1.5,-1.5,-1.5,-2.1,-5.8,-3.7,-1.5,-3.7,-1.5,-1.5,-1.5,-1.5,-1.5,-7,-1.5,-1.5,-5.6,-1.5,-7,-3.1,-1.5];
  const hairS = function* (look, q, w) {
    const geo = R.geometry(w, 0), key = 'pfr' + w.no, S0 = crown(yield* H.fieldS(geo, w.sex, key), geo, w.sex); yield; const mk = H.marksOf ? H.marksOf(look, S0) : null, h = yield* H.hairS(look, q ? 1 : 0, { surf: S0, key: key, geo: geo, marks: Object.assign({}, mk, w.marks, { grey: GREY[w.no] || 0, up: HL[w.no] || 0 }) });
    return { parts: h.parts, style: h.style, helm: H.helm, life(p, dt) { H.sway(p, dt); }, dispose() { for (const s of h.parts) s.geo.dispose(); } }; };
  R.hair = Object.assign((look, q, w) => G.PP.run(hairS(look, q, w)), { steps: hairS, MAP: null, cuts: Object.keys(Z.L) }); R.hairFor = R.hair;
  G.PP.wait.push(Promise.all([inflate(Z.z), inflate(Z.ref)]).then(([a, b]) => { RAW = new Uint8Array(a); const r = new Uint16Array(b), n = NA * NE; REF = [0, 1].map((s) => { const g = new Float32Array(n); for (let i = 0; i < n; i++) g[i] = r[s * n + i] / 1e5; return g; }); Z.z = Z.ref = null; }));
  const refAt = (g, x, y, z) => { const a = (Math.atan2(x, z) / D + 360) % 360 / 3, e = cl((Math.asin(cl(y, -1, 1)) / D + 80) / 2.5, 0, NE - 1.001), i = a | 0, j = e | 0, u = a - i, v = e - j, i0 = i % NA, i1 = (i + 1) % NA; return (g[j * NA + i0] * (1 - u) + g[j * NA + i1] * u) * (1 - v) + (g[(j + 1) * NA + i0] * (1 - u) + g[(j + 1) * NA + i1] * u) * v; };
  /* 한 머리의 한 단계: 자료에서 필요한 토막만 읽는다 */
  const got = new Map(), size = (n, r) => n * 10 + r * 7 + 1536; function cut(name, q) {
    const k = name + q; let c = got.get(k); if (c) return c; const L = Z.L[name], n = L[1 + q * 2], r = L[2 + q * 2]; let at = L[0] + (q ? size(L[1], L[2]) : 0); const h = RAW.subarray(at, at + n * 10); at += n * 10; const P = [0, 1, 2].map((k) => { const lo = RAW.subarray(at, at + r), hi = RAW.subarray(at + r * 3, at + r * 4), o = new Float32Array(r); at += r; let s = 0; for (let i = 0; i < r; i++) { s = ((s + (lo[i] | hi[i] << 8)) << 16) >> 16; o[i] = s * 2e-5; } return o; }); at += r * 3;
    c = { n: n, r: r, h: h, P: P, o: RAW.subarray(at, at + r), shade: RAW.subarray(at + r, at + r + 1536), sex: L[5], js: L[6] }; got.set(k, c); return c;
  }
  R.hair.cut = cut;

  /* ── 올 그림 ── 옛 그림 한 장의 긴 가닥 칸 여덟(l0~l7)만 갈아 끼운다. 작은 그림은 칸마다 잘리지 않는 넓이가 같도록 알파를 맞춘다 */
  const tex0 = H.hairTex; let IMG = null, done = false; H.hairTex = function () { const t = tex0(); blit(t); return t; };
  function blit(t) {
    if (done || !IMG || !t.mipmaps || !t.mipmaps.length) return; done = true; let a = IMG, w = 1024, h = 640, l0 = 0; const S = t.mipmaps[0].width; for (let l = 0; w >= 8; l++) {
      if (w <= S) { const m = t.mipmaps[l0++], d = m.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * m.width + x) * 4, p = (y * w + x) * 4, k = l ? (Z.cov[(x * 8 / w) | 0][l - 1] || 1) : 1; d[o] = a[p]; d[o + 1] = a[p + 1]; d[o + 2] = a[p + 2]; d[o + 3] = Math.min(255, a[p + 3] * k); } }
      const W = w >> 1, HH = h >> 1, b = new Uint8Array(W * HH * 4); for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) { let r = 0, g = 0, z = 0, al = 0, s = 0; for (let q = 0; q < 4; q++) { const p = ((y * 2 + (q >> 1)) * w + x * 2 + (q & 1)) * 4, k = a[p + 3] + 2; r += a[p] * k; g += a[p + 1] * k; z += a[p + 2] * k; al += a[p + 3]; s += k; } const o = (y * W + x) * 4; b[o] = r / s; b[o + 1] = g / s; b[o + 2] = z / s; b[o + 3] = al / 4; } a = b; w = W; h = HH; }
    IMG = null; t.needsUpdate = true;
  }
  G.PP.wait.push(createImageBitmap(new Blob([b64(Z.img)], { type: 'image/webp' })).then((im) => {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true, alpha: false }); g.drawImage(im, 0, 0); const s = g.getImageData(0, 0, im.width, im.height).data, w = 1024, h = 640, o = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) o[(y * w + x) * 4 + k] = s[((y + (k >> 1) * h) * w * 2 + x + (k & 1) * w) * 4]; IMG = o; Z.img = null; blit(tex0());
  }));

  /* ── 재질 ── 옛 재질(두 겹의 어긋난 윤기, 헬멧·흔들림)에 올마다의 색을 더한다: 붉은 올과 찬 올, 센 올 */
  const mat0 = H.hairMat; let M1 = null; H.hairMat = function () { const m = mat0(); if (m === M1) return m; M1 = m; const f = m.onBeforeCompile; m.onBeforeCompile = function (sh, rd) { f.call(m, sh, rd); const a = 'vHo.z > 0.25 ? 1.9 * hTx.r : 0.24 + 1.48 * hTx.r);'; if (sh.fragmentShader.indexOf(a) < 0) { console.error('pfrhair: 색 조각이 끼워지지 않았다'); return; }
    sh.fragmentShader = sh.fragmentShader.replace(a, a + '\n if (vHt.w > 0.0 && vHo.z < 0.25) { float hs = hTx.g - 0.5; diffuseColor.rgb *= vec3(1.0 + 0.42 * hs, 1.0 + 0.30 * hs, 1.0 + 0.14 * hs); float gy = vHo.z < 0.145 ? clamp((vHo.z - 0.1) * 26.3, 0.0, 1.0) : 0.0; if (gy > 0.02) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.39, 0.375) * (0.35 + 1.2 * hTx.r), smoothstep(0.12, 0.0, abs(fract(hTx.g * 5.3 + 0.2) - 0.5) * 2.0 - gy)); }'); }; m.customProgramCacheKey = () => 'pfrhair2'; m.needsUpdate = true; return m; };

  /* ── 올 묶음 심기 ── */
  const T = [0, 0, 0], N = [0, 0, 0], B = [0, 0, 0], W = [0, 0, 0], V = [0, 0, 0], NN = [0, 0, 0], KD = [0.1, 0.1, 0.22, 0.17];
  function plant(b, S, sex, q, ctx, name, grey, up) {
    const c = cut(name, q), ref = REF[c.sex], n = c.n, h = c.h, P = c.P, X = [], js = c.js; let at = 0;
    for (let i = 0; i < n; i++) {
      const m = h[i], w = h[n + i] / 6000, tf = h[n * 2 + i], roll = (h[n * 3 + i] - 128) / 80, tint = h[n * 4 + i] / 128, tip = h[n * 5 + i] / 255, sw = h[n * 6 + i] / 255, v0 = h[n * 7 + i] / 255, v1 = h[n * 8 + i] / 255, f = h[n * 9 + i] / 200, tn = tf & 15, U = H.UV[tn > 7 ? 'curl' + (tn - 8) : 'l' + tn], fl = tf >> 4 & 1, kd = (tf >> 5 & 3) ? KD[tf >> 5 & 3] : 0.1 + 0.038 * grey, single = (tf & 15) === 5, id = ((i * 0.618034) % 1), cr = Math.cos(roll), sr = Math.sin(roll);
      const lx = P[0][at], ly = P[1][at], lz = P[2][at], keep = mix(0.45, 0.92, sm(5, 22, Math.asin(ly / Math.hypot(lx, ly, lz)) / D - H.line(Math.atan2(lx, lz) / D, js.line)));      // 이마 선에서는 올이 하나씩 돋고, 안쪽은 바닥이 비치지 않는다
      for (let j = 0; j < m; j++) { const o = at + j; let x = P[0][o], y = P[1][o], z = P[2][o], l = Math.hypot(x, y, z), e = Math.asin(y / l) / D, k = 1 - sm(-34, -52, e); const r0 = refAt(ref, x / l, y / l, z / l), az = Math.abs(Math.atan2(x, z)) / D, dn = up * sm(66, 45, az) * cl((78 - e) / 45, 0, 1) * k; if (dn) { const h = Math.hypot(x, z) || 1e-6, e2 = (e + dn) * D, c2 = Math.cos(e2) * l / h; x *= c2; z *= c2; y = Math.sin(e2) * l; } const s = S(x / l, y / l, z / l) + (js.tuck || l > r0 + 0.03 ? 0 : 0.0045 * Math.exp(-(((az - 96) / 24) ** 2) - ((e + 6) / 24) ** 2)); if (k > 0) { const d = (s - r0) * k / l; x += x * d; y += y * d; z += z * d; } else if (e > -70 && l < s + 0.003) { const d = (s + 0.003) / l; x *= d; z *= d; } const p = X[j] || (X[j] = [0, 0, 0]); p[0] = C[0] + x; p[1] = CY + y; p[2] = CZ + z; if (ctx.rim) H.press(p, ctx.rim, ctx.rk); }
      let prev = -1; for (let j = 0; j < m; j++) {
        const p = X[j], a = X[Math.max(0, j - 1)], d = X[Math.min(m - 1, j + 1)], t = j / (m - 1), o = c.o[at + j] / 255; let l = 0; for (let k = 0; k < 3; k++) { T[k] = d[k] - a[k]; l += T[k] * T[k]; } l = Math.sqrt(l) || 1; for (let k = 0; k < 3; k++) T[k] /= l; H.normalAt(p, N); let q0 = N[0] * T[0] + N[1] * T[1] + N[2] * T[2]; l = 0; for (let k = 0; k < 3; k++) { B[k] = N[k] - T[k] * q0; l += B[k] * B[k]; } l = Math.sqrt(l); if (l < 0.08) { B[0] = 0; B[1] = 0.3; B[2] = 1; q0 = B[1] * T[1] + B[2] * T[2]; l = 0; for (let k = 0; k < 3; k++) { B[k] -= T[k] * q0; l += B[k] * B[k]; } l = Math.sqrt(l) || 1; } for (let k = 0; k < 3; k++) B[k] /= l;
        W[0] = T[1] * B[2] - T[2] * B[1]; W[1] = T[2] * B[0] - T[0] * B[2]; W[2] = T[0] * B[1] - T[1] * B[0]; for (let k = 0; k < 3; k++) { const x = W[k]; W[k] = x * cr + B[k] * sr; }
        const hw = w * 0.5 * (single ? 1 : (0.74 + 0.26 * sm(0, 0.25, t)) * (1 - 0.32 * sm(0.55, 1, t))), rt = single ? 1 : mix(0.74, 1, sm(0, 0.32, t)), ti = tip * sm(0.4, 1, t), first = b.k;
        for (let s = -1; s < 2; s += 2) { for (let k = 0; k < 3; k++) { V[k] = p[k] + W[k] * hw * s; NN[k] = N[k] * (kd > 0.2 ? 0.4 : 0.78) + B[k] * (kd > 0.2 ? 0.6 : 0.22) + W[k] * s * (kd > 0.2 ? 0.34 : 0.22); } b.v(V, NN, (s > 0) !== !!fl ? U[2] : U[0], mix(U[1], U[3], mix(v0, v1, t)), T, single ? 0.5 : 1, [single ? Math.min(1, o + 0.35) : o, id, sw * t, kd], [tint * rt, ti, single || kd > 0.2 ? 1 : j ? 1 : keep, 0]); }
        if (prev >= 0) b.quad(prev, prev + 1, first, first + 1); prev = first;
      } at += m;
    }
  }
  /* 두피와 짧게 깎은 털(밑바탕): 옛 두피 그물을 쓴다 */
  /* 털이 시작하는 선: 몇 밀리미터에 걸쳐 살빛에서 짙어진다 */
  const rim = (a, e, ln) => mix(0.34, 0.5, sm(50, 80, Math.abs(a))) * Math.pow(1 - cl((e - H.line(a, ln) + 1) / mix(5, 11, sm(50, 80, Math.abs(a))), 0, 1), 2);
  const FL = (f) => H.FLOW[f[0]](f[1]);
  function base(b, S, sex, q, ctx, js, up) {
    const fl = FL(js.flow), ln = Object.assign({}, js.line, { up: ((js.line || {}).up || 0) + up }), soft = H.FLOW.whorl({ sw: 20 }), cap = Object.assign({ occ: 0.86, tint: 0.88, sp: 0.6, soft: 13, h0: 0.0011, nj: q ? 20 : 32, ni: q ? 5 : 9 }, js.cap, { flow: fl, h: Array.isArray(js.cap.h) ? js.cap.h.map((v) => v + 1) : (js.cap.h || 1.6) + 1.2 }); ctx.px = js.px === null ? undefined : js.px;
    if (js.fade !== undefined) { const f0 = js.fade; H.cap(b, S, sex, { uv: 'stip', h: 2.2, h0: 0.0019, soft: 15, line: ln, skin: (a, e) => Math.max(0.62 * Math.pow(1 - cl((e + 32) / (f0 + 32), 0, 1), 2.3), rim(a, e, ln)), mask: (a, e) => Math.max(sm(f0 + 22, f0 + 10, e), 0.96 * sm(78, 58, Math.abs(a))), ni: q ? 6 : 11, nj: q ? 24 : 34, el0: 60, tint: 0.72, occ: 0.95, sp: 0.15, flow: soft }, q, ctx); if (!q) H.cap(b, S, sex, { uv: 'stip', h: [3.6, 3.6, 3.0, 3.2, 2.4], h0: 0.0024, soft: 15, line: ln, tint: 0.85, occ: 1, sp: 0.3, flow: soft, mask: (a, e) => mix(0.42, 0.97, sm(-26, f0 - 2, e)) * sm(f0 + 12, f0 + 4, e) }, q, ctx); H.cap(b, S, sex, Object.assign({}, cap, { soft: 7, line: { up: up - 1, rec: 1 }, mask: (a, e) => sm(f0 - 20, f0 + 1, e - 6 * sm(60, 120, Math.abs(a))) }), q, ctx); }
    else { const l2 = Object.assign({}, ln); l2.up = (l2.up || 0) - 2.5; H.cap(b, S, sex, { uv: 'stip', h: 1.9, h0: 0.0009, line: l2, skin: (a, e) => rim(a, e, ln), tint: 0.9, occ: 0.9, sp: 0.12, flow: soft, el0: q ? 48 : 58, ni: q ? 4 : 8, nj: q ? 24 : 34, soft: 11 }, q, ctx);
      if (js.taper) { cap.line = Object.assign({}, ln, { side: (ln.side || 0) + js.taper[0], nape: (ln.nape || 0) + js.taper[1] }); } else cap.line = ln; H.cap(b, S, sex, cap, q, ctx); }
  }
  /* 정수리: 옛 함수는 꼭대기 10°에서 표준 머리뼈 값을 주어 뿔이 솟는다. 둘레 고리의 평균으로 잇는다 */
  function crown(S, geo, sex) {
    if (S.pfr) return S; const c = Math.cos(70 * D), s = Math.sin(70 * D); let m = 0, k = 0; if (geo) { const P = geo.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const x = P[i] - C[0], y = P[i + 1] - CY, z = P[i + 2] - CZ, l = Math.hypot(x, y, z); if (y > l * 0.985) { m += l; k++; } } }
    if (k) m = m / k + 0.0006; else { for (let i = 0; i < 12; i++) m += S(Math.sin(i * 0.5236) * c, s, Math.cos(i * 0.5236) * c) / 12; m += 0.0006; }
    const f0 = (x, y, z) => { if (y < s) return S(x, y, z); const h = Math.hypot(x, z) || 1e-6, t = sm(1, s, y); return mix(m, S(x / h * c, s, z / h * c), t); }; /* 맞춘 머리뼈가 기준보다 많이 작으면(사진이 닿지 않는 뒤통수·정수리) 머리숱으로 채워 뒤통수 모양을 지킨다 */
    const g = geo && REF && REF[sex ? 1 : 0], f = !g ? f0 : (x, y, z) => { const r = f0(x, y, z), d = refAt(g, x, y, z) - 0.008 - r; if (d <= 0) return r; const e = Math.asin(cl(y, -1, 1)) / D, a = Math.atan2(x, z) / D; return r + d * 0.8 * sm(3, 30, e - H.line(a)) * sm(-45, -20, e); };
    f.pfr = 1; return f; }
  /* 모자에 눌린 머리도 살갗 2.6 mm 위에는 남는다(모자 밑으로 맨살 띠가 비치지 않게) */
  let cur = null; const press0 = H.press; H.press = function (p, rim, k0) { press0(p, rim, k0); if (!cur) return; const x = p[0] - C[0], y = p[1] - CY, z = p[2] - CZ, l = Math.hypot(x, y, z), n = cur(x / l, y / l, z / l) + 0.0026; if (l < n && y > -0.06) { const q = n / l; p[0] = C[0] + x * q; p[1] = CY + y * q; p[2] = CZ + z * q; } };
  const make = (names) => function (b, S0, sex, q, ctx, M) { q = q ? 1 : 0; const S = (cur = crown(S0)), up = (M && M.up) || 0; const nm = names[sex ? 1 : 0] || names[0] || names[1], js = Z.L[nm][6]; base(b, S, sex, q, ctx, js, up); plant(b, S, sex, q, ctx, nm, (M && M.grey) || 0, up); if (js.bun) H.bun(b, js.bun.slice(0, 3), [0, js.bun[4] || 0.25, -1], js.bun[3], q, 1); if (js.tie) H.band(b, js.tie.slice(0, 3), js.tie.slice(3, 6), js.tie[6] || 0.0105, 0.009, 3); cur = null; };
  R.hair.make = make; R.hair.wear = (id, f, m) => { if (!Z.L[f] && !Z.L[m]) return; ST[id] = { make: make([Z.L[f] ? f : m, Z.L[m] ? m : f]) }; H.cache.clear(); };
  if (G.PF && G.PF.CAST && Z.cast) for (const f in Z.cast) if (G.PF.CAST[f]) G.PF.CAST[f].hat = Z.cast[f];      // 스물여덟 사람의 대표 머리
  if (G.PF && G.PF.CAST) { const c = G.PF.CAST; if (c[14]) c[14].hair = 0x67625e; if (c[16]) c[16].hair = 0x3a2e27; }      // 바탕은 짙게, 센 올은 재질이 한 올씩 섞는다(GREY)
  for (const id in ST) { const d = ST[id], f = d && d.make; if (f && !f.pfr) { d.make = function (b, S, ...a) { return f.call(this, b, S.length >= 3 && S(0, 1, 0) > 0 ? crown(S) : S, ...a); }; d.make.pfr = 1; } }      // 남은 옛 머리도 정수리 뿔을 없앤다
  R.hair.MAP = Z.map || {}; for (const id in R.hair.MAP) R.hair.wear(+id, R.hair.MAP[id][0], R.hair.MAP[id][1]);
  /* 머리카락이 살에 드리우는 그늘(0 어두움 ~ 1 트임): 살 그림·정점 그늘에 곱한다. at(x, y, z)는 바탕 자세의 자리 */
  R.hair.shadeOf = (name) => { const s = cut(name, 0).shade; return (x, y, z) => { y -= CY; z -= CZ; const l = Math.hypot(x, y, z), a = (Math.atan2(x, z) / D + 180) / 7.5, e = cl((Math.asin(y / l) / D + 70) / 5, 0, 30.99), i = a | 0, j = e | 0, u = a - i, v = e - j, g = (p, q) => s[p * 48 + q % 48] / 255; return (g(j, i) * (1 - u) + g(j, i + 1) * u) * (1 - v) + (g(j + 1, i) * (1 - u) + g(j + 1, i + 1) * u) * v; }; };
  }
})();
