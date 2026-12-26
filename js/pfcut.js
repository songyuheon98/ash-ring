/* 잿빛 고리 · pfcut — 남자 열셋의 제 머리. 같은 머리 번호를 고른 두 사람이 똑같아 보이지 않게, 대표 머리(js/pfcast.js의 hat)를 쓴 남자는 저마다의 손질을 입는다.
   pfhmen.js(H.barber)와 pfcast.js, pfhwomen.js 뒤에 싣는다. 머리 번호(look.hat)의 뜻은 그대로다: 사용자가 다른 머리를 고르면 공용 머리가 나온다.
   카드는 폭 11~14 mm(그림 속 가닥은 그 반), 마디 다섯, 겹은 겉이 가장 촘촘하다. 가르마에는 뿌리를 덮는 잔 카드를 더 심는다 */
(function () {
  'use strict';
  const G = window.G, H = G && G.PFH; if (!H || !H.barber || !G.PF || !G.PF.CAST) return;
  const D = Math.PI / 180, ST = H.STYLES, { sm, mix, cl, rr, rnd, unit } = H, abs = Math.abs;
  /* pfhmen.js와 같은 도우미 */
  const mk = (fn, o) => Object.assign({ make: (b, S, sex, q, ctx, M) => H.barber(b, S, sex, fn(q), q, ctx.rim ? Object.assign({}, ctx, { rk: q ? 0.97 : 1.02 }) : ctx, M), n: 0, edge: 0, stray: 0 }, o);
  const env = (v, co) => (a, e) => H.zv(v, H.zones(a, e)) + (co || 0) * Math.exp(-(((e - 36) / 17) ** 2)) * sm(38, 66, abs(a)) * sm(150, 112, abs(a));
  const tuck = (top, low) => (a, e) => mix(low, top, sm(34, 56, e) * sm(30, 60, abs(a) + Math.max(0, e - 50) * 2)), azel = (u) => [Math.atan2(u[0], u[2]) / D, Math.asin(cl(u[1], -1, 1)) / D];
  /* 옆 가르마: x0(rad, +는 그 사람의 왼쪽)에서 큰 쪽은 이마를 비스듬히 건너가고 작은 쪽은 옆으로 눕는다. up은 이마에서 들어 올리는 몫(0 이마를 덮음 … 1 넘김), li 뿌리를 세우는 몫, nr 가르마 틈을 덮는 몫 */
  const sweep = (x0, o) => (u, az, el, out, t) => {
    o = o || {}; t = t || 0; const xp = x0 * sm(-0.8, 0, u[2]), ax = Math.atan2(u[0], Math.max(0.15, u[1])), s = ax > xp ? 1 : -1, big = s * x0 < 0, fr = sm(0.05, 0.6, u[2]), low = sm(50, 20, el), sd = sm(46, 70, abs(az)), up = big ? (o.up || 0) : 0.6;
    out[0] = s * mix(1, big ? 0.9 : 0.5, low * fr); out[1] = mix(-0.1, mix(-1, -0.1, up), low * mix(0.55, 1, sm(0.2, 0.9, t))); out[2] = mix(-0.4, mix(0.5, -0.45, up), fr) * (1 - sd) - 0.6 * sd;
    /* 뿌리는 먼저 위로 일어섰다가 옆으로 눕는다: 머리선을 따라 가로로 기지 않게 */
    const li = (big && o.li !== undefined ? o.li : 0.35 + 0.55 * up) * fr * (1 - sd) * sm(0.55, 0, t); out[1] += li; out[2] -= li * 0.7;
    if (sd > 0) out[1] = mix(out[1], -0.85, sd * low); const bk = sm(-0.05, -0.55, u[2]) * sm(62, 34, el); if (bk > 0) { out[0] *= 1 - 0.8 * bk; out[1] = mix(out[1], -1, bk); }
    /* 가르마의 앞 끝: 몇 가닥은 갈라지지 않고 뒤로 넘어가 틈을 덮는다 */
    const nr = 0.85 * Math.exp(-(((ax - xp) / 0.075) ** 2)) * fr * sm(60, 36, el) * (o.nr === undefined ? 1 : o.nr); if (nr > 0.02) { out[0] = mix(out[0], -s * 0.1, nr); out[1] = mix(out[1], 0.6, nr); out[2] = mix(out[2], -0.8, nr); }
  };
  const partV = (V, x0, lo) => (a, e, u) => { u = u || unit(a, e); return V(a, e) * mix(lo || 0.55, 1, sm(0.0, 0.3, abs(Math.atan2(u[0], Math.max(0.15, u[1])) - x0 * sm(-0.8, 0, u[2])))); };
  const partRoots = (x0, n) => (q) => { const l = [], k = q ? 6 : n || 11; for (let i = 0; i < k; i++) for (const s of [-1, 1]) { const e = mix(27, 112, (i + rr(0.1, 0.9)) / k) * D, zz = Math.cos(e), x = x0 * sm(-0.8, 0, zz) + s * rr(0.0, 0.06), u = [Math.sin(x) * Math.sin(e), Math.cos(x) * Math.sin(e), zz], w = azel(u); l.push([w[0], w[1], 1]); } return l; };
  /* 가르마 앞 끝의 뿌리를 더 촘촘히 */
  const frontRoots = (x0) => { const p = partRoots(x0); return (q) => { const l = p(q); for (let i = 0; i < (q ? 3 : 10); i++) { const x = x0 + rr(-0.13, 0.13), e = rr(27, 40) * D, w = azel([Math.sin(x) * Math.sin(e), Math.cos(x) * Math.sin(e), Math.cos(e)]); l.push([w[0], w[1], rr(0.55, 0.8)]); } return l; }; };
  /* 뒤로 넘긴 결: x는 한쪽으로 기우는 몫 */
  const back = (x) => (u, az, el, o) => { const s = abs(az), lo = sm(30, 0, el); o[0] = -u[0] * 0.12 + x * sm(0.1, 0.8, u[2]); o[1] = 0.1 - 0.75 * lo * sm(60, 130, s) - 0.35 * sm(120, 170, s); o[2] = -1; };
  const crown = (o) => { const w = H.FLOW.whorl({ sw: o.sw || 25, fwd: o.fwd || 0.5 }); return (u, az, el, out) => { w(u, az, el, out); const fr = sm(0.1, 0.6, u[2]), lo = sm(56, 16, el); out[0] = mix(out[0], (o.x || 0.2) + u[0] * 0.25, fr * lo); out[1] = mix(out[1], -1, lo); out[2] = mix(out[2], 0.1, lo); }; };
  /* 머리선: 가운데를 mid°, 이마 모서리(33°쯤)를 cor°, 관자놀이(48°)를 tem° 옮기고 두 물결로 흐트러뜨린다(자로 그은 선이 되지 않게) */
  const HL = (mid, cor, tem, ph) => (a) => mix(mid, cor, sm(8, 32, a)) * sm(46, 36, a) + (tem || 0) * Math.exp(-(((a - 47) / 9) ** 2)) + (a < 50 ? 0.7 * Math.sin(a * 0.42 + (ph || 0)) : 0);
  const S = { layers: [[0.52, 0.24], [0.8, 0.36], [1, 0.4]], shells: 2, nq: 0.36, edge: 30, seg: 5, w: 0.0136, jit: 0.13, stray: 16, follow: 0.5, side: 5, bare: 0.6, fade: 20, thru: 0.18, k: 0.4 };
  /* 옆 가르마 한 벌 */
  const side = (p) => { const x0 = p.x0; return mk(() => Object.assign({}, S, { n: 285, k: 0.58, underT: 0.98, hl: HL(...(p.h || [-1, -0.5, 1, x0 * 7])), V: partV(env(p.v, 6), x0, p.lo || 0.72), cut: (a) => mix(p.c0 === undefined ? 16 : p.c0, p.c1 === undefined ? 6 : p.c1, sm(60, 130, abs(a))), len: (a, e) => (p.l + 0.03 * sm(20, 50, e) * sm(120, 60, abs(a))) * mix(1, 0.55, sm(56, 96, abs(a)) * sm(45, 20, e)), rs: 0.42, te: tuck(0.9, 0.5), ang: 8, clump: [96, 0.55], px: x0, add: frontRoots(x0), flow: sweep(x0, p) }, p.o)); };

  /* 1 정통 미남: 왼쪽 옆 가르마, 이마를 반쯤 드러낸 단정한 머리 */
  ST.m1 = side({ x0: 0.5, v: [19, 21, 9, 15, 5], l: 0.066, up: 0.55 });
  /* 3 다정한 사람: 조금 긴 옆머리와 이마를 비스듬히 스치는 부드러운 물결 */
  ST.m3 = side({ x0: 0.42, v: [21, 21, 12, 18, 8], l: 0.072, up: 0.12, li: 0.12, nr: 0.6, c0: 4, c1: -10, o: { side: 6, bare: 0.4, thru: 0.1, wob: [16, 0.9, 0], ang: 13 } });
  /* 5 지중해: 뒤로 쓸어 넘긴 굵은 물결 */
  ST.m5 = mk(() => Object.assign({}, S, { n: 285, hl: HL(-3, -1, 2, 0), V: env([20, 25, 11, 17, 6], 5), cut: (a) => mix(10, -2, sm(60, 130, abs(a))), len: (a, e) => 0.088 * mix(1, 0.6, sm(100, 150, abs(a)) * sm(40, 0, e)) * mix(1, 0.62, sm(50, 80, abs(a)) * sm(30, 5, e)), rs: 0.42, r0: 0.12, te: 0.78, ang: 13, wob: [26, 1.25, 0], clump: [70, 0.72], flow: back(-0.35) }));
  /* 9 북유럽: 옆은 짧고 위는 옆으로 눕힌 결 고운 머리 */
  ST.m9 = side({ x0: -0.5, h: [-2, -1, 1, 3], v: [17, 20, 8, 13, 4], l: 0.06, up: 0.8, c0: 22, c1: 14, o: { side: 3.4, fade: 26, bare: 0.5 } });
  /* 11 굳센 턱: 옆은 바짝 깎고 위는 3 cm, 앞을 살짝 세운 결 있는 짧은 머리 */
  ST.m11 = mk(() => Object.assign({}, S, { n: 350, hl: HL(-1.6, -0.8, 1, 2), V: env([11, 15, 5, 9, 3], 4), side: 2.6, fade: 30, bare: 0.7, thru: 0.3, seg: 4, w: 0.0112, cut: (a) => mix(26, 20, sm(60, 130, abs(a))), len: (a, e) => (0.03 + 0.01 * sm(25, 55, e)) * mix(1, 0.5, sm(38, 60, abs(a)) * sm(62, 36, e)), rs: 0.5, r0: 0.2, te: tuck(0.95, 0.8), ang: 20, clump: [110, 0.45], roll: 0.3,
    flow: (u, az, el, o) => { const fr = sm(0.1, 0.8, u[2]) * sm(80, 45, el), k = sm(66, 40, el) * sm(36, 58, abs(az)), tp = sm(110, 70, abs(az)); o[0] = -u[0] * 0.4 + 0.7 * fr; o[1] = mix(-0.2, 0.35, fr); o[2] = mix(1, 0.1, fr); o[1] = mix(o[1], mix(-1, -0.25, tp), k); o[2] = mix(o[2], mix(0.12 - 0.5 * sm(90, 130, abs(az)), -0.9, tp), k); o[0] *= 1 - k; } }));
  /* 12 보조개: 앞으로 흘러 이마 위에서 갈라지는 가벼운 앞머리, 귀 둘레는 짧게 */
  ST.m12 = mk(() => Object.assign({}, S, { n: 285, edge: 40, k: 0.55, hl: HL(-2.4, -1.6, 0, 3), V: env([18, 19, 9, 15, 5], 4), cut: (a) => mix(14, 4, sm(60, 130, abs(a))), len: (a, e) => 0.062 * mix(1, 0.7, sm(60, 100, abs(a)) * sm(30, 5, e)) + 0.012 * sm(30, 60, e), rs: 0.42, te: tuck(0.92, 0.6), ang: 15, clump: [84, 0.62], wob: [12, 0.8, 0], flow: crown({ x: -0.75, fwd: 0.6, sw: 30 }) }));
  /* 13 거친 매력: 손으로 쓸어 올린 듯 흐트러진 짧은 머리 */
  ST.m13 = mk(() => Object.assign({}, S, { n: 290, hl: HL(-2.4, -0.4, 2, 1), V: env([18, 22, 8, 14, 5], 5), side: 5.4, seg: 5, w: 0.0128, cut: (a) => mix(16, 6, sm(60, 130, abs(a))), len: (a, e) => (0.05 + 0.014 * sm(25, 55, e)) * mix(1, 0.7, sm(60, 100, abs(a)) * sm(50, 20, e)), rs: 0.46, r0: 0.12, te: tuck(0.95, 0.72), ang: 22, wob: [14, 0.8, 0], clump: [86, 0.66], flow: (u, az, el, o) => { back(0.55)(u, az, el, o); const s = abs(az), k = sm(50, 26, el) * sm(44, 70, s); o[1] = mix(o[1], -0.9, k); o[2] = mix(o[2], -0.35, k); } }));
  /* 14 은발: 뒤로 단정히 빗은 결, 관자놀이가 조금 물러난 부드러운 머리선 */
  ST.m14 = mk(() => Object.assign({}, S, { n: 285, hl: HL(-2.2, 0.4, 3, 2), V: env([17, 22, 8, 14, 5], 5), cut: (a) => mix(12, 0, sm(60, 130, abs(a))), len: (a, e) => 0.084 * mix(1, 0.6, sm(100, 150, abs(a)) * sm(40, 0, e)) * mix(1, 0.62, sm(50, 80, abs(a)) * sm(30, 5, e)), rs: 0.44, r0: 0.1, te: 0.74, ang: 6, clump: [84, 0.5], flow: back(0.3) }));
  /* 20 느긋한 사람: 눈썹 가까이 내린 층진 앞머리, 가르마 없이 한쪽으로 */
  ST.m20 = mk(() => Object.assign({}, S, { n: 280, edge: 44, k: 0.55, hl: HL(-3.2, -2.4, 0, 1), V: env([20, 20, 11, 17, 7], 4), cut: (a) => mix(8, -6, sm(60, 130, abs(a))), len: (a, e) => 0.078 * mix(1, 0.72, sm(60, 100, abs(a)) * sm(30, 5, e)) + 0.012 * sm(30, 60, e), rs: 0.4, te: tuck(0.92, 0.5), ang: 9, clump: [90, 0.5], wob: [8, 0.9, 0], flow: crown({ x: 0.55, fwd: 0.6, sw: 24 }) }));
  /* 23 건강한 사람: 짧게 다듬어 앞을 살짝 세운 머리 */
  ST.m23 = mk(() => Object.assign({}, S, { n: 330, hl: HL(-1.6, -0.4, 1.5, 4), V: env([16, 21, 7, 12, 4], 5), side: 4.6, seg: 4, w: 0.0122, cut: (a) => mix(18, 10, sm(60, 130, abs(a))), len: (a, e) => (0.044 + 0.014 * sm(25, 55, e)) * mix(1, 0.7, sm(60, 100, abs(a)) * sm(50, 20, e)), rs: 0.5, r0: 0.15, te: tuck(0.95, 0.7), ang: 16, clump: [100, 0.55],
    flow: (u, az, el, o) => { const fr = sm(0.1, 0.8, u[2]) * sm(80, 45, el), bk = sm(110, 150, abs(az)), k = sm(mix(48, 66, bk), mix(18, 40, bk), el) * sm(42, 66, abs(az)); o[0] = -u[0] * 0.4 - 1.0 * fr; o[1] = mix(-0.2, 0.25, fr); o[2] = mix(1, -0.15, fr); o[1] = mix(o[1], -1, k); o[2] = mix(o[2], 0.12 - 0.5 * sm(90, 130, abs(az)), k); o[0] *= 1 - k; } }));
  /* 25 깊은 눈: 옆으로 기울여 넘긴 윤기 있는 머리(f14보다 짧고 옆이 단정하다) */
  ST.m25 = side({ x0: -0.56, h: [-2.6, -0.6, 2, 1], v: [15, 19, 7, 12, 4], l: 0.074, up: 1.2, c0: 18, c1: 8, o: { side: 4, fade: 24, ang: 6 } });
  /* 27 한국계 러시아: 귀 뒤로 넘어가는 중간 길이, 이마에 흘러내린 몇 가닥 */
  ST.m27 = side({ x0: -0.34, lo: 0.85, h: [-3.4, -2.4, 0.5, 2], v: [21, 23, 14, 19, 10], l: 0.09, up: 0.35, li: 0.35, nr: 0.7, c0: 0, c1: -20, o: { side: 6, bare: 0.35, thru: 0.1, wob: [10, 0.8, 0], ang: 9, te: tuck(0.92, 0.62) } });

  /* 대표 머리를 쓴 남자에게만 */
  const base = H.styleOf; H.styleOf = (look) => { const f = look.face | 0, c = G.PF.CAST[f]; return c && G.sexOf(look) && (look.hat | 0) === c.hat && ST['m' + f] ? 'm' + f : base(look); };
})();
