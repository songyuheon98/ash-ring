/* 잿빛 고리 · vault — 금고 여섯 채: 갱도 진지·레이더 기지·저유소·옛 활주로·지열 발전소·새바람 항 곁에 선 두꺼운 콘크리트 방. 저마다 띠의 색과 점의 수(하나~여섯)가 다르다.
   열쇠는 섬 어딘가에 하나씩 놓여 있고, 가진 사람에게만 금고가 지도와 나침반에 보인다. 문 앞에 서면 저절로 열기 시작한다: 여섯 초 동안 경보가 울리고 지붕의 등이 돌아 둘레의 봇과 사람을 부른다.
   자리는 장소들이 다 선 뒤에 빈 땅에서 고른다(제 난수만 쓴다. G.mapRand의 차례는 그대로다) (모든 장소 파일과 cans.js·flare.js 다음, main.js 앞에 읽는다) */
(function () {
  'use strict';
  const G = window.G, P = G.player, N = G.net, W = 4.8, D = 4.4, H = 2.7, T = 0.42, OPEN = 6, NO = -999;
  const CON = 0x8d8c86, DARK = 0x5f605d, STEEL = 0x6f777b, K = 0x1b1d1f, AMB = 0xe8b030, SHELF = 0x4e565b;
  /* [장소, 열쇠에 적힌 이름, 띠의 색] */
  const LIST = [['bunker', '갱도 진지', 0x5a6844], ['radar', '레이더 기지', 0x3f7fa8], ['tanks', '저유소', 0xb86a32], ['air', '옛 활주로', 0xd8c03a], ['geo', '지열 발전소', 0x8a4638], ['port', '새바람 항', 0x2c5f86]];
  const V = (G.vaults = []);
  /* 금고마다 맛이 다르다: gun 먼저 고르는 총들 [첫째, 둘째], more 선반에 더 놓는 것, hint 열쇠를 집었을 때와 배낭에서 알려 주는 말 */
  const TASTE = [
    { hint: '기관총과 방탄', gun: [['lmg'], ['rifle', 'burst']], more: [['patch'], ['patch'], ['nade', { n: 3 }], ['med'], ['bandage', { n: 4 }]] },
    { hint: '저격총과 배율경', gun: [['sniper'], ['dmr']], more: [['x4'], ['x2'], ['drink'], ['med'], ['smoke', { n: 2 }]] },
    { hint: '연사 산탄총과 연료, 불', gun: [['autoshot'], ['burst', 'rifle']], more: [['can'], ['can'], ['fire', { n: 2 }], ['fire', { n: 2 }], ['med']] },
    { hint: '지정 사수 소총과 신호총', gun: [['dmr'], ['rifle', 'burst']], more: [['flare'], ['drink'], ['drink'], ['med'], ['nade', { n: 2 }]] },
    { hint: '넉넉한 치료 물자', gun: [['lmg', 'dmr'], ['autoshot', 'rifle']], more: [['med'], ['med'], ['med'], ['drink'], ['drink'], ['drink'], ['bandage', { n: 5 }], ['patch']] },
    { hint: '소음기를 단 총과 미끼', gun: [['burst'], ['pdw', 'smg']], sup: true, more: [['decoy'], ['decoy'], ['smoke', { n: 3 }], ['flash', { n: 2 }], ['med'], ['drink']] }];

  /* ── 열쇠 ── 굵은 쇠 열쇠에 매단 꼬리표: 띠의 색과 점의 수가 금고의 것과 같다 */
  LIST.forEach((q, i) => {
    const pip = [];
    for (let k = 0; k <= i; k++) pip.push(['cyl', K, -0.105 + ((k % 3) - 1) * 0.022, 0.016 - Math.floor(k / 3) * 0.03, 0.0075, 0.008, 0.004, 0.008, 1.5708]);
    G.addLoot('key' + (i + 1), { name: q[1] + ' 금고 열쇠', color: 0xffd65c, cvd: 0xfff4c2, per: 1, keep: true, v: 1.4, table: 0.85, k: 1.9, lie: 'back', big: true, where: (s) => { const v = V.find((o) => o.i === i), d = v ? Math.hypot(s.x - v.x, s.z - v.z) : 0; return !v || (d > 70 && d < 340); }, tip: q[1] + ' 금고로 간다 · 지도의 열쇠 표시. 안에는 ' + TASTE[i].hint, beam: [2.8, 1.1, 260, 1], stock: ['key' + (i + 1), 1], cap: 1, side: 'med', parts: [
      ['bone', 0xc9a24a, -0.02, 0, 0, 0.12, 0, 0, 0.008], ['box', 0xc9a24a, 0.1, -0.02, 0, 0.012, 0.03, 0.01], ['box', 0xc9a24a, 0.078, -0.016, 0, 0.012, 0.022, 0.01], ['box', 0xc9a24a, 0.116, -0.014, 0, 0.01, 0.018, 0.01],
      ['bone', 0xc9a24a, -0.02, 0, 0, -0.035, 0.024, 0, 0.007], ['bone', 0xc9a24a, -0.035, 0.024, 0, -0.062, 0.024, 0, 0.007], ['bone', 0xc9a24a, -0.062, 0.024, 0, -0.074, 0, 0, 0.007], ['bone', 0xc9a24a, -0.074, 0, 0, -0.062, -0.024, 0, 0.007], ['bone', 0xc9a24a, -0.062, -0.024, 0, -0.035, -0.024, 0, 0.007], ['bone', 0xc9a24a, -0.035, -0.024, 0, -0.02, 0, 0, 0.007],
      ['by', q[2], -0.105, 0, 0.002, 0.075, 0.1, 0.009], ['box', 0xe9e6dc, -0.105, 0.002, 0.005, 0.066, 0.058, 0.006]].concat(pip) });
  });

  /* ── 자리 고르기 ── 장소 한가운데에서 가까운 빈 땅. 문 앞 5 m가 트인 쪽으로 돌려 세운다 */
  const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]], TH = [0, 1.5708, 3.1416, -1.5708];
  function plan() {
    LIST.forEach((q, i) => {
      const p = G.POI.find((e) => e.id === q[0]);
      if (!p) return;
      const r = G.mulberry(7301 + i * 977), R = (p.r || 25) + 60, B = G.boxes.filter((b) => b.x1 > p.x - R - 9 && b.x0 < p.x + R + 9 && b.z1 > p.z - R - 9 && b.z0 < p.z + R + 9 && b.x1 - b.x0 < 200);
      const Fp = G.footprints.concat(G.decks).filter((b) => b.x1 > p.x - R - 9 && b.x0 < p.x + R + 9 && b.z1 > p.z - R - 9 && b.z0 < p.z + R + 9), C = (G.carSpots || []).concat(G.lootSpots);
      const hit = (L, x0, x1, z0, z1, y) => { for (const b of L) if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1 && (y === undefined || (b.y1 > y + 0.1 && b.y0 < y + 4))) return true; return false; };
      const L = [];
      for (let gx = -R; gx <= R; gx += 2.5) for (let gz = -R; gz <= R; gz += 2.5) { const d = Math.hypot(gx, gz); if (d < R && d > 9) L.push([p.x + gx + (r() - 0.5), p.z + gz + (r() - 0.5), d + r() * 14]); }
      L.sort((a, b) => a[2] - b[2]);
      let best = null;
      for (let n = 0; n < L.length && !best; n++) {
        const x = L[n][0], z = L[n][1], y = G.heightAt(x, z);
        if (y < 2.4 || G.slopeAt(x, z).g > 0.16 || G.pathD(x, z) < 5.5 || G.riverD(x, z) < 9 || G.crater(x, z) < 36) continue;
        if (hit(B, x - 4.4, x + 4.4, z - 4.4, z + 4.4, y - 0.6) || hit(Fp, x - 5, x + 5, z - 5, z + 5)) continue;
        let lo = 1e9, hi = -1e9; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const h = G.heightAt(x + a * 0.67, z + b * 0.67); if (h < lo) lo = h; if (h > hi) hi = h; }
        if (hi - lo > 0.95 || C.some((c) => Math.abs(c.x - x) < 5.5 && Math.abs(c.z - z) < 5.5)) continue;
        const o = (r() * 4) | 0;
        for (let k = 0; k < 4 && !best; k++) {
          const t = (o + k) % 4, u = DIR[t], fx = x + u[0] * 5.2, fz = z + u[1] * 5.2;
          const gf = Math.min(G.heightAt(x + u[0] * 3.9, z + u[1] * 3.9), G.heightAt(x + u[0] * 4.4, z + u[1] * 4.4)), top = Math.max(hi, G.heightAt(x + u[0] * 3.2, z + u[1] * 3.2)) + 0.06;      // 마루는 밑의 땅 어디보다도 높다. 문 앞의 턱은 두 단까지
          if (top - gf > 0.62 || G.heightAt(x + u[0] * 4.4, z + u[1] * 4.4) > top + 0.1 || hit(B, fx - 2.4, fx + 2.4, fz - 2.4, fz + 2.4, y - 0.6)) continue;
          best = { x: x, z: z, t: t, y: top, step: top - gf > 0.32 };
        }
      }
      if (!best) { G.lootExtra['key' + (i + 1)].per = 0; return; }
      const v = Object.assign(best, { i: i, id: q[0], name: q[1], col: q[2], key: 'key' + (i + 1), st: 0, open: 0, al: 0, snd: 0, lure: 0, bot: null, bt: 0 }), u = DIR[v.t];
      v.fx = v.x + u[0] * (D / 2 + 1.05); v.fz = v.z + u[1] * (D / 2 + 1.05);      // 문 앞에 서는 자리
      v.hold = { x0: v.x - 3.4 - Math.max(0, -u[0]) * 3, x1: v.x + 3.4 + Math.max(0, u[0]) * 3, z0: v.z - 3.4 - Math.max(0, -u[1]) * 3, z1: v.z + 3.4 + Math.max(0, u[1]) * 3, y0: v.y - 2, y1: v.y + 4 };
      G.boxes.push(v.hold);                                      // 짓기 전까지 다른 것이 들어서지 못하게 맡아 둔다
      (G.clearings = G.clearings || []).push({ x0: v.hold.x0, x1: v.hold.x1, z0: v.hold.z0, z1: v.hold.z1 });
      v.at = (a, b) => [v.x + u[1] * a + u[0] * b, v.z - u[0] * a + u[1] * b];
      if (G.sign) {                                              // 글씨는 장소들의 간판과 한 그림에 모인다(그래서 여기서 미리 적어 둔다)
        const c = v.at(0, D / 2 + 0.335), b = v.at(0, -D / 2 - 0.02);
        G.sign({ x: c[0], y: v.y + 2.95, z: c[1], th: TH[v.t], w: 2.5, h: 0.36, bg: 0x20262a, fg: 0xf2d27a, st: 'plate', text: v.name + ' 금고' });
        G.sign({ x: b[0], y: v.y + 1.15, z: b[1], th: TH[(v.t + 2) % 4], w: 1.7, h: 0.6, bg: 0xe8b030, fg: 0x17181a, st: 'warn', text: '열쇠로만 연다|문을 열면 경보가 울린다' });
      }
      V.push(v);
    });
  }
  /* 나무와 바위까지 다 들어선 다음, 간판을 굽기(places7) 바로 앞에 고른다: 있던 나무는 하나도 옮기지 않는다 */
  const p7 = G.initPlaces7;
  if (p7) G.initPlaces7 = function () { const t = performance.now(); plan(); V.ms = performance.now() - t; return p7.apply(this, arguments); }; else G.place(plan);

  /* ── 장소마다의 모습 ── 지붕과 옆벽에 얹는 것(부딪히지 않는다): 모래주머니, 접시 안테나, 기름통과 관, 바람 자루, 굴뚝, 작은 기중기 */
  function dress(v, bx, X, Z) {
    const R = H + 0.36, TA = 0x9c8458, TB = 0x83704a, WH = 0xd9d6cb, OR = 0xc05f26, cy = (a, y, b, r0, r1, h, n, c) => G.cyl(X(a, b), v.y + y, Z(a, b), r0, r1, h, n, c);
    if (v.i === 0) {
      for (let k = 0; k < 2; k++) for (let n = 0; n < 9; n++) bx(-2.2 + n * 0.54 + k * 0.2, R + k * 0.18, D / 2 - 0.02, 0.5, 0.18, 0.32, (n + k) % 2 ? TA : TB, false);
      for (const s of [-1, 1]) { for (let n = 0; n < 5; n++) bx(s * (W / 2 + 0.05), R, 1.5 - n * 0.54, 0.32, 0.18, 0.5, n % 2 ? TB : TA, false); for (let k = 0; k < 5; k++) for (let n = 0; n < 2; n++) bx(s * (W / 2 + 0.2), k * 0.19, -0.27 + n * 0.54 + (k % 2) * 0.06, 0.4 - k * 0.03, 0.19, 0.5, (n + k) % 2 ? TA : TB, false); }
      bx(0.5, R, -1.5, 0.16, 0.9, 0.16, 0x3c4636, false); bx(0.5, R + 0.8, -1.42, 0.24, 0.16, 0.34, 0x3c4636, false);      // 잠망경
    } else if (v.i === 1) {
      cy(0, R + 0.1, -0.5, 0.34, 0.26, 0.24, 8, DARK); cy(0, R + 0.3, -0.5, 0.09, 0.07, 0.75, 8, STEEL); cy(0, R + 1.0, -0.5, 0.16, 1.15, 0.42, 14, WH); cy(0, R + 1.42, -0.5, 1.15, 1.15, 0.05, 14, STEEL); cy(0, R + 1.44, -0.5, 1.0, 0.3, 0.05, 14, 0x9fb0ba); cy(0, R + 1.45, -0.5, 0.03, 0.02, 0.55, 5, K); bx(0, R + 1.96, -0.5, 0.16, 0.14, 0.16, v.col, false);
      for (const s of [-1, 1]) cy(s * 2.2, R, 1.6, 0.03, 0.012, 2.1, 5, K); bx(-1.9, R, -1.5, 0.5, 0.6, 0.4, 0x7f8a8e, false);
    } else if (v.i === 2) {
      G.tex(G.TEX.steel); for (const s of [-1, 1]) { cy(s * 1.05, R, 0.3, 0.55, 0.55, 0.95, 12, 0xb8b4a6); cy(s * 1.05, R + 0.36, 0.3, 0.57, 0.57, 0.2, 12, OR); cy(s * 1.05, R + 0.95, 0.3, 0.55, 0.12, 0.16, 12, 0x9a968a); }
      bx(0, R + 0.3, 0.3, 1.2, 0.12, 0.12, STEEL, false); bx(0, R + 0.24, 0.3, 0.2, 0.24, 0.2, OR, false);
      for (const y of [0.42, 0.7]) bx(W / 2 + 0.36, y, 0, 0.13, 0.13, D + 0.3, y < 0.5 ? OR : STEEL, false);
      cy(W / 2 + 0.36, 0.42, -1.85, 0.075, 0.075, H + 0.35, 7, STEEL); bx(1.9, H + 0.62, -1.85, 1.1, 0.12, 0.12, STEEL, false); cy(W / 2 + 0.36, 0.92, 0.9, 0.17, 0.17, 0.04, 8, AMB);
    } else if (v.i === 3) {
      cy(1.85, R, -1.45, 0.06, 0.04, 2.7, 7, WH); for (let k = 0; k < 6; k++) { const w = 0.46 - k * 0.045; bx(1.6 - k * 0.4, R + 2.35 - k * k * 0.022 - w / 2, -1.45, 0.41, w, w, k % 2 ? 0xe9e6dc : OR, false); }
      for (const s of [-1, 1]) { bx(s * 2.05, 0.7, D / 2 + 1.7, 0.14, 0.14, 0.14, K, false); bx(s * 2.05, 0.84, D / 2 + 1.7, 0.11, 0.09, 0.11, 0xf2d27a, false); for (let k = 0; k < 6; k++) bx(s * (W / 2 + 0.29), H + 0.02, -1.9 + k * 0.76, 0.04, 0.32, 0.38, k % 2 ? 0xe9e6dc : OR, false); }
    } else if (v.i === 4) {
      G.tex(G.TEX.steel); const PI = 0xa9aca6; cy(-1.35, R, -0.7, 0.32, 0.3, 1.75, 10, PI); for (const y of [0.35, 1.0, 1.65]) cy(-1.35, R + y, -0.7, 0.38, 0.38, 0.09, 10, 0x7a4032); cy(0.3, R, -0.7, 0.22, 0.22, 0.75, 9, PI); cy(0.3, R + 0.75, -0.7, 0.28, 0.2, 0.1, 9, 0x7a4032);
      bx(-0.55, R + 0.42, -0.7, 1.6, 0.3, 0.3, PI, false); bx(1.5, R, 0.4, 0.8, 0.55, 0.9, 0x5e6a6c, false); bx(1.5, R + 0.55, 0.4, 0.5, 0.05, 0.6, K, false);
      for (const s of [-1, 1]) cy(s * (W / 2 + 0.3), -0.3, 1.35, 0.13, 0.13, H + 0.5, 8, PI);
    } else if (v.i === 5) {
      G.tex(G.TEX.steel); const Y = 0xd8a42c; bx(-1.75, R, -1.0, 0.5, 0.16, 0.5, K, false); bx(-1.75, R, -1.0, 0.24, 1.55, 0.24, Y, false); bx(-1.75, R + 1.55, 0.25, 0.2, 0.2, 4.1, Y, false); bx(-1.75, R + 1.2, -1.75, 0.5, 0.45, 0.4, DARK, false);
      for (let k = 0; k < 5; k++) bx(-1.75, R + 1.49, -0.6 + k * 0.62, 0.215, 0.32, 0.1, K, false); bx(-1.75, R + 0.75, 2.05, 0.03, 0.82, 0.03, K, false); bx(-1.75, R + 0.58, 2.05, 0.16, 0.18, 0.12, OR, false);
      G.tex(G.TEX.ribbed); bx(0.9, R, -0.4, 1.7, 0.85, 1.1, 0x2c5f86, false); bx(0.75, R + 0.85, -0.45, 0.9, 0.5, 0.8, 0xb8862e, false); G.tex(G.TEX.plaster);
      for (const s of [-1, 1]) for (const b of [0.55, 1.45]) bx(s * 2.05, 0.02, D / 2 + b, 0.44, 0.46, 0.4, K, false);      // 부딪힘 막이 타이어
    }
  }
  /* 선반 위의 물건: 안에 무엇이 많은지 말해 준다 */
  function prop(v, bx) {
    const C = [[0x4c5a38, 0x39452b], [0x3f7fa8, 0x8d979b], [0xb5382e, 0x8f2b23], [0xc05f26, 0xe9e6dc], [0xe9e6dc, 0x8a4638], [0x2c5f86, 0x6b5536]][v.i], a = W / 2 - T - 0.27;
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const h = 0.16 + ((k * 7 + v.i * 3 + (s > 0 ? 1 : 0)) % 4) * 0.04; bx(s * a, 1.47, -1.2 + k * 0.72, 0.34, h, 0.46, C[(k + (s > 0 ? 1 : 0)) % 2], false); bx(s * (a - 0.172), 1.47 + h * 0.3, -1.2 + k * 0.72, 0.006, h * 0.4, 0.24, k % 2 ? 0xe9e6dc : K, false); }
    for (const s of [-1, 1]) bx(s * 0.72, 0, -(D / 2 - T - 0.34), 0.5, 0.42, 0.42, C[s > 0 ? 0 : 1], false);
  }

  /* ── 짓기 ── 섬을 짓는 난수를 다 쓴 뒤(finishStatic 바로 앞)에 쌓는다. (a, b): 문을 마주 볼 때 오른쪽·앞쪽 */
  function build() {
    for (const v of V) {
      const hb = v.hold; hb.x1 = hb.x0; hb.z1 = hb.z0; hb.y0 = hb.y1 = -99;      // 맡아 둔 자리를 푼다. 목록에서 빼면 안 된다: 상자를 찾는 칸(collide.js)에 적힌 번호가 모두 하나씩 밀려, 뒤에 지은 가구 이천 개를 사람과 탄이 그냥 지나간다
      const q = v.t % 2, X = (a, b) => v.at(a, b)[0], Z = (a, b) => v.at(a, b)[1];
      const bx = (a, y, b, sa, sy, sb, c, s) => G.box(X(a, b), v.y + y + sy / 2, Z(a, b), q ? sb : sa, sy, q ? sa : sb, c, s), t0 = G.tex(G.TEX.concrete);
      bx(0, -1.3, 0, W + 0.5, 1.3, D + 0.5, DARK); bx(0, -1.3, D / 2 + 0.75, 2.1, 1.28, 1.1, DARK); if (v.step) bx(0, -1.3, D / 2 + 1.55, 2.1, 1.02, 0.6, DARK);
      bx(-(W - T) / 2, 0, 0, T, H, D, CON); bx((W - T) / 2, 0, 0, T, H, D, CON); bx(0, 0, -(D - T) / 2, W - T * 2, H, T, CON);
      const pw = (W - 1.5) / 2 - T; for (const s of [-1, 1]) bx(s * (0.75 + pw / 2), 0, (D - T) / 2, pw, H, T, CON);
      bx(0, 2.15, (D - T) / 2, 1.5, H - 2.15, T, CON);
      bx(0, H, 0, W + 0.6, 0.36, D + 0.6, DARK); bx(0, H + 0.36, -0.2, W - 0.9, 0.16, D - 1.2, CON); G.ceil(v.x, v.y + H + 0.004, v.z, (q ? D : W) + 0.6, (q ? W : D) + 0.6, 0x565d63);
      for (const s of [-1, 1]) for (const b of [-1, 1]) bx(s * W / 2, 0, b * D / 2, 0.52, H + 0.1, 0.52, DARK);      // 모서리 기둥
      for (const s of [-1, 1]) { bx(s * 2.05, -0.6, D / 2 + 1.05, 0.34, 1.2, 1.6, CON); bx(s * 2.05, 0.6, D / 2 + 1.05, 0.46, 0.1, 1.7, DARK, false); bx(s * (W / 2 + 0.2), 0, -0.75, 0.5, 1.15, 0.4, CON); bx(s * (W / 2 + 0.2), 0, 0.75, 0.5, 1.15, 0.4, CON); }      // 문 앞의 날개벽, 옆구리의 버팀벽
      G.tex(G.TEX.plaster);
      /* 장소마다 다른 띠: 둘레를 돌고, 앞벽 오른쪽 판에는 점의 수가 적혀 있다 */
      for (const s of [-1, 1]) { bx(s * W / 2, 1.72, 0, 0.06, 0.42, D - 0.5, v.col, false); bx(s * 1.56, 1.72, D / 2, 1.2, 0.42, 0.06, v.col, false); }
      bx(0, 1.72, -D / 2, W - 0.5, 0.42, 0.06, v.col, false);
      bx(1.56, 0.86, D / 2 + 0.01, 0.62, 0.62, 0.06, 0xe9e6dc, false);
      for (let k = 0; k <= v.i; k++) bx(1.56 + ((k % 3) - 1) * 0.18, 1.2 - Math.floor(k / 3) * 0.22, D / 2 + 0.045, 0.11, 0.11, 0.03, K, false);
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) bx(s * (W / 2 + 0.02), 0.45 + k * 0.13, -1.35, 0.08, 0.05, 0.6, K, false);      // 옆벽의 환기 살
      /* 문틀: 노랑·검정이 번갈아 도는 테 */
      for (const s of [-1, 1]) for (let k = 0; k < 7; k++) bx(s * 0.83, k * 0.31, D / 2 + 0.04, 0.16, 0.31, 0.1, k % 2 ? K : AMB, false);
      for (let k = 0; k < 6; k++) bx(-0.76 + k * 0.304, 2.17, D / 2 + 0.04, 0.304, 0.16, 0.1, k % 2 ? AMB : K, false);
      /* 지붕: 환기통 둘, 경보등 받침 */
      for (const s of [-1, 1]) { bx(s * 1.4, H + 0.5, -0.9, 0.42, 0.4, 0.42, STEEL); bx(s * 1.4, H + 0.9, -0.9, 0.56, 0.06, 0.56, K, false); }
      bx(0, H + 0.36, D / 2 - 0.25, 0.3, 0.22, 0.3, K, false);
      /* 안: 양쪽 선반 두 단, 안쪽 작업대, 벽에 기댄 쇠궤 */
      const in0 = G.indoor(true);
      for (const s of [-1, 1]) {
        const a = s * (W / 2 - T - 0.27);
        bx(a, 0.72, -0.25, 0.5, 0.06, 2.7, SHELF); bx(a, 1.42, -0.25, 0.5, 0.05, 2.7, SHELF, false);
        for (const b of [-1.55, -0.25, 1.05]) { bx(a, 0, b, 0.46, 0.72, 0.05, STEEL, false); bx(s * (W / 2 - T - 0.03), 0.72, b, 0.04, 1.1, 0.05, STEEL, false); }
      }
      bx(0, 0.76, -(D / 2 - T - 0.36), 2.3, 0.07, 0.68, 0x6b5536); for (const s of [-1, 1]) bx(s * 1.0, 0, -(D / 2 - T - 0.36), 0.08, 0.76, 0.6, STEEL, false);
      /* 총을 걸어 두는 판, 장소의 색을 두른 띠, 총을 펴 놓는 깔개, 천장의 형광등과 들보 */
      const back = -(D / 2 - T);
      bx(0, 0.98, back + 0.025, 2.5, 0.62, 0.05, 0x4a3b28, false); for (const y of [1.12, 1.44]) for (const a of [-0.9, -0.3, 0.3, 0.9]) bx(a, y, back + 0.08, 0.04, 0.05, 0.08, STEEL, false);
      bx(0, 1.78, back + 0.02, W - T * 2 - 0.1, 0.16, 0.04, v.col, false); for (const s of [-1, 1]) bx(s * (W / 2 - T - 0.02), 1.98, 0, 0.04, 0.12, D - T * 2 - 0.1, v.col, false);
      bx(0.05, 0, 0.28, 1.75, 0.018, 0.85, v.col, false); bx(0.05, 0, 0.28, 1.6, 0.024, 0.7, 0x2c3033, false);
      bx(0, H - 0.1, -0.95, W - T * 2, 0.1, 0.16, DARK, false); bx(0, H - 0.07, 0, 1.3, 0.05, 0.2, 0xf4f6f2, false);
      prop(v, bx);
      G.indoor(in0); G.tex(G.TEX.plaster); dress(v, bx, X, Z); G.tex(t0);
      if (G.lamp) G.lamp(v.x, v.y + H - 0.12, v.z, { r: 6, cool: true, k: 0.9 });
      bx(0, 2.74, D / 2 + 0.27, 2.6, 0.42, 0.1, K, false);      // 간판 뒤판
      const g = v.at(0, D / 2 - 0.16), hx = q ? 0.12 : 0.76, hz = q ? 0.76 : 0.12;
      v.box = { x0: g[0] - hx, x1: g[0] + hx, y0: v.y, y1: v.y + 2.16, z0: g[1] - hz, z1: g[1] + hz }; v.by0 = v.box.y0; v.by1 = v.box.y1; G.boxes.push(v.box);
      G.footprints.push({ x0: v.x - W / 2, x1: v.x + W / 2, z0: v.z - D / 2, z1: v.z + D / 2 });
    }
  }
  const fin = G.finishStatic;
  G.finishStatic = function () { build(); return fin.apply(this, arguments); };

  /* ── 움직이는 것 ── 문짝(여섯 채가 모양 하나를 나눠 쓴다), 도는 경보등, 가진 사람에게만 보이는 하늘 표식 */
  let lampS = null, mark = null, doorG = null;
  function doorGeo() {
    const L = [['box', 0x4a5154, 0.75, 1.07, -0.06, 1.49, 2.13, 0.05], ['bz', STEEL, 0.75, 1.07, 0, 1.48, 2.12, 0.16], ['box', K, 0.75, 1.07, 0.085, 1.2, 0.05, 0.02], ['box', 0x596064, 0.75, 1.62, 0.085, 1.16, 0.6, 0.02], ['box', 0x596064, 0.75, 0.5, 0.085, 1.16, 0.6, 0.02], ['cyl', 0x596064, 0.75, 1.07, 0.1, 0.17, 0.06, 0.17, 1.5708]];
    /* 안쪽 면: 살이 드러난 틀과 빗장, 가운데 톱니통. 열린 문은 이쪽이 보인다 */
    for (const y of [0.2, 1.07, 1.94]) L.push(['box', 0x7d868a, 0.75, y, -0.1, 1.3, 0.1, 0.05]);
    for (const x of [0.14, 0.75, 1.36]) L.push(['box', 0x7d868a, x, 1.07, -0.1, 0.1, 1.84, 0.05]);
    for (const y of [0.62, 1.5]) L.push(['bone', 0xb9bfc2, 0.3, y, -0.14, 1.5, y, -0.14, 0.035], ['box', AMB, 0.95, y, -0.14, 0.09, 0.12, 0.1]);
    L.push(['cyl', 0x3a4043, 0.75, 1.07, -0.14, 0.2, 0.07, 0.2, 1.5708], ['cyl', AMB, 0.75, 1.07, -0.18, 0.07, 0.03, 0.07, 1.5708]);
    for (const x of [0.1, 1.4]) for (const y of [0.16, 0.72, 1.4, 1.98]) L.push(['cyl', K, x, y, 0.088, 0.03, 0.03, 0.03, 1.5708]);
    for (const y of [0.35, 1.8]) L.push(['cyl', K, 0.01, y, 0.02, 0.07, 0.34, 0.07]);
    return G.assemble(L);
  }
  /* 돌리는 손잡이: 여는 동안 돌아간다 */
  function wheelGeo() {
    const L = [['cyl', K, 0, 0, 0.02, 0.06, 0.06, 0.06, 1.5708]];
    for (let k = 0; k < 10; k++) { const a = k * 0.6283, b = a + 0.6283; L.push(['bone', AMB, Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.03, Math.cos(b) * 0.27, Math.sin(b) * 0.27, 0.03, 0.022]); }
    for (let k = 0; k < 3; k++) { const a = k * 1.0472 + 0.4, c = Math.cos(a) * 0.27, t = Math.sin(a) * 0.27; L.push(['bone', 0x33383b, -c, -t, 0.02, c, t, 0.02, 0.018]); }
    return G.assemble(L);
  }
  function pic(draw) { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')); return new THREE.CanvasTexture(c); }
  /* 열쇠 그림: 지도·나침반·하늘 표식이 같이 쓴다. 노란 바탕의 둥근 표에 검은 열쇠 */
  function keyMark(g, x, y, r) {
    g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fillStyle = '#ffd65c'; g.fill(); g.lineWidth = Math.max(1.5, r * 0.22); g.strokeStyle = '#0c1418'; g.stroke();
    g.lineWidth = Math.max(1.2, r * 0.2); g.beginPath(); g.arc(x - r * 0.34, y, r * 0.26, 0, 6.2832); g.moveTo(x - r * 0.08, y); g.lineTo(x + r * 0.62, y); g.moveTo(x + r * 0.36, y); g.lineTo(x + r * 0.36, y + r * 0.3); g.moveTo(x + r * 0.58, y); g.lineTo(x + r * 0.58, y + r * 0.26); g.stroke();
  }
  G.on('init', () => {
    if (!V.length) return;
    doorG = doorGeo(); const wheelG = wheelGeo();
    const mat = G.cloudify(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: 0x333333 }));
    for (const v of V) {
      const g = new THREE.Group(), m = new THREE.Mesh(doorG, mat), h = v.at(-0.75, D / 2 - 0.16);
      m.castShadow = !G.isQuest; m.receiveShadow = true; g.add(m); const w = new THREE.Mesh(wheelG, mat); w.position.set(0.75, 1.07, 0.15); g.add(w); v.wheel = w; v.turn = 0; g.position.set(h[0], v.y + 0.02, h[1]); g.rotation.y = TH[v.t]; g.visible = false; G.scene.add(g); v.door = g;
    }
    const sp = (map, o) => { const s = new THREE.Sprite(new THREE.SpriteMaterial(Object.assign({ map: map, transparent: true, depthWrite: false, fog: false }, o))); s.visible = false; G.scene.add(s); return s; };
    lampS = sp(pic((g) => { const q = g.createRadialGradient(32, 32, 1, 32, 32, 32); q.addColorStop(0, '#fff6d8'); q.addColorStop(0.25, '#ffb43c'); q.addColorStop(1, 'rgba(255,120,20,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); })); lampS.renderOrder = 6;
    mark = sp(pic((g) => keyMark(g, 32, 32, 26)), { depthTest: false, opacity: 0.85 }); mark.renderOrder = 40;
    if (G.PICS) for (let i = 1; i <= 6; i++) G.PICS['key' + i] = { f: 'M7.4 6.4A5.2 5.2 0 1 1 7.4 16.8 5.2 5.2 0 1 1 7.4 6.4ZM7.4 9.4A2.2 2.2 0 1 0 7.4 13.8 2.2 2.2 0 1 0 7.4 9.4ZM12 10.4H22.4V15.6H19.8V12.8H18.2V15H15.8V12.8H12Z' };
  });

  /* ── 여닫기 ── st: 0 닫힘, 1 열리는 중(경보), 2 열림 */
  function door(v, k) { v.open = k; if (v.door) v.door.rotation.y = TH[v.t] - k * k * (3 - 2 * k) * 1.95; const up = k > 0.35; v.box.y0 = up ? NO : v.by0; v.box.y1 = up ? NO : v.by1; }
  function reset() { for (const v of V) { v.st = 0; v.turn = 0; if (v.wheel) v.wheel.rotation.z = 0; v.al = 0; v.bot = null; door(v, 0); } }
  function alarm(v, on) { v.al = on ? OPEN + 24 : Math.min(v.al, 4); if (on && !v.st) v.st = 1; }
  function opened(v, quiet) { if (v.st === 2) return false; v.st = 2; if (quiet) { door(v, 1); v.al = 0; } else { v.al = 24; G.audio.play('vopen', 0.8, 10, 140, Math.hypot(v.x - P.hx, v.z - P.hz), G.panTo(v.x, v.z), 8, 'vop', 1); } return true; }
  G.on('match', () => { for (const b of G.bots) { b.extra = null; b.extraT = 0; } });      // 지난 판에 지녔던 열쇠와 신호총은 버린다
  const say = (m) => { if (N.on && N.live && !G.solo && (N.inMatch || N.isHost)) N.send(m); };
  const call = (v) => { if (G.puppet()) return; G.lure(v.fx, v.fz, 260, 0.6, 40, null); if (G.BA && G.BA.noise) G.BA.noise(v.fx, v.fz, 240, null); };

  /* 안에 든 것: 부착물을 갖춘 귀한 총 둘과 넉넉한 탄약, 3단계 방탄, 그리고 금고마다 다른 것(TASTE). 판을 굴리는 쪽이 문이 열릴 때 놓는다 */
  const FIT = { sniper: { sight: 'x4', muzzle: 'sup', mag: 'mag' }, lmg: { sight: 'x2', muzzle: 'comp', grip: 'grip' }, dmr: { sight: 'x4', muzzle: 'comp', mag: 'mag' }, autoshot: { sight: 'dot', grip: 'grip', mag: 'mag' }, burst: { sight: 'x2', muzzle: 'sup', grip: 'grip', mag: 'mag' }, rifle: { sight: 'x2', muzzle: 'comp', grip: 'grip', mag: 'mag' }, pdw: { sight: 'dot', muzzle: 'sup', grip: 'grip', mag: 'mag' }, smg: { sight: 'dot', muzzle: 'sup', grip: 'grip', mag: 'mag' } };
  function fill(v, skip) {
    const Q = TASTE[v.i], one = (l) => l[(Math.random() * l.length) | 0], L = [], X = G.lootExtra;
    for (const k of Q.gun.map(one)) {
      const att = {}, am = G.AMMO[G.WEAPONS[k].ammo], F = Object.assign({}, FIT[k], Q.sup ? { muzzle: 'sup' } : null);
      for (const s in F) { const A = G.ATT[F[s]]; if (G.ATT_ON && A && A.fits.indexOf(k) >= 0) att[s] = F[s]; }
      L.push([k, { att: att }], [am.kind, { n: am.pack * 3 }]);
    }
    const S = [['vest3'], ['helm3'], ['med'], ['drink'], ['bandage', { n: 3 }]].concat(Q.more.filter((q) => (X[q[0]] || G.lootKinds().indexOf(q[0]) >= 0) && (G.THROW_ON || !/^(smoke|flash|fire)$/.test(q[0])) && (G.ATT_ON || !G.ATT[q[0]])));
    /* 자리: 안쪽 작업대에 총 하나와 탄약, 양쪽 선반에 나머지, 바닥에 총 하나 */
    const a = W / 2 - T - 0.27, t = -(D / 2 - T - 0.36), slot = [[0.35, t, 0.83], [-0.75, t, 0.83], [-0.2, 0.2, 0], [0.62, 0.35, 0]];
    const shelf = []; for (const b of [-1.3, -0.72, -0.14, 0.44, 0.92]) for (const s of [-1, 1]) shelf.push([s * a, b, 0.78]);
    shelf.push([0.95, t, 0.83]);
    const put = (q, p) => { if (!p || (skip && skip.indexOf(q[0]) >= 0)) return; const c = v.at(p[0], p[1]); G.dropItem(q[0], c[0], c[1], Object.assign({ y: v.y + p[2] }, q[1])); };
    L.forEach((q, i) => put(q, slot[i])); S.forEach((q, i) => put(q, shelf[i]));
  }
  /* 다 열렸다. by: 나(P)이면 알리고, 봇이면 3단계 방탄을 먼저 챙긴다 */
  function finish(v, b) {
    if (!opened(v)) return;
    say({ t: 'vault', i: v.i, s: 2 });
    if (!G.puppet()) { if (b) { b.vestLv = b.helmLv = 3; b.armor = G.ARMOR.vest[3].hp; b.helm = G.ARMOR.helm[3].hp; } fill(v, b ? ['vest3', 'helm3'] : null); call(v); }
  }

  const st0 = G.airState, set0 = G.setAir, res0 = G.resetAir;      // 늦게 온 사람에게는 보급 투하의 상태에 실어 보낸다: ['v', 번호]
  if (st0) {
    G.airState = () => st0().concat(V.filter((v) => v.st === 2).map((v) => ['v', v.i]));
    G.resetAir = function () { res0.apply(this, arguments); reset(); };
    G.setAir = function (l) { l = (Array.isArray(l) ? l : []).filter(Array.isArray); set0(l.filter((s) => s[0] !== 'v')); reset(); for (const s of l) if (s[0] === 'v') { const v = V.find((q) => q.i === s[1]); if (v) opened(v, true); } };
  }
  G.on('init', () => {
    if (G.netType) G.netType('vault', { i: 'i:0:5', s: 'i:0:2' });
    if (N && N.handlers) N.handlers.vault = (d, p) => {
      const v = V.find((q) => q.i === d.i);
      if (!v || (!N.inMatch && !N.isHost)) return;
      if (d.s === 1) { if (v.st < 2) { alarm(v, true); call(v); } } else if (d.s === 0) { if (v.st === 1) { v.st = 0; alarm(v, false); } }
      else if (d.s === 2) {
        if (N.isHost && p && Math.hypot((p.x || 0) - v.x, (p.z || 0) - v.z) > 14) return;      // 문 앞에 있는 사람만 열 수 있다
        if (opened(v) && !G.puppet()) { fill(v, null); call(v); }
      }
    };
  });

  /* ── 매 프레임 ── */
  const F = G.foley;
  if (F && F.def) {
    F.def('valarm', { ch: 1, dur: 1.5, sr: 32000, late: true }, (o) => { for (let k = 0; k < 2; k++) { F.tn(o, k * 0.72, 0.34, 0.5, 0.012, 0.5, 740, 760, 0.3, 1); F.tn(o, k * 0.72 + 0.36, 0.34, 0.5, 0.012, 0.5, 554, 548, 0.3, 1); } F.eq(o, 0, 2600, 0.8); F.er(o, [[0.12, 0.24], [0.27, 0.16]]); });
    F.def('vcrank', { n: 2, dur: 0.7, late: true }, (o) => { for (let k = 0; k < 6; k++) F.md(o, k * 0.1, 0.09, [[310 + k * 12, 0.7, 0.02], [905, 0.4, 0.012], [1730, 0.2, 0.008]]); F.nz(o, 0, 0.62, 0.16, 0.05, 0.3, 1, 700, 1200, 0.7); });
    F.def('vopen', { dur: 2.2, late: true }, (o) => { F.tn(o, 0, 0.3, 0.9, 0.002, 0.07, 95, 42, 0.05, 0); F.md(o, 0, 1.2, [[142, 1, 0.3], [231, 0.7, 0.22], [418, 0.4, 0.12]]); F.nz(o, 0.12, 1.8, 0.35, 0.2, 0.7, 1, 420, 230, 0.8, 0.1); F.tn(o, 1.55, 0.4, 0.6, 0.004, 0.09, 80, 40, 0.06, 0); });
  }
  const MK = []; let mt = 0, bt = 0;
  const ends = (v) => { if (v.st === 1) { v.st = 0; alarm(v, false); say({ t: 'vault', i: v.i, s: 0 }); } };
  /* 열쇠를 가진 금고들(지도·나침반): { x, z, name, draw(g, x, y, r) } */
  G.keyMarks = () => MK;
  G.keyMark = keyMark;
  G.on('tick', (dt, now) => {
    if (!V.length || !lampS) return;
    const live = G.state === 'play' || G.simLive();
    if ((mt -= dt) <= 0) {
      mt = 0.4; MK.length = 0;
      for (const v of V) {
        const d = Math.hypot(v.x - G.camera.position.x - G.rig.position.x, v.z - G.camera.position.z - G.rig.position.z); v.d = Math.min(d, Math.hypot(v.x - P.hx, v.z - P.hz));
        v.door.visible = v.d < (G.isQuest ? 220 : 340); v.wheel.visible = v.d < (G.isQuest ? 30 : 60);
        if (G.state === 'play' && P[v.key] > 0 && v.st < 2) MK.push(v);
      }
    }
    /* 문 앞에 서면 열기 시작한다 */
    if (G.state === 'play' && P.alive && !P.down && !P.vehicle && !G.work) for (const v of MK) {
      if (v.st !== 0 || v.d > 30 || Math.hypot(P.hx - v.fx, P.hz - v.fz) > 1.05 || Math.abs(P.y - v.y) > 1.3) continue;
      alarm(v, true); say({ t: 'vault', i: v.i, s: 1 }); call(v); G.feed(v.name + ' 금고를 여는 중 · 경보가 울린다', 'zone');
      G.startWork({ id: 'vault', name: v.name + ' 금고 열기', T: OPEN, r: 1.5, snd: () => G.audio.play('vcrank', 0.5, 5, 40, 1.2, 0, 6, 'vcr', 1), keep: () => v.st === 1, stop: () => ends(v),
        done: () => { P[v.key] = 0; G.feed(v.name + ' 금고가 열렸다', 'pick'); G.audio.reloadPart('sniper', 'bolt'); finish(v, null); if (G.missionAdd) G.missionAdd('crate', 1); } });
      break;
    }
    /* 봇: 열쇠를 주운 봇이 싸우고 있지 않으면 금고로 간다 */
    if (live && !G.puppet() && G.state !== 'room' && (bt -= dt) <= 0) {
      bt = 0.5;
      for (const b of G.bots) {
        if (!b.alive || b.down || !b.extra) continue;
        for (const v of V) {
          if (!b.extra[v.key]) continue;
          if (v.st === 2) { b.extra[v.key] = 0; continue; }
          const d = Math.hypot(b.x - v.fx, b.z - v.fz), Z = G.zone;
          if (v.bot === b) { v.bt -= 0.5; if (d > 7 || b.target) { v.bot = null; b.extraT = now + 12; ends(v); } else if (v.bt <= 0) { v.bot = null; b.extra[v.key] = 0; finish(v, b); } else G.steer(b, v.fx, v.fz, 3); continue; }
          if (now < b.extraT || v.st || b.target || b.ride) continue;
          if (d < 4.4) { v.bot = b; v.bt = OPEN + 2; alarm(v, true); say({ t: 'vault', i: v.i, s: 1 }); call(v); G.steer(b, v.fx, v.fz, 12); }
          else if (d < 900 && (!Z || Math.hypot(v.x - Z.ncx, v.z - Z.ncz) < Z.nr || (Z.phase < 2 && Math.hypot(v.x - Z.cx, v.z - Z.cz) < Z.r - (Z.state === 'wait' && Z.t > d / 4 - 25 ? 15 : 40 + d * 0.35)))) { b.extraT = now + 4; G.steer(b, v.fx, v.fz, 25); }
        }
      }
      for (const v of V) if (v.bot && (!v.bot.alive || v.bot.down)) { v.bot = null; ends(v); }
    }
    let lit = null;
    for (const v of V) {
      if (v.st === 1) { v.turn += dt; if (v.wheel) v.wheel.rotation.z = -v.turn * 2.4 - Math.sin(v.turn * 5) * 0.16; }      // 힘을 주어 끊어 돌린다
      if (v.i === 4 && v.d < 160 && live && (v.puff = (v.puff || 0) - dt) <= 0) { v.puff = 0.55; const c = v.at(-1.35, -0.7); G.puff(c[0], v.y + H + 2.2, c[1], 0.9, 0.92, 0.94, 1, 0.9); }      // 지열 발전소: 굴뚝의 김
      if (v.st === 2 && v.open < 1) door(v, Math.min(1, v.open + dt / 2.4));
      if (v.al > 0) {
        v.al -= dt;
        if (v.st === 1 && v.al < 20 && !v.bot && !(G.work && G.work.id === 'vault')) { v.st = 0; alarm(v, false); }      // 열던 사람이 연결째 사라졌다: 다시 열 수 있게 되돌린다
        if ((v.lure -= dt) <= 0) { v.lure = 3; if (live && !G.puppet()) G.lure(v.fx, v.fz, 260, 0.4, 14, v.bot); }      // 울리는 동안 둘레의 봇이 하나둘 살피러 온다
        const d = Math.hypot(v.x - P.hx, v.z - P.hz);
        if ((v.snd -= dt) <= 0) { v.snd = 1.5; if (d < 330 && live) G.audio.play('valarm', 0.34, 42, 330, d, G.panTo(v.x, v.z), 8, 'val' + v.i, 1); if (v.st === 1 && live) G.pings.push({ x: v.x, z: v.z, t: G.now, m: false, q: 1.6 }); }
        if (!lit || d < lit.dd) { lit = v; v.dd = d; }
      }
    }
    lampS.visible = !!lit && live;
    if (lampS.visible) { const c = lit.at(0, D / 2 - 0.25), a = now * 5, k = 0.5 + 0.5 * Math.cos(a); lampS.position.set(c[0] + Math.cos(a) * 0.2, lit.y + H + 0.72, c[1] + Math.sin(a) * 0.2); lampS.scale.setScalar((0.8 + 2.6 * k) * Math.max(1, lit.dd * 0.012)); lampS.material.opacity = 0.35 + 0.65 * k; }
    /* 하늘 표식: 가장 가까운 내 금고 위의 열쇠 그림(가진 사람에게만) */
    let near = null; for (const v of MK) if (!near || v.d < near.d) near = v;
    mark.visible = !!near && near.d > 9 && G.state === 'play' && P.alive && !P.glide;
    if (mark.visible) { mark.position.set(near.x, near.y + H + 2.2 + near.d * 0.02, near.z); mark.scale.setScalar(Math.max(0.9, near.d * 0.032)); }
  });
  for (const v of LIST.map((q, i) => ({ id: 'key' + (i + 1), n: q[1], h: TASTE[i].hint }))) G.addTool({ id: v.id, prop: v.id, name: v.n + ' 금고 열쇠', sub: () => '지도의 열쇠 표시로 가서 문 앞에 선다 · 안에는 ' + v.h, no: () => '금고 문 앞에 서면 저절로 열린다', run: null });
})();
