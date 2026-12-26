/* 잿빛 고리 · pflife — 얼굴의 삶: 표정·눈꺼풀·눈길·눈 깜박임·말하기. pfskin.js 다음, pfhead.js 앞에 싣는다
   표정은 굽지 않는다. 사람마다 다른 입 너비·눈꺼풀 자리에 맞춰 그물을 지을 때 한 번 계산한다(S.morph). 그래서 people_*.js를 고쳐도 topo를 다시 구울 필요가 없다.
     aF.x  위 눈꺼풀이 감기는 몫(그 사람의 두 눈꺼풀 사이 각도로 잰 값: 1이면 아래 눈꺼풀에 딱 닿는다). 눈알 정점에서는 그늘
     aM0 = 웃음 xyz, 찡그림 x   aM1 = 턱 yz, 찡그림 y, 웃을 때 지는 그늘(팔자 골·입꼬리)   aM2 = 윗입술 들기 y, 오므림 xz, 아래 눈꺼풀 올리기   aM3 = 웃을 때 법선의 변화 xyz, 눈썹 들기 y      (−127…127 = ±6.35 mm)
   뼈 자리 x[0](36번) 행렬 열여섯 칸으로 셰이더에 넘긴다(대각선 칸은 처음 값이 1이라 1을 더해 넘긴다: life를 한 번도 부르지 않은 사람도 제 얼굴이다)
     0 왼눈을 더 감기 | 1 2 눈길 가로·세로 | 3 위 눈꺼풀 | 4 아래 눈꺼풀 | 5 윗입술 들기 | 6 웃음 | 7 턱 | 8 찡그림 | 9 방탄모 | 10 오므림(−면 옆으로 당김) | 11 눈썹 들기 | 12 눈모음 | 13 동공 | 14 웃음의 치우침 | 15 왼눈 아래 눈꺼풀을 더
   p.face에 적는 것: expr 'calm' 'smile' 'confident' 'aim' 'effort' 'pain' 'surprise' 'dead'('sleep'), k 세기(0–1), talk 0–1, blink 0–1, gaze [가로, 세로] 라디안,
     look: 바라볼 곳(THREE.Vector3, 세계 좌표) 또는 'cam'(대기실에서 눈을 맞춘다). look이 있으면 gaze 대신 쓴다 */
(function () {
  'use strict';
  const G = window.G, S = (G.PF = G.PF || {}), HY = 0.955 + 0.735, MM = 20, st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, q8 = (v) => Math.max(-127, Math.min(127, Math.round(v * MM))), ex = Math.exp, sq = (v) => v * v;

  /* ───── 표정의 모양 ───── w 사람(pos mm/100, W 입 반너비, eye [x, z]), q 단계, L 그물 짜임, rIris 눈동자 반지름(눈알 12 mm에 대한 비) */
  S.morph = function (w, q, L, rIris) {
    const P = w.pos[q], nv = L.nv, W = w.W || 24, f = new Int8Array(L.f), m0 = new Int8Array(nv * 4), m1 = new Int8Array(L.m1).map((v, i) => (i & 3) === 3 ? 0 : v), m2 = new Int8Array(nv * 4), m3 = new Int8Array(nv * 4), X = (i) => P[i * 3] / 100, Y = (i) => P[i * 3 + 1] / 100, Z = (i) => P[i * 3 + 2] / 100, EX = w.eye[0], EZ = w.eye[1];
    /* ── 눈꺼풀 ── 위 눈꺼풀의 점마다 같은 자리 아래 눈꺼풀까지의 각을 잰다 */
    let dmax = 0.1, yU = 0, yL = 0; const ang = (i) => Math.atan2(Y(i), Math.max(3, Z(i) - EZ)), lidW = new Float32Array(nv);
    L.eyes.forEach((E) => { const h = E.half, N = E.M0.length, d = []; for (let i = 0; i <= h; i++) { const j = h + (1 - i / h) * (N - h), a = Math.floor(j), t = j - a, A = ang(E.M0[a % N]), B = ang(E.M0[(a + 1) % N]); d.push(Math.max(0, ang(E.M0[i]) - (A + (B - A) * t))); } E._d = d; dmax = Math.max(dmax, ...d); for (let i = 0; i < N; i++) { const y = Y(E.M0[i]); if (Math.abs(Math.abs(X(E.M0[i])) - EX) < 5) { yU = Math.max(yU, y); yL = Math.min(yL, y); } } });
    const er = q ? [0.3] : [0.12, 0.3, 0.6];
    L.eyes.forEach((E) => { const h = E.half, N = E.M0.length; let B = E._d.slice(); for (let c = 0; c < (q ? 1 : 3); c++) B = B.map((v, i) => 0.5 * v + 0.25 * ((i ? B[i - 1] : 0.35 * B[1]) + (i < h ? B[i + 1] : 0.35 * B[h - 1])));      /* 살 고리는 이웃과 고르게: 감은 눈의 안쪽 끝에 모가 서지 않는다 */
      for (let i = 0; i < N; i++) { const o = E.M0[i], up = i <= h, g = up ? E._d[i] / dmax : 0, u = up ? 0 : (i - h) / (N - h), lw = up ? 0 : Math.pow(Math.sin(Math.PI * u), 0.6); for (let k = 0; k < 2 + er.length; k++) { const t = k < 2 ? 0 : er[k - 2]; f[(o + k) * 4] = Math.round(127 * (k < 2 ? g : up ? B[i] / dmax : 0) * Math.pow(1 - st(0.02, 0.62, t), 1.2)); lidW[o + k] = lw * (1 - 0.42 * st(0.05, 0.7, t)); } } });
    /* ── 입 ── 고리들의 자리는 입 안(f.z = −127)의 첫 정점에서 거꾸로 센다 */
    let i4 = 0; while (i4 < nv && L.f[i4 * 4 + 2] !== -127) i4++; let n4 = 0; while (L.f[(i4 + n4) * 4 + 2] === -127) n4++; const N = n4 - 1, nr = q ? 3 : 4, r0 = i4 - N * nr, line = i4 - N, up = new Float32Array(nv).fill(-1); let half = 0; for (let k = 0; k < N; k++) if (X(line + k) > X(line + half)) half = k;
    for (let r = 0; r <= nr; r++) for (let k = 0; k < N; k++) up[r0 + r * N + k] = k === 0 || k === half ? 0.5 : k < half ? 1 : 0; up[i4 + N] = 0.5; let mid = line; for (let k = 1; k < half; k++) if (Math.abs(X(line + k)) < Math.abs(X(mid))) mid = line + k; const mY = Y(mid), cY = (Y(line) + Y(line + half)) / 2;
    const by = w.c && w.c.marks && w.c.marks.brow ? (w.c.marks.brow[1][1] - HY) * 1000 : 18, sm = new Float32Array(nv * 3), men = w.sex ? 1 : 0, fx = W + 13 - 18, fy = mY - 3 + 39, fl = fx * fx + fy * fy;
    for (let i = 0; i < nv; i++) {
      const x = X(i), y = Y(i), z = Z(i), ax = Math.abs(x), s = Math.sign(x), o = i * 4; if (L.f[o + 1]) continue; const fr = st(18, 58, z) * st(-112, -92, y); m0[o + 3] = L.m0[o + 3]; if (!fr) continue;
      const g = Math.min(1, ax / W), near = ax <= W ? 1 : ex(-sq((ax - W) / 14)), dy = y - (mY + (cY - mY) * g * g), inL = up[i] >= 0, wv = inL ? 1 : ex(-sq(dy / (dy > 0 ? 16 : 14))), wc = near * wv, g2 = g * g;
      /* 웃음: 입꼬리가 옆·위·뒤로, 볼이 위·앞으로, 눈밑이 도톰하게 */
      const c2 = ex(-sq((ax - 35) / 14) - sq((y + 33) / 12)), wing = ex(-sq((ax - 15) / 5) - sq((y + 40) / 6)), lo = ex(-sq((ax - EX) / 13) - sq((y + 12.5) / 4.5)), chin = ex(-sq(ax / 15) - sq((y - mY + 21) / 8));
      let sx = 4.6 * g * wc + 1.0 * c2 + 0.7 * wing, sy = (0.1 + 6.3 * Math.pow(g, 2.6)) * wc + 3.5 * c2 + 0.4 * wing + 0.8 * lo + 0.4 * chin, sz = -2.0 * g2 * wc + 3.6 * c2 + 1.0 * lo - 0.4 * chin; if (inL ? up[i] === 0 : dy < 0) sy += (0.12 * (1 - g2) - 6.4 * g * g * (1 - g)) * wc;      /* 아랫입술은 V가 아니라 U로 */
      { const t = ((ax - 18) * fx + (y + 39) * fy) / fl, n = ((y + 39) * fx - (ax - 18) * fy) / Math.sqrt(fl), m = inL ? 0 : st(-0.05, 0.2, t) * st(1.15, 0.6, t) * (men ? 1 : 0.8); sz += m * (1.9 * ex(-sq((n - 7) / 6)) - 0.75 * ex(-sq((n + 0.5) / 4)));
        const fo = 0.34 * m * ex(-sq((n + 0.2) / 3.6)) + 0.65 * ex(-sq((ax - W - 1) / 4) - sq((y - cY) / 4)) * (inL ? 0.7 : 1); m1[o + 3] = Math.round(127 * Math.min(1, fo) * fr); }      /* 콧방울 옆에서 입꼬리로 내려오는 부드러운 골과 그 바깥의 볼 */
      sm[i * 3] = s * sx * fr; sm[i * 3 + 1] = sy * fr; sm[i * 3 + 2] = sz * fr; if (inL && up[i] === 0) { const jw = Math.pow(1 - Math.pow(g, 3.4), 0.9); m1[o] = q8(-6.3 * jw); m1[o + 1] = q8(-1.8 * jw); } m0[o] = q8(sm[i * 3]); m0[o + 1] = q8(sm[i * 3 + 1]); m0[o + 2] = q8(sm[i * 3 + 2]);
      /* 윗입술 들기(이가 보인다), 오므림 */
      const la = inL ? up[i] * (1 - Math.pow(g, 2.6)) : y > mY ? st(20, 5, y - mY) * (1 - st(0.5, 1.2, ax / W)) : 0; m2[o] = q8(4.3 * la * fr); const wp = near * (inL ? 1 : ex(-sq(dy / 11))); m2[o + 1] = q8(-s * 4.4 * g * wp * fr); m2[o + 2] = q8(2.8 * (1 - 0.6 * g2) * wp * fr);
      /* 눈썹 들기, 아래 눈꺼풀 올리기 */
      m3[o + 3] = q8(5 * ex(-sq((y - by) / (y > by ? 20 : 12))) * st(5, 14, y) * st(1, 9, ax) * st(64, 48, ax) * fr); const lw = lidW[i] || (y < -4 && !f[o] && L.f[o + 2] === 0 ? 0.42 * ex(-sq((ax - EX) / 14)) * st(-20, -8, y) : 0); m2[o + 3] = Math.round(127 * lw);
    }
    /* 웃을 때 법선이 어떻게 도는가: 팔자 자리와 볼의 빛이 함께 바뀌어야 진짜 웃음으로 보인다 */
    { const a = new Float32Array(nv * 3), b = new Float32Array(nv * 3), I = L.idx, p = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let t = 0; t < I.length; t += 3) { let any = 0; for (let k = 0; k < 3; k++) { const i = I[t + k] * 3; any += Math.abs(sm[i]) + Math.abs(sm[i + 1]) + Math.abs(sm[i + 2]); } if (any < 0.05) continue; for (let pass = 0; pass < 2; pass++) { for (let k = 0; k < 3; k++) { const i = I[t + k] * 3; for (let c = 0; c < 3; c++) p[k * 3 + c] = P[i + c] / 100 + (pass ? sm[i + c] : 0); } const ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], vx = p[6] - p[0], vy = p[7] - p[1], vz = p[8] - p[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, B = pass ? b : a; for (let k = 0; k < 3; k++) { const i = I[t + k] * 3; B[i] += nx; B[i + 1] += ny; B[i + 2] += nz; } } }
      const soft = men ? 1.0 : 0.9;      /* 입 바로 둘레는 덜(주둥이처럼 보이지 않게), 볼은 더 */ for (let i = 0; i < nv; i++) { if (L.f[i * 4 + 2] || up[i] >= 0) continue; const j = i * 3, la = Math.hypot(a[j], a[j + 1], a[j + 2]), lb = Math.hypot(b[j], b[j + 1], b[j + 2]); if (la < 1e-6 || lb < 1e-6) continue; for (let c = 0; c < 3; c++) m3[i * 4 + c] = Math.max(-127, Math.min(127, Math.round(127 * soft * (0.7 + 0.6 * st(W - 2, W + 11, Math.abs(P[j]) / 100)) * (b[j + c] / lb - a[j + c] / la)))); } }
    /* ── 눈동자의 높이와 쉬는 눈꺼풀 ── 아래 눈꺼풀이 눈동자 끝에 살짝 닿고(0.3 mm), 위 눈꺼풀이 여 1.3·남 1.7 mm 넘게 덮는다: 위아래로 흰자가 보이지 않는다 */
    const r = rIris * 12 * 0.985, open = yU - yL, want = men ? 1.6 : 1.2; let low = 0.3, cov = 2 * r - open - low; if (cov > 2.3) { low += (cov - 2.3) * 0.6; cov = 2 * r - open - low; } const rest = Math.max(0, want - cov) / (13.45 * dmax);
    return { f: f, m0: m0, m1: m1, m2: m2, m3: m3, lid: dmax, rest: Math.min(0.14, rest), iy: Math.max(-0.02, Math.min(0.075, (yL + r - low) / 12)), open: open, cover: cov, mouth: { line: line, N: N, half: half, mY: mY } };
  };

  /* ───── 이 ───── 윗니와 아랫니의 띠. 입술이 맞닿는 선을 따라 그 뒤에 서고, 입이 벌어질 때만 보인다. add(mm 자리, 법선, [u, v], 턱 몫) → 번호 */
  S.teeth = function (w, q, M, add, tri) {
    const P = w.pos[q], W = w.W || 24, o = M.mouth, L = []; for (let k = 0; k <= o.half; k++) { const i = o.line + k; L.push([P[i * 3] / 100, P[i * 3 + 2] / 100]); } const zAt = (x) => { for (let k = 1; k < L.length; k++) if (x <= L[k][0]) { const t = (x - L[k - 1][0]) / Math.max(0.01, L[k][0] - L[k - 1][0]); return L[k - 1][1] + (L[k][1] - L[k - 1][1]) * t; } return L[L.length - 1][1]; };
    const n = q ? 8 : 16, z0 = zAt(0); for (const low of q ? [0] : [0, 1]) { const top = low ? -0.9 : 9.5, bot = low ? -9 : -1.9; let pr = null; for (let j = 0; j <= n; j++) { const u = j / n * 2 - 1, x = u * W * (low ? 0.8 : 0.92), g = Math.abs(x) / W, z = Math.min(zAt(x), z0 - 0.0106 * x * x) - 2.4 - 3.2 * g * g - (low ? 2 : 0), arc = 1.3 * g * g, nx = 0.045 * x, l = Math.hypot(nx, 1), a = add([x, o.mY + top, z - 1], [nx / l, 0.15, 1 / l], [x / 60 + 0.5, 0.5 + top / 30], low), b = add([x, o.mY + bot + (low ? 0 : arc), z], [nx / l, -0.1, 1 / l], [x / 60 + 0.5, 0.5 + bot / 30], low); if (pr) { tri(pr[0], pr[1], b); tri(pr[0], b, a); } pr = [a, b]; } }
  };

  /* ───── 표정 표 ───── [위 눈꺼풀, 아래 눈꺼풀, 찡그림, 눈썹 들기, 웃음, 치우침, 턱, 윗입술, 오므림, 왼눈 더 감기, 왼눈 아래, 동공] */
  const EX = S.EXPR = {
    smile: [0.04, 0.80, 0, 0.14, 0.92, 0, 0.34, 0.62, 0, 0, 0, 0.05], confident: [0.10, 0.36, 0.10, 0.10, 0.44, 0.42, 0, 0, 0, 0.03, 0.10, 0],
    aim: [0.10, 0.42, 0.60, 0, 0.06, 0.06, 0, 0, -0.08, 0.26, 0.45, -0.06], effort: [0.14, 0.62, 0.95, 0, 0.12, 0, 0.20, 0.42, -0.45, 0, 0, 0],
    pain: [0.52, 0.85, 1.35, 0.05, 0.06, 0.18, 0.34, 0.45, -0.40, 0.10, 0, 0.05], surprise: [-0.09, -0.10, 0, 0.90, 0.10, 0, 1.05, 0.04, 0.50, 0, 0, 0.12],
    dead: [0.95, 0.10, 0, 0, 0.04, 0, 0.03, 0, 0, 0, 0, 0]
  }; EX.sleep = EX.dead;
  /* 쉬는 얼굴: 사람마다 다르다. [웃음, 치우침, 위 눈꺼풀, 아래 눈꺼풀, 눈썹, 찡그림, 턱, 윗입술] */
  const REST = S.REST = {
    0: [0.26, 0.04, 0, 0.20, 0.05], 2: [0.27, 0.08, 0.02, 0.18], 4: [0.30, 0, 0, 0.36, 0.08], 6: [0.30, 0.08, 0, 0.24, 0.08], 7: [0.28, 0, 0.02, 0.20, 0.04], 8: [0.28, 0.03, 0.02, 0.18, 0.04], 10: [0.20, 0.10, 0.05, 0.16], 15: [0.27, 0.04, 0.03, 0.18, 0.03],
    16: [0.32, 0, 0.03, 0.34, 0.06], 17: [0.22, 0.05, 0.01, 0.14, 0.03], 18: [0.27, 0, 0.05, 0.20, 0.06], 19: [0.25, 0.08, 0.04, 0.18, 0.03], 22: [0.32, 0, 0.02, 0.28, 0.06, 0, 0, 0], 24: [0.26, 0, 0.05, 0.16, 0.04], 26: [0.32, 0, 0.04, 0.30, 0.06],
    1: [0.30, 0.06, 0, 0.14], 3: [0.42, 0, 0.02, 0.28, 0.05], 5: [0.22, 0.03, 0.02, 0.14], 9: [0.14, 0.05, 0.02, 0.16, 0, 0.05], 11: [0.18, 0.08, 0.02, 0.18, 0, 0.06], 12: [0.52, 0, 0.03, 0.32, 0.05], 13: [0.32, 0.20, 0.05, 0.28, 0, 0.03], 14: [0.32, 0.05, 0.04, 0.26], 20: [0.32, 0.10, 0.12, 0.14, 0.03], 21: [0.34, 0, 0.02, 0.14, 0.03], 23: [0.36, 0.10, 0.02, 0.20], 25: [0.26, 0.05, 0.05, 0.18], 27: [0.24, 0.08, 0.02, 0.16]
  }, R0 = [[0.38, 0.03, 0.02, 0.14, 0.03], [0.26, 0.05, 0.02, 0.16]];

  /* ───── 살아 있음 ───── 한 사람 한 프레임에 0.01 ms 안쪽. 새로 만드는 물건이 없다 */
  S.lifeOf = function (look, w) { const r = REST[/^f\d+$/.test(w.id) ? +w.id.slice(1) : -1] || R0[w.sex ? 1 : 0], cap = w.sex ? 0.20 : 0.22, sm = r[0] > cap ? cap + (r[0] - cap) * 0.22 : r[0]; /* 쉬는 웃음은 조형의 입꼬리와 겹치므로 눅인다(가면 같은 웃음 막기). 표의 차례는 남는다 */ return { rest: [r[2], r[3], r[5] || 0, r[4] || 0, sm, r[1], r[6] || 0, r[7] || 0, 0, 0, 0, 0], mask: (look.acc | 0) === 14 ? 0.4 : 1, t: Math.random() * 60, v: new Float32Array(12), on: 0, nb: 1.2 + Math.random() * 3, b: 0, bd: 0.26, sx: 0, sy: 0, gx: 0, gy: 0, ng: 0.4 + Math.random(), gl: 0, na: 3 + Math.random() * 6, ax: 0, ay: 0, vg: 0.02, hel: 0 }; };
  S.life = function (p, dt, F, L) {
    const m = p.rig.boneMatrices, o = 640, E = EX[F.expr], dead = E === EX.dead, R = L.rest, k = E ? (F.k === undefined ? 1 : F.k) : 0, v = L.v; L.t += dt; const t = L.t;
    /* 표정: 놀람·아픔은 빠르게, 웃음은 천천히 번진다. 첫 프레임은 바로 그 얼굴 */
    const sp = E === EX.pain || E === EX.surprise ? 14 : E === EX.smile ? 5 : 8, a = L.on ? 1 - Math.exp(-dt * sp) : 1; L.on = 1; for (let i = 0; i < 12; i++) { const c = R[i]; v[i] += (c + ((E ? E[i] : c) - c) * k - v[i]) * a; }
    /* 깜박임: 0.08초에 감기고 0.16초에 뜬다. 가끔 두 번 */
    let bl = 0; L.nb -= dt; if (L.nb < 0 && !dead) { L.b = L.bd = 0.24 + Math.random() * 0.06; L.nb = Math.random() < 0.13 ? 0.34 : 2.2 + Math.random() * 4.4; } if (L.b > 0) { L.b -= dt; const u = 1 - Math.max(0, L.b) / L.bd; bl = u < 0.3 ? st(0, 0.3, u) : 1 - st(0.40, 1, u); } if (F.blink > bl) bl = F.blink;
    /* 눈길 */
    let gx = 0, gy = 0, d = 2.2; const g = F.gaze; if (g) { gx = g[0] || 0; gy = g[1] || 0; }
    const T = F.look === 'cam' ? (G.camera && G.camera.matrixWorld.elements) : F.look; if (T && p.root) {                 // 바라볼 곳을 머리의 좌표로
      const e = p.root.matrixWorld.elements, h = 64, X = m[h + 4] * HY + m[h + 8] * 0.08 + m[h + 12], Y = m[h + 5] * HY + m[h + 9] * 0.08 + m[h + 13], Z = m[h + 6] * HY + m[h + 10] * 0.08 + m[h + 14], cam = F.look === 'cam';
      const wx = (cam ? T[12] : T.x) - (e[0] * X + e[4] * Y + e[8] * Z + e[12]), wy = (cam ? T[13] : T.y) - (e[1] * X + e[5] * Y + e[9] * Z + e[13]), wz = (cam ? T[14] : T.z) - (e[2] * X + e[6] * Y + e[10] * Z + e[14]), rx = e[0] * wx + e[1] * wy + e[2] * wz, ry = e[4] * wx + e[5] * wy + e[6] * wz, rz = e[8] * wx + e[9] * wy + e[10] * wz;
      const hx = m[h] * rx + m[h + 1] * ry + m[h + 2] * rz, hy = m[h + 4] * rx + m[h + 5] * ry + m[h + 6] * rz, hz = m[h + 8] * rx + m[h + 9] * ry + m[h + 10] * rz; d = Math.sqrt(wx * wx + wy * wy + wz * wz); if (hz > 0) { const A = Math.atan2(hx, hz), B = Math.atan2(hy, Math.sqrt(hx * hx + hz * hz)); if (Math.abs(A) < 0.75) { gx = Math.max(-0.5, Math.min(0.5, A)); gy = Math.max(-0.34, Math.min(0.3, B)); } } }
    /* 작은 움직임: 한 곳을 볼 때는 0.6도 안에서 옮겨 다니고, 보는 곳이 정해지지 않은 사람은 이따금 다른 데를 잠깐 본다 */
    L.ng -= dt; if (L.ng < 0) { L.ng = 0.35 + Math.random() * 1.5; L.sx = (Math.random() - 0.5) * 0.020; L.sy = (Math.random() - 0.6) * 0.014; }
    if (!T && !(g && (g[0] || g[1])) && !E) { L.na -= dt; if (L.na < 0) { if (L.gl) { L.gl = 0; L.ax = L.ay = 0; L.na = 3.5 + Math.random() * 6; } else { L.gl = 1; L.ax = (Math.random() < 0.5 ? -1 : 1) * (0.08 + Math.random() * 0.16); L.ay = (Math.random() - 0.6) * 0.12; L.na = 0.5 + Math.random() * 1.1; if (Math.random() < 0.35) L.nb = 0; } } } else L.ax = L.ay = 0;
    const kg = Math.min(1, dt * 32); L.gx += (gx + L.ax + L.sx - L.gx) * kg; L.gy += (gy + L.ay + L.sy - L.gy) * kg; L.vg += (Math.atan(0.034 / Math.max(0.45, d)) - L.vg) * Math.min(1, dt * 9);
    /* 말하기: 음절(초당 네다섯)과 입 모양이 따로 논다 */
    let jw = v[6], pu = v[8], li = v[7], K = L.mask, br = v[3]; if (F.talk && !dead) { const s1 = Math.sin(t * 14.5 + Math.sin(t * 3.1) * 1.8), env = 0.5 + 0.5 * Math.sin(t * 2.3 + Math.sin(t * 0.9) * 2), T2 = F.talk; jw += T2 * (0.10 + 0.30 * Math.max(0, s1) * (0.45 + 0.55 * env)); pu += T2 * 0.42 * Math.sin(t * 6.7 + 1.3 * Math.sin(t * 1.7)); li += T2 * 0.10 * Math.max(0, Math.sin(t * 5.1)); br += T2 * 0.22 * st(0.55, 1, Math.sin(t * 1.3)); }
    const live = dead ? 0 : 1, sm = v[4] + live * 0.025 * Math.sin(t * 0.7 + 1), ly = L.gy; let u = v[0] + live * (ly < 0 ? -ly * 0.62 : -ly * 0.34); const lo = v[1] + 0.22 * bl, cl = 0.96 - 0.20 * Math.max(0, lo); u = dead ? v[0] : Math.min(cl, u + (cl - u) * bl);      /* 올라온 아래 눈꺼풀에서 멈춘다(속눈썹 줄이 묻히지 않게) */
    m[o] = 1 + v[9] * (1 - bl); m[o + 1] = dead ? 0 : L.gx; m[o + 2] = dead ? 0.1 : L.gy; m[o + 3] = u; m[o + 4] = lo; m[o + 5] = 1 + li * K; m[o + 6] = sm * (K < 1 ? 0.6 : 1); m[o + 7] = jw * K; m[o + 8] = v[2] + 0.04 * bl; m[o + 9] = L.hel; m[o + 10] = 1 + pu * K; m[o + 11] = br + live * 0.02 * Math.sin(t * 0.43); m[o + 12] = L.vg; m[o + 13] = v[11] + live * 0.03 * Math.sin(t * 1.9) * Math.sin(t * 0.61); m[o + 14] = v[5]; m[o + 15] = 1 + v[10]; p.rig.dirty = true;
  };
})();
