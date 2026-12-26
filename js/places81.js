/* 잿빛 고리 · places81 — 고구마 농장(이층 살림집·큰 헛간·사일로·비닐 온실·밭), 섬 분교(세 층 교사·체육관·운동장·사택), 야영지(큰 천막·무대·통나무집) */
(function () {
  'use strict';
  const G = window.G, K = G.kit8, T = K.T;
  const DARK = 0x24282b, WOOD = 0x7a5a3a, STEEL = 0x7d868a, CONC = 0x8a8b84;

  /* ── 고구마 농장 ──────────────────────────────────────────── */
  K.paint.push(['farm', 'rgb(0,0,84)', 1.2, -30, -60, 7, -29], ['farm', 'rgb(0,0,84)', 1.2, -62, -24, -36, 5], ['farm', 'rgb(0,0,84)', 1.2, -44, 10, -13, 25], ['farm', 'rgb(0,0,185)', 0.7, 8.5, -9, 15.6, 1.5], ['farm', 'rgb(120,0,0)', 2, 0, 1, 16, 18]);
  G.on('chart', (g, M, k) => { const p = G.poiById.farm; g.strokeStyle = 'rgba(96,66,34,0.55)'; g.lineWidth = Math.max(1, 0.9 * k); for (const f of [[-30, -60, 7, -29], [-62, -24, -36, 5], [-44, 10, -13, 25]]) for (let z = f[1]; z <= f[3]; z += 3.4) { g.beginPath(); g.moveTo(M(p.x + f[0]), M(p.z + z)); g.lineTo(M(p.x + f[2]), M(p.z + z)); g.stroke(); } });

  /* 비닐 온실: 반원 기둥 살과 비닐(군데군데 찢겼다). 양 끝이 트여 지나갈 수 있다 */
  function tunnel(x, z, len, r, torn) {
    const X = K.X + x, Z = K.Z + z, y = K.Y - 0.05, n = 7, m = Math.round(len / 2.6), p = G.tex(T.plaster), rnd = G.mulberry(torn);
    const at = (i, a) => { const t = (a / n) * Math.PI; return [X - len / 2 + (i / m) * len, y + Math.sin(t) * r * 1.12, Z + Math.cos(t) * r]; };
    for (let i = 0; i < m; i++) for (let a = 0; a < n; a++) if (rnd() > 0.16 || a === 0 || a === n - 1) G.quad(at(i, a), at(i + 1, a), at(i + 1, a + 1), at(i, a + 1), rnd() < 0.3 ? 0x8f9a92 : 0xa3aca2, true);
    for (let i = 0; i <= m; i += 2) for (let a = 0; a < n; a++) K.beam(T.steel, at(i, a), at(i, a + 1), 0.07, 0x5d666a);
    for (const s of [-1, 1]) { K.bx(T.wood, X, y + 0.2, Z + s * r, len, 0.4, 0.12, 0x5a4632, false); G.solid(X - len / 2, X + len / 2, y, y + 1.9, Z + s * r - 0.08, Z + s * r + 0.08); }
    G.solid(X - len / 2, X + len / 2, y + r * 0.98, y + r * 1.12, Z - r * 0.62, Z + r * 0.62);
    for (const s of [-1, 1]) { K.bx(T.dirt, X, y + 0.2, Z + s * 1.25, len - 1.6, 0.36, 1.0, 0x4a3524); for (let i = 0; i < 6; i++) G.cyl(X - len / 2 + 1.6 + i * ((len - 3) / 5), y + 0.37, Z + s * 1.25, 0.34, 0.1, 0.3, 5, i % 2 ? 0x3f6130 : 0x4d7238, i); }
    K.foot(X - len / 2, X + len / 2, Z - r, Z + r); G.tex(p);
  }
  function silo(x, z, r, h) {
    const X = K.X + x, Z = K.Z + z, y = K.Y - 0.1, p = G.tex(T.concrete);
    G.cyl(X, y, Z, r + 0.25, r + 0.25, 0.5, 14, 0x6f6c64); G.tex(T.ribbed); G.cyl(X, y + 0.4, Z, r, r, h, 16, 0x8d9694); G.tex(T.steel); G.cyl(X, y + 0.4 + h, Z, r + 0.12, 0.35, r * 0.62, 16, 0x6a7376); G.cyl(X, y + 0.4 + h + r * 0.62, Z, 0.35, 0.3, 0.35, 8, 0x3f484c);
    for (const k of [0.3, 0.55, 0.8]) G.cyl(X, y + h * k, Z, r + 0.04, r + 0.04, 0.12, 16, 0x5f686b);
    for (const s of [-0.24, 0.24]) K.bx(T.steel, X + s, y + h / 2 + 0.4, Z + r + 0.16, 0.05, h, 0.05, 0x3a4246, false); for (let i = 0; i < h / 0.7; i++) K.bx(T.steel, X, y + 0.7 + i * 0.7, Z + r + 0.16, 0.46, 0.04, 0.04, 0x3a4246, false);
    K.solidRound(X, Z, r, y, y + h + 0.4); G.solid(X - r * 0.5, X + r * 0.5, y + h, y + h + r * 0.5, Z - r * 0.5, Z + r * 0.5); K.foot(X - r, X + r, Z - r, Z + r); G.tex(p);
  }
  function tractor(x, z, dir, c) {
    const q = K.here(x, z, dir);
    q(0.9, 1.0, 0, 1.7, 0.7, 0.8, c); q(1.78, 0.98, 0, 0.08, 0.6, 0.7, 0x2f3336, false); q(-0.5, 0.95, 0, 1.3, 0.5, 1.0, 0x2f3336); q(-0.55, 1.35, 0, 0.5, 0.12, 0.5, 0x3a2f24, false); q(-0.85, 1.6, 0, 0.1, 0.5, 0.5, 0x3a2f24, false); q(0.05, 1.5, 0, 0.06, 0.5, 0.06, DARK, false); q(1.2, 1.7, 0.25, 0.09, 0.8, 0.09, DARK, false);
    for (const b of [-0.62, 0.62]) { q(-0.9, 2.2, b, 0.07, 1.7, 0.07, c, false); q(0.1, 2.35, b, 0.07, 1.4, 0.07, c, false); } q(-0.4, 3.08, 0, 1.5, 0.08, 1.5, c, false);
    for (const b of [-0.72, 0.72]) { q.wheel(-0.6, 0.72, b, 0.74, 0.34); q.wheel(1.35, 0.42, b * 0.86, 0.43, 0.24); }
  }
  /* 네모 건초를 엇갈려 쌓은 더미 */
  const bales = (x, z, list) => { for (const b of list) K.put(T.grass, K.X + x + b[0], K.Z + z + b[2], b[3] ? 0.85 : 1.35, 0.75, b[3] ? 1.35 : 0.85, b[4] ? 0x9a7d3c : 0xa88a45, true, b[1] * 0.75); };

  K.place('farm', function () {
    const B = K.bld, X = K.X, Z = K.Z, Y = K.Y, bx = K.bx, put = K.put, F = K.fence;
    /* 살림집: 이층 본채와 부엌채가 ㄱ자로 붙는다 */
    B({ x: -6, z: -10, w: 12, d: 8, n: 2, h: 2.9, wall: 0xb49f78, base: 0x6b5f50, trim: 0x46606a, roof: 'gable', roofC: 0x7a3b24, doors: [{ s: 's', c: -1.6 }, { s: 'w', c: 1.8 }], win: { sides: 'swe', gap: 3.4 }, stair: 'ne', split: true, use: ['farm', 'home'], keep: [0, 1] });
    B({ x: 3.2, z: -11, w: 6.4, d: 6, n: 1, h: 2.8, wall: 0x8f7a5c, base: 0x5f574b, trim: 0x46606a, roof: 'gable', roofC: 0x6a3522, doors: [{ s: 's', c: 0.6 }, { s: 'e', c: 1 }], win: { sides: 'se', gap: 3 }, use: 'farm' });
    G.plat(X - 7, Z - 5.1, 7.6, 1.8, Y + 0.11, 0x6f563b, T.wood);
    for (const a of [-10.6, -7, -3.4]) bx(T.wood, X + a, Y + 1.35, Z - 4.35, 0.14, 2.6, 0.14, 0x5a4632); { const p = G.tex(T.roof); G.quad([X - 11, Y + 3.0, Z - 6], [X - 3, Y + 3.0, Z - 6], [X - 3, Y + 2.55, Z - 4], [X - 11, Y + 2.55, Z - 4], 0x6a3522, true); G.tex(p); }
    K.sign('순이네 고구마', X - 4.2, Y + 2.35, Z - 5.9, 's', 1.7, 0.42, { bg: '#5a3f28', fg: '#f0dcb0', back: 0.04 });
    /* 큰 헛간: 앞뒤 큰 문, 다락, 다락에서 밖으로 난 짐 문(건초 더미를 밟고 올라간다) */
    const b = B({ x: 22, z: -11, w: 13, d: 17, n: 2, h: 3.7, wall: 0x6e3226, base: 0x64302a, trim: 0xa39a86, tex: T.wood, roof: 'gable', rh: 4.4, roofC: 0x434b4f, doors: [{ s: 's', c: 0, w: 3.6, h: 3.2 }, { s: 'n', c: 0.6, w: 3.2, h: 3.2 }, { s: 'w', c: 4.4 }, { s: 's', c: 2.4, w: 2.2, h: 2.1, f: 1 }], win: { sides: 'we', gap: 5.2, w: 1.1, h: 1.1 }, stair: 'ne', use: ['farm', 'store'], keep: [0, 1], loot: 2, canopy: false, extras: false, chimney: false });
    for (const s of [-1, 1]) { const q = K.loc(X + 22 + s * 3.0, Y, Z - 2.36, 's'); q(0.06, 1.6, 0, 0.1, 3.2, 2.2, 0x5a2a20, false, T.wood); K.beam(T.wood, q.pt(0.14, 0.2, -1), q.pt(0.14, 3.0, 1), 0.14, 0xa39a86); K.beam(T.wood, q.pt(0.14, 0.2, 1), q.pt(0.14, 3.0, -1), 0.14, 0xa39a86); }
    bx(T.wood, X + 24.4, b.y + 6.5, Z - 1.7, 0.18, 0.2, 2.0, 0x4a3828, false); K.wire([X + 24.4, b.y + 6.4, Z - 0.9], [X + 24.4, b.y + 4.4, Z - 0.9], 0, 0x2a2622, 0.05); bx(T.steel, X + 24.4, b.y + 4.3, Z - 0.9, 0.16, 0.24, 0.16, DARK, false);
    bales(25.6, -1.2, [[0, 0, 0, 0], [1.4, 0, 0.1, 0, 1], [-0.9, 0, 0.3, 1, 1], [0.5, 1, 0, 0, 1], [1.5, 0, 1.0, 0], [0.2, 0, 1.0, 0], [0.9, 1, 0.6, 1]]);
    const pi = G.indoor(true); for (const s of [[18.2, -16, 0], [18.2, -14.9, 0], [18.3, -15.4, 1], [18.2, -7.2, 0], [19.6, -7.1, 0]]) bx(T.grass, X + s[0], Y + 0.48 + s[2] * 0.76, Z + s[1], 1.35, 0.76, 0.85, 0xa88a45); G.indoor(pi);
    /* 사일로 둘과 지붕으로 올리는 컨베이어 */
    silo(11, -21, 2.5, 9.4); silo(11.2, -15.6, 1.9, 7); K.beam(T.steel, [X + 11, Y + 10.6, Z - 21], [X + 19, Y + 9.8, Z - 14.4], 0.36, 0x5b6468, 0.3); K.beam(T.steel, [X + 9.2, Y + 0.6, Z - 23], [X + 11, Y + 10.8, Z - 21], 0.3, 0x8a6a2c, 0.26);
    /* 선별장, 일꾼 방, 닭장 */
    B({ x: 20.6, z: 5.6, w: 8, d: 6.4, n: 1, h: 3.2, wall: 0x74807c, base: 0x606a66, trim: 0x3a4246, tex: T.ribbed, roof: 'gable', roofC: 0x4d5a5e, doors: [{ s: 'w', c: 0, w: 2.4, h: 2.4 }, { s: 'n', c: 2.2 }], win: { sides: 'se', sill: 1.2 }, use: 'work', canopy: false });
    K.sign('고구마 선별장', X + 16.44, Y + 2.86, Z + 5.6, 'w', 2.9, 0.5, { bg: '#d8c79a', fg: '#4a2a1c' });
    G.house(X - 17, Z + 3, 6, 5, 2.6, 'e', 0x8c8468, 0x4a5256, 1.4, 2.1);
    { const q = K.here(-15.6, -22.4, 's'); q(0, 0.95, 0, 1.7, 1.1, 2.6, 0x7a5a3a, true, T.wood); q(0, 1.62, 0, 2.1, 0.12, 3.0, 0x5b4a3a, false, T.roof); for (const a of [-0.7, 0.7]) for (const c of [-1.1, 1.1]) q(a, 0.2, c, 0.12, 0.4, 0.12, 0x4a3828, false, T.wood); q(0.87, 0.95, -0.6, 0.03, 0.6, 0.5, DARK, false); K.beam(T.wood, q.pt(0.9, 0.55, -0.6), q.pt(1.9, 0.02, -0.6), 0.36, 0x6a4f34, 0.06); for (let i = 0; i <= 4; i++) q(3.6, 0.5, -2 + i, 0.05, 1.0, 0.05, 0x5a4632, false, T.wood); q(3.6, 0.95, 0, 0.03, 0.05, 4, 0x8a8f8c, false); q(3.6, 0.5, 0, 0.03, 0.05, 4, 0x8a8f8c, false); }
    tunnel(-24, -17.4, 13, 2.35, 11); tunnel(-24, -11.2, 13, 2.35, 29);
    /* 마당: 트랙터, 짐수레, 우물, 고구마 더미, 자루, 궤짝 */
    tractor(12.4, -5.4, 's', 0x9a3a24);
    { const q = K.here(9.4, -9.4, 'e'); q(0, 0.75, 0, 2.6, 0.14, 1.6, WOOD, true, T.wood); for (const s of [-0.78, 0.78]) q(0, 1.0, s, 2.6, 0.4, 0.05, 0x6a4f34, false, T.wood); q(0, 1.0, 0, 2.2, 0.36, 1.3, 0x7d3f2a, false, T.dirt); for (const s of [-0.85, 0.85]) q.wheel(0, 0.42, s, 0.42, 0.16); q(1.8, 0.6, 0, 1.0, 0.08, 0.08, DARK, false); }
    K.heap(5.6, -2.2, 3.6, 2.6, 0.95, 0x5e3a2e, T.stone);
    /* 바람개비 양수기: 멀리서도 농장을 알아보게 한다. 날개는 멈춰 있다 */
    { const x = K.X - 4, z = K.Z - 23, y = G.heightAt(x, z); K.lattice(x, y - 0.2, z, 1.3, 0.35, 9.2, 4, 0x7a6a4a); for (const a of [-1.15, 1.15]) for (const b of [-1.15, 1.15]) G.solid(x + a - 0.12, x + a + 0.12, y, y + 3, z + b - 0.12, z + b + 0.12); K.bx(T.wood, x, y + 7.4, z, 1.7, 0.12, 1.7, 0x6a4f34, false); K.bx(T.steel, x, y + 9.2, z + 0.1, 0.4, 0.4, 0.9, 0x4a5458, false); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832, b = a + 0.34, p = (t, r, o) => [x + Math.cos(t) * r, y + 9.2 + Math.sin(t) * r, z + 0.62 + o]; G.tex(T.steel); const w = [p(a, 0.35, 0), p(b, 0.35, 0.08), p(b - 0.02, 1.9, 0.22), p(a + 0.02, 1.9, 0)]; if (G.alive && G.alive.blade) G.alive.blade([x, y + 9.2, z + 0.62], [0, 0, 1], w, i === 7 ? 0x4a3d30 : i % 2 ? 0x74766f : 0x676b67, 1.4); else G.quad(w[0], w[1], w[2], w[3], i === 7 ? 0x5a4a3a : i % 2 ? 0x9a9c94 : 0x8a8f8a, true); } K.beam(T.steel, [x, y + 9.2, z - 0.2], [x, y + 9.2, z - 2.0], 0.08, 0x4a5458); G.quad([x, y + 8.8, z - 1.8], [x, y + 8.7, z - 3.0], [x, y + 9.9, z - 3.0], [x, y + 9.5, z - 1.8], 0x2f5a78, true); G.tex(T.plaster); K.beam(T.steel, [x, y, z], [x, y + 7.4, z], 0.08, 0x4a5458); G.tex(T.concrete); G.cyl(x + 3.1, y - 0.1, z + 0.4, 1.1, 1.1, 1.1, 10, 0x77786f); G.cyl(x + 3.1, y + 1.0, z + 0.4, 0.95, 0.95, 0.02, 10, 0x22444f); K.solidRound(x + 3.1, z + 0.4, 1.05, y, y + 1.0); K.beam(T.steel, [x, y + 1.3, z], [x + 2.4, y + 1.2, z + 0.4], 0.09, 0x4a5458); G.tex(T.plaster); } G.solid(X + 4.6, X + 6.6, Y, Y + 0.6, Z - 2.9, Z - 1.5); K.sacks(8.2, -1.4, true, 6, 0x9a8a62); K.sacks(3.4, -5.4, false, 5, 0x9a8a62); K.crates(15.8, 10.4); K.pallet(15.0, 2.2, 2, 0x8a6f48); K.pallet(25.6, 1.4, 1, 0x8a6f48);
    { G.tex(T.stone); G.cyl(X - 0.6, Y - 0.1, Z + 4.4, 1.05, 1.0, 0.95, 9, 0x5a5753); G.cyl(X - 0.6, Y + 0.86, Z + 4.4, 0.8, 0.8, 0.01, 9, 0x14191b); G.solid(X - 1.5, X + 0.3, Y, Y + 0.85, Z + 3.5, Z + 5.3); for (const s of [-1, 1]) bx(T.wood, X - 0.6 + s * 0.95, Y + 1.2, Z + 4.4, 0.12, 2.4, 0.12, 0x5a4632, false); const p = G.tex(T.roof); for (const s of [-1, 1]) G.quad([X - 1.9, Y + 2.95, Z + 4.4], [X + 0.7, Y + 2.95, Z + 4.4], [X + 0.7, Y + 2.3, Z + 4.4 + s * 1.0], [X - 1.9, Y + 2.3, Z + 4.4 + s * 1.0], 0x5b4a3a, true); G.tex(p); K.foot(X - 1.8, X + 0.6, Z + 3.4, Z + 5.4); }
    for (const j of [[-13.4, -4.2, 1], [-14.2, -4.6, 1.1], [-13.5, -5.4, 0.8], [-14.4, -5.7, 1]]) K.jar(j[0], j[1], j[2]); K.laundry(-13.6, -15.2, -13.6, -9.4 - 11); K.gas(6.7, -8.4, 2, 'e');
    /* 길가 직판대와 간판, 짐차 */
    K.stall(-7.5, 22.4, 's', 0xb98a2c, 0xc9c1a6, [0x7d3f2a, 0x6a3524, 0x8a4a30]); K.sign('섬 고구마 직판\n꿀맛 · 갓 캔 것', X - 11, Y + 1.7, Z + 22.2, 's', 2.2, 1.0, { bg: '#7a2f22', fg: '#ffe9b0', two: true }); for (const s of [-0.9, 0.9]) put(T.wood, X - 11 + s, Z + 22.2, 0.1, 2.2, 0.1, 0x5a4632, false);
    K.truck(2.8, 20, 'e', 0x3f6a4a, 0x7d3f2a); K.car(38.6, -11, 'n', 0x8a8b80, true);
    /* 밭: 검은 덮개 이랑, 둥근 건초, 허수아비, 고랑 끝의 광주리 */
    for (let i = 0; i < 7; i++) { const z = -57 + i * 4.1, a = (i % 3) * 2; bx(T.plaster, X - 13 + a, G.heightAt(X - 13 + a, Z + z) + 0.06, Z + z, 26 - a * 2, 0.3, 0.75, i % 2 ? 0x2c2d2c : 0x4a3524, false); for (let k = 0; k < 6; k++) G.plant('crop', X - 24 + k * 4.4 + a, Z + z, 1); }
    for (let i = 0; i < 4; i++) for (let k = 0; k < 7; k++) G.plant('crop', X - 41 + k * 4, Z + 12 + i * 3.6, 1);
    for (const r of [[-41, -16, 1], [-47, -9, 0], [-55, -17, 1], [-52, -2, 0], [-41, -3, 1], [-58, -8, 0]]) { const x = X + r[0], z = Z + r[1], y = G.heightAt(x, z); K.roll(T.grass, x, y + 0.72, z, 0.8, 1.3, !!r[2], 0x9f8340, 0x8a7036, 10); G.solid(x - (r[2] ? 0.65 : 0.7), x + (r[2] ? 0.65 : 0.7), y, y + 1.45, z - (r[2] ? 0.7 : 0.65), z + (r[2] ? 0.7 : 0.65)); }
    for (const s of [[-12, -42], [-30, 17.5]]) { const x = X + s[0], z = Z + s[1], y = G.heightAt(x, z); bx(T.wood, x, y + 1.0, z, 0.08, 2.0, 0.08, 0x5a4632, false); bx(T.wood, x, y + 1.45, z, 1.7, 0.08, 0.08, 0x5a4632, false); bx(T.plaster, x, y + 1.25, z, 0.55, 0.75, 0.26, 0x55706a, false); bx(T.plaster, x, y + 1.85, z, 0.28, 0.3, 0.28, 0xa08a62, false); G.cyl(x, y + 1.98, z, 0.42, 0.08, 0.26, 8, 0x8f7638); }
    G.clearings = (G.clearings || []).concat([{ x0: X - 64, x1: X - 30, z0: Z - 26, z1: Z + 7 }, { x0: X - 46, x1: X - 12, z0: Z + 8, z1: Z + 27 }, { x0: X - 32, x1: X + 9, z0: Z - 62, z1: Z - 27 }]);      // 갈아 놓은 밭: 숲의 나무가 들어서지 않는다
    /* 돌담: 밭 둘레와 마당. 군데군데 터졌다 */
    G.stone(X - 31, Z - 61, 26, true, 0, 0.9); G.stone(X + 1, Z - 61, 8, true, 0, 0.9); G.stone(X + 8.4, Z - 61, 20, false, 0, 0.9); G.stone(X + 8.4, Z - 36, 9, false, 0, 0.9); G.stone(X - 31.6, Z - 60, 12, false, 0, 0.9); G.stone(X - 31.6, Z - 42, 14, false, 0, 0.9); G.stone(X - 24, Z - 27.8, 16, true, 0, 0.9); G.stone(X - 2, Z - 27.8, 10, true, 0, 0.9);
    G.stone(X - 63, Z - 25, 24, true, 0, 0.9); G.stone(X - 63, Z - 14, 18, false, 0, 0.9); G.stone(X - 58, Z + 6, 14, true, 0, 0.9); G.stone(X - 45, Z + 9.4, 20, true, 0, 0.9); G.stone(X - 45, Z + 26, 32, true, 0, 0.8);
    F(-14, -1, -3.6, -1, 1.1); F(1.4, -1.6, 1.4, -1.0 - 5, 1.1); F(-12.6, 6.4, -12.6, 13, 1.0); F(7.6, -27.6, 7.6, -23.6, 1.2); F(30, -23, 18, -23, 1.1);
    for (const t of [[-33.6, -27, 1.1], [-34.4, 8, 1], [-9, 8.6, 0.9], [-20, 7.6, 1], [12.4, -31, 1], [16.6, 12.2, 0.8]]) G.plant(t[0] < -30 ? 'pine' : 'broad', X + t[0], Z + t[1], t[2]);
    for (const t of [[-3, 9.4], [1.4, 11.6], [-5.4, 13.6], [-0.8, 15.6]]) G.plant('mandarin', X + t[0], Z + t[1], 1);
    K.ash(-6, -14.9, 9, 1.8, 0.5); K.ash(22, -20.4, 7, 1.6, 0.45); K.ash(18, 9.6, 5, 1.4, 0.3);
    const p = [K.pole(7.4, 9.6, false), K.pole(-14.4, 16.6, false), K.pole(29.6, -26.4, false)]; K.wires(p[0], p[1], 0.9); K.wires(p[0], p[2], 1.4);
    K.loot(X - 24.6, Z - 17.4, 2); K.loot(X - 22, Z - 11.2, 0); K.loot(X - 6.4, Z + 20.8, 0); K.loot(X + 12.4, Z - 12.2, 0); K.loot(X - 11.6, Z - 43.6, 0); K.loot(X - 0.6, Z + 7, 0);
    G.carSpots.push({ x: X + 6.4, z: Z + 6, a: 0 }, { x: X + 35.6, z: Z + 6.2, a: 0.5 }, { x: X - 20, z: Z + 33.2, a: Math.PI / 2 });
  });

  /* ── 섬 분교 ──────────────────────────────────────────────── */
  K.paint.push(['school', 'rgb(90,0,0)', 1.5, 0, 5, 21, 27], ['school', 'rgb(0,0,200)', 0.6, -14, -9.2, 7, -3.6], ['school', 'rgb(0,0,190)', 0.6, 20, 0.6, 38, 7.4], ['school', 'rgb(0,0,80)', 0.8, -28, 19.5, -14, 27]);
  K.place('school', function () {
    const B = K.bld, X = K.X, Z = K.Z, Y = K.Y, bx = K.bx, put = K.put, F = K.fence, H = 3.1;
    /* 교사: 북쪽 복도에 교실이 줄지어 붙은 세 층. 가운데가 현관, 층계는 북서쪽 끝, 옥상까지 오른다 */
    const m = B({ x: -9, z: -14.5, w: 28, d: 11, n: 3, h: H, wall: 0xb3a27c, base: 0x7c7462, trim: 0x47655c, doors: [{ s: 's', c: 0, w: 2.6, h: 2.4 }, { s: 'e', c: -3.7, w: 1.5 }, { s: 'w', c: -3.1, w: 1.3 }], win: { sides: 'sn', gap: 3.4, w: 2.1, h: 1.45, sill: 0.85 }, stair: 'nw', furnish: false, loot: 0, use: 'school', roofC: 0x5b6461, extras: false });
    const pi = G.indoor(true), zc = Z - 16.9, z1 = Z - 9.26, W = 0xa9a08a, xs = [X - 22.74, X - 13.6, X - 4.4, X + 4.74];
    for (let f = 0; f < 3; f++) {
      const y = m.y + f * H, hh = H - 0.24;
      for (let i = 0; i < 3; i++) {
        const a = xs[i], b = xs[i + 1], c = (a + b) / 2, hall = f === 0 && i === 1;
        if (i) bx(T.plaster, a, y + hh / 2, (zc + z1) / 2, 0.14, hh, z1 - zc, W);
        if (hall) continue;                                  // 현관은 복도까지 트였다
        bx(T.plaster, (a + c - 0.6) / 2, y + hh / 2, zc, c - 0.6 - a, hh, 0.14, W); bx(T.plaster, (b + c + 0.6) / 2, y + hh / 2, zc, b - c - 0.6, hh, 0.14, W); bx(T.plaster, c, y + 2.15 + (hh - 2.15) / 2, zc, 1.2, hh - 2.15, 0.14, W);
        bx(T.plaster, c + 0.95, y + 2.3, zc - 0.1, 0.6, 0.22, 0.04, 0x2c5876, false);
        G.rooms.push({ cx: c, cz: (zc + z1) / 2, w: b - a, d: z1 - zc, h: H - 0.22, y: y, door: 'n', dw: 1.2, avoid: [], win: true, use: 'school', f: f });
        bx(T.plaster, a + 0.1, y + 1.5, (zc + z1) / 2, 0.05, 1.2, 3.6, 0x1f3a30, false);                                  // 칠판
      }
      for (let i = 0; i < 2; i++) bx(T.wood, X - 13.6 + i * 9.2, y + 0.5 + (f ? 0 : 0.06), zc - 0.32, 2.2, 1.0, 0.36, 0x6a5a42, true);     // 복도의 신발장
      if (f) { K.loot(xs[0] + 6.4, Z - 11.4, f > 1 ? 2 : 0, m.floorY(f)); K.loot(xs[2] + 2.6, Z - 11.2, 0, m.floorY(f)); }
    }
    bx(T.wood, X - 11.4, Y + 0.6, Z - 14, 0.5, 1.1, 2.4, 0x5a4632); bx(T.plaster, X - 6.4, Y + 0.95, Z - 14.6, 1.2, 1.8, 0.4, 0x55524a);
    G.indoor(pi);
    K.loot(xs[0] + 6.6, Z - 11.6, 0); K.loot(xs[2] + 6.8, Z - 11.6, 0); K.loot(X - 1, Z - 11.6, 2, m.top); K.vent(-3, -16.5, m.top); K.tank(1.6, -17, m.top, 0x2f5f86);
    K.sign('재오름 섬 분교', X - 9, m.y + 6.0, Z - 8.9, 's', 6.4, 0.95, { fg: '#24463f', back: 0, px: 96 });
    { const q = { id: 'clock2', px: 128, back: 0.1, draw: (g, w, h) => { g.fillStyle = '#ece6d2'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.fillStyle = '#26221c'; for (let i = 0; i < 12; i++) { g.save(); g.rotate((i / 12) * 6.2832); g.fillRect(-w * 0.02, -w * 0.44, w * 0.04, w * 0.1); g.restore(); } g.rotate(0.6); g.fillRect(-w * 0.025, -w * 0.28, w * 0.05, w * 0.32); g.rotate(2.2); g.fillRect(-w * 0.018, -w * 0.4, w * 0.036, w * 0.44); } }; K.sign('', X - 9, m.y + 9.0, Z - 8.86, 's', 1.5, 1.5, q); }
    for (const s of [-1, 1]) bx(T.stone, X - 9 + s * 2.1, Y + 1.5, Z - 7.4, 0.36, 3.0, 0.36, 0x7c7462); bx(T.concrete, X - 9, Y + 3.05, Z - 8.1, 5.2, 0.22, 2.0, 0x6d6a60);
    /* 급식소와 지붕 덮인 통로 */
    const c = B({ x: -20, z: -0.6, w: 10, d: 8.6, n: 1, h: 3.3, wall: 0x8c9a8a, base: 0x66705f, trim: 0x47655c, doors: [{ s: 'e', c: 1.4, w: 1.8 }, { s: 'n', c: 1.6 }], win: { sides: 'esw', w: 2.0, gap: 3.6 }, stair: false, roofC: 0x5b6461, parapet: 0.5, use: 'inn', loot: 2 });
    K.sign('급식소', X - 14.86, Y + 2.95, Z + 0.8, 'e', 1.9, 0.5, { bg: '#24463f', fg: '#f3efe2' });
    bx(T.ribbed, X - 18.4, Y + 2.75, Z - 6.95, 2.6, 0.1, 4.0, 0x3c5a52); for (const a of [-19.5, -17.3]) for (const b of [-8.6, -5.3]) bx(T.steel, X + a, Y + 1.35, Z + b, 0.09, 2.7, 0.09, STEEL, false); K.tank(-22.6, 1.6, c.top, 0xc29a34); K.crates(-15.6, -6.9);
    /* 체육관: 높은 창, 무대, 농구대, 계단 관람석 */
    const g = B({ x: 30, z: 16.4, w: 15, d: 17, n: 1, h: 6, wall: 0x7f8e95, base: 0x9a5a40, trim: 0x45555c, tex: T.plaster, roof: 'gable', roofC: 0x3d5f58, rh: 2.6, doors: [{ s: 'w', c: -4.6, w: 2.6, h: 2.6 }, { s: 'n', c: 2, w: 1.8 }, { s: 'e', c: 5.6, w: 1.5 }], win: { sides: 'we', sill: 3.4, h: 1.5, w: 2.4, gap: 4.1 }, furnish: false, loot: 0, chimney: false, use: 'school' });
    K.sign('강당 겸 체육관', X + 22.42, Y + 3.1, Z + 11.8, 'w', 3.6, 0.6, { bg: '#e3dcc6', fg: '#24463f' });
    { const p2 = G.indoor(true), y = g.y + 0.06, L = (a, b, w, d, col) => bx(T.plaster, X + a, y + 0.02, Z + b, w, 0.03, d, col, false);
      bx(T.wood, X + 30, y + 0.45, Z + 22.8, 12.4, 0.9, 3.4, 0x7a5a38); G.decks.push({ x0: X + 23.8, x1: X + 36.2, z0: Z + 21.1, z1: Z + 24.5, y: y + 0.9 }); G.steps(X + 24.6, Z + 19.7, 's', y, y + 0.9, 1.2, 0x6a4f34); for (const s of [-1, 1]) bx(T.plaster, X + 30 + s * 5.7, y + 2.9, Z + 21.2, 1.4, 4.0, 0.12, 0x6a2a24, false); bx(T.plaster, X + 30, y + 4.6, Z + 21.2, 12.4, 0.8, 0.14, 0x6a2a24, false); bx(T.wood, X + 33.4, y + 1.45, Z + 23.4, 0.7, 1.1, 0.5, 0x5a4632);
      for (let i = 0; i < 4; i++) bx(T.wood, X + 36.9 - i * 0.62, y + 0.22 * (4 - i), Z + 13.2, 0.62, 0.44 * (4 - i), 8.4, i % 2 ? 0x6d5a40 : 0x7a6648);
      L(29, 9.4, 11, 0.08, 0xd8d4c4); L(29, 19.4, 11, 0.08, 0xd8d4c4); L(23.5, 14.4, 0.08, 10, 0xd8d4c4); L(34.5, 14.4, 0.08, 10, 0xd8d4c4); L(29, 14.4, 11, 0.08, 0xd8d4c4);
      for (const s of [-1, 1]) { const z = 14.4 + s * 5.6; if (s < 0) { bx(T.steel, X + 29, y + 1.9, Z + z - 0.8, 0.16, 3.8, 0.16, STEEL); bx(T.plaster, X + 29, y + 3.5, Z + z - 0.3, 1.8, 1.1, 0.08, 0xd8d8cc, false); bx(T.steel, X + 29, y + 3.1, Z + z, 0.5, 0.05, 0.5, 0xa8502a, false); } }
      bx(T.plaster, X + 24.2, y + 0.3, Z + 17.4, 1.2, 0.6, 2.2, 0x2f5f86); bx(T.steel, X + 24.2, y + 0.5, Z + 9.4, 1.6, 1.0, 1.0, 0x5d666a); G.indoor(p2);
      K.loot(X + 32.6, Z + 22.4, 2); K.loot(X + 25.6, Z + 16, 0); K.loot(X + 36.2, Z + 11, 0, y + 0.88 + 0.44); }
    /* 교사 사택과 텃밭 */
    B({ x: -21, z: 13, w: 9, d: 7.4, n: 2, h: 2.8, wall: 0x7d97a3, base: 0x55524d, trim: 0x8b8775, roof: 'gable', roofC: 0x7a3b24, doors: [{ s: 'e', c: 1.4 }, { s: 's', c: -1 }], win: { sides: 'esw' }, stair: 'nw', use: 'home', keep: [0, 1] });
    for (let i = 0; i < 3; i++) { put(T.wood, X - 25 + i * 3.6, Z + 22.6, 2.6, 0.34, 4.4, 0x5a4632, false); put(T.dirt, X - 25 + i * 3.6, Z + 22.6, 2.4, 0.06, 4.2, 0x3d2b1c, false, 0.33); for (let k = 0; k < 3; k++) G.plant(i === 1 ? 'flower' : 'crop', X - 25 + i * 3.6, Z + 21.2 + k * 1.4, 0.9); }
    { const q = K.here(-13.6, 20, 's'); for (const a of [-0.3, 0.3]) for (const b of [-0.3, 0.3]) q(a, 0.6, b, 0.06, 1.2, 0.06, 0xb7b5a8, false, T.wood); q(0, 1.55, 0, 0.8, 0.7, 0.8, 0xb7b5a8, true, T.ribbed); q(0, 1.96, 0, 1.0, 0.1, 1.0, 0xa9a79a, false, T.wood); }      // 백엽상
    /* 운동장: 흰 줄, 골대, 구름사다리·미끄럼틀·그네, 구령대와 깃대 */
    { const y = Y + 0.05, ln = (x0, z0, x1, z1) => { const w = 0.07, ax = Math.abs(x1 - x0) > Math.abs(z1 - z0); K.face([X + x0 - (ax ? 0 : w), y, Z + z0 - (ax ? w : 0)], [X + x1 - (ax ? 0 : w), y, Z + z1 - (ax ? w : 0)], [X + x1 + (ax ? 0 : w), y, Z + z1 + (ax ? w : 0)], [X + x0 + (ax ? 0 : w), y, Z + z0 + (ax ? w : 0)], 0xc4c0b2, 0, 1, 0); };
      ln(3, 6.4, 19.6, 6.4); ln(3, 25.6, 19.6, 25.6); ln(3, 6.4, 3, 25.6); ln(19.6, 6.4, 19.6, 25.6); ln(3, 16, 19.6, 16); for (const s of [6.4, 22.4]) { ln(8, s === 6.4 ? 9.6 : 22.4, 14.6, s === 6.4 ? 9.6 : 22.4); ln(8, s, 8, s + 3.2); ln(14.6, s, 14.6, s + 3.2); }
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832, b = ((i + 1) / 14) * 6.2832, r = 2.6, w = 0.14; K.face([X + 11.3 + Math.cos(a) * r, y, Z + 16 + Math.sin(a) * r], [X + 11.3 + Math.cos(b) * r, y, Z + 16 + Math.sin(b) * r], [X + 11.3 + Math.cos(b) * (r - w), y, Z + 16 + Math.sin(b) * (r - w)], [X + 11.3 + Math.cos(a) * (r - w), y, Z + 16 + Math.sin(a) * (r - w)], 0xc4c0b2, 0, 1, 0); }
      for (const s of [[6.4, -1], [25.6, 1]]) { for (const a of [-2.2, 2.2]) { put(T.steel, X + 11.3 + a, Z + s[0], 0.11, 2.2, 0.11, 0xc4c0b2); K.beam(T.steel, [X + 11.3 + a, Y + 2.2, Z + s[0]], [X + 11.3 + a, Y + 0.05, Z + s[0] + s[1] * 1.1], 0.05, 0xa9a79a); } bx(T.steel, X + 11.3, Y + 2.25, Z + s[0], 4.5, 0.11, 0.11, 0xc4c0b2, false); for (let i = 0; i < 6; i++) K.beam(T.steel, [X + 9.3 + i * 0.8, Y + 2.2, Z + s[0]], [X + 9.3 + i * 0.8, Y + 0.05, Z + s[0] + s[1] * 1.1], 0.02, 0x8f9390); } }
    { const q = K.here(-1.6, 25.2, 's'); for (const a of [-1.4, 0, 1.4]) for (const b of [-1.0, 1.0]) q(a, 1.1, b, 0.07, 2.2, 0.07, 0x2f5f86, false); for (const h of [1.1, 2.18]) { for (const b of [-1, 1]) q(0, h, b, 2.8, 0.06, 0.06, 0x2f5f86, false); for (const a of [-1.4, -0.7, 0, 0.7, 1.4]) q(a, h, 0, 0.06, 0.06, 2.0, 0xb98a2c, false); } G.solid(...K.solidOf(q, 0, 2.2, 2.9, 2.1)); }
    { const q = K.here(-0.6, 18.8, 'e'); q(-0.9, 0.95, 0, 1.0, 1.9, 1.0, 0xb98a2c, true, T.wood); for (let i = 0; i < 4; i++) q(-1.5 - i * 0.28, 0.76 - i * 0.24, 0, 0.3, 1.52 - i * 0.46, 0.8, 0x2f5f86); K.beam(T.steel, q.pt(-0.4, 1.86, 0), q.pt(1.9, 0.12, 0), 0.62, 0x9aa09c, 0.06); }
    { const q = K.here(9.4, 30, 'w'); for (const b of [-2.6, 0, 2.6]) for (const a of [-0.9, 0.9]) K.beam(T.steel, q.pt(a, -0.2, b), q.pt(0, 2.5, b), 0.08, 0x6a7376); K.beam(T.steel, q.pt(0, 2.5, -2.6), q.pt(0, 2.5, 2.6), 0.09, 0x6a7376); for (const b of [-1.8, -0.8, 0.8, 1.8]) { K.wire(q.pt(0, 2.45, b - 0.2), q.pt(b * 0.1, 0.5, b - 0.2), 0, 0x3a3f42); K.wire(q.pt(0, 2.45, b + 0.2), q.pt(b * 0.1, 0.5, b + 0.2), 0, 0x3a3f42); q(b * 0.1, 0.48, b, 0.26, 0.05, 0.5, 0x6a4f34, false, T.wood); } }
    G.plat(X - 2.4, Z - 5.4, 4.4, 2.2, Y + 0.95, 0x7c7462, T.stone); G.steps(X - 5.9, Z - 5.4, 'e', Y, Y + 0.95, 1.6, 0x6d6a60); K.fence(-4.4, -6.4, -0.3, -6.4, 1.9, 0x7c7462, T.stone, 0.2);
    for (let i = 0; i < 3; i++) { G.tex(T.steel); G.cyl(X + 2.6 + i * 1.3, Y, Z - 6.8, 0.06, 0.035, 7.5 + (i === 1 ? 1 : 0), 6, 0xa9adaa); bx(T.roof, X + 3.2 + i * 1.3, Y + 6.9 + (i === 1 ? 1 : 0), Z - 6.8, 1.1, 0.7, 0.03, [0x2c5876, 0xb7b2a2, 0xb98a2c][i], false); }
    /* 동쪽 벽의 아이들 그림, 북동쪽 새싹관(유치원과 도서실) */
    K.sign('', X + 5.06, m.y + 4.6, Z - 12.6, 'e', 6.4, 4.8, { id: 'mural', px: 230, back: 0, draw: (g, w, h) => { const R = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x * w, y * h, a * w, b * h); }, O = (c, x, y, a, b) => { g.fillStyle = c; g.beginPath(); g.ellipse(x * w, y * h, a * w, b * h, 0, 0, 6.2832); g.fill(); }; R('#8fb0ba', 0, 0, 1, 0.55); R('#3f7a94', 0, 0.55, 1, 0.45); O('#e2b64a', 0.8, 0.2, 0.09, 0.12); g.fillStyle = '#5d7a52'; g.beginPath(); g.moveTo(0.05 * w, 0.56 * h); g.quadraticCurveTo(0.3 * w, 0.02 * h, 0.62 * w, 0.56 * h); g.fill(); for (let i = 0; i < 4; i++) R('#d9e2df', 0.05 + i * 0.25, 0.64 + (i % 2) * 0.12, 0.14, 0.02); O('#d98f3a', 0.3, 0.82, 0.08, 0.06); O('#e6dcc0', 0.72, 0.84, 0.1, 0.07); g.fillStyle = '#d98f3a'; g.beginPath(); g.moveTo(0.22 * w, 0.82 * h); g.lineTo(0.15 * w, 0.74 * h); g.lineTo(0.15 * w, 0.9 * h); g.fill(); g.fillStyle = '#e6dcc0'; g.beginPath(); g.moveTo(0.82 * w, 0.84 * h); g.lineTo(0.9 * w, 0.76 * h); g.lineTo(0.9 * w, 0.92 * h); g.fill(); O('#26343c', 0.35, 0.81, 0.01, 0.014); O('#26343c', 0.66, 0.83, 0.01, 0.014); for (let i = 0; i < 5; i++) { const x = 0.14 + i * 0.09; O('#e8c8a0', x, 0.42, 0.024, 0.034); R(['#c9702e', '#2f5a88', '#d9b44a', '#efe9d8', '#2f6a5c'][i], x - 0.026, 0.455, 0.052, 0.1); } g.strokeStyle = '#efe9d8'; g.lineWidth = w * 0.02; g.strokeRect(0, 0, w, h); } });
    { const b = K.stoop(B({ stoop: true, x: 31, z: -20.6, w: 13, d: 8, n: 2, h: 3.0, wall: 0xb5a05e, base: 0x5f7a86, trim: 0x47655c, doors: [{ s: 's', c: -2, w: 1.8 }, { s: 'w', c: 1 }], win: { sides: 'sew', gap: 3.5, w: 2.0 }, stair: 'ne', use: ['school', 'office'], split: true, keep: [1], roofC: 0x5b6461 }), [{ s: 's', c: -2, w: 1.8 }, { s: 'w', c: 1 }]); K.sign('새싹관 · 도서실', X + 32.4, b.y + 2.95, Z - 16.56, 's', 3.6, 0.6, { bg: '#24463f', fg: '#ffe27a' }); for (let i = 0; i < 4; i++) { const x = X + 26 + i * 3.4; G.tex(T.plaster); G.cyl(x, b.y + 4.5, Z - 16.55, 0.5, 0.5, 0.02, 8, 0xd9b44a); } G.tex(T.plaster); K.vent(33, -22, b.top); K.planter(35.4, -15.9, 3, 0.8); K.bench(27, -15.6, 's'); }
    /* 모래밭, 시소, 반쯤 묻은 타이어, 연단과 가로막이 */
    { for (const w of [[-3.4, 12.6, 4.2, 0.24], [-3.4, 15.4, 4.2, 0.24], [-5.4, 14, 0.24, 3], [-1.4, 14, 0.24, 3]]) put(T.wood, X + w[0], Z + w[1], w[2], 0.3, w[3], 0x6a4f34, false); put(T.dirt, X - 3.4, Z + 14, 3.8, 0.12, 2.6, 0x9a8a62, false); K.heap(-3.0, 14.2, 1.4, 1.2, 0.4, 0xa08f66, T.dirt); const q = K.here(14.2, 29.8, 'e'); K.beam(T.wood, q.pt(-1.7, 0.2, 0), q.pt(1.7, 0.95, 0), 0.32, 0xb98a2c, 0.08); q(0, 0.3, 0, 0.3, 0.6, 0.4, 0x2f5f86, false); for (let i = 0; i < 7; i++) K.roll(T.plaster, X + 4.6 + i * 0.95 - 0.4, Y + 0.12, Z + 28.9, 0.42, 0.24, true, 0x1f2224, [0xb98a2c, 0x2f5f86, 0xb7b2a2][i % 3], 10); }
    K.sandbags(4.4, 11.4, 'e'); K.sandbags(18.4, 20.8, 'w'); K.pallet(16.4, 8.8, 2, 0x5f6a5c); K.crates(6.4, 22.6);
    /* 돌계단 관람석, 책 읽는 아이 돌상, 사방치기 그림, 운동회 줄 */
    for (let i = 0; i < 3; i++) put(T.concrete, X + 17.4, Z + 5.2 - i * 0.72, 6.4, 0.46 * (i + 1), 0.72, i % 2 ? 0x7c7a70 : 0x86847a); put(T.concrete, X + 17.4, Z + 2.96, 6.4, 1.95, 0.26, 0x7a786e); K.sign('푸른 꿈 튼튼한 몸', X + 17.4, Y + 1.72, Z + 2.8, 'n', 4.6, 0.42, { bg: '#24463f', fg: '#f3efe2', back: 0.03 });
    { const q = K.here(-9.4, -4.9, 's'); q(0, 0.45, 0, 1.3, 0.9, 1.3, 0x7c7462, true, T.stone); q(0, 0.95, 0, 1.0, 0.12, 1.0, 0x8c8a80, false, T.concrete); q(-0.1, 1.2, 0, 0.5, 0.4, 0.6, 0x9a988c, true, T.concrete); q(0.24, 1.36, 0, 0.3, 0.14, 0.5, 0x9a988c, false, T.concrete); q(-0.16, 1.68, 0, 0.3, 0.6, 0.44, 0xa4a296, false, T.concrete); q(0.16, 1.62, 0, 0.28, 0.05, 0.4, 0xb5b1a0, false, T.concrete); const p = q.pt(-0.12, 1.96, 0); G.tex(T.concrete); G.cyl(p[0], p[1], p[2], 0.13, 0.19, 0.17, 8, 0xa4a296); G.cyl(p[0], p[1] + 0.17, p[2], 0.19, 0.1, 0.18, 8, 0x8e8c82); G.tex(T.plaster); }
    K.sign('', X - 2.6, Y + 0.045, Z + 8.6, 'u', 1.8, 3.6, { id: 'hop', px: 200, draw: (g, w, h) => { g.strokeStyle = g.fillStyle = '#cfc9b6'; g.lineWidth = w * 0.035; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold ' + w * 0.24 + 'px sans-serif'; const c = h / 6.2, B = (a, y, k, t) => { g.strokeRect(w * a, y * c, w * k, c); g.fillText(t, w * (a + k / 2), (y + 0.54) * c); }; [[0.3, 5.1, 0.4, '1'], [0.3, 4.1, 0.4, '2'], [0.1, 3.1, 0.4, '3'], [0.5, 3.1, 0.4, '4'], [0.3, 2.1, 0.4, '5'], [0.1, 1.1, 0.4, '6'], [0.5, 1.1, 0.4, '7'], [0.3, 0.1, 0.4, '8']].forEach((e) => B(...e)); } });
    K.flags([X + 3.9, Y + 7.9, Z - 6.8], [X + 22.6, Y + 5.9, Z + 9.6], 1.6, 24); K.flags([X + 2.6, Y + 6.9, Z - 6.8], [X - 16.4, Y + 5.4, Z + 11], 1.4, 24); K.sign('가을 운동회', X + 22.46, Y + 5.42, Z + 17.4, 'w', 5.4, 0.72, { bg: '#e6dcc0', fg: '#2c5876', back: 0.02 });
    for (const p of [[0, -14.98, 3.4, 'e'], [2, -14.98, -3.4, 'e'], [3, 22.48, 15.2, 'w'], [4, -16.48, 10.8, 'e']]) K.poster(p[0], p[1], p[2], p[3]);
    /* 교문, 통학 버스, 자전거 두는 곳, 담과 나무 */
    for (const a of [10.2, 21.6]) { put(T.stone, X + a, Z - 14.2, 0.9, 2.5, 0.9, 0x6d6a60); put(T.concrete, X + a, Z - 14.2, 1.1, 0.16, 1.1, 0x8a8778, false, 2.5); } K.sign('재오름\n섬 분교', X + 10.2, Y + 1.6, Z - 14.68, 'n', 0.74, 1.1, { bg: '#5a3f28', fg: '#f3e6bf', back: 0.03 }); F(5.6, -14.2, 9.6, -14.2, 1.5, 0x6d6a60); F(22.2, -14.2, 26.4, -14.2, 1.2, 0x6d6a60);
    K.bus(32.5, -8.7, 'e', 0xb58a2a, 0x3a4246); K.sign('어린이 통학 버스', X + 32.5, Y + 2.72, Z - 7.44, 's', 3, 0.3, { fg: '#22262a', back: 0 });
    { const q = K.here(8, -17.6, 'e'); q(0, 2.1, 0, 2.0, 0.08, 4.4, 0x3c5a52, false, T.ribbed); for (const b of [-2, 2]) q(-0.8, 1.05, b, 0.08, 2.1, 0.08, STEEL, false); for (let i = 0; i < 4; i++) { const b = -1.5 + i; for (const a of [-0.5, 0.5]) { const p = q.pt(a, 0.34, b); K.roll(T.steel, p[0], p[1], p[2], 0.33, 0.05, !q.ax, 0x2a2d2f, 0x4a5054); } K.beam(T.steel, q.pt(-0.5, 0.36, b), q.pt(0.1, 0.8, b), 0.05, [0x9a3a24, 0x2f5f86, 0xb98a2c, 0x3f6a4a][i]); K.beam(T.steel, q.pt(0.5, 0.36, b), q.pt(0.3, 0.95, b), 0.05, [0x9a3a24, 0x2f5f86, 0xb98a2c, 0x3f6a4a][i]); } G.solid(...K.solidOf(q, 0, 0.8, 1.5, 3.6)); }
    F(-28, -22.6, 2, -22.6, 1.3, 0x6d6a60); F(-28, -22.6, -28, -9, 1.3, 0x6d6a60); F(-28, -3, -28, 9, 1.2, 0x6d6a60); F(4, 27.8, 21.6, 27.8, 0.9, 0x6d6a60); F(-26.6, 27.4, -16.8, 27.4, 0.8, 0x6d6a60); F(21.4, 0.4, 21.4, 7, 0.9, 0x6d6a60); F(-14.6, 6.4, -9, 6.4, 1.0, 0x6d6a60);
    K.planter(-14.6, -7.6, 4, 0.9); K.planter(-3.4, -8, 3.4, 0.8); K.bench(1.2, 9.4, 'e'); K.bench(1.2, 22.6, 'e'); K.car(24.4, 3.2, 'e', 0x55706a); K.car(-9.8, 9.8, 's', 0x8a8b80); K.pallet(39.4, 12, 2, 0x5f6a5c); K.crates(21.2, 26.2); K.bins(-14.2, 3.6, 'e'); K.gas(-25.4, -2, 3, 'w'); K.drum(38.6, 20.4, 0x2f4f6a);
    for (const t of [[-26, -25, 1], [-14, -25.4, 1.1], [0, -25, 1], [22, 27.4, 1], [40.6, 25.6, 1.1], [23.6, -17, 1], [-12.4, 24.4, 0.9]]) G.plant('broad', X + t[0], Z + t[1], t[2]); for (const t of [[-13.2, -5.2], [6.4, -8.6], [-26.2, 9.6]]) G.plant('camellia', X + t[0], Z + t[1], 1);
    K.ash(-9, -21, 14, 1.8, 0.5); K.ash(39, 16, 1.6, 9, 0.5); K.ash(12, 27, 10, 1.4, 0.35); K.ash(-20, 4.6, 7, 1.3, 0.3);
    K.sign('천천히\n어린이 보호', X + 22.8, Y + 1.9, Z - 11, 's', 1.0, 0.8, { bg: '#c99a2e', fg: '#22262a', two: true }); put(T.steel, X + 22.8, Z - 11, 0.06, 2.3, 0.06, STEEL, false);
    K.loot(X - 6.6, Z + 24.6, 0); K.loot(X + 32, Z - 10.8, 0); K.loot(X + 12, Z + 20.4, 0);
    G.carSpots.push({ x: X + 29.8, z: Z + 2.8, a: Math.PI / 2 }, { x: X + 7.6, z: Z + 3.6, a: Math.PI / 2 }, { x: X - 13.4, z: Z + 13.4, a: 0.5 });
  });

  /* ── 야영지 ──────────────────────────────────────────────── */
  /* 두 사람 천막: 앞이 트인 삼각 지붕. 들어가 엎드릴 수 있다 */
  function tent(x, z, dir, c, c2) {
    const q = K.here(x, z, dir), p = G.tex(T.plaster), L = 1.7, h = 1.95, w = 1.45;
    for (const s of [-1, 1]) { G.quad(q.pt(-L, h, 0), q.pt(L, h, 0), q.pt(L, 0.02, s * w), q.pt(-L, 0.02, s * w), s > 0 ? c : c2, true); G.quad(q.pt(L, h, 0), q.pt(L + 0.75, 1.5, s * 0.1), q.pt(L + 0.55, 0.05, s * (w + 0.35)), q.pt(L, 0.02, s * w), c2, true); }
    G.quad(q.pt(-L, h, 0), q.pt(-L, 0.02, w), q.pt(-L, 0.02, 0), q.pt(-L, 0.02, -w), c, true); G.quad(q.pt(-L, 0.03, -w), q.pt(L, 0.03, -w), q.pt(L, 0.03, w), q.pt(-L, 0.03, w), 0x3a4038, true); G.tex(p);
    q(-0.4, 0.12, -0.55, 1.9, 0.18, 0.62, 0x7d3f2a, false, T.plaster); q(-1.1, 0.24, -0.55, 0.4, 0.12, 0.5, 0xa9a79a, false, T.plaster);
    for (const s of [-1, 1]) { const e = q.pt(0, 0.6, s * 1.12), a = q.ax ? L : 0.3, b = q.ax ? 0.3 : L; G.solid(e[0] - a, e[0] + a, e[1] - 0.6, e[1] + 0.25, e[2] - b, e[2] + b); K.wire(q.pt(-L, h, 0), q.pt(-L - 1.2, 0, 0), 0, 0x8f8a7a, 0.03); }
    const f = q.pt(0, 0, 0); K.foot(f[0] - 1.7, f[0] + 1.7, f[2] - 1.7, f[2] + 1.7);
  }
  /* 캠핑차: 둥근 등과 볕 가리개 */
  function camper(x, z, dir, c, c2) {
    const q = K.here(x, z, dir);
    q(0, 1.0, 0, 5.0, 1.2, 2.0, c); q(-0.1, 1.95, 0, 4.7, 0.75, 1.86, c2); q(-0.3, 2.42, 0, 3.4, 0.22, 1.6, c, false); q(0, 1.42, 0, 5.03, 0.1, 2.04, 0xb7b2a2, false); q(2.38, 1.9, 0, 0.1, 0.6, 1.7, 0x1d2b33, false); for (const a of [-1.5, 0, 1.4]) q(a, 1.95, 0, 0.95, 0.5, 1.9, 0x1d2b33, false); q(2.52, 0.6, 0, 0.12, 0.2, 1.9, DARK, false); for (const b of [-0.7, 0.7]) q(2.53, 1.0, b, 0.06, 0.26, 0.26, 0xd8d2b8, false);
    for (const a of [-1.6, 1.6]) for (const b of [-0.92, 0.92]) q.wheel(a, 0.36, b, 0.37, 0.22);
    const p = G.tex(T.plaster); G.quad(q.pt(-1.9, 2.3, 1.0), q.pt(1.1, 2.3, 1.0), q.pt(1.1, 2.0, 3.1), q.pt(-1.9, 2.0, 3.1), 0xb98a2c, true); G.tex(p); for (const a of [-1.85, 1.05]) q(a, 1.0, 3.05, 0.05, 2.0, 0.05, STEEL, false);
  }
  const table = (x, z, dir) => { const q = K.here(x, z, dir); q(0, 0.72, 0, 0.8, 0.07, 1.9, WOOD, true, T.wood); for (const a of [-0.68, 0.68]) q(a, 0.42, 0, 0.28, 0.06, 1.9, 0x6a4f34, false, T.wood); for (const b of [-0.65, 0.65]) q(0, 0.36, b, 1.5, 0.08, 0.1, 0x5a4632, false, T.wood); };

  K.place('camp', function () {
    const B = K.bld, X = K.X, Z = K.Z, Y = K.Y, bx = K.bx, put = K.put;
    const lo = B({ x: -5, z: -16.4, w: 10.5, d: 7, n: 2, h: 2.8, wall: 0x6f5135, base: 0x5b4630, trim: 0x36524a, tex: T.wood, roof: 'gable', roofC: 0x36524a, doors: [{ s: 's', c: 1.6 }, { s: 'e', c: 1.2 }], win: { sides: 'sew', gap: 3.2 }, stair: 'nw', use: ['shop', 'inn'], keep: [0, 1] });
    K.sign('솔바람 야영장', X - 6.6, Y + 2.95, Z - 12.7, 's', 3.6, 0.62, { bg: '#5a3f28', fg: '#f3e6bf', bd: '#c9a24a' });
    G.plat(X - 5, Z - 12.1, 9.6, 1.6, lo.y + 0.02, 0x5f4a34, T.wood); G.steps(X - 2.4, Z - 10.4, 'n', Y, lo.y, 1.8, 0x6a4f34); for (const a of [-9.6, -5.2, -0.4]) bx(T.wood, X + a, lo.y + 1.3, Z - 11.4, 0.13, 2.6, 0.13, 0x5a4632, false); { const p = G.tex(T.roof); G.quad([X - 10, lo.y + 2.85, Z - 12.9], [X, lo.y + 2.85, Z - 12.9], [X, lo.y + 2.5, Z - 11], [X - 10, lo.y + 2.5, Z - 11], 0x36524a, true); G.tex(p); }
    B({ x: -14.6, z: 3.4, w: 6.6, d: 5.2, n: 1, h: 2.8, wall: 0x5f8580, base: 0x4a5a58, trim: 0x9b977f, doors: [{ s: 'e', c: 0.8, w: 1.2 }, { s: 'w', c: -0.8, w: 1.2 }], win: { sides: 'ns', sill: 1.5, h: 0.7, w: 1.8, gap: 3 }, stair: false, parapet: 0.4, use: 'bare' });
    K.sign('씻는 곳', X - 11.24, Y + 2.5, Z + 4.2, 'e', 1.3, 0.38, { bg: '#e3dcc6', fg: '#22507a', back: 0.03 }); K.tank(-16.2, 4.4, Y + 2.86, 0x2f5f86); bx(T.concrete, X - 14.6, Y + 0.45, Z + 6.5, 4.6, 0.9, 0.7, CONC); bx(T.steel, X - 14.6, Y + 0.93, Z + 6.5, 4.0, 0.06, 0.5, 0x4a5458, false);
    /* 통나무집 셋: 처마 깊은 박공, 앞 툇마루 */
    for (const c of [[10.6, 4.4, 'w', 0x7a5a3a, 0x7a3b24], [10.4, 12.6, 'w', 0x6a4c30, 0x3e484d], [-15.4, 13.6, 'e', 0x74563a, 0x36524a]]) {
      const w = c[2] === 'w' ? -1 : 1, b = B({ x: c[0], z: c[1], w: 5.6, d: 6, n: 1, h: 2.6, wall: c[3], trim: 0xa39678, tex: T.wood, roof: 'gable', roofC: c[4], rh: 2.0, doors: [{ s: c[2], c: -1.2, w: 1.2, h: 2.1 }], win: { sides: 'we', gap: 2.8, w: 1.2, h: 1.1 }, use: 'home', extras: false, canopy: false });
      bx(T.wood, X + c[0] + w * 3.4, b.y - 0.16, Z + c[1], 1.2, 0.34, 5.6, 0x5f4a34); G.decks.push({ x0: X + c[0] + w * 3.4 - 0.6, x1: X + c[0] + w * 3.4 + 0.6, z0: Z + c[1] - 2.8, z1: Z + c[1] + 2.8, y: b.y + 0.01 }); for (const s of [-2.6, 2.6]) bx(T.wood, X + c[0] + w * 3.9, b.y + 1.2, Z + c[1] + s, 0.12, 2.4, 0.12, 0x5a4632, false);
    }
    /* 큰 원뿔 천막: 멀리서도 보이는 이 야영지의 표시. 서쪽이 트여 안으로 들어간다 */
    { const cx = X - 5.4, cz = Z + 13.6, y = G.heightAt(cx, cz), R = 3.5, h = 6.4, n = 10, p = G.tex(T.plaster), at = (i, t) => { const a = (i / n) * 6.2832 - 1.57; return [cx + Math.cos(a) * R * (1 - t * 0.94), y + h * t, cz + Math.sin(a) * R * (1 - t * 0.94)]; };
      for (let i = 0; i < n; i++) { const door = i === n - 1 || i === 0; for (const s of [[0, 0.36], [0.36, 0.62], [0.62, 1]]) { if (door && s[0] === 0) continue; G.quad(at(i, s[0]), at(i + 1, s[0]), at(i + 1, s[1]), at(i, s[1]), s[0] === 0.36 ? 0x9a4a26 : i % 2 ? 0xa8976e : 0x9b8a62, true); } }
      for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3; K.beam(T.wood, [cx - Math.cos(a) * 0.3, y + h * 0.9, cz - Math.sin(a) * 0.3], [cx + Math.cos(a) * 0.55, y + h + 1.1, cz + Math.sin(a) * 0.55], 0.08, 0x4a3828); } G.tex(p);
      for (const s of [[-3.2, -1.9, -1.6, 1.6], [1.9, 3.2, -1.6, 1.6], [-2.4, -1.4, -2.7, -1.6], [1.4, 2.4, -2.7, -1.6], [-2.6, 2.6, 1.6, 3.0]]) G.solid(cx + s[0], cx + s[1], y, y + 1.7, cz + s[2], cz + s[3]);
      G.cyl(cx, y, cz, 0.6, 0.6, 0.02, 9, 0x2a2420); K.foot(cx - 3.2, cx + 3.2, cz - 3.2, cz + 3.2); K.loot(cx + 0.9, cz + 0.5, 2); }
    /* 무대: 마루와 뒷막, 조명 틀 */
    { const y = Y + 0.7, cx = X + 2.6, cz = Z + 15.4; G.plat(cx, cz, 5.6, 3.4, y, 0x7a5a38, T.wood); G.steps(X - 0.9, cz, 'e', Y, y, 1.6, 0x6a4f34); for (const s of [-1, 1]) { bx(T.steel, cx + s * 2.7, y + 1.7, cz + 1.5, 0.16, 3.4, 0.16, 0x4a5458); bx(T.steel, cx + s * 2.7, y + 1.7, cz - 1.5, 0.16, 3.4, 0.16, 0x4a5458, false); bx(T.steel, cx + s * 2.7, y + 3.4, cz, 0.16, 0.16, 3.2, 0x4a5458, false); bx(T.plaster, cx + s * 2.2, y + 0.6, cz - 1.1, 0.7, 1.2, 0.6, 0x24282b); } bx(T.steel, cx, y + 3.4, cz - 1.5, 5.6, 0.16, 0.16, 0x4a5458, false); bx(T.plaster, cx, y + 1.7, cz + 1.56, 5.3, 3.0, 0.08, 0x2c4a5a); K.sign('별밤 노래 마당', cx, y + 2.2, cz + 1.46, 'n', 4.2, 0.9, { fg: '#ffe27a', back: 0 }); for (const a of [-1.6, 0, 1.6]) bx(T.plaster, cx + a, y + 3.2, cz - 1.5, 0.3, 0.26, 0.34, 0xd8c890, false); }
    /* 모닥불 자리와 통나무 걸상, 줄에 매단 등 */
    { const cx = X - 1.6, cz = Z + 4.6; G.tex(T.stone); G.cyl(cx, Y - 0.02, cz, 1.0, 0.85, 0.34, 9, 0x55524e); G.cyl(cx, Y + 0.24, cz, 0.62, 0.5, 0.12, 7, 0x211c19); G.tex(T.wood); for (let i = 0; i < 3; i++) K.beam(T.wood, [cx + Math.cos(i * 2.1) * 0.55, Y + 0.3, cz + Math.sin(i * 2.1) * 0.55], [cx - Math.cos(i * 2.1) * 0.1, Y + 0.95, cz - Math.sin(i * 2.1) * 0.1], 0.13, 0x33241a);
      for (const l of [[-2.6, 0, false], [2.6, 0.3, false], [0, -2.6, true], [0.2, 2.6, true]]) { bx(T.wood, cx + l[0], Y + 0.21, cz + l[1], l[2] ? 2.1 : 0.42, 0.42, l[2] ? 0.42 : 2.1, 0x5f4530); }
      const P4 = [[-7.2, 0.6], [5.6, -0.6], [6.2, 9.6], [-8.2, 9.2]].map((q) => { const x = X + q[0], z = Z + q[1], y = G.heightAt(x, z); bx(T.wood, x, y + 1.7, z, 0.12, 3.4, 0.12, 0x5a4632); return [x, y + 3.3, z]; }); for (let i = 0; i < 4; i++) { const a = P4[i], b = P4[(i + 1) % 4]; K.wire(a, b, 0.6, 0x24282b); for (let k = 1; k < 6; k++) { const t = k / 6; bx(T.plaster, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 2.4 * t * (1 - t) - 0.1, a[2] + (b[2] - a[2]) * t, 0.13, 0.17, 0.13, 0xe6c878, false); } } }
    /* 천막과 캠핑차, 식탁 */
    tent(4.4, 1.0, 'w', 0x9a5a26, 0x8a4c20); tent(-7.6, 7.6, 'e', 0x2c5876, 0x264c66); tent(4.8, 9.4, 'w', 0x5f6a3a, 0x515a32); tent(-20.6, -9.2, 'e', 0xa8892f, 0x927628); tent(18.3, -8.2, 'w', 0x2f5a4e, 0x284d43);
    camper(6.6, -14.8, 'w', 0x2c5876, 0xb3ab94); camper(-22.6, 4.6, 'n', 0x9a5a26, 0xb3ab94); K.car(14.8, 18, 'n', 0x55706a);
    table(-10.4, 0.8 - 1.4, 'e'); table(1.8, -1.6, 'n'); table(3.2, -19.6, 'e'); table(-20.2, 8.4, 'e');
    /* 망루: 전망 마루(통나무 기둥 넷). 층계를 돌아 오른다 */
    { const cx = X + 21.6, cz = Z + 3, y0 = G.heightAt(cx, cz), y = Y + 3.5; for (const a of [-1.5, 1.5]) for (const b of [-1.5, 1.5]) bx(T.wood, cx + a, (y0 - 0.4 + y + 2.4) / 2, cz + b, 0.22, y + 2.4 - y0 + 0.4, 0.22, 0x5a4632); bx(T.wood, cx, y - 0.1, cz, 3.5, 0.2, 3.5, 0x7a5a3a); G.tex(T.wood); G.ceil(cx, y - 0.2, cz, 3.5, 3.5, 0x4a3828); for (const s of [[0, -1.7, 3.5, 0.1], [1.7, 0, 0.1, 3.5], [0, 1.7, 3.5, 0.1]]) bx(T.wood, cx + s[0], y + 0.5, cz + s[1], s[2], 0.9, s[3], 0x6a4f34); G.tex(T.roof); G.cyl(cx, y + 2.3, cz, 2.9, 0.1, 1.3, 4, 0x36524a, Math.PI / 4); G.solid(cx - 1.9, cx + 1.9, y + 2.3, y + 2.8, cz - 1.9, cz + 1.9); K.beam(T.wood, [cx - 1.5, y0, cz + 1.5], [cx + 1.5, y - 0.3, cz + 1.5], 0.1, 0x5a4632); K.beam(T.wood, [cx + 1.5, y0, cz + 1.5], [cx + 1.5, y - 0.3, cz - 1.5], 0.1, 0x5a4632);
      const n = 13, x0 = cx - 1.75, y1 = G.heightAt(x0 - n * 0.3, cz - 0.9); for (let i = 0; i < n; i++) { const t = y1 + ((y - y1) * (n - i)) / (n + 0.6); bx(T.wood, x0 - (i + 0.5) * 0.3, t - 0.07, cz - 0.9, 0.32, 0.14, 1.1, i % 2 ? 0x7a5a3a : 0x6a4f34); } K.beam(T.wood, [x0, y - 0.35, cz - 0.4], [x0 - n * 0.3, y1 - 0.1, cz - 0.4], 0.08, 0x4a3828, 0.26); K.beam(T.wood, [x0, y - 0.35, cz - 1.4], [x0 - n * 0.3, y1 - 0.1, cz - 1.4], 0.08, 0x4a3828, 0.26); K.loot(cx + 0.7, cz + 0.6, 2, y); K.foot(cx - 1.7, cx + 1.7, cz - 1.7, cz + 1.7); }
    K.crates(-12.6, -12.4); K.crates(15.8, 8.4); K.pallet(-11.4, -17, 2); K.sacks(-0.2, -11.8, true, 5); K.gas(0.62, -17.75, 2, 'e'); K.bins(-9.4, -9.2 - 3, 's'); K.laundry(-19, 0.2, -19, 4.4); K.drum(8.2, 7.9, 0x3a4246); K.drum(-18.6, 9.4, 0x2f4f6a);
    { const q = K.here(-12, 9.6, 's'); for (const b of [-0.4, 0.4]) { const p = G.tex(T.plaster), z = b; G.quad(q.pt(-2, 0.75, z), q.pt(0, 0.45, z - 0.3), q.pt(2, 0.75, z), q.pt(0, 0.45, z + 0.3), b > 0 ? 0xa8892f : 0x9a4a26, true); G.quad(q.pt(-2, 0.75, z), q.pt(0, 0.8, z - 0.32), q.pt(0, 0.45, z - 0.3), q.pt(-1, 0.6, z - 0.2), 0x7a5a3a, true); G.tex(p); } for (const a of [-1, 1]) q(a, 0.25, 0, 0.1, 0.5, 1.7, 0x5a4632, false, T.wood); G.solid(...K.solidOf(q, 0, 0.7, 3.4, 1.4)); }      // 뒤집어 둔 쪽배
    K.sign('불조심 · 재는 묻고 가세요', X - 10.8, Y + 1.5, Z - 9.4 - 3.2, 's', 1.9, 0.5, { bg: '#5a3f28', fg: '#f3e6bf', two: true }); put(T.wood, X - 10.8, Z - 12.6, 0.1, 1.4, 0.1, 0x5a4632, false);
    for (const t of [[-18.6, -4.4 - 9, 1.1], [13, -17, 1], [20.4, 9.4, 1], [-20, 13, 1.1], [0.8, 20.4, 1], [-11.4, 19, 1.1], [20, -3.4, 1]]) G.plant('pine', X + t[0], Z + t[1], t[2]);
    K.ash(-5, -20.4, 7, 1.4, 0.4); K.ash(-14.6, 0.3, 4.4, 1.0, 0.25);
    K.loot(X + 4, Z + 1, 0); K.loot(X - 7.2, Z + 7.6, 0); K.loot(X + 3.6, Z + 14.6, 0); K.loot(X + 6.2, Z - 12.4, 0); K.loot(X - 20.2, Z - 9.2, 0); K.loot(X - 19.6, Z + 6.4, 0);
    G.carSpots.push({ x: X + 2.7, z: Z - 5.1, a: Math.PI / 2 }, { x: X - 15.6, z: Z - 9.6, a: 1.2 });
  });
})();
