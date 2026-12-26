/* 잿빛 고리 · pfhmen — 남자 머리와 짧은 머리(남녀 모두): 이발사의 손질. pfhstyle.js 뒤에 불러 H.STYLES의 짧은 머리들을 갈아 끼운다
   낱낱의 카드를 세우지 않고 '봉투'(머리통 위로 떠 있는 겉모양, mm)를 먼저 정한 뒤 그 겉을 따라 결대로 눕힌다: 옆모습이 고슴도치가 되지 않는다.
   뿌리에서 부풀어 오르고(rs), 끝은 다시 안으로 감긴다(te). 가까운 카드끼리는 뭉치의 길로 모여(clump) 가위로 다듬은 듯한 갈래가 된다.
   옆과 뒤는 짧은 털의 겹(shaved): 아래로 갈수록 옅어지는 페이드. 얼굴마다의 눈썹·입·코·턱·머리선은 그림과 그물에서 잰다(H.marksOf) */
(function () {
  'use strict';
  const G = window.G, H = G.PFH, Q = !!G.isQuest, D = Math.PI / 180, ST = H.STYLES, { sm, mix, cl, rr, rnd, C, unit } = H, CY = C[1], CZ = C[2];

  /* ───── 머리선 ───── 이마 가운데 27°(눈 위 73 mm쯤), 관자놀이에서 부드럽게 꺾여 구레나룻, 귀 둘레, 뒷목. 여자는 관자놀이가 더 둥글다 */
  const LM = [[0, 27.5], [14, 27.6], [26, 27.2], [36, 25.5], [45, 21], [52, 14], [58, 6], [64, -1], [69, -9], [73, -17], [79, -19], [85, -11], [90, 0], [102, -2], [111, -13], [120, -31], [131, -43], [148, -52], [165, -56], [180, -58]],
    LF = [[0, 26.5], [14, 26.4], [26, 25], [36, 22], [45, 17], [52, 10.5], [58, 4], [64, -2], [69, -8], [73, -13], [79, -14], [85, -8], [90, 0], [102, -2], [111, -13], [120, -30], [131, -41], [148, -50], [165, -53], [180, -55]];
  /* 얼굴 그림에 칠해진 머리선이 있으면 그쪽으로 옮긴다(±7°까지만) */
  function tabOf(sex, M) { const T = sex ? LM : LF, L = M && M.line; if (!L) return T; return T.map(([a, e]) => { const m = L[Math.min(L.length - 1, Math.round(a / 5))]; return [a, m === undefined || a > 60 ? e : e + cl(m - 1.6 - e, -7, 3) * sm(60, 50, a)]; }); }

  /* ───── 봉투를 따라 자라기 ───── o: { len, seg, f 층(0~1), V(az, el, u) 겉의 높이 mm, flow(u, az, el, out, t), follow, rs 부푸는 구간, te 끝의 높이 몫, turn·t0 끝이 감기는 각, wob 물결 [각, 도는 수, 위상] } */
  const FV = [0, 0, 0], azel = (u) => [Math.atan2(u[0], u[2]) / D, Math.asin(cl(u[1], -1, 1)) / D];
  function path(S, az, el, o) {
    const n = o.seg, pts = [], d = [0, 0, 0], te0 = o.te === undefined ? 0.6 : o.te; let te = typeof te0 === 'function' ? te0(az, el) : te0; let u = unit(az, el), a = az, e = el, h = 0.0006;
    const hgt = (t) => 0.0006 + o.V(a, e, u) * 0.001 * o.f * mix(o.r0 || 0, 1, sm(0, o.rs || 0.34, t)) * mix(1, te, sm(0.5, 1, t));
    for (let i = 0; i <= n; i++) {
      const t = i / n; h = hgt(t); const r = S(u[0], u[1], u[2]) + h; const p = [C[0] + u[0] * r, CY + u[1] * r, CZ + u[2] * r]; if (o.push) H.pushOut(p, H.BODY[o.sex], o.push + h * 0.15); pts.push(p); if (i === n) break;
      o.flow(u, a, e, FV, t); let q = FV[0] * u[0] + FV[1] * u[1] + FV[2] * u[2], l; for (let k = 0; k < 3; k++) FV[k] -= u[k] * q; l = Math.hypot(FV[0], FV[1], FV[2]) || 1;
      const an = ((o.ang || 0) + (o.turn || 0) * sm(o.t0 || 0.35, 1, t) + (o.wob ? o.wob[0] * sm(0.1, 0.4, t) * Math.sin(t * o.wob[1] * 6.283 + o.wob[2]) : 0)) * D, c = Math.cos(an), s = Math.sin(an), x = FV[0] / l, y = FV[1] / l, z = FV[2] / l;
      FV[0] = x * c + (u[1] * z - u[2] * y) * s; FV[1] = y * c + (u[2] * x - u[0] * z) * s; FV[2] = z * c + (u[0] * y - u[1] * x) * s; const fo = i ? o.follow || 0.6 : 1; for (let k = 0; k < 3; k++) d[k] += (FV[k] - d[k]) * fo; q = d[0] * u[0] + d[1] * u[1] + d[2] * u[2]; for (let k = 0; k < 3; k++) d[k] -= u[k] * q; l = Math.hypot(d[0], d[1], d[2]) || 1;
      const st = o.len / n, dh = hgt((i + 1) / n) - h, tg = Math.sqrt(Math.max(st * st - dh * dh, st * st * 0.16)) / l; for (let k = 0; k < 3; k++) u[k] = u[k] * r + d[k] * tg; l = Math.hypot(u[0], u[1], u[2]); for (let k = 0; k < 3; k++) u[k] /= l; const w = azel(u); a = w[0]; e = w[1];
    }
    if (o.push) for (let r = 0; r < 2; r++) { let a = pts[0]; for (let i = 1; i < n; i++) { const c = pts[i].slice(); for (let k = 0; k < 3; k++) pts[i][k] = c[k] * 0.5 + (a[k] + pts[i + 1][k]) * 0.25; a = c; } }
    return pts;
  }
  const hash = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
  /* 넓게 물결치는 난수: 이웃끼리 비슷한 쪽으로 눕는다 */
  const wave = (az, el, k) => Math.sin(az * 0.071 + k * 1.7 + Math.sin(el * 0.05 + k)) * 0.6 + Math.sin(az * 0.033 - el * 0.09 + k * 2.9) * 0.4;

  /* 꺾인 마디 펴기: 이웃의 가운데로 두 번 당기되 머리통 가운데에서의 거리는 지킨다(속으로 꺼지지 않게) */
  function smooth(pts) { const n = pts.length - 1; for (let r = 0; r < 2; r++) { let a = pts[0]; for (let i = 1; i < n; i++) { const c = pts[i].slice(), g = pts[i], l0 = Math.hypot(c[0], c[1] - CY, c[2] - CZ); for (let k = 0; k < 3; k++) g[k] = c[k] * 0.5 + (a[k] + pts[i + 1][k]) * 0.25; const x = l0 / (Math.hypot(g[0], g[1] - CY, g[2] - CZ) || 1); for (let k = 0; k < 3; k++) g[k] = C[k] + (g[k] - C[k]) * x; a = c; } } }

  /* ───── 카드 심기 ───── D0: { n, seg, len(az, el), V, flow, ok(az, el) 심는 자리, w, tiles[층], clump [뭉치 수, 모이는 정도], jit, ang 흐트러지는 각, layers, … } */
  function locks(b, S, sex, D0, q, ctx) {
    const layers = D0.layers || [[0.5, 0.3], [0.78, 0.36], [1, 0.34]], seg = q ? Math.max(3, Math.round(D0.seg * 0.62)) : D0.seg + 1, tot = D0.n * (q ? D0.nq || 0.38 : 1.2), wk = q ? D0.wq || 1.5 : 1, ok = D0.ok, len = D0.len;
    const base = { seg: seg, V: D0.V, flow: D0.flow, follow: D0.follow, rs: D0.rs, r0: D0.r0, te: D0.te, t0: D0.t0, push: D0.push, sex: sex };
    const sd = D0.px === undefined ? () => 1 : (u) => (u[2] < -0.45 ? 1 : Math.atan2(u[0], Math.max(0.15, u[1])) > D0.px * sm(-0.8, 0, u[2]) ? 1 : -1), GU = D0.clump ? H.roots(Math.round(D0.clump[0] * (q ? 0.6 : 1)), 0.47, ok).map(([az, el], i) => ({ az: az, el: el, u: unit(az, el), i: i, p: null, bias: rr(-1, 1), k: rr(0.75, 1.1) })).map((g) => { g.s = sd(g.u); return g; }) : [];
    const guide = (g) => g.p || (g.p = path(S, g.az, g.el, Object.assign({}, base, { f: 0.95 * g.k, len: len(g.az, g.el) * mix(0.92, 1.05, hash(g.i, 3)), ang: (D0.ang || 0) * 0.8 * (0.5 * g.bias + wave(g.az, g.el, 1)), turn: (D0.turn || 0) * rr(0.7, 1.25), wob: D0.wob ? [D0.wob[0] * rr(0.8, 1.2), D0.wob[1], g.i * 2.4] : null })));
    const add = D0.add ? D0.add(q) : [];
    layers.forEach(([f, sh], L) => {
      const last = L === layers.length - 1, tl = (D0.tiles || TL)[Math.min(L, 2)];
      for (const [az, el, lk] of H.roots(Math.round(tot * sh), L * 0.37 + 0.13, ok).concat(last ? add : [])) {
        const ln = len(az, el) * (lk || 1) * rr(1 - (D0.jit || 0.15), 1 + (D0.jit || 0.15) * 0.5) * (L ? 1 : 0.85); if (ln < 0.005) continue; const u = unit(az, el); let g = null, bd = -2; const su = sd(u); for (const e of GU) { if (e.s !== su) continue; const c = e.u[0] * u[0] + e.u[1] * u[1] + e.u[2] * u[2]; if (c > bd) { bd = c; g = e; } }
        const o = Object.assign({}, base, { f: f * rr(0.9, 1.06), len: ln, ang: (D0.ang || 0) * (wave(az, el, 1) + rr(-0.55, 0.55)), turn: (D0.turn || 0) * rr(0.7, 1.25), wob: D0.wob ? [D0.wob[0] * rr(0.7, 1.2), D0.wob[1], (g ? g.i * 2.4 : 0) + rr(-0.5, 0.5)] : null }), pts = path(S, az, el, o);
        if (g && bd > 0.9) { const P = guide(g), k0 = D0.clump[1] * (last ? 1 : 0.6) * sm(0.9, 0.96, bd); for (let i = 1; i <= seg; i++) { const k = k0 * Math.pow(i / seg, 1.3); for (let x = 0; x < 3; x++) pts[i][x] = mix(pts[i][x], P[i][x], k); } }
        if (!q) smooth(pts);
        if (ctx.rim) for (const p of pts) H.press(p, ctx.rim, ctx.rk);
        const w = (typeof D0.w === 'function' ? D0.w(az, el) : D0.w) * wk * (q ? 1 : 0.74) * rr(0.8, 1.18) * (last ? 0.9 : 1.12);
        H.ribbon(b, pts, { w: w, uv: tl[(rnd() * tl.length) | 0], roll: rr(-1, 1) * (D0.roll || 0.2) * (last ? 1.2 : 0.7), flip: rnd() < 0.5, occ: mix(0.5, 1, sm(0.45, 1, f)) * mix(0.9, 1, rnd()), ro: D0.ro || 0.86, root: D0.root || 0.94, sp: D0.sp === undefined ? 0.85 : D0.sp, tint: rr(0.93, 1.07) * mix(0.9, 1.04, f), tip: (D0.tip === undefined ? 0.35 : D0.tip) * rr(0.5, 1), v0: 0.02, v1: rr(0.93, 1), prof: D0.prof || PROF, rnd2: 0.35, nk: 0.18, sw: D0.sway ? D0.sway * sm(0.08, 0.2, ln) : 0 });
      }
    });
    /* 삐져나온 가는 올 */
    if (D0.stray && !q) for (const [az, el] of H.roots(D0.stray, 0.63, ok)) { const ln = len(az, el) * rr(0.75, 1.08); if (ln < 0.018) continue; const pts = path(S, az, el, Object.assign({}, base, { f: rr(1.0, 1.09), len: ln * 0.85, ang: (D0.ang || 0) * (wave(az, el, 1) + rr(-1, 1)) + rr(-6, 6), turn: (D0.turn || 0) * rr(0.4, 1.5), te: 1.02 })); if (ctx.rim) for (const p of pts) H.press(p, ctx.rim, ctx.rk); H.ribbon(b, pts, { w: 0.011, uv: 'l5', roll: rr(-0.6, 0.6), flip: rnd() < 0.5, occ: 1, tint: rr(0.95, 1.2), tip: 0.5, sp: 0.7 }); }
  }
  const PROF = (t) => mix(0.45, 1, sm(0, 0.3, t)) * mix(1, 0.62, sm(0.6, 1, t)), TL = [['l0', 'l1'], ['l2', 'l3', 'l1'], ['l2', 'l3', 'l4']], TS = [['l0', 'l1'], ['l6', 'l2'], ['l6', 'l3', 'l7']];
  H.path = path; H.locks = locks;

  /* ───── 짧게 깎은 겹 ───── 털 그림의 껍질을 겹친다. 맨 아래 겹은 살빛이 비치는 바탕(skin), 위 겹들은 점점 성긴 털 끝. h(az, el) 길이 mm, skin(az, el) 살이 비치는 몫, den 숱 */
  function shaved(b, S, sex, o, q, ctx) {
    const fl = o.flow || H.FLOW.whorl({ sw: 24, fwd: 0.2 }), n = q ? Math.min(2, o.n || 3) : o.n || 3, nj = q ? 26 : o.nj || 36, ni = q ? o.niq || 4 : o.ni || 7;
    for (let i = 0; i < n; i++) { const k = n < 2 ? 0 : i / (n - 1); H.cap(b, S, sex, { uv: 'stip', hf: (a, e) => 0.5 + o.h(a, e) * mix(0.12, 1, k), h: 1, h0: 0.0006 + 0.0003 * i, soft: i ? 15 : 11, line: o.line, skin: i ? 0 : (a, e) => o.skin(a, e), tint: mix(0.95, 1.15, k), occ: mix(0.8, 1, k), sp: 0.1 + 0.2 * k, flow: fl, mask: i ? (a, e) => mix(0.76, 0.6, k) * (o.den ? o.den(a, e) : 1) : o.den || null, nj: nj, ni: ni, el0: o.el0 || 44 }, q, ctx); }
  }
  /* 머리색 바탕(윗머리 밑): 봉투의 k배 높이까지 채운다 */
  function under(b, S, sex, o, q, ctx) { H.cap(b, S, sex, { uv: 'scalp', hf: (a, e) => o.V(a, e) * (o.k || 0.42), h: 1, h0: 0.0012, line: o.line, tint: o.tint || 0.8, occ: 0.62, sp: 0.35, flow: o.flow, mask: o.mask, soft: 5, nj: q ? 24 : 30, ni: q ? 6 : 8 }, q, ctx); }
  const env = (v, co) => (a, e) => H.zv(v, H.zones(a, e)) + (co || 0) * Math.exp(-(((e - 36) / 17) ** 2)) * sm(38, 66, Math.abs(a)) * sm(150, 112, Math.abs(a));
  /* 끝이 눕는 정도: 정수리는 겉을 따라가고, 이마·옆으로 떨어지는 끝만 안으로 감긴다 */
  const tuck = (top, low) => (a, e) => mix(low, top, sm(34, 56, e) * sm(30, 60, Math.abs(a) + Math.max(0, e - 50) * 2));
  const onLine = (T, dn) => (a, e) => e > H.line(a, T) + (dn || 0.8);

  /* ───── 스타일 ───── */
  const F = H.FLOW, /* 모자 밑에서는 더 바짝 누른다(거친 모자 그물 밖으로 카드가 나오지 않게) */ mk = (fn, o) => Object.assign({ make: (b, S, sex, q, ctx, M) => fn(b, S, sex, q, ctx.rim ? Object.assign({}, ctx, { rk: q ? 0.97 : 1.02 }) : ctx, M), n: 0, edge: 0, stray: 0 }, o);
  /* 옆·뒤 페이드와 구레나룻이 있는 짧은 머리의 공통 몸통. o: { V, len, flow, cut 옆이 짧아지는 경계 el(az), side 옆 길이 mm, … locks의 값 } */
  function barber(b, S, sex, o, q, ctx, M) {
    const T = { tab: tabOf(sex, M) }; if (o.hl) T.tab = T.tab.map(([a, e]) => [a, e + o.hl(a)]); const /* o.hl(각) 사람마다의 머리선 옮김(°, −면 내려온다) */ cut = o.cut, ln = (a, e) => e - H.line(a, T), tb = o.blend || 16;
    const sl = (a, e) => mix(o.fade ? 0.7 : 1.6, o.side, sm(2, o.fade || 14, ln(a, e) * (Math.abs(a) < 62 ? 3 : 1)));
    shaved(b, S, sex, { line: T, h: (a, e) => sl(a, e) * (1 + 0.2 * wave(a, e, 4)), skin: (a, e) => (Math.abs(a) < 55 ? 0.1 : mix((o.bare === undefined ? 0.5 : o.bare) * mix(0.55, 1, sm(82, 92, Math.abs(a))), o.thru === undefined ? 0.1 : o.thru, sm(2, o.fade || 16, ln(a, e)))), den: null, n: o.shells || 3 }, q, ctx);
    const up = (a, e) => sm(-tb, tb * 0.6, e - cut(a)), Vt = o.V, VV = (a, e, u) => Vt(a, e, u) * mix(o.lowV || 0.4, 1, up(a, e)); under(b, S, sex, { V: VV, k: o.k, line: T, flow: o.flow, tint: o.underT, mask: (a, e) => up(a, e) }, q, ctx);
    const ok = (a, e) => { if (ln(a, e) < 0.6) return false; const m = up(a, e); return m >= 1 || (m > (o.lowM || 0.22) && hash(a, e) < m); };
    locks(b, S, sex, Object.assign({ seg: 5, tiles: TL }, o, { V: VV, len: (a, e) => o.len(a, e) * mix(o.lowL || 0.35, 1, up(a, e)), ok: ok, add: (qq) => { const l = [], k = qq ? 10 : o.edge || 24; for (let i = 0; i < k; i++) { const a = -56 + 112 * (i + rr(0.1, 0.9)) / k; l.push([a, H.line(a, T) + rr(0.2, 2.2), 1]); } return (o.add ? o.add(qq, T) : []).concat(l); } }), q, ctx);
    /* 구레나룻: 아래로 곧게, 끝은 반듯 */
    if (!q && o.burn) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = s * rr(65, 81), e = H.line(a, T) + rr(3, 15), pts = path(S, a, e, { seg: 2, len: rr(0.008, 0.012), V: () => 2.4, f: rr(0.6, 1.1), flow: DOWN, te: 0.8 }); if (ctx.rim) for (const p of pts) H.press(p, ctx.rim, ctx.rk); H.ribbon(b, pts, { w: 0.006, uv: 'tuft', roll: rr(-0.2, 0.2), flip: i & 1, occ: 0.95, tint: rr(0.95, 1.1), root: 0.95, ro: 0.95, sp: 0.35, nk: 0.15 }); }
    /* 이마 머리선의 잔머리: 선이 가발처럼 끊기지 않게 */
    if (!q && o.baby !== 0) for (let i = 0; i < 24; i++) { const a = -54 + 108 * (i + rnd()) / 24, e = H.line(a, T) + rr(-1.6, 1.2), pts = path(S, a, e, { seg: 2, len: rr(0.012, 0.024), V: (x, y, u) => Math.min(6, o.V(x, y, u) * 0.4), f: 1, flow: o.flow, ang: rr(-22, 22), rs: 0.7, te: 0.8 }); if (ctx.rim) for (const p of pts) H.press(p, ctx.rim, ctx.rk); H.ribbon(b, pts, { w: 0.0075, uv: 'l5', roll: rr(-0.3, 0.3), flip: i & 1, occ: 1, tint: 1.05, root: 1, ro: 1, sp: 0.4, nk: 0.1 }); }
  }
  const DOWN = (u, az, el, o) => { o[0] = u[0] * 0.2; o[1] = -1; o[2] = -0.12; };
  H.barber = barber; H.shaved = shaved; H.under = under; H.menLine = tabOf;

  /* 4 짧은 머리: 위 4~5 cm, 가마에서 앞으로, 이마 위에서 옆으로 살짝 들어 올린 앞머리 */
  ST[4] = mk((b, S, sex, q, ctx, M) => barber(b, S, sex, {
    n: 330, V: env([17, 20, 7, 13, 4], 5), side: 5.5, blend: 22, lowM: 0.35, thru: 0.15, bare: 0.6, fade: 18, cut: (a) => mix(18, 10, sm(60, 130, Math.abs(a))), k: 0.36, w: 0.0155, tiles: TS, seg: 3, add: () => { const l = []; for (let i = 0; i < (q ? 8 : 26); i++) l.push([180 + rr(-46, 46), rr(40, 70), 1]); return l; },
    len: (a, e) => (0.041 + 0.014 * sm(25, 55, e)) * mix(1, 0.7, sm(60, 100, Math.abs(a)) * sm(50, 20, e)), rs: 0.5, te: tuck(0.9, 0.5), ang: 22, clump: [90, 0.6], jit: 0.2, stray: 16, roll: 0.3,
    flow: (u, az, el, o) => { const fr = sm(0.1, 0.8, u[2]) * sm(80, 45, el), bk = sm(110, 150, Math.abs(az)), k = sm(mix(48, 66, bk), mix(18, 40, bk), el) * sm(42, 66, Math.abs(az)); o[0] = -u[0] * 0.4 + 1.05 * fr; o[1] = mix(-0.2, 0.05, fr); o[2] = 1 - 0.45 * fr; o[1] = mix(o[1], -1, k); o[2] = mix(o[2], 0.12 - 0.5 * sm(90, 130, Math.abs(az)), k); o[0] *= 1 - k; }
  }, q, ctx, M));

  /* 갈라 넘긴 앞머리의 결: 가르마 x0(rad)에서 양쪽으로, 이마 앞에서는 아래·옆으로 떨어지고, 옆머리는 뒤로 */
  const curtain = (x0, o) => (u, az, el, out, t) => {
    const ax = Math.atan2(u[0], Math.max(0.15, u[1])) , s = ax > x0 * sm(-0.8, 0, u[2]) ? 1 : -1, fr = sm(0.05, 0.55, u[2]), low = sm(44, 14, el), sd = sm(48, 72, Math.abs(az));
    out[0] = s * mix(0.95, (o && o.side) || 0.62, low * fr); out[1] = mix(-0.12, -1, low); out[2] = mix(-0.35, mix(0.55, -0.1, sm(0.2, 0.9, t || 0)), fr) * (1 - sd) - 0.55 * sd;
    const bk = sm(-0.05, -0.55, u[2]) * sm(62, 34, el); if (bk > 0) { out[0] *= 1 - 0.8 * bk; out[1] = mix(out[1], -1, bk); } /* 뒤통수는 아래로 떨어진다 */
  };
  const partV = (V, x0, lo) => (a, e, u) => { u = u || unit(a, e); return V(a, e) * mix(lo || 0.55, 1, sm(0.0, 0.3, Math.abs(Math.atan2(u[0], Math.max(0.15, u[1])) - x0 * sm(-0.8, 0, u[2])))) ; };

  const partRoots = (x0, n) => (qq) => { const l = [], k = qq ? 5 : n || 14; for (let i = 0; i < k; i++) for (const s of [-1, 1]) { const e = mix(30, 112, (i + rr(0.1, 0.9)) / k) * D, zz = Math.cos(e), x = x0 * sm(-0.8, 0, zz) + s * rr(0.015, 0.07), u = [Math.sin(x) * Math.sin(e), Math.cos(x) * Math.sin(e), zz], w = azel(u); l.push([w[0], w[1], 1]); } return l; };
  /* 18 가르마: 6:4로 갈라 뿌리를 세우고 이마 양옆으로 부드럽게 휘어 내린다 */
  ST[18] = mk((b, S, sex, q, ctx, M) => barber(b, S, sex, {
    n: 235, V: partV(env([22, 23, 10, 16, 5], 6), 0.3), side: 5, thru: 0.2, bare: 0.6, fade: 20, cut: (a) => mix(16, 6, sm(60, 130, Math.abs(a))), k: 0.33, w: 0.0205, seg: 5,
    len: (a, e) => (0.062 + 0.04 * sm(20, 50, e) * sm(120, 60, Math.abs(a))) * mix(1, 0.55, sm(56, 96, Math.abs(a)) * sm(45, 20, e)), rs: 0.4, te: tuck(0.9, 0.42), ang: 9, clump: [80, 0.6], jit: 0.14, stray: 14, follow: 0.55, px: 0.3, add: partRoots(0.3), flow: curtain(0.3)
  }, q, ctx, M));

  /* 19 쓸어 넘긴 머리: 앞에서 부풀어 뒤로 눕는다. 빗은 결이 굵게 갈린다 */
  ST[19] = mk((b, S, sex, q, ctx, M) => barber(b, S, sex, {
    n: 235, V: env([17, 24, 9, 15, 5], 5), side: 5, thru: 0.2, bare: 0.6, fade: 20, cut: (a) => mix(12, 0, sm(60, 130, Math.abs(a))), k: 0.36, w: 0.0205, seg: 5,
    len: (a, e) => 0.085 * mix(1, 0.6, sm(100, 150, Math.abs(a)) * sm(40, 0, e)) * mix(1, 0.62, sm(50, 80, Math.abs(a)) * sm(30, 5, e)), rs: 0.42, r0: 0.1, te: 0.72, ang: 7, clump: [64, 0.6], jit: 0.12, stray: 12, follow: 0.6,
    flow: (u, az, el, o) => { const s = Math.abs(az), lo = sm(30, 0, el); o[0] = -u[0] * 0.12 + 0.12 * sm(0.2, 0.8, u[2]); o[1] = 0.1 - 0.75 * lo * sm(60, 130, s) - 0.35 * sm(120, 170, s); o[2] = -1; }
  }, q, ctx, M));

  /* 21 투블럭: 옆과 뒤는 짧게, 긴 윗머리는 쉼표처럼 휘어 이마로 떨어진다 */
  ST[21] = mk((b, S, sex, q, ctx, M) => barber(b, S, sex, {
    n: 240, V: partV(env([23, 24, 15, 17, 6], 5), 0.34), side: 2.4, burn: 0, thru: 0.24, bare: 0.7, fade: 28, blend: 5, cut: (a) => mix(27, 20, sm(60, 140, Math.abs(a))), k: 0.33, w: 0.0205, seg: 5,
    len: (a, e) => (0.074 + 0.03 * sm(28, 55, e)) * mix(1, 0.6, sm(70, 130, Math.abs(a))), rs: 0.36, te: tuck(0.9, 0.36), ang: 9, clump: [70, 0.68], jit: 0.12, stray: 13, follow: 0.55, px: 0.34, add: partRoots(0.34), flow: curtain(0.34, { side: 0.42 })
  }, q, ctx, M));

  /* 34 더벅머리: 도톰하고 자연스럽게 흐트러진 머리, 눈썹 위로 내린 앞머리 */
  const crown = (o) => { const w = F.whorl({ sw: o.sw || 25, fwd: o.fwd || 0.5 }); return (u, az, el, out) => { w(u, az, el, out); const fr = sm(0.1, 0.6, u[2]), lo = sm(56, 16, el); out[0] = mix(out[0], (o.x || 0.2) + u[0] * 0.25, fr * lo); out[1] = mix(out[1], -1, lo); out[2] = mix(out[2], 0.1, lo); }; };
  ST[34] = mk((b, S, sex, q, ctx, M) => barber(b, S, sex, {
    n: 255, V: env([18, 20, 13, 18, 8], 3), side: 5, thru: 0.14, bare: 0.5, fade: 14, blend: 24, cut: (a) => mix(4, -12, sm(70, 130, Math.abs(a))), k: 0.34, w: 0.0205, seg: 5,
    len: (a, e) => 0.075 * mix(1, 0.72, sm(60, 100, Math.abs(a)) * sm(30, 5, e)) + 0.012 * sm(30, 60, e), rs: 0.4, te: tuck(0.92, 0.5), ang: 24, clump: [72, 0.68], jit: 0.26, stray: 16, follow: 0.5, wob: [22, 1.1, 0], flow: crown({ x: 0.22, fwd: 0.5 })
  }, q, ctx, M));

  /* 27 픽시컷: 옆으로 쓸어 내린 앞머리, 귀 둘레와 뒷목은 결을 살려 얇게 */
  ST[27] = mk((b, S, sex, q, ctx, M) => barber(b, S, sex, {
    n: 245, V: partV(env([20, 17, 9, 17, 5], 3), 0.42), side: 4, thru: 0.14, bare: 0.45, fade: 12, cut: (a) => mix(-2, -16, sm(70, 130, Math.abs(a))), k: 0.34, w: 0.02, seg: 5,
    len: (a, e) => (0.07 + 0.026 * sm(20, 50, e)) * mix(1, 0.62, sm(60, 100, Math.abs(a)) * sm(40, 10, e)), rs: 0.36, te: tuck(0.9, 0.4), ang: 12, clump: [84, 0.62], jit: 0.16, stray: 14, follow: 0.55, px: 0.42, add: partRoots(0.42), flow: (() => { const c = curtain(0.42, { side: 0.95 }); return (u, az, el, o, t) => { c(u, az, el, o, t); const sd = sm(52, 76, Math.abs(az)); if (sd > 0) { o[1] = mix(o[1], -1, sd * 0.8); o[2] = mix(o[2], 0.12 - 0.35 * sm(95, 130, Math.abs(az)), sd * 0.8); } }; })()
  }, q, ctx, M));

  /* 33 성긴 머리 → 아주 짧고 단정한 머리: 6~12 mm, 앞에서 뒤로 갈수록 또렷한 옆선 */
  ST[33] = mk((b, S, sex, q, ctx, M) => barber(b, S, sex, {
    n: 430, nq: 0.33, V: env([8, 9, 4.5, 6, 2.5], 1.5), side: 3.4, blend: 14, lowM: 0.62, burn: 0, underT: 0.98, thru: 0.24, bare: 0.68, fade: 22, cut: (a) => mix(22, 16, sm(60, 130, Math.abs(a))), k: 0.4, w: 0.0115, tiles: TS, seg: 3,
    len: (a, e) => 0.021 + 0.004 * sm(30, 60, e), rs: 0.6, r0: 0.1, te: 0.95, ang: 12, clump: null, jit: 0.2, stray: 0, flow: (u, az, el, o) => { o[0] = 0.45 - u[0] * 0.3; o[1] = -0.05; o[2] = 0.95; }
  }, q, ctx, M));

  /* 20 반삭 */
  ST[20] = mk((b, S, sex, q, ctx, M) => { const T = { tab: tabOf(sex, M) }, ln = (a, e) => e - H.line(a, T); shaved(b, S, sex, { line: T, n: 3, nj: 44, ni: 13, niq: 7, el0: 90, h: (a, e) => mix(1.0, 4.2, sm(0, 34, ln(a, e) * (Math.abs(a) < 60 ? 2.4 : 1))), skin: (a, e) => (Math.abs(a) < 55 ? 0.22 : mix(0.68, 0.2, sm(0, 30, ln(a, e)))) }, q, ctx); });

  /* 24 촘촘히 땋은 머리: 줄을 굵고 고르게, 늘어지는 끝은 짧게 */
  ST[24] = { n: 0, line: { tab: LM }, rows: { k: 13, hang: 0.034, r: 0.0055, line: { tab: LM } } };

  /* 26 울프컷: 위는 가볍게 층지고 뒷목은 목을 따라 길게. 앞은 속이 비치는 커튼 */
  ST[26] = mk((b, S, sex, q, ctx, M) => {
    const T = { tab: tabOf(sex, M) }, V = partV(env([21, 19, 14, 19, 12], 4), 0.12, 0.8), fl0 = curtain(0.12, { side: 0.75 }), fl = (u, az, el, o, t) => { fl0(u, az, el, o, t); const s = sm(58, 84, Math.abs(az)); if (s > 0) { const lo = sm(30, -5, el); o[1] = mix(o[1], -1, s * lo); o[2] = mix(o[2], 0.18 - 0.35 * sm(100, 130, Math.abs(az)), s * lo); o[0] *= 1 - 0.8 * s * lo; } };
    shaved(b, S, sex, { line: T, n: 1, h: () => 1.6, skin: () => 0.05 }, q, ctx); under(b, S, sex, { V: V, k: 0.5, line: T, flow: fl }, q, ctx);
    locks(b, S, sex, { n: 215, seg: 6, px: 0.12, V: V, flow: fl, ok: onLine(T), w: 0.0245, len: (a, e) => { const s = Math.abs(a); return mix(0.095, 0.108, sm(50, 80, s)) * mix(1, 0.8, sm(58, 74, s) * sm(112, 100, s)) * mix(1, 0.98, sm(110, 150, s)) * mix(1, 0.72, sm(-14, -34, e)) + 0.02 * sm(30, 55, e); }, rs: 0.3, te: tuck(0.95, 0.55), ang: 11, clump: [78, 0.62], jit: 0.2, stray: 12, follow: 0.55, wob: [6, 0.8, 0], push: 0.002, sway: 0.5, add: (qq) => { const l = []; for (let i = 0, k = qq ? 10 : 22; i < k; i++) { const a = -58 + 116 * (i + rr(0.1, 0.9)) / k; l.push([a, H.line(a, T) + rr(0.2, 2.2), 0.72]); } for (let i = 0, k = qq ? 7 : 18; i < k; i++) { const s = i & 1 ? 1 : -1, a = s * rr(112, 178); l.push([a, H.line(a, T) + rr(1, 12), rr(0.85, 1.2)]); } return l.concat(partRoots(0.12)(qq)); } }, q, ctx);
  });

  /* ───── 곱슬 ───── 굽이치는 조각을 겉에 비늘처럼 겹친다. V 봉투, s 조각 크기, tile, n, out 윤곽에 서는 몫 */
  function curls(b, S, sex, o, q, ctx) {
    const n = Math.round(o.n * (q ? 0.36 : 1)), U1 = H.UV[o.tile];
    for (const [az, el] of H.roots(n, 0.21, o.ok)) {
      const u = unit(az, el), k = o.k ? rr(o.k[0], o.k[1]) : rr(0.62, 1.02), ln = o.edge ? o.edge(az, el) : 1, r = S(u[0], u[1], u[2]) + 0.001 + o.V(az, el, u) * 0.001 * k * ln, p = [C[0] + u[0] * r, CY + u[1] * r, CZ + u[2] * r]; if (o.push) H.pushOut(p, H.BODY[sex], o.push); if (ctx.rim) H.press(p, ctx.rim, ctx.rk);
      const a = rnd() * 6.283, t1 = Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [u[2], 0, -u[0]], l = Math.hypot(t1[0], t1[1], t1[2]); for (let i = 0; i < 3; i++) t1[i] /= l; const t2 = [u[1] * t1[2] - u[2] * t1[1], u[2] * t1[0] - u[0] * t1[2], u[0] * t1[1] - u[1] * t1[0]], ca = Math.cos(a), sa = Math.sin(a), ti = rr(-1, 1) * (o.out || 0.5), tj = rr(-1, 1) * (o.out || 0.5) * 0.6, s = o.s * rr(0.8, 1.2) * (q ? 1.6 : 1) * mix(0.7, 1, ln), X = [0, 1, 2].map((i) => (t1[i] * ca + t2[i] * sa) * Math.cos(tj) + u[i] * Math.sin(tj)), Y = [0, 1, 2].map((i) => (t2[i] * ca - t1[i] * sa) * Math.cos(ti) + u[i] * Math.sin(ti)), tn = (o.lit || 1.35) * rr(0.95, 1.05) * mix(0.84, 1.05, sm(0.62, 1, k)), oc = mix(0.78, 1, sm(0.6, 0.95, k)) * mix(0.8, 1, sm(-30, 20, el)), id = [];
      for (const [x, y] of [[-1, 1.42], [1, 1.42], [-1, -1.42], [1, -1.42]]) { const pp = [0, 1, 2].map((i) => p[i] + X[i] * x * s * 0.8 + Y[i] * y * s * 0.8 - u[i] * 0.12 * s); if (ctx.rim) H.press(pp, ctx.rim, ctx.rk); id.push(b.v(pp, [0, 1, 2].map((i) => u[i] + X[i] * x * 0.16 + Y[i] * y * 0.12), x < 0 ? U1[0] : U1[2], y > 0 ? U1[1] : U1[3], [u[2], 0.15, -u[0]], o.sp || 0.4, [oc, rnd(), 0, 0], [tn, 0.15, 1, 0], H.HEDW)); } b.quad(id[0], id[1], id[2], id[3]);
    }
  }
  H.curls = curls;
  /* 돌돌 감긴 타래: 봉투를 따라간 길 둘레를 띠가 용수철처럼 돈다. R 감긴 반지름, pitch 한 바퀴에 나아가는 길이, w 띠의 너비 */
  function ringlets(b, S, sex, o, q, ctx) {
    const L = H.roots(Math.round(o.n * (q ? 0.5 : 1)), 0.29, o.ok).concat(o.add ? o.add(q) : []), k1 = q ? 1.45 : 1;
    for (const [az, el] of L) { const f = rr(0.62, 1.04), ln = o.len(az, el) * rr(0.8, 1.2), nt = ln / (o.pitch * k1) * rr(0.85, 1.2), sg = Math.max(5, Math.round(nt * (q ? 3.4 : 5.6))), base = path(S, az, el, { seg: 6, len: ln, V: o.V, f: f, flow: o.flow, rs: 0.55, te: 0.8, ang: rr(-38, 38), follow: 0.6 }), R = o.R * k1 * rr(0.75, 1.25), ph = rr(0, 6.28), dir = rnd() < 0.5 ? -1 : 1, pts = [], ax = [];
      for (let i = 0; i <= sg; i++) { const t = i / sg, x = t * 6, m = Math.min(5, x | 0), w = x - m, c = [0, 1, 2].map((k) => mix(base[m][k], base[m + 1][k], w)), T = [0, 1, 2].map((k) => base[m + 1][k] - base[m][k]), tl = Math.hypot(T[0], T[1], T[2]) || 1, n = H.normalAt(c, [0, 0, 0]); let d = 0; for (let k = 0; k < 3; k++) { T[k] /= tl; d += T[k] * n[k]; } for (let k = 0; k < 3; k++) n[k] -= T[k] * d; const nl = Math.hypot(n[0], n[1], n[2]) || 1; for (let k = 0; k < 3; k++) n[k] /= nl; const e = [T[1] * n[2] - T[2] * n[1], T[2] * n[0] - T[0] * n[2], T[0] * n[1] - T[1] * n[0]], a = ph + dir * t * nt * 6.283, r = R * sm(0, 0.22, t) * mix(1, 0.6, sm(0.6, 1, t)), cs = Math.cos(a) * r, sn = Math.sin(a) * r * 0.85, p = [0, 1, 2].map((k) => c[k] + e[k] * cs + n[k] * (sn + r * 0.3)); if (ctx.rim) H.press(p, ctx.rim, ctx.rk); pts.push(p); ax.push([0, 1, 2].map((k) => c[k] - n[k] * r * 0.25)); }
      H.ribbon(b, pts, { w: o.w * k1 * rr(0.8, 1.25), uv: ['l1', 'l2', 'l3'][(rnd() * 3) | 0], axis: ax, flip: rnd() < 0.5, roll: rr(-0.3, 0.3), occ: mix(0.62, 1, sm(0.6, 1, f)), ro: 0.6, root: 0.75, tint: 1.15 * rr(0.92, 1.08), tip: 0.35, sp: 0.7, nk: 0.3, v1: 0.8, prof: (t) => mix(0.6, 1, sm(0, 0.2, t)) * mix(1, 0.55, sm(0.7, 1, t)) }); }
  }
  H.ringlets = ringlets;
  /* 22 곱슬 짧은 머리: 옆은 짧게, 위는 탱글한 곱슬이 이마로 굽이친다 */
  ST[22] = mk((b, S, sex, q, ctx, M) => {
    const T = { tab: tabOf(sex, M) }, ln = (a, e) => e - H.line(a, T), V = env([25, 23, 11, 17, 5]), cut = (a) => mix(16, 2, sm(60, 130, Math.abs(a))), up = (a, e) => sm(-9, 4, e - cut(a));
    shaved(b, S, sex, { line: T, n: 2, h: (a, e) => mix(1, 5, sm(2, 18, ln(a, e))), skin: (a, e) => (Math.abs(a) < 55 ? 0.1 : mix(0.35, 0.05, sm(0, 18, ln(a, e)))) }, q, ctx); for (const [k, m, t] of q ? [[0.55, 1, 0.75]] : [[0.45, 1, 0.6], [0.72, 0.8, 0.95]]) H.cap(b, S, sex, { uv: 'curl0', tile2: 1, hf: (a, e) => V(a, e) * k * (1 + 0.12 * wave(a * 2.7, e * 2.9, 3)), h: 1, h0: 0.0012, line: T, tint: t, occ: 0.6, sp: 0.3, mask: (a, e) => up(a, e) * m, soft: 5, nj: q ? 24 : 28, ni: q ? 5 : 7 }, q, ctx);
    const flow = (() => { const c = F.whorl({ sw: 30, fwd: 0.45 }); return (u, az, el, o) => { c(u, az, el, o); const fr = sm(0.2, 0.7, u[2]) * sm(42, 24, el); o[1] = mix(o[1], -1, fr); o[0] = mix(o[0], 0.3, fr * 0.6); }; })();
    ringlets(b, S, sex, { n: 165, V: V, flow: flow, ok: (a, e) => ln(a, e) > 0.6 && hash(a, e) < up(a, e), len: (a, e) => mix(0.02, 0.036, up(a, e)) + 0.008 * sm(60, 30, Math.abs(a)) * sm(46, 30, e), R: 0.0052, pitch: 0.0165, w: 0.0082, add: (qq) => { const l = []; for (let i = 0, k = qq ? 7 : 18; i < k; i++) { const a = -54 + 108 * (i + rr(0.1, 0.9)) / k; l.push([a, H.line(a, T) + rr(0.2, 3)]); } return l; } }, q, ctx);
  });
  /* 23 아프로: 둥글고 고른 구름. 안은 어둡게, 겉은 잔 코일 */
  ST[23] = mk((b, S, sex, q, ctx, M) => {
    const T = { tab: tabOf(sex, M) }, ln = (a, e) => e - H.line(a, T), V0 = env([36, 33, 27, 35, 17]), V = (a, e) => V0(a, e) * (1 + 0.05 * wave(a * 2.3, e * 2.1, 2)), ed = (a, e) => { const t = cl((ln(a, e) + 2) / mix(26, 62, sm(80, 140, Math.abs(a))), 0, 1); return Math.sqrt(1 - (1 - t) * (1 - t)); };
    shaved(b, S, sex, { line: T, n: q ? 1 : 2, ni: 3, niq: 3, el0: 34, h: (a, e) => mix(1, 5, sm(2, 12, ln(a, e))), skin: () => 0.08 }, q, ctx);
    const lump = (a, e, k) => 1 + 0.055 * (hash(Math.round(a * 3), Math.round(e * 3)) * 2 - 1) * k + 0.04 * wave(a * 3.1, e * 3.3, 5) * k, SH = q ? [[0.84, 0.95, 1.1, 0.8], [0.98, 0.72, 1.6, 1]] : [[0.78, 0.98, 1.0, 0.7], [0.88, 0.86, 1.25, 0.85], [0.95, 0.75, 1.5, 0.95], [1.02, 0.64, 1.75, 1]];
    SH.forEach(([k, m, t, oc], i) => H.cap(b, S, sex, { uv: 'curl1', tile2: 1, hf: (a, e) => V(a, e) * k * ed(a, e) * lump(a, e, i ? 1 : 0.5), h: 1, h0: 0.0012, line: T, tint: t, occ: oc, sp: 0.3, nj: q ? 26 : i ? 38 : 28, ni: q ? 8 : i ? 11 : 8, soft: 3, mask: () => m }, q, ctx));
    curls(b, S, sex, { n: 210, V: V, s: 0.0085, tile: 'curl1', out: 0.22, k: [0.94, 1.05], lit: 1.5, ok: (a, e) => ln(a, e) > 8 && e > 6, edge: ed, sp: 0.2 }, q, ctx);
  });
  /* ───── 얼굴에서 재는 자리 ───── 눈썹(그림에 칠해진 털의 길), 이마 머리선, 입(입 안 정점), 코밑, 턱선. 조각이 바뀌어도 그대로 따라간다 */
  const HY = 0.955 + 0.735, MC = new Map();
  H.marksOf = function (look, S) {
    const PF = G.PF, L = PF && PF.LOD && PF.LOD[0]; if (!L || !PF.WHO) return null; const w = PF.WHO[look.who || PF.FACE[Math.abs(look.face | 0) % PF.FACE.length]] || PF.WHO[Object.keys(PF.WHO)[0]]; if (!w || !w.T || !w.pos || !w.pos[0]) return null; if (MC.has(w)) return MC.get(w); const raw = !w.n; if (!H.noBake) { const K = H.BAKED && H.BAKED[w.id], D0 = G.PFD && G.PFD.who && G.PFD.who[w.id]; if (K && D0 && K.key === D0.img.length) { MC.set(w, K); return K; } }      // 미리 잰 값(pfmarks.js). 그림이 바뀌었으면 쓰지 않는다
    const P = w.pos[0], I = L.idx, uv = L.uv, T = w.T.image, C2 = w.C && w.C.image, n = T.width, M = {}, BR = [0, 1].map(() => Array.from({ length: 22 }, () => [0, 0, 0])), HL = Array.from({ length: 13 }, () => []), lipR = [];
    let mw = 0, my = 0, mn = 0; for (let i = 0; i < L.nv; i++) if (L.f[i * 4 + 2] < -20) { const x = Math.abs(P[i * 3]) / 100, y = P[i * 3 + 1] / 100; if (x > mw) mw = x; if (x < 8) { my += y; mn++; } } mw = mn ? mw / 0.97 : 25; my = mn ? my / mn : -66;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2], X = [a, b, c].map((k) => [P[k * 3] / 100, P[k * 3 + 1] / 100, P[k * 3 + 2] / 100, uv[k * 2] / 65535 * n, uv[k * 2 + 1] / 65535 * n]); if (L.f[a * 4 + 1] > 30) continue; const ys = (X[0][1] + X[1][1] + X[2][1]) / 3, xs = Math.abs(X[0][0] + X[1][0] + X[2][0]) / 3, zs = (X[0][2] + X[1][2] + X[2][2]) / 3;
      const brow = zs > 30 && ys > 0 && ys < 36 && xs < 66, hair = zs > -10 && ys > 14, lip = zs > 40 && xs < 14 && Math.abs(ys - my) < 22; if (!brow && !hair && !lip) continue;
      const e = Math.max(Math.hypot(X[0][0] - X[1][0], X[0][1] - X[1][1], X[0][2] - X[1][2]), Math.hypot(X[0][0] - X[2][0], X[0][1] - X[2][1], X[0][2] - X[2][2])), N = Math.max(1, Math.min(14, Math.ceil(e / (brow || lip ? 0.9 : 1.8)))), ar = e * e / N / N;
      for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) {
        const u = (i + 0.33) / N, v = (j + 0.33) / N, g = 1 - u - v, q = [0, 1, 2, 3, 4].map((k) => X[0][k] * g + X[1][k] * u + X[2][k] * v), o = Math.min(n - 1, q[4] | 0) * n + Math.min(n - 1, q[3] | 0), h = T.data[o * 4 + 3] / 255, x = Math.abs(q[0]), y = q[1];
        if (brow && h > 0.15 && y > 5 && y < (x > 44 ? 25 : 31) && x > 7 && x < 62) { const s = BR[q[0] > 0 ? 1 : 0][((x - 7) / 2.5) | 0], k = h * ar; s[0] += k; s[1] += k * y; s[2] += k * y * y; }
        if (hair && h > 0.3 && y > (x < 44 ? 40 : 20)) { const dy = y + (HY - CY) * 1000, dz = q[2] - CZ * 1000, az = Math.atan2(x, dz) / D; if (az < 62) HL[Math.round(az / 5)].push(Math.atan2(dy, Math.hypot(x, dz)) / D); }
        if (lip && x < 9 && C2) { const rd = C2.data[o * 2 + 1] / 255 * 1.25 - 0.25; if (rd > 0.24) lipR.push(y - my); }
      }
    }
    M.line = HL.map((l) => (l.length < 12 ? undefined : l.sort((p, q) => p - q)[(l.length * 0.06) | 0]));
    M.brows = BR.map((B0) => { const mx = Math.max(...B0.map((s) => s[0])); if (mx < 2) return null; const l = []; B0.forEach((s, i) => { if (s[0] > mx * 0.14) { const y = s[1] / s[0]; l.push([(7 + i * 2.5 + 1.25) / 1000, HY + y / 1000, Math.sqrt(Math.max(0.6, s[2] / s[0] - y * y)) * 1.75 / 1000]); } }); if (l.length < 5) return null; for (let r = 0; r < 3; r++) for (let k = 1; k < 3; k++) { const o = l.map((v) => v[k]); for (let i = 1; i < l.length - 1; i++) l[i][k] = (o[i - 1] + o[i] * 2 + o[i + 1]) / 4; } return l; });
    lipR.sort((p, q) => p - q); const lu = lipR.length > 20 ? cl(lipR[(lipR.length * 0.97) | 0], 4, 10) : 7, ll = lipR.length > 20 ? cl(-lipR[(lipR.length * 0.03) | 0], 6, 13) : 9.5; M.mouth = [mw / 1000, HY + my / 1000, (lu + ll) / 2000]; M.lu = lu / 1000; M.ll = ll / 1000;
    /* 코밑: 윗입술과 코끝을 이은 줄에서 가장 깊은 곳. 턱선: 아래로 내려가며 살이 안으로 꺾이는 높이 */
    if (S) { const y0 = HY + (my + lu) / 1000, z0 = H.zAt(S, 0, y0); let zt = 0, yt = y0; for (let y = y0; y < y0 + 0.034; y += 0.001) { const z = H.zAt(S, 0, y); if (z > zt) { zt = z; yt = y; } } let bd = -1; M.nose = y0 + 0.012; for (let y = y0 + 0.004; y < yt - 0.002; y += 0.001) { const d = mix(z0, zt, (y - y0) / (yt - y0)) - H.zAt(S, 0, y); if (d > bd) { bd = d; M.nose = y; } }
      M.jaw = []; for (let a = 0; a <= 90; a += 6) { let py = 0, pr = 0, jy = HY - 0.112 + 0.05 * sm(20, 85, a); for (let e = -26; e > -74; e -= 1.5) { const u = unit(a, e), r = S(u[0], u[1], u[2]), y = r * u[1], h = r * Math.cos(e * D); if (pr && CY + y < (a < 45 ? HY + my / 1000 - 0.03 : HY - 0.06) && (pr - h) / Math.max(1e-5, py - y) > 1.05) { jy = CY + y; break; } py = y; pr = h; } M.jaw.push(jy); } for (let i = 1; i < M.jaw.length - 1; i++) M.jaw[i] = (M.jaw[i - 1] + M.jaw[i] * 2 + M.jaw[i + 1]) / 4; }
    if (!raw) MC.set(w, M); return M;      // 그림이 아직 안 풀렸으면 이번만 쓴다
  };

  /* ───── 눈썹 ───── 잰 길을 따라 털 그림의 띠를 붙인다: 칠해진 눈썹 위에 올이 살아난다 */
  /* 가까이(q 0)에서는 칠한 눈썹이 충분히 곱다: 카드를 얹으면 스티커처럼 굳어 보여 끈다(G.PFH.cardBrow = true로 되살린다) */
  const browOld = null; H.brows = function (b, S, sex, M, kind, tint, q) {
    if (!H.cardBrow && M.brows) return;
    const U = H.UV['brow' + kind], N = q ? 6 : 12; void browOld;
    for (const s of [-1, 1]) {
      let l = M.brows && M.brows[s > 0 ? 1 : 0]; if (!l) { l = []; for (let i = 0; i <= 12; i++) { const t = i / 12; l.push([0.0125 + 0.039 * t, HY + (sex ? 0.0152 : 0.0178) + (sex ? 0.0012 : 0.0022) * Math.sin(Math.PI * Math.min(1, t * 0.8)) - 0.0028 * sm(0.55, 1, t), (sex ? 0.0044 : 0.0031) * mix(1, 0.45, sm(0.5, 1, t))]); } }
      const at = (t) => { const f = t * (l.length - 1), i = Math.min(l.length - 2, f | 0), k = f - i; return [0, 1, 2].map((c) => mix(l[i][c], l[i + 1][c], k)); }, hm = Math.max(...l.map((v) => v[2]));
      for (let L = 0; L < (q ? 1 : 2); L++) { let prev = -1; for (let i = 0; i <= N; i++) { const t = i / N, c = at(t), c2 = at(Math.min(1, t + 0.05)), c1 = at(Math.max(0, t - 0.05)), dx = c2[0] - c1[0], dy = c2[1] - c1[1], dl = Math.hypot(dx, dy) || 1, hw = mix(hm, c[2], 0.55) * (sex ? 1.6 : 1.55), id = b.k;
        for (let j = 0; j < 3; j++) { const v = 1 - j, X = s * (c[0] - dy / dl * v * hw), Y = c[1] + dx / dl * v * hw, z = H.zAt(S, X, Y), nn = [X * 0.8, (Y - CY) * 0.6, z - CZ], nl = Math.hypot(nn[0], nn[1], nn[2]), off = (0.0004 + L * 0.0009 * (1 - Math.abs(v) * 0.6)) / nl; b.v([X + nn[0] * off, Y + nn[1] * off, z + nn[2] * off], nn, mix(U[0], U[2], mix(0.02, 0.98, t)), mix(U[1], U[3], j / 2), [s * 0.95, 0.25, -0.2], 0.1, [1, 0.5, 0, 0], [tint * (L ? 1.12 : 0.95), 0, L ? 0.96 : 1, 1], H.HEDW); }
        if (prev >= 0) for (let j = 0; j < 2; j++) b.quad(prev + j, prev + j + 1, id + j, id + j + 1); prev = id; } }
    }
  };

  /* ───── 수염 ───── 볼의 윗선은 구레나룻에서 입꼬리로 가는 매끈한 곡선, 아랫선은 턱선에서 12 mm 밑: 이발사가 다듬은 가장자리 */
  function beardMask(x, y, az, kind, M, el) {
    const a = Math.abs(az), ax = Math.abs(x), mw = M.mouth[0], my = M.mouth[1], lu = M.lu || M.mouth[2], ll = M.ll || M.mouth[2], dy = y - my, J = M.jaw || [HY - 0.112], ji = Math.min(J.length - 1.001, a / 6), jw = mix(J[ji | 0], J[Math.min(J.length - 1, (ji | 0) + 1)], ji - (ji | 0));
    const lip = sm(0.98, 1.12, Math.hypot(ax / (mw * 1.03), dy / (dy > 0 ? lu + 0.0008 : ll + 0.0008))), neck = sm(jw - 0.0145, jw - 0.0105, y), k = cl((a - 24) / 54, 0, 1), top = mix(my + 0.001, HY - 0.004, Math.pow(k, 1.85)), full = sm(top + 0.0022, top - 0.0042, y) * sm(86, 80, a), und = el === undefined ? 1 : sm(-67, -62, el);
    const nt = Math.min(M.nose - 0.0012, my + lu + 0.0105) - 0.0055 * Math.pow(cl(ax / mw, 0, 1.2), 2.2), mous = sm(nt + 0.0008, nt - 0.0016, y) * sm(mw + 0.0035, mw + 0.0005, ax) * sm(my - 0.004, my - 0.001, y) * mix(1, 0.86, sm(0.0025, 0.0008, ax)), low = sm(my + 0.001, my - 0.003, y), chin = low * sm(0.0215, 0.0185, ax + 0.18 * Math.max(0, y - my + 0.02)) * sm(my - ll - 0.0005, my - ll - 0.003, y + 0.6 * Math.max(0, ax - 0.006)), soul = 1 - 0.85 * sm(0.0055, 0.008, ax) * sm(mw * 0.86, mw * 0.72, ax) * sm(my - ll - 0.0075, my - ll - 0.004, y) * low;
    const cheek = ax > mw + 0.0005 || y < my ? full : 0; return (kind === 2 ? mous : kind === 3 ? Math.max(chin, 0) : Math.max(cheek * soul, mous)) * lip * neck * und;
  }
  H.beardAt = function (x, y, az, kind, M) { return beardMask(x, y, az, kind, M); };
  H.beard = function (b, S, sex, M, kind, q) { if (kind === 1) { beardPart(b, S, sex, M, 1, q); beardPart(b, S, sex, M, 2, q); } else beardPart(b, S, sex, M, kind, q); };
  function beardPart(b, S, sex, M, kind, q) {
    const fine = kind > 1, da = q ? (fine ? 4.2 : 4.6) : fine ? 2.4 : 4.8, de = q ? (fine ? 3 : 4) : fine ? 1.9 : 3.8, U = H.UV.stip, a1 = kind === 2 ? 34 : kind === 3 ? 30 : 88, e0 = kind === 2 ? -28 : kind === 3 ? -38 : 2, e1 = kind === 2 ? -52 : -74, SH = kind === 0 ? (q ? [[0.0026, 0.72]] : [[0.0006, 0.7], [0.0011, 0.6]]) : q ? [[0.0036, 0.86]] : kind === 2 ? [[0.001, 0.8], [0.0019, 0.64]] : [[0.0012, 0.78], [0.0024, 0.6]];
    for (const [h, k] of SH) { const na = Math.round(a1 * 2 / da), ne = Math.round((e0 - e1) / de), P = []; for (let i = 0; i <= ne; i++) for (let j = 0; j <= na; j++) { const az = -a1 + 2 * a1 * j / na, el = e0 + (e1 - e0) * i / ne, u = unit(az, el), r1 = S(u[0], u[1], u[2]), dd = q ? 2.6 : 1.7, ua = unit(az, el + dd), ub = unit(az, el - dd), r0 = !kind || (!q && Math.abs(az) > 50) ? r1 : Math.max(r1, S(ua[0], ua[1], ua[2]) - 0.0004, S(ub[0], ub[1], ub[2]) - 0.0004), m = beardMask(u[0] * r1, CY + u[1] * r1, az, kind, M, el) * (q && !kind ? sm(78, 48, Math.abs(az)) : 1), r = r0 + h * mix(0.35, 1, m) + 0.0012 * sm(26, 12, Math.abs(az)) * sm(M.mouth[1] - 0.011, M.mouth[1] - 0.018, CY + u[1] * r0); P.push([[C[0] + u[0] * r, CY + u[1] * r, CZ + u[2] * r], u, mix(0.3, 1, m) * mix(1, k, m) - (1 - k) * (1 - m) * 0.2, m]); }
      const tw = (!kind ? 0.44 : fine ? 0.16 : q ? 0.4 : 0.26), tri = (x) => 0.04 + 0.92 * (1 - Math.abs((x % 2) - 1)), ID = new Int32Array(P.length).fill(-1), vid = (k2) => { if (ID[k2] >= 0) return ID[k2]; const r = P[k2], i = (k2 / (na + 1)) | 0, j = k2 % (na + 1); return (ID[k2] = b.v(r[0], [r[1][0], r[1][1] * 0.5, r[1][2]], mix(U[0], U[2], tri(j * tw + h * 311)), mix(U[1], U[3], tri(i * tw * 1.1 + h * 173)), [0, -1, 0.2], 0.12, [0.95, 0.5, 0, 0], [(kind ? 1.75 : 1) * mix(0.8, 1.25, h * 260), 0, r[2], 4], H.HEDW)); };
      for (let i = 0; i < ne; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, c = a + na + 1; if (Math.max(P[a][3], P[a + 1][3], P[c][3], P[c + 1][3]) > 0.1) b.quad(vid(a), vid(a + 1), vid(c), vid(c + 1)); } }
    if (!kind || q) return; const want = kind === 1 ? 210 : kind === 3 ? 120 : 120, fl = (u, az, el, o) => { const p = CY + u[1] * 0.1, s = Math.sign(u[0]) || 1, up = p > M.mouth[1] - 0.001; o[0] = up ? s * 1.25 : u[0] * 0.25; o[1] = -1; o[2] = 0; };
    for (let i = 0, k = 0; i < 6000 && k < want; i++) { const az = rr(-a1, a1), el = rr(e1 + 4, e0), u = unit(az, el), r = S(u[0], u[1], u[2]), x = u[0] * r, y = CY + u[1] * r; if (beardMask(x, y, az, kind, M, el) < 0.8) continue; const up = y > M.mouth[1], ln = (up ? 0.0072 : 0.0085) * rr(0.8, 1.15), pts = path(S, az, el, { seg: 2, len: ln, V: () => (up ? 2.2 : 3.2), f: rr(0.55, 1.1), flow: fl, rs: 0.8, te: 1, ang: rr(-14, 14) }), e = pts[2]; const a2 = Math.atan2(e[0], e[2] - CZ) / D; if (beardMask(e[0], e[1], a2, kind, M) < 0.35 || (!up && Math.abs(az) < 60 && e[1] < (M.jaw ? M.jaw[Math.min(14, Math.round(Math.abs(az) / 6))] : HY - 0.112) - 0.004)) continue; k++; H.ribbon(b, pts, { w: 0.0036, uv: 'tuft', v0: 0.04, flip: rnd() < 0.5, roll: rr(-0.3, 0.3), occ: rr(0.85, 1), tint: rr(1.0, 1.7), sp: 0.5, sk: H.HEDW, pal: 4, ro: 0.95, root: 0.95, nk: 0.15, prof: (t) => mix(0.55, 1, sm(0, 0.4, t)) }); }
  }
})();
