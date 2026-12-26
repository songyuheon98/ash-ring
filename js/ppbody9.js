/* 잿빛 고리 · ppbody9 — 옷 조각들을 한 사람으로 묶는다: G.PP.body(look, q) → { parts, hand, dispose }
   조각(윗옷·바지·신발·손)의 틀은 성별·품질마다 한 번만 짓고(TPL), 사람마다는 체형만큼 부풀려 색을 칠해 한 덩어리로 붙인다 */
(function () {
  'use strict';
  const G = window.G, PP = G.PP, K = PP.kit, C_ = PP.cut, RG = G.RIG, H0 = K.H0, st = K.st, mix = K.mix, cl = K.cl, TPL = {}, GEO = new Map();
  PP.stat = { tpl: {}, ms: 0 };
  /* 몸이 스스로 가리는 그늘(틀마다 한 번): 겨드랑이 아래 옆구리, 팔 안쪽, 가랑이와 허벅지 안쪽, 바짓단이 덮는 신발 목 */
  function shade(b, kind, sex) {
    const J = RG.BUILD[sex], V = { SHX: J.SHX }, P = b.pos, N = b.nor; for (let i = 0; i < b.n; i++) { const k = b.kind[i], x = P[i * 3], Y = P[i * 3 + 1], y = Y - H0, z = P[i * 3 + 2], s = x > 0 ? 1 : -1, nx = N[i * 3] * s; let o = 1;
      if (kind === 't' && k === 0) o = 1 - 0.42 * st(0.35, 0.95, nx) * st(0.06, 0.26, y) * st(0.47, 0.37, y);
      else if (kind === 't' && k === 1) { const L = K.armLocal(V, x * s, y, z); o = 1 - 0.4 * st(0.012, -0.035, L[1]) * st(0.0, 0.08, L[0]) * mix(1, 0.45, st(0.25, 0.5, L[0])); }
      else if (kind === 'l' && (k === 0 || k === 2)) { const X = Math.abs(x); o = 1 - 0.42 * st(0.1, 0.9, -nx) * st(-0.86, -0.12, y) * mix(1, 0.6, st(-0.3, -0.75, y)); o *= 1 - 0.34 * Math.exp(-((X / 0.045) ** 2)) * st(-0.3, -0.06, y) * st(0.05, -0.03, y); }
      else if (kind === 's' && k === 3) o = 1 - 0.38 * st(0.075, 0.13, Y) * st(0.45, 0.2, Y);
      if (o < 1) b.ao[i] *= o; }
    /* 윗옷 밑단의 높이(둘레 스물네 칸): 그 바로 아래 바지에 그늘을 드리운다 */
    if (kind === 't') { const h = (b.hemY = new Float32Array(24).fill(9)); for (let i = 0; i < b.n; i++) { const k = b.kind[i], y = P[i * 3 + 1] - H0; if ((k !== 0 && k !== 6) || y > 0.25) continue; const a = ((Math.atan2(P[i * 3], P[i * 3 + 2]) / 6.28319 + 1) * 24) % 24 | 0; if (y < h[a]) h[a] = y; } const g = h.slice(); for (let a = 0; a < 24; a++) { const m = Math.min(g[a], g[(a + 1) % 24], g[(a + 23) % 24]); h[a] = m > 8 ? 0.1 : mix(m, g[a] > 8 ? m : g[a], 0.6); } }
  }
  const under = (h, x, y, z) => { const f = ((Math.atan2(x, z) / 6.28319 + 1) * 24 - 0.5) % 24, i = f | 0, e = mix(h[i % 24], h[(i + 1) % 24], f - i), w = y < -0.12 ? 0.16 : 0.1; return y > e + 0.004 ? 0.5 : 1 - 0.55 * st(e - w, e + 0.004, y); };
  const tpl = (k, id, sex, q) => TPL[k + id + '|' + sex + '|' + q] || PP.run(tplS(k, id, sex, q));
  function* tplS(kind, id, sex, q) { const key = kind + id + '|' + sex + '|' + q; if (TPL[key]) return TPL[key]; const t0 = performance.now(), m = yield* (kind === 't' ? C_.shellS(PP.tops[id], sex, q) : kind === 'l' ? C_.pantsS(PP.lows[id], sex, q) : C_.shoeS(PP.shoes[id], sex, q)); yield* PP.paintS(m); yield; const b = yield* m.bakeS(); yield; PP.stat.tpl[key] = Math.round(performance.now() - t0) + 'ms ' + b.idx.length / 3; shade(b, kind, sex); return (TPL[key] = b); }

  /* 머리 파일이 없을 때만 다는 임시 목: 스튜디오의 달걀 머리와 몸 사이를 잇는다 */
  function stub(sex) { if (TPL['n' + sex]) return TPL['n' + sex]; const m = new K.Mesh(sex), w = sex ? 1 : 0.87; C_.ringPatch(m, [(a) => { const p = C_.neckAt(sex, a, 0, 0); return [p[0], p[1] - 0.012, p[2]]; }, (a) => { const p = C_.neckAt(sex, a, 0, 0); return [p[0] * 0.97, p[1] + 0.012, p[2] * 0.96]; }, (a) => [Math.sin(a) * 0.057 * w, H0 + 0.6 + 0.012 * -Math.cos(a), 0.0 + Math.cos(a) * 0.056 * w], (a) => [Math.sin(a) * 0.055 * w, H0 + 0.63, 0.006 + Math.cos(a) * 0.056 * w], (a) => [Math.sin(a) * 0.053 * w, H0 + 0.68, 0.006 + Math.cos(a) * 0.055 * w]], 24, { a: 4, kind: 4, wv: 'skin', rough: 0.52 }); return (TPL['n' + sex] = m.bake()); }

  /* ───── 체형 ───── 관절은 그대로 두고 살과 옷만 부풀린다. [어깨·가슴 옆, 가슴 앞뒤, 허리 옆, 배 앞, 등허리 뒤, 골반 옆, 엉덩이 뒤, 위팔, 아래팔, 허벅지, 종아리] 배율(1 = 그대로) */
  const FIT = [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [-0.04, -0.06, -0.08, -0.08, -0.07, -0.06, -0.08, -0.1, -0.08, -0.1, -0.08], [0.07, 0.09, 0.03, 0, 0.03, 0.02, 0.05, 0.15, 0.1, 0.09, 0.08], [0.1, 0.05, 0.02, 0, 0.02, 0, 0, 0.1, 0.05, 0.02, 0.02], [0.08, 0.13, 0.22, 0.34, 0.12, 0.13, 0.14, 0.18, 0.1, 0.16, 0.1], [0, 0, 0.04, 0.06, 0.05, 0.07, 0.07, 0.02, 0, 0.07, 0.04], [0.13, 0.15, 0.16, 0.18, 0.12, 0.08, 0.09, 0.2, 0.14, 0.12, 0.12], [-0.02, -0.02, -0.02, -0.02, -0.02, -0.02, -0.02, -0.02, -0.02, -0.02, -0.02]];
  function fit(b, body, sex) {
    const F = FIT[body] || FIT[0]; if (!body) return b.pos; const J = RG.BUILD[sex], Z = RG.REST[sex], o = new Float32Array(b.pos), V = { SHX: J.SHX }, P = b.pos, T3 = [0, 0, 0];
    for (let i = 0; i < b.n; i++) { const k = b.kind[i], x = P[i * 3], y = P[i * 3 + 1] - H0, z = P[i * 3 + 2]; if (k === 3 || k === 5) continue;
      const ch = st(0.2, 0.36, y) * st(0.55, 0.47, y), wa = st(0.02, 0.12, y) * st(0.32, 0.2, y), hp = st(0.12, 0.0, y), nr = st(0.55, 0.47, y); let A = 0; if (k === 1 || y > 0.2) { const ax = Math.abs(x) - J.SHX; A = st(-0.062, 0.072, 0.993 * ax - 0.113 * (y - K.SHO)) * (k === 1 ? 1 : st(0.2, 0.41, y)); }
      let dx = x * (F[0] * ch + F[2] * wa + F[5] * hp), dz = z > 0 ? z * (F[1] * ch + F[3] * (wa * 1.0 + hp * 0.45 * st(-0.12, 0, y)) ) : z * (F[1] * 0.6 * ch + F[4] * wa + F[6] * hp), dy = 0;
      if (k === 2 || (k === 0 && y < -0.02)) { const s = x > 0 ? 1 : -1, lg = k === 2 ? st(-0.02, -0.2, y) : 0, lx = x - s * J.HPX, f = mix(F[9], F[10], st(-0.36, -0.5, y)) * st(-0.88, -0.8, y); dx = mix(dx, lx * f, lg); dz = mix(dz, z * f, lg); }
      if (A > 0) { const s = x > 0 ? 1 : -1, L = K.armLocal(V, x * s, y, z), f = mix(F[7], F[8], st(0.26, 0.36, L[0])) * st(0.56, 0.5, L[0]) * st(-0.1, 0.0, L[0]), q = K.armPoint(V, L[0], L[1] * (1 + f), L[2] * (1 + f), T3); dx = mix(dx, (q[0] - x * s) * s + F[0] * 0.1 * s * 0.4, A); dy = (q[1] - y) * A; dz = mix(dz, q[2] - z, A); }
      o[i * 3] += dx; o[i * 3 + 1] += dy; o[i * 3 + 2] += dz; }
    return o;
  }
  /* ───── 색 ───── 천의 색은 실제 옷감의 범위로 가라앉힌다(검정도 32 밑으로, 하양도 225 위로 가지 않는다) */
  const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255], cloth = (h, k) => { const c = rgb(h), l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; return c.map((v) => cl(mix(l, v, 0.72) * (k || 1), 30, 224)); }, mul = (c, k) => c.map((v) => cl(v * k, 0, 255)), srgb = (c) => c.map((v) => 255 * Math.pow(cl(v, 0, 1), 1 / 2.2));
  /* 색은 옷마다 col(c) → 색 칸 일곱 개([r, g, b] 0..255, sRGB). c = { j 윗옷 색(look.jacket), p 바지 색(look.pants, 0이면 그 바지의 base), sk 살갗, inn 속티, look, mul(색, k), mix(색, 색, t), cloth(0xrrggbb), dark(밝기로 판단) } */
  const TONE = [[198, 190, 176], [176, 178, 182], [120, 124, 130], [206, 198, 184], [92, 98, 106]], mixc = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  /* 살빛은 G.human.skinRGB 그대로다. 새 머리(PP.head)가 아직 없을 때만 옛 함수의 너무 밝은 값을 가라앉혀 본다 */
  const skinFar = (L) => { const c = G.human && G.human.skinRGB ? G.human.skinRGB(L.skin) : [0.6, 0.4, 0.3]; return srgb(PP.head ? c : [c[0] * 0.74, c[1] * 0.72, c[2] * 0.72]); };
  /* 사진 같은 얼굴을 단 사람은 저마다의 목 빛에서 몸의 살빛이 나온다(G.PFR.neckOf) */
  const neckOf = (L) => (PP.head && G.PFR && G.PFR.bodyOf ? G.PFR.bodyOf(L) : null), skinOf = (L) => { const w = neckOf(L); return w ? srgb(w.body) : skinFar(L); };
  /* 옷깃 안의 살: 목 고리에서는 목의 빛깔과 법선 그대로, 바깥으로 갈수록 몸의 것 */
  function neckSkin(b, i, w, sex, A, q, nor, o, sk) {
    const x = b.pos[i * 3], y = b.pos[i * 3 + 1] - H0, z = b.pos[i * 3 + 2] + 0.005; if (y < 0.44 || x * x + z * z > 0.0196) return; const sx = sex ? 0.066 : 0.056, sz = sex ? 0.057 : 0.05, a = Math.atan2(x / sx, z / sz), e = Math.hypot(x, z) - Math.hypot(Math.sin(a) * sx, Math.cos(a) * sz), t = st(0.045, 0.004, e), u = st(0.034, 0.003, e); if (t <= 0) return;
    const f = (a / 6.28319 + 1) * 24, j = f | 0, p = f - j, c0 = (j % 24) * 3, c1 = ((j + 1) % 24) * 3; for (let h = 0; h < 3; h++) { A[q + h] = cl(mix(sk[h], 255 * Math.pow(cl(mix(w.al[c0 + h], w.al[c1 + h], p), 0, 1), 1 / 2.2), t), 0, 255); nor[o + h] = mix(nor[o + h], mix(w.no[c0 + h], w.no[c1 + h], p), u); }
    A[q + 3] = mix(A[q + 3], 255 * mix(0.86, 1, st(0.28, 0.42, b.ao[i] / 255)) * mix(w.ao[j % 24], w.ao[(j + 1) % 24], p), t);      // 목 둘레에는 그늘이 없고, 옷 밑으로 들어가는 고리만 살짝 어둡다
    const l = Math.hypot(nor[o], nor[o + 1], nor[o + 2]) || 1; nor[o] /= l; nor[o + 1] /= l; nor[o + 2] /= l;
  }
  const DEF = { t: (c) => [c.j, mul(c.j, 0.62), mul(c.j, 0.9), c.inn, c.sk, [142, 134, 118], mul(c.j, 0.62)], l: (c) => [c.p, mul(c.p, 0.8), [52, 44, 38], c.p, c.sk, mul(c.p, 0.7), c.p], s: (c) => [[62, 52, 44], [70, 62, 52], [38, 36, 35], [46, 40, 36], [60, 58, 56], [50, 44, 40], [90, 88, 84]] };
  function palettes(L, St, Sl, Ss) {
    const j = cloth(L.jacket === undefined ? 0x556070 : L.jacket), sk = skinOf(L), h = Math.abs((L.jacket | 0) * 7 + (L.face | 0)) % TONE.length, c = { j: j, sk: sk, inn: TONE[h], look: L, mul: mul, mix: mixc, cloth: cloth, lum: lum };
    c.p = St.pants ? St.pants(c) : L.pants ? cloth(L.pants) : Sl.base || [104, 96, 74]; const fill = (k, S) => { const d = DEF[k](c), o = S.col ? S.col(c) : d; return d.map((v, i) => o[i] || v); };
    const o = [fill('t', St), fill('l', Sl), fill('s', Ss), PP.handPal(L, sk)]; o[0].nk = neckOf(L); return o;
  }
  /* 조각들을 한 덩어리의 BufferGeometry로 */
  const join = (l, b, s) => PP.run(joinS(l, b, s));
  function* joinS(list, body, sex) {
    let n = 0, ni = 0; for (const e of list) { n += e.b.n; ni += e.b.idx.length; } const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), M = new Float32Array(n * 4), A = new Uint8Array(n * 4), Bc = new Uint8Array(n * 4), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, k = 0;
    for (const e of list) { yield; const b = e.b, C = e.c; pos.set(fit(b, body, sex), o * 3); yield; if (e.boot) C_.tuckIn(pos, o, b, e.boot, sex); nor.set(b.nor, o * 3); uv.set(b.uv, o * 2); M.set(b.met, o * 4); si.set(b.si, o * 4); sw.set(b.sw, o * 4);
      for (let i = 0; i < b.n; i++) { const a = C[b.slot[i * 2]], d = C[b.slot[i * 2 + 1]], t = (b.tint[i] - 128) / 127, q = (o + i) * 4; if (e.hand || b.slot[i * 2] === 4) { A[q] = cl(a[0] * (1 + 0.08 * t), 0, 255); A[q + 1] = cl(a[1] * (1 - 0.2 * t), 0, 255); A[q + 2] = cl(a[2] * (1 - 0.22 * t), 0, 255); } else for (let h = 0; h < 3; h++) A[q + h] = cl(a[h] * (1 + 0.28 * t), 0, 255); A[q + 3] = e.hem ? b.ao[i] * under(e.hem, b.pos[i * 3], b.pos[i * 3 + 1] - H0, b.pos[i * 3 + 2]) : b.ao[i]; Bc[q] = d[0]; Bc[q + 1] = d[1]; Bc[q + 2] = d[2]; Bc[q + 3] = b.rough[i]; if (C.nk && !e.hand && b.slot[i * 2] === 4) neckSkin(b, i, C.nk, sex, A, q, nor, (o + i) * 3, a); }
      /* cut: 목 긴 신발 속에 들어간 바짓가랑이(땅에서 잰 높이)는 그리지 않는다 */
      const X = b.idx, P = b.pos; for (let i = 0; i < X.length; i += 3) { const x = X[i], y = X[i + 1], z = X[i + 2]; if (e.cut && P[x * 3 + 1] < e.cut && P[y * 3 + 1] < e.cut && P[z * 3 + 1] < e.cut) continue; I[k++] = x + o; I[k++] = y + o; I[k++] = z + o; } o += b.n; }
    const g = new THREE.BufferGeometry(), at = (nm, a, s, z) => g.setAttribute(nm, new THREE.BufferAttribute(a, s, z)); at('position', pos, 3); at('normal', nor, 3); at('ppU', uv, 2); at('ppM', M, 4); at('ppA', A, 4, true); at('ppB', Bc, 4, true); at('skinIndex', si, 4); at('skinWeight', sw, 4); g.setIndex(new THREE.BufferAttribute(k < ni ? I.slice(0, k) : I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.4); return g;
  }
  PP.join = join; PP.joinS = joinS; PP.tplS = tplS; PP.palettes = palettes; PP.tpl = tpl; PP.fit = fit; PP.skinOf = skinOf; PP.skinFar = skinFar; PP.cloth = cloth;
  /* 그 사람이 입은 옷의 겉면(장비·목도리·먼 모습이 쓴다): { sex, body, top, low, shoe 정한 번호, S 옷 셋의 본, V 윗옷 부피(V.top(x, y, z) 거리, y는 HIP에서), L 바지 부피(L.low) } */
  const VOL = {}, vol = (k, id, sex) => VOL[k + id + sex] || (VOL[k + id + sex] = (k === 't' ? PP.tops : PP.lows)[id].vol(sex));
  PP.wearing = (look) => { const sex = G.sexOf(look), t = PP.topOf(look.outfit | 0), St = PP.tops[t]; let l = PP.lowOf(look.bottom | 0); if (St.low !== undefined) l = typeof St.low === 'function' ? St.low(l) : St.low; else if (St.skirt && (l === 2 || l === 5) && PP.lows[3]) l = 3;      /* 자락이 긴 옷 밑에는 치마 대신 레깅스(겹쳐 비집고 나오지 않게) */ const s = PP.shoeOf(look.shoes | 0); if (l === 5 && PP.shoes[s].tuck && PP.lows[15]) l = 15; return { sex: sex, body: (look.body | 0) % 8, top: t, low: l, shoe: s, S: [St, PP.lows[l], PP.shoes[s]], get V() { return vol('t', t, sex); }, get L() { return vol('l', l, sex); } }; };
  /* 곧 나올 사람들의 틀을 미리 짓는다(경기 시작 전에 부른다) */
  PP.prep = (looks, qs, slice) => { const o = {}; for (const k of looks) { const w = PP.wearing(k); o['t' + w.top] = ['t', w.top]; o['l' + w.low] = ['l', w.low]; o['s' + w.shoe] = ['s', w.shoe]; } return PP.warm(Object.values(o), qs, slice); };
  /* 미리 짓기: 틀을 조금씩 나눠 짓는다(다 되면 resolve). list: [[종류, 번호]…] 없으면 지은 옷 모두 */
  PP.warm = (list, qs, slice) => new Promise((res) => { const job = []; for (const q of qs || (G.isQuest ? [1] : [0, 1])) for (let s = 0; s < 2; s++) { for (const e of list || Object.keys(PP.tops).map((k) => ['t', +k]).concat(Object.keys(PP.lows).map((k) => ['l', +k]), Object.keys(PP.shoes).map((k) => ['s', +k]))) job.push(() => tpl(e[0], e[1], s, q)); for (const h of ['open', 'grip', 'support']) job.push(() => PP.hand(s, q, h)); } const t0 = performance.now(), go = () => { const t = performance.now(); while (job.length && performance.now() - t < (slice || 12)) job.shift()(); if (job.length) setTimeout(go, 0); else { PP.stat.ms = Math.round(performance.now() - t0); res(); } }; go(); });
  /* 켤 때는 자주 나오는 몇 벌만. 나머지는 처음 입을 때나 PP.prep에서 짓는다 */
  if (/studio/.test(location.hash)) PP.wait.push(PP.warm([['t', 2], ['t', 0], ['t', 26], ['l', 8], ['l', 10], ['l', 12], ['s', 4], ['s', 1], ['s', 8]], null, 200));
  PP.body = (look, q, o) => PP.run(PP.body.steps(look, q, o));
  PP.body.steps = function* (look, q, o) {
    { const w = PP.wearing(look), Q = q ? 1 : 0; yield* tplS('t', w.top, w.sex, Q); yield* tplS('l', w.low, w.sex, Q); yield* tplS('s', w.shoe, w.sex, Q); yield* PP.handS(w.sex, Q, 'open', PP.gloveOf(look)); yield; if (PP.wearAcc) PP.wearAcc(w, look, Q); yield; }
    const vr = !!(o && o.vr && PP.noArms), w = PP.wearing(look), sex = w.sex, Q = q ? 1 : 0, bd = w.body, pal = palettes(look, w.S[0], w.S[1], w.S[2]), mats = () => PP.getMats();
    const key = [sex, Q, bd, w.top, w.low, w.shoe, look.jacket, look.helm, look.vest, look.pack, look.acc, look.pants, look.skin, look.face, !!PP.head, vr].join(); let e = GEO.get(key); if (!e) { e = { g: yield* joinS([{ b: vr ? PP.noArms(tpl('t', w.top, sex, Q), sex) : tpl('t', w.top, sex, Q), c: pal[0] }, { b: tpl('l', w.low, sex, Q), c: pal[1], hem: w.S[0].low === undefined ? tpl('t', w.top, sex, Q).hemY : null, cut: w.S[2].tuck || 0, boot: w.S[2].tuck ? w.S[2] : null }, { b: tpl('s', w.shoe, sex, Q), c: pal[2] }].concat(PP.wearAcc && !vr ? PP.wearAcc(w, look, Q) : [], PP.head || vr ? [] : [{ b: stub(sex), c: pal[0] }]), bd, sex), n: 0 }; GEO.set(key, e); } e.n++;
    /* 손: 사람마다 제 그물(자세가 바뀌면 자리만 다시 적는다) */
    const gl = PP.gloveOf(look), now = ['open', 'open'], hs = PP.hand(sex, Q, 'open', gl), hg = join(hs.map((b) => ({ b: b, c: pal[3] })), 0, sex), at = [0, hs[0].n];
    const mt = mats()[Q]; return { parts: vr ? [{ geo: e.g, mat: mt }] : [{ geo: e.g, mat: mt }, { geo: hg, mat: mt }],
      hand(p, i, pose) { if (now[i] === pose) return; now[i] = pose; const b = PP.hand(sex, Q, pose, gl)[i]; hg.attributes.position.array.set(b.pos, at[i] * 3); hg.attributes.normal.array.set(b.nor, at[i] * 3); hg.attributes.position.needsUpdate = hg.attributes.normal.needsUpdate = true; },
      dispose() { hg.dispose(); if (--e.n <= 0 && GEO.size > 40) { GEO.delete(key); e.g.dispose(); } } };
  };
})();
