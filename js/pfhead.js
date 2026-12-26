/* 잿빛 고리 · pfhead — 조각한 머리(pfdata.js)를 게임의 사람으로: G.PP.head(look, q, o) → { parts, face, helm, life, dispose }
   그물 짜임·펼친 그림·뼈 무게는 모두가 같고, 정점 자리·법선·그림만 사람마다 다르다. 머리카락(간단한 모자꼴)·속눈썹까지 그리기 한 번 */
(function () {
  'use strict';
  const G = window.G, D = G.PFD, S = G.PF, HY = 0.955 + 0.735, st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const bytes = (s) => { const b = atob(s), n = b.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = b.charCodeAt(i); return a; };
  /* ── 자료 풀기(불러올 때 한 번) ── 그물은 zlib 한 덩어리: 두 바이트 수는 아래·위 바이트를 갈라 놓았고, 사람의 자리·법선은 기본 머리와의 차이다 */
  const LOD = [], WHO = {}; let Z = null;
  const u8 = (e, w) => { const n = e[1] / w, o = new Uint8Array(e[1]); for (let c = 0, p = e[0]; c < w; c++) for (let i = 0; i < n; i++) o[i * w + c] = Z[p++]; return o; }, i16 = (e, w) => { const n = e[1] / w, o = new Int16Array(e[1]), h = e[0] + e[1]; for (let c = 0, p = 0; c < w; c++) for (let i = 0; i < n; i++, p++) o[i * w + c] = Z[e[0] + p] | Z[h + p] << 8; return o; }, S8 = (a) => new Int8Array(a.buffer);
  function unpack(b) {
    Z = b; const t0 = performance.now(); for (const L of D.lod) { const idx = new Uint16Array(i16(L.idx, 1).buffer); for (let i = 1; i < idx.length; i++) idx[i] += idx[i - 1]; const pos = i16(L.pos, 3); for (let i = 3; i < pos.length; i++) pos[i] += pos[i - 3]; LOD.push({ nv: L.nv, nt: L.nt, idx: idx, uv: new Uint16Array(i16(L.uv, 1).buffer), f: S8(u8(L.f, 4)), si: u8(L.si, 4), sw: u8(L.sw, 4), m0: S8(u8(L.m0, 4)), m1: S8(u8(L.m1, 4)), hl: S8(u8(L.hl, 1)), pos: pos, nor: S8(u8(L.nor, 4)), eyes: L.eyes }); }
    for (const id of Object.keys(D.who)) { const P = D.who[id], w = WHO[id]; for (let l = 0; l < 2; l++) { const p = i16(P.pos[l], 3), n = S8(u8(P.nor[l], 4)), B = LOD[l]; for (let i = 0; i < p.length; i++) p[i] += B.pos[i]; for (let i = 0; i < n.length; i++) n[i] += B.nor[i]; w.pos.push(p); w.nor.push(n); } } Z = null; D.z = null; S.meshMs = performance.now() - t0;
  }
  /* ── 그림(사람마다 두 장: T = 법선 xy·그늘·털, C = 밝기·핏기) ── 눈앞에 있는 사람의 것만 그래픽 기억 장치에 둔다.
     퀘스트는 256, PC는 512 칸(한 사람 0.52 / 2.1 MB). 쓰는 사람이 없는 그림은 예산(MAPMB)을 넘으면 오래된 것부터 버리고, 다시 필요하면 다시 푼다(압축된 그림은 늘 남아 있다).
     풀리기 전에는 한 점짜리 밋밋한 살 그림이 대신하고(눈·속눈썹은 그물이라 그대로 보인다), 풀리는 대로 같은 텍스처의 속만 바꾼다 */
  const QN = G.isQuest ? 256 : 512, MAPMB = G.isQuest ? 15 : 60, FLAT_T = new Uint8Array([128, 128, 255, 0]), FLAT_C = new Uint8Array([196, 56]); let clock = 0, busy = 0; const queue = [];
  const tex = (d, n, f) => { const t = new THREE.DataTexture(d, n, n, f); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = G.isQuest ? 2 : 4; t.needsUpdate = true; t.clone = () => t; return t; };
  const put = (t, d, n) => { t.dispose(); t.image = { data: d, width: n, height: n }; t.needsUpdate = true; };
  const mb = (n) => n * n * 6 * 4 / 3 / 1048576, used = () => { let m = 0; for (const k in WHO) if (WHO[k].n) m += mb(WHO[k].n); return m; };
  for (const id of Object.keys(D.who)) { const P = D.who[id]; WHO[id] = { id: id, sex: P.sex, age: P.age || 0, eye: P.eye, W: P.W, c: P.c || null, pos: [], nor: [], T: tex(FLAT_T, 1, THREE.RGBAFormat), C: tex(FLAT_C, 1, THREE.RGFormat), n: 0, use: 0, at: 0, job: null }; }
  let cv = null, cg = null;
  function load(id) {
    const P = D.who[id], w = WHO[id]; if (w.n) return Promise.resolve(w); if (w.job) return w.job; const S0 = D.n, n = Math.min(S0, QN), o = n < S0 ? { resizeWidth: n * 3, resizeHeight: n * 2, resizeQuality: 'medium' } : undefined; busy++;
    return (w.job = createImageBitmap(new Blob([bytes(P.img)], { type: 'image/webp' }), o).then((im) => {
      const t0 = performance.now(); if (!cv) { cv = document.createElement('canvas'); cv.width = n * 3; cv.height = n * 2; cg = cv.getContext('2d', { willReadFrequently: true, alpha: false }); } cg.drawImage(im, 0, 0); const d = new Uint32Array(cg.getImageData(0, 0, n * 3, n * 2).data.buffer), A = new Uint32Array(n * n), B = new Uint16Array(n * n), N2 = n * 2, W = n * 3, H = W * n;
      for (let y = 0, i = 0; y < n; y++) { let a = y * W; for (let x = 0; x < n; x++, i++, a++) { A[i] = d[a] & 255 | (d[a + n] & 255) << 8 | (d[a + N2] & 255) << 16 | (d[a + H + N2] & 255) << 24; B[i] = d[a + H] & 255 | (d[a + H + n] & 255) << 8; } }
      put(w.T, new Uint8Array(A.buffer), n); put(w.C, new Uint8Array(B.buffer), n); w.n = n; w.at = ++clock; w.job = null; busy--; if (im.close) im.close(); S.decodeMs = (S.decodeMs || 0) + performance.now() - t0; trim(id); return w;
    }));
  }
  function trim(keep) { let m = used(); if (m <= MAPMB) return; const L = Object.keys(WHO).map((k) => WHO[k]).filter((w) => w.n && !w.use && w.id !== keep).sort((a, b) => a.at - b.at); for (const w of L) { if (m <= MAPMB) break; m -= mb(w.n); w.n = 0; put(w.T, FLAT_T, 1); put(w.C, FLAT_C, 1); } }
  /* 미리 풀기: 스튜디오는 모두 기다리고, 게임은 한 사람씩 틈틈이(PC는 예산까지, 퀘스트는 쓰는 사람만) */
  function idle() { if (!queue.length) return; if (busy || (G.isQuest && G.state === 'play')) { setTimeout(idle, 400); return; } if (used() + mb(QN) > MAPMB) return; load(queue.shift()).then(() => setTimeout(idle, 30)); }
  S.need = load; S.mapStat = () => ({ people: Object.keys(WHO).filter((k) => WHO[k].n).length, size: QN, MB: +used().toFixed(2), limit: MAPMB, decodeMs: Math.round(S.decodeMs || 0) });
  if (/studio/.test(location.hash)) for (const id of Object.keys(D.who).slice(0, Math.floor(MAPMB / mb(QN)))) G.PP.wait.push(load(id)); else { queue.push.apply(queue, Object.keys(D.who)); setTimeout(idle, G.isQuest ? 4000 : 1500); }
  G.PP.wait.push(new Response(new Blob([bytes(D.z)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer().then((b) => unpack(new Uint8Array(b))));

  /* 얼굴 번호(28) → 조각한 사람 f0 … f27. 아직 없는 번호는 바탕 넷(wa ma wb mb)이 대신한다 */
  const FACE = S.FACE = Array.from({ length: 28 }, (_, i) => (D.who['f' + i] ? 'f' + i : [0, 1, 2, 3, 0, 3, 0, 0, 2, 3, 0, 1, 1, 3, 1, 0, 0, 0, 2, 2, 1, 3, 2, 3, 2, 3, 2, 1].map((k) => ['wa', 'ma', 'wb', 'mb'][k])[i]));
  const IRIS = { brown: [[0.062, 0.027, 0.011], [0.128, 0.056, 0.021]], dark: [[0.050, 0.023, 0.012], [0.102, 0.046, 0.020]], light: [[0.112, 0.055, 0.021], [0.19, 0.102, 0.04]], amber: [[0.135, 0.068, 0.021], [0.215, 0.112, 0.034]], blue: [[0.075, 0.115, 0.165], [0.17, 0.185, 0.175]], bluegrey: [[0.10, 0.14, 0.18], [0.19, 0.20, 0.19]], hazel: [[0.11, 0.08, 0.03], [0.19, 0.105, 0.035]], green: [[0.078, 0.096, 0.056], [0.155, 0.118, 0.05]], grey: [[0.145, 0.15, 0.145], [0.21, 0.195, 0.165]] };
  const EYES = { wa: 'brown', ma: 'brown', wb: 'dark', mb: 'grey' };

  function tangents(pos, nor, uv, idx, nv) {
    const T = new Float32Array(nv * 3), B = new Float32Array(nv * 3), o = new Int8Array(nv * 4); for (let i = 0; i < idx.length; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2], u0 = uv[a * 2], v0 = uv[a * 2 + 1], u1 = uv[b * 2] - u0, v1 = uv[b * 2 + 1] - v0, u2 = uv[c * 2] - u0, v2 = uv[c * 2 + 1] - v0, d = u1 * v2 - u2 * v1; if (d === 0) continue; const s = d > 0 ? 1 : -1; for (let k = 0; k < 3; k++) { const p = pos[a * 3 + k], e1 = pos[b * 3 + k] - p, e2 = pos[c * 3 + k] - p, t = (e1 * v2 - e2 * v1) * s, w = (e2 * u1 - e1 * u2) * s; T[a * 3 + k] += t; T[b * 3 + k] += t; T[c * 3 + k] += t; B[a * 3 + k] += w; B[b * 3 + k] += w; B[c * 3 + k] += w; } }
    for (let i = 0; i < nv; i++) { const nx = nor[i * 4] / 127, ny = nor[i * 4 + 1] / 127, nz = nor[i * 4 + 2] / 127; let x = T[i * 3], y = T[i * 3 + 1], z = T[i * 3 + 2]; const d = x * nx + y * ny + z * nz; x -= nx * d; y -= ny * d; z -= nz * d; let l = Math.hypot(x, y, z); if (!(l > 1e-9)) { x = nz + 1e-3; y = 0; z = -nx; l = Math.hypot(x, z); } x /= l; y /= l; z /= l; const cx = ny * z - nz * y, cy = nz * x - nx * z, cz = nx * y - ny * x; o[i * 4] = x * 127; o[i * 4 + 1] = y * 127; o[i * 4 + 2] = z * 127; o[i * 4 + 3] = cx * B[i * 3] + cy * B[i * 3 + 1] + cz * B[i * 3 + 2] < 0 ? -127 : 127; } return o;
  }
  /* 머리 모양 표(견본): [위 두께, 옆 두께, 묶은 뭉치] mm */
  const CUT = { short: [14, 4, 0, 1], crop: [6, 3.2, 0, 0], side: [20, 6, 0, 1], bun: [5, 4, 1, 1], none: [0, 0, 0, 0] };
  const cutOf = (look, w) => { const h = look.hat | 0; return w.sex ? (h === 20 ? CUT.crop : h === 33 ? CUT.crop : h === 18 || h === 34 ? CUT.side : CUT.short) : CUT.bun; };
  function* geometry(w, q, cut) {
    yield; morphOf(w, q); yield;
    const L = LOD[q], MO = morphOf(w, q), P = w.pos[q], N = w.nor[q], nv = L.nv, m2 = Array.from(MO.m2), m3 = Array.from(MO.m3), pos = [], nor = [], uv = [], si = [], sw = [], f = [], m0 = [], m1 = [], tan = [], idx = []; yield; const tg = tangents(P, N, L.uv, L.idx, nv); yield;
    /* 머리카락: 머리털이 나는 살을 떠서 여러 겹으로 띄운다(바깥 겹일수록 성기다: 셰이더가 올마다 길이를 달리 자른다) */
    const hv = new Map(), H = [], HI = [], LAY = cut[0] ? (q ? (cut[2] ? 3 : 4) : cut[2] ? 5 : 8) : 0; if (LAY) {
      const I = L.idx, vid = (a) => { let k = hv.get(a); if (k === undefined) { k = H.length; hv.set(a, k); H.push([P[a * 3] / 100, P[a * 3 + 1] / 100, P[a * 3 + 2] / 100, N[a * 4] / 127, N[a * 4 + 1] / 127, N[a * 4 + 2] / 127, L.hl[a] / 1.5]); } return k; };
      for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], x = L.hl[a], y = L.hl[b], z = L.hl[c]; if (Math.min(x, y, z) < -60 || Math.max(x, y, z) <= -2) continue; HI.push(vid(a), vid(b), vid(c)); }
    }
    yield; const nh = H.length, BUN = cut[2] ? [[0, 14, -110, 25, 24, 20]] : [];
    const p = []; for (let i = 0; i < nv; i++) { p.push(P[i * 3] / 1e5, P[i * 3 + 1] / 1e5 + HY, P[i * 3 + 2] / 1e5); } for (let i = 0; i < nv * 4; i++) { nor.push(N[i]); tan.push(tg[i]); f.push(MO.f[i]); si.push(L.si[i]); sw.push(L.sw[i]); m0.push(MO.m0[i]); m1.push(MO.m1[i]); } for (let i = 0; i < nv * 2; i++) uv.push(L.uv[i]); for (let i = 0; i < L.idx.length; i++) idx.push(L.idx[i]);
    for (let y = 0; y < LAY; y++) {
      const e = y / (LAY - 1), at = p.length / 3; for (let i = 0; i < HI.length; i++) idx.push(at + HI[i]);
      for (const h of H) {
        const top = st(15, 80, h[1]) * st(-75, -20, h[2] + 0.4 * h[1]), th = cut[1] + (cut[0] - cut[1]) * top, k = 0.35 + e * th * (0.15 + 0.85 * st(-2, 20, h[6])) - (y ? 0 : 0.2);
        /* 결의 방향: 짧은 머리는 가마에서 사방으로, 묶은 머리는 뒤의 뭉치 쪽으로 */
        let cx, cy, cz, a, v; if (cut[3]) { a = Math.atan2(h[0], h[1] - 14); v = h[2]; cx = -h[0]; cy = 14 - h[1]; cz = -112 - h[2]; } else { a = Math.atan2(h[0], h[2] + 32); v = Math.hypot(h[0], h[2] + 32) * 0.7 - h[1]; cx = h[0]; cy = -40; cz = h[2] + 32; if (h[2] > 0) cx += 14 * top; }
        const n = h[3] * cx + h[4] * cy + h[5] * cz; cx -= h[3] * n; cy -= h[4] * n; cz -= h[5] * n; const l = Math.hypot(cx, cy, cz) || 1, sl = e * th * (cut[2] ? 0.3 : cut[3] ? 0.9 : 0.75) / l, X = h[0] + h[3] * k + cx * sl, Y = h[1] + h[4] * k + cy * sl, Z = h[2] + h[5] * k + cz * sl; p.push(X / 1000, Y / 1000 + HY, Z / 1000); nor.push(h[3] * 127, h[4] * 127, h[5] * 127, 0);
        cx /= l; cy /= l; cz /= l; const tx = cy * h[5] - cz * h[4], ty = cz * h[3] - cx * h[5], tz = cx * h[4] - cy * h[3]; tan.push(tx * 127, ty * 127, tz * 127, 127); uv.push((a / 6.2832 + 0.5) * 65535, Math.max(0, Math.min(65535, (v / 400 + 0.5) * 65535)));
        f.push(Math.round(127 * (0.42 + 0.58 * e)), Math.round(57 * st(-3, 10, h[6])), Math.round(127 * e), 127); const hw = Math.round(255 * st(-120, -70, h[1] + 0.3 * h[2])); si.push(4, 3, 0, 0); sw.push(hw, 255 - hw, 0, 0); const s = -k * 0.85 / 50.8 * 127; m0.push(h[3] * s, h[4] * s, h[5] * s, 0); m1.push(0, 0, 0, 0);
      }
    }
    /* 묶은 뭉치 */
    for (const b of BUN) { const at = p.length / 3, nu = q ? 8 : 14, nw = q ? 5 : 9; for (let j = 0; j <= nw; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * 6.2832, e = (j / nw - 0.5) * 3.1416, x = Math.cos(e) * Math.cos(a), y = Math.cos(e) * Math.sin(a), z = Math.sin(e), k = 1 + 0.05 * Math.sin(a * 3 + e * 5); p.push((b[0] + x * b[3] * k) / 1000, (b[1] + y * b[4] * k) / 1000 + HY, (b[2] + z * b[5]) / 1000); nor.push(x * 127, y * 127, z * 127, 0); tan.push(0, 0, 127, 127); uv.push(((e + a * 0.25) / 6.2832 * 0.6 + 0.4) * 65535 & 65535, i / nu * 65535); f.push(110, 57, 0, 127); si.push(4, 0, 0, 0); sw.push(255, 0, 0, 0); m0.push(0, 0, 0, 0); m1.push(0, 0, 0, 0); if (i < nu && j < nw) { const o = at + j * (nu + 1) + i; idx.push(o, o + 1, o + nu + 1, o + 1, o + nu + 2, o + nu + 1); } } }
    /* 이(pflife.js): 입이 벌어질 때만 보인다. aF.w = 19/127이 이의 표시 */
    S.teeth(w, q, MO, (v, n, t, low) => { p.push(v[0] / 1000, v[1] / 1000 + HY, v[2] / 1000); nor.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); tan.push(127, 0, 0, 127); uv.push(Math.max(0, Math.min(1, t[0])) * 65535, Math.max(0, Math.min(1, t[1])) * 65535); f.push(0, 0, low ? -40 : 0, 19); si.push(4, 0, 0, 0); sw.push(255, 0, 0, 0); m0.push(0, 0, 0, 0); m1.push(low ? -126 : 0, low ? -36 : 0, 0, 0); return p.length / 3 - 1; }, (a, b, c) => { idx.push(a, b, c, a, c, b); });
    /* 속눈썹: 위 눈꺼풀 가장자리를 따라 가는 띠(아이라인 노릇, 화장에 따라 꼬리가 길어진다)와 가는 가시. 가시는 두세 올씩 끝이 모인다 */
    yield; const LS = Object.assign({ l: w.sex ? 0.9 : 1, g: 0.4, w: 0, n: 0.2 }, w.c && w.c.lash);
    L.eyes.forEach((E, ei) => {
      const s = ei ? 1 : -1, C = [s * w.eye[0], 0, w.eye[1]], put = (v, n, fl) => { p.push(v[0] / 1000, v[1] / 1000 + HY, v[2] / 1000); nor.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); tan.push(127, 0, 0, 127); uv.push(0, 0); f.push(fl, 0, 0, 64); si.push(4, 0, 0, 0); sw.push(255, 0, 0, 0); m0.push(0, 0, 0, 0); m1.push(0, 0, 0, 0); return p.length / 3 - 1; }, tri = (a, b, c) => { idx.push(a, b, c, a, c, b); };
      const R = []; for (let k = 0; k <= E.half; k++) { const i = E.M0[k], v = [P[i * 3] / 100, P[i * 3 + 1] / 100, P[i * 3 + 2] / 100], d = [(v[0] - C[0]) * 0.45, v[1] * 0.6, Math.max(6, v[2] - C[2])], l = Math.hypot(d[0], d[1], d[2]); R.push([v, d.map((x) => x / l), MO.f[i * 4], k / E.half]); }
      const tk = w.sex ? 1.0 : 1.3 + 0.7 * LS.n; let pa = -1, pb = -1; for (const r of R) { const g = (0.12 * st(0, 0.1, r[3]) + 0.88 * st(0.12, 0.62, r[3])) * (LS.w ? st(1.12, 0.96, r[3]) : st(1.02, 0.84, r[3])) * tk * (1 + 0.35 * LS.w / 2.2 * st(0.5, 0.95, r[3])), a = put([r[0][0] - r[1][0] * 0.35, r[0][1] - 0.15, r[0][2] - r[1][2] * 0.35], r[1], r[2]), b = put([r[0][0] + r[1][0] * g, r[0][1] + 0.3 * g - 0.12, r[0][2] + r[1][2] * g], r[1], r[2]); if (pa >= 0) { tri(pa, a, b); tri(pa, b, pb); } pa = a; pb = b; }
      if (LS.w) { const e = R[E.half], t = put([e[0][0] + s * LS.w * 0.94, e[0][1] + LS.w * 0.42 + 0.1, e[0][2] - LS.w * 0.42 + 0.35], e[1], e[2]); tri(pa, t, pb); }
      /* 올: 뿌리에서 앞으로 나갔다가 위로 휘고, 바깥쪽일수록 길고 옆으로 눕는다. 가늘어서 멀리서는 부드러운 그늘로 뭉친다 */
      if (!q) { const n = w.sex ? 42 : 64, nc = Math.round(n / 3.1); for (let j = 2; j < n; j++) { const z = j / n, u = Math.acos(1 - 2 * z) / Math.PI * E.half, k = Math.min(E.half - 1, Math.floor(u)), t = u - k, A = R[k], B = R[k + 1], v = A[0].map((x, i) => x + (B[0][i] - x) * t), d = A[1].map((x, i) => x + (B[1][i] - x) * t), fl = Math.round(A[2] + (B[2] - A[2]) * t), gc = (Math.floor(z * nc) + 0.5) / nc, jit = 0.80 + 0.4 * ((j * 13 % 7) / 6), len = (2.3 + 2.7 * st(0.12, 0.62, z) - 2.6 * st(0.70, 1, z)) * jit * LS.l * (w.sex ? 0.62 : 1.1), sx = s * (-0.34 + 1.12 * z - 0.30 * st(0.7, 1, z)), pull = s * (gc - z) * LS.g * 24, hw = w.sex ? 0.08 : 0.11;
        const a = put([v[0] - hw, v[1], v[2]], d, fl), b = put([v[0] + hw, v[1], v[2]], d, fl), mx = v[0] + d[0] * len * 0.30 + sx * len * 0.26 + pull * 0.4, my = v[1] + len * 0.06, mz = v[2] + d[2] * len * 0.52, c = put([mx - hw * 0.8, my, mz], d, fl), c2 = put([mx + hw * 0.8, my, mz], d, fl), e = put([v[0] + d[0] * len * 0.36 + sx * len * 0.62 + pull, v[1] + len * 0.47, v[2] + d[2] * len * 0.78], d, fl); tri(a, b, c2); tri(a, c2, c); tri(c, c2, e); } }
    });
    for (let i = m2.length, n = p.length / 3 * 4; i < n; i++) { m2.push(0); m3.push(0); }
    yield; const g = new THREE.BufferGeometry(), A = (n, T, a, k, z) => g.setAttribute(n, new THREE.BufferAttribute(new T(a), k, z)); A('position', Float32Array, p, 3); A('normal', Int8Array, nor, 4, true); A('uv', Uint16Array, uv, 2, true); A('tangent', Int8Array, tan, 4, true); A('skinIndex', Uint8Array, si, 4); A('skinWeight', Uint8Array, sw, 4, true); A('aF', Int8Array, f, 4, true); A('aM0', Int8Array, m0, 4, true); A('aM1', Int8Array, m1, 4, true); A('aM2', Int8Array, m2, 4, true); A('aM3', Int8Array, m3, 4, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, HY, 0), 0.3); g.userData.head = [L.idx.length, idx.length]; return g;
  }
  const GEO = new Map(), MAT = new Map(), IRISR = [0.540, 0.522];       // 눈동자 반지름(눈알 12 mm에 대한 비): 부드러운 테의 가운데로 재면 지름 여 12.7, 남 12.3 mm. 멀리서 눈에 힘이 있으려면 여성은 이만큼 필요하다
  function morphOf(w, q) { w.mo = w.mo || []; return w.mo[q] || (w.mo[q] = S.morph(w, q, LOD[q], IRISR[w.sex ? 1 : 0])); }
  const lin = (h) => { const c = [h >> 16 & 255, h >> 8 & 255, h & 255].map((v) => Math.pow(v / 255, 2.2)); return c; };
  const head = (look, q, o) => G.PP.run(headS(look, q, o));
  function* headS(look, q, o) {
    q = q ? 1 : 0; const id = look.who || FACE[Math.abs(look.face | 0) % FACE.length], w = WHO[id] || WHO[Object.keys(WHO)[0]], c = w.c || {}, cut = (o && o.hair === false) ? CUT.none : cutOf(look, w), gk = w.id + '|' + q + '|' + cut.join(); let g = GEO.get(gk); if (!g) { g = yield* geometry(w, q, cut); if (GEO.has(gk)) g = GEO.get(gk); else { g.dispose = () => {}; GEO.set(gk, g); } yield; }
    const hx = look.hair === undefined ? 0x2a211b : look.hair & 0xffffff, ir = look.iris || (S.CAST && !look.who && S.CAST[Math.abs(look.face | 0) % 28] || c).iris || c.iris || EYES[w.id] || 'brown', mk = w.id + '|' + q + '|' + look.skin + '|' + hx + '|' + ir; let m = MAT.get(mk); if (!m) { const two = Array.isArray(ir) ? ir : [ir, ir], e0 = IRIS[two[0]] || IRIS.brown, e1 = IRIS[two[1]] || IRIS.brown, hc = lin(hx).map((v) => Math.max(0.006, v * 0.8 + 0.002)); m = S.material(q, w, { skin: S.skinOf(look), hair: hc, iris: e0[0], iris2: e0[1], irisL: e1[0], iris2L: e1[1], pore: 1, pupil: w.sex ? 0.39 : 0.43, irisR: IRISR[w.sex ? 1 : 0], lid: morphOf(w, q), age: w.age, lip: c.lip, glow: c.glow }); MAT.set(mk, m); if (MAT.size > (G.isQuest ? 90 : 180)) MAT.delete(MAT.keys().next().value); }
    w.use++; w.at = ++clock; if (!w.n) load(w.id); let live = true;
    const face = { blink: 0, gaze: [0, 0], expr: 'calm', k: 1, talk: 0, look: null }, L = S.lifeOf(look, w);
    return { parts: [{ geo: g, mat: m }], face: face, marks: c.marks, ready: () => w.n > 0, helm: (p, lv) => { L.hel = lv > 0 ? 1 : 0; }, life: (p, dt) => S.life(p, dt, p.face || face, L), dispose() { if (live) { live = false; w.use--; } } };
  }
  head.steps = headS; G.PP.head = head; S.WHO = WHO; S.LOD = LOD; S.IRIS = IRIS;
})();
