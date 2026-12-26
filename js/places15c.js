/* 잿빛 고리 · places15c — 농사짓던 곳 넷의 마당 살림. 빈 흙마당을 사람 살던 자리로 채운다:
   목장의 바람개비 펌프(흰 꽃잎 날개가 천천히 돈다)와 편자 대장간, 온실의 모종 장터와 급수지, 방앗간의 연자방아와 멍석, 과수원 길가의 귤 판매대 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, K = G.k15, C = K.C, F = K.face;
  const TEAL = 0x2f5560, ORANGE = 0xd9742b;
  const at = (id) => { const L = K.at(G.poiById[id]); L.r = G.mulberry(id.length * 977 + 31); L.in0 = (fn) => { const p = G.indoor(true); fn(); G.indoor(p); }; return L; };
  /* 천막: 기둥 넷과 줄무늬 천(두 빛깔이 번갈아 간다). 앞이 z가 큰 쪽(f = 1) 또는 작은 쪽(-1) */
  const awning = (L, x, z, w, d, h, f, c1, c2) => {
    const g = L.g(x, z), n = Math.round(w / 0.62), st = w / n, p = G.tex(T.wood);
    for (const a of [-1, 1]) for (const b of [-1, 1]) L.a(x + a * (w / 2 - 0.12), g - 0.2, z + b * (d / 2 - 0.12), 0.09, h + 0.2 + (b === f ? -0.28 : 0.14), 0.09, C.OLDW, b !== f);
    G.tex(T.plaster);
    const X = L.X + x - w / 2, za = L.Z + z - (f * d) / 2, zb = L.Z + z + (f * (d + 0.5)) / 2, ya = g + h + 0.16, yb = g + h - 0.3;
    for (let i = 0; i < n; i++) { const a = X + i * st, b = a + st, c = i % 2 ? c1 : c2; G.quad([a, ya, za], [b, ya, za], [b, yb, zb], [a, yb, zb], c, true); G.quad([a, yb, zb], [b, yb, zb], [b, yb - 0.26, zb + f * 0.02], [a, yb - 0.26, zb + f * 0.02], c, true); }
    G.tex(p);
  };
  const table = (L, x, z, w, d, c) => { const p = G.tex(T.wood); L.b(x, 0.78, z, w, 0.07, d, c || 0x9a7a4e); for (const a of [-1, 1]) { for (const b of [-1, 1]) L.b(x + a * (w / 2 - 0.1), 0, z + b * (d / 2 - 0.08), 0.07, 0.78, 0.07, C.OLDW, false); L.b(x + a * (w / 2 - 0.1), 0.2, z, 0.05, 0.07, d - 0.16, C.OLDW, false); } L.solid(x - w / 2, x + w / 2, L.g(x, z), L.g(x, z) + 0.8, z - d / 2, z + d / 2); G.tex(p); };
  /* 쌓아 둔 자루: 한 단에 n개부터 하나씩 줄어든다 */
  const sackPile = (L, x, z, n, al) => {
    for (let k = 0; k < n; k++) { const row = n - k, g = L.g(x, z) + k * 0.27; for (let i = 0; i < row; i++) { const u = (i - (row - 1) / 2) * 0.78 + (k % 2) * 0.05; K.sack(L.X + x + (al ? u : (i % 2) * 0.06), g, L.Z + z + (al ? (i % 2) * 0.06 : u), al, (i + k) % 3); } L.solid(x - (al ? row * 0.39 : 0.27), x + (al ? row * 0.39 : 0.27), g, g + 0.29, z - (al ? 0.27 : row * 0.39), z + (al ? 0.27 : row * 0.39)); }
  };

  /* ═════════ 바람꽃 목장 ═════════ */
  const PUMP = { x: -4.4, z: 9.6, h: 11.2 };
  K.place('ranch', () => {
    const L = at('ranch'), y = L.y, r = L.r, prev = G.tex(T.plaster);
    /* 바람개비 펌프: 네 다리 탑. 날개는 init에서 만드는 도는 메시다 */
    const px = PUMP.x, pz = PUMP.z, g = L.g(px, pz), H = PUMP.h, w0 = 1.25, w1 = 0.22, at1 = (t) => w0 + (w1 - w0) * t;
    G.tex(T.steel);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { K.beam([L.X + px + a * w0, g - 0.2, L.Z + pz + b * w0], [L.X + px + a * w1, g + H, L.Z + pz + b * w1], 0.11, 0.11, 0x9aa3a2, true); for (let i = 0; i < 3; i++) L.solid(px + a * at1((i + 0.5) / 6) - 0.1, px + a * at1((i + 0.5) / 6) + 0.1, g + (i * H) / 6, g + ((i + 1) * H) / 6, pz + b * at1((i + 0.5) / 6) - 0.1, pz + b * at1((i + 0.5) / 6) + 0.1); }
    for (const t of [0.2, 0.42, 0.64, 0.84]) { const e = at1(t), n = at1(Math.max(0, t - 0.2)), yy = g + t * H, yl = g + Math.max(0, t - 0.2) * H; for (const s of [-1, 1]) { L.a(px, yy, pz + s * e, e * 2, 0.08, 0.06, 0x7f8886, false); L.a(px + s * e, yy, pz, 0.06, 0.08, e * 2, 0x7f8886, false); K.beam([L.X + px - s * n, yl + 0.1, L.Z + pz + s * n], [L.X + px + s * e, yy, L.Z + pz + s * e], 0.05, 0.05, 0x7f8886); K.beam([L.X + px + s * n, yl + 0.1, L.Z + pz + s * n], [L.X + px + s * e, yy, L.Z + pz - s * e], 0.05, 0.05, 0x7f8886); } }
    G.tex(T.wood); L.a(px, g + H * 0.84 + 0.08, pz, 1.5, 0.08, 1.5, C.OLDW, false);
    G.tex(T.steel); L.a(px, g, pz, 0.12, H, 0.12, 0x5d6669, false); L.a(px, g, pz, 0.7, 0.9, 0.5, 0x3f6072); K.beam([L.X + px + 0.3, g + 0.72, L.Z + pz - 0.4], [L.X - 0.9, g + 0.86, L.Z + 9.0], 0.09, 0.09, 0x7f8886, true);
    L.foot(px - 1.3, px + 1.3, pz - 1.3, pz + 1.3);
    { const tx = -1.2, tz = 11.4, tg = L.g(tx, tz); G.tex(T.ribbed); L.cyl(tx, tg - 0.1, tz, 1.25, 1.25, 1.05, 14, 0x9aa3a2); G.tex(T.plaster); L.cyl(tx, tg + 0.8, tz, 1.16, 1.16, 0.04, 14, 0x2c5966); G.tex(T.steel); L.cyl(tx, tg + 0.92, tz, 1.29, 1.29, 0.06, 14, 0x7f8886); G.tex(T.plaster); L.cyl(tx, tg + 0.935, tz, 1.17, 1.17, 0.05, 14, 0x2f6472); K.round(L.X + tx, L.Z + tz, 1.25, tg, tg + 1.0); }      // 둥근 물통
    L.sign(px, g + 1.5, pz - 1.34, 'n', 1.0, 0.42, '펌프 주의', '#d8c24a', '#24221c');

    /* 편자 대장간: 길 쪽이 크게 열린 낮은 집 */
    const S = K.hall(L, { x: -18.4, z: 9.0, w: 8.4, d: 4.8, h: 2.75, rh: 1.5, ax: true, wall: 0xa8886a, tex: T.wood, base: 0.9, trim: 0xd9cfae, roofC: 0x99583a, floor: 0x5f5850, open: { n: [{ c: -2.1, w: 3.2, y0: 0, y1: 2.35, door: 1 }, { c: 2.1, w: 3.2, y0: 0, y1: 2.35, door: 1 }], s: [{ c: 1.9, w: 1.5, y0: 1.1, y1: 2.0 }], e: [{ c: 0.4, w: 1.2, y0: 0, y1: 2.15, door: 1 }], w: [{ c: 0, w: 1.3, y0: 1.1, y1: 2.0 }] } }), f = S.y + 0.06;
    G.tex(T.stone); L.a(-21.3, f, 10.3, 1.7, 0.85, 1.3, 0x716d66); G.tex(T.concrete); 
    L.a(-21.3, f + 1.55, 10.4, 1.5, 0.35, 1.0, 0x4a4f52, false); L.a(-21.3, f + 1.9, 10.6, 0.7, 3.0, 0.6, 0x8e5b45);                                              // 화덕, 갓, 굴뚝
    L.in0(() => { G.tex(T.dirt); L.a(-21.3, f + 0.85, 10.3, 1.2, 0.08, 0.85, 0x2a2624, false); G.tex(T.wood); L.a(-19.6, f, 9.7, 0.55, 0.6, 0.55, C.OLDW, false); G.tex(T.steel); L.a(-19.6, f + 0.6, 9.7, 0.7, 0.24, 0.26, 0x5d6669, false); L.a(-19.98, f + 0.68, 9.7, 0.3, 0.12, 0.14, 0x5d6669, false); K.beam([L.X - 19.5, f + 0.86, L.Z + 9.7], [L.X - 19.1, f + 0.9, L.Z + 9.75], 0.05, 0.05, C.OLDW, true);
      G.tex(T.wood); L.a(-16.6, f + 0.78, 10.85, 2.6, 0.08, 0.7, 0x9a7a4e, false); for (const u of [-17.7, -15.5]) L.a(u, f, 10.85, 0.1, 0.78, 0.6, C.OLDW, false); L.a(-16.6, f + 1.2, 11.08, 2.4, 0.9, 0.05, 0x7d6a52, false);
      G.tex(T.steel); for (let i = 0; i < 6; i++) { const u = -17.6 + i * 0.4; for (const s of [-0.08, 0.08]) L.a(u + s, f + 1.52, 11.03, 0.035, 0.2, 0.04, 0xaab2b2, false); L.a(u, f + 1.7, 11.03, 0.2, 0.045, 0.04, 0xaab2b2, false); } L.a(-17.2, f + 0.86, 10.85, 0.5, 0.2, 0.3, 0x8a3b2e, false); });      // 모루, 작업대, 벽에 건 편자
    L.solid(-19.95, -19.25, f, f + 0.84, 9.45, 9.95); L.solid(-17.9, -15.3, f, f + 0.86, 10.5, 11.1); L.loot(-18.4, 8.6); L.loot(-16.0, 9.4, 2);
    L.sign(-18.4, S.y + 2.36, 5.98, 'n', 2.2, 0.46, '편자 대장간', '#4a3a26', '#efe2ba');
    L.barrel(-23.4, 6.4, 0x6a5238); L.pallet(-13.6, 11.6, 2, 0);

    /* 말 운반차: 뒷문이 내려와 발판이 되어 있다(속으로 들어가 숨을 수 있다) */
    { const x = 10.6, z = -4.4, e = L.g(x, z), b = e + 0.5; G.tex(T.plaster);
      L.a(x, b, z, 4.0, 0.12, 2.1, 0x5d6669); for (const s of [-1.02, 1.02]) { L.a(x, b + 0.12, z + s, 4.0, 1.15, 0.07, 0xd8d6cc); L.a(x, b + 1.27, z + s, 4.0, 0.12, 0.09, 0x2f5d8a, false); L.a(x + 1.1, b + 1.39, z + s, 1.8, 0.62, 0.07, 0xd8d6cc); L.a(x - 1.9, b + 1.39, z + s, 0.1, 0.62, 0.07, 0x7f8886, false); L.a(x - 0.9, b + 1.39, z + s, 0.06, 0.62, 0.06, 0x7f8886, false); }
      L.a(x + 2.0, b + 0.12, z, 0.08, 1.9, 2.1, 0xd8d6cc); L.a(x + 2.05, b + 0.9, z, 0.03, 0.22, 2.1, 0x2f5d8a, false); L.a(x, b + 2.0, z, 4.1, 0.09, 2.2, 0xc9cdc6); G.ceil(L.X + x, b + 2.0, L.Z + z, 4.1, 2.2, 0xb9bdb6); L.a(x + 0.6, b + 0.12, z, 2.6, 1.0, 0.07, 0x9a7a4e, false);
      K.beam([L.X + x + 2.0, e + 0.46, L.Z + z], [L.X + x + 3.3, e + 0.42, L.Z + z], 0.14, 0.12, C.IRON, true); L.a(x + 3.1, e, z, 0.1, 0.5, 0.1, C.IRON, false);
      G.tex(T.wood); F([L.X + x - 2.0, b + 0.12, L.Z + z - 0.95], [L.X + x - 2.0, b + 0.12, L.Z + z + 0.95], [L.X + x - 3.5, e + 0.04, L.Z + z + 0.95], [L.X + x - 3.5, e + 0.04, L.Z + z - 0.95], [0, 1, 0], C.OLDW); L.solid(x - 2.6, x - 2.0, e, e + 0.42, z - 0.95, z + 0.95); L.solid(x - 3.2, x - 2.6, e, e + 0.2, z - 0.95, z + 0.95);
      for (const s of [-1.12, 1.12]) for (const u of [-0.42, 0.42]) K.drumH(L.X + x + u, e + 0.36, L.Z + z + s, 0.36, 0.2, 'z', 10, 0x1c1c1e, 0x7f8886); K.card(7, L.X + x - 0.6, b + 0.12, L.Z + z + 0.4, 1.1, 0.24, 0.4, 0.9); K.card(7, L.X + x + 0.6, b + 0.12, L.Z + z - 0.5, 1.2, 0.24, 0.1, 0.9); L.loot(x + 1.3, z - 0.55, 2, b + 0.12); L.sign(x - 0.4, b + 0.72, z + 1.07, 's', 1.7, 0.4, '바람꽃 목장 · 말', '#d8d6cc', '#28505f'); L.sign(x - 0.4, b + 0.72, z - 1.07, 'n', 1.7, 0.4, '바람꽃 목장 · 말', '#d8d6cc', '#28505f'); }

    /* 말 매는 가로대와 물구유, 사료 자루, 손수레 */
    G.tex(T.wood); for (const z of [-3.7, -1.5]) L.b(15.6, 0, z, 0.15, 1.2, 0.15, C.OLDW, false); L.b(15.6, 0.96, -2.6, 0.13, 0.14, 2.8, C.OLDW);
    sackPile(L, 9.6, 2.4, 3, true); sackPile(L, -2.0, -11.6, 3, true); L.trough(16.1, 6.2, false);
    { const x = 0.4, z = -6.3, e = L.g(x, z); G.tex(T.wood); L.a(x, e + 0.62, z, 2.5, 0.1, 1.3, C.OLDW); for (const s of [-0.62, 0.62]) { L.a(x, e + 0.72, z + s, 2.5, 0.36, 0.06, C.WOOD, false); K.beam([L.X + x + 1.2, e + 0.64, L.Z + z + s * 0.8], [L.X + x + 2.7, e + 0.2, L.Z + z + s * 0.8], 0.07, 0.08, C.OLDW, true); K.drumH(L.X + x - 0.2, e + 0.52, L.Z + z + s * 1.22, 0.52, 0.08, 'z', 12, C.DARKW, C.OLDW); } G.tex(T.grass); L.a(x - 0.1, e + 0.72, z, 2.0, 0.6, 1.0, C.STRAW, false); K.fringe(L.X + x - 0.1, e + 1.0, L.Z + z, 1.9, 0.9); L.solid(x - 1.25, x + 1.25, e + 0.55, e + 1.3, z - 0.65, z + 0.65); }      // 건초 실은 손수레
    G.tex(prev);
  });
  /* 바람개비: 흰 꽃잎 열둘과 노란 가운데, 꼬리 날개 */
  let rotor = null;
  G.on('init', () => {
    const P = G.poiById.ranch, pos = [], col = [], g0 = G.heightAt(P.x + PUMP.x, P.z + PUMP.z), put = (a, b, c, k, h) => { const q = G.hexRGB(h); for (const p of [a, b, c, a, c, b]) { pos.push(p[0], p[1], p[2]); col.push(q[0] * k, q[1] * k, q[2] * k); } }, N = 12, R = 2.9;
    for (let i = 0; i < N; i++) { const t = (i / N) * Math.PI * 2, p = (rr, u, z) => [Math.cos(t) * rr - Math.sin(t) * u, Math.sin(t) * rr + Math.cos(t) * u, z], k = i % 2 ? 0.96 : 0.84; const a = p(0.42, -0.1, 0.05), b = p(0.42, 0.1, -0.05), c = p(R * 0.72, 0.44, -0.16), d = p(R, 0.12, -0.08), e = p(R * 0.97, -0.16, 0.06), f = p(R * 0.7, -0.36, 0.14); put(a, b, c, k, 0xf4f1ea); put(a, c, d, k, 0xf4f1ea); put(a, d, e, k * 0.95, 0xf4f1ea); put(a, e, f, k * 0.9, 0xf0e4e6); }
    for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2, u = ((i + 1) / 24) * Math.PI * 2, q = (a, rr, z) => [Math.cos(a) * rr, Math.sin(a) * rr, z]; put(q(t, R * 0.62, 0.1), q(u, R * 0.62, 0.1), q(u, R * 0.66, 0.1), 0.8, 0x7f8886); put(q(t, R * 0.62, 0.1), q(u, R * 0.66, 0.1), q(t, R * 0.66, 0.1), 0.8, 0x7f8886); if (i % 2 === 0) { const v = ((i + 2) / 24) * Math.PI * 2; put([0, 0, 0.34], q(t, 0.46, 0.12), q(v, 0.46, 0.12), 0.8 + (i % 4) * 0.08, 0xe0b030); put([0, 0, -0.1], q(t, 0.46, 0.12), q(v, 0.46, 0.12), 0.6, 0x7f8886); } }
    const mat = G.cloudify ? G.cloudify(new THREE.MeshLambertMaterial({ vertexColors: true })) : new THREE.MeshLambertMaterial({ vertexColors: true }), mesh = () => { const g = G.geoFrom(pos, col); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = true; pos.length = col.length = 0; return m; };
    const hub = new THREE.Group(); hub.position.set(P.x + PUMP.x, g0 + PUMP.h + 0.35, P.z + PUMP.z); hub.rotation.y = -1.87;      // 들어오는 길 쪽을 본다
    rotor = mesh(); rotor.position.z = 0.62; hub.add(rotor);
    const box = (x0, x1, y0, y1, z0, z1, h) => { const v = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0], q = G.hexRGB(h); for (const f of [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]]) for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...v(f[i])); col.push(q[0], q[1], q[2]); } };
    box(-0.16, 0.16, -0.24, 0.2, -0.4, 0.5, 0x3f6072); box(-0.04, 0.04, -0.04, 0.04, -2.2, -0.3, 0x7f8886); box(-0.03, 0.03, -0.5, 0.62, -3.3, -2.1, 0x2f5d8a);
    const tail = mesh(); tail.material = mat; hub.add(tail); G.scene.add(hub); K.pump = hub;
  });
  const EYE = new THREE.Vector3();
  G.on('tick', (dt, now) => {
    if (!rotor) return;
    G.camera.getWorldPosition(EYE);
    const dx = EYE.x - K.pump.position.x, dz = EYE.z - K.pump.position.z, d = dx * dx + dz * dz;
    K.pump.visible = d < 422500;
    if (d < 90000) rotor.rotation.z -= dt * (0.75 + 0.35 * Math.sin((now || 0) * 0.21));
  });

  /* ═════════ 유리 온실 ═════════ */
  K.place('green', () => {
    const L = at('green'), r = L.r, prev = G.tex(T.plaster);
    /* 모종 장터: 세 갈래 길목의 천막과 화분 탁자 */
    awning(L, -3.6, 10.9, 6.2, 3.2, 2.5, -1, 0xe6e2d4, 0x3f6b86);
    table(L, -5.2, 10.0, 2.4, 0.9); table(L, -2.0, 10.0, 2.4, 0.9); table(L, -3.6, 12.2, 3.6, 0.7);
    L.in0(() => { for (const q of [[-6.1, 4], [-5.4, 4], [-4.6, 5], [-2.8, 6], [-2.0, 6], [-1.2, 5]]) for (const v of [-0.2, 0.22]) { const g = L.g(q[0], 10 + v) + 0.85; G.tex(T.plaster); L.a(q[0], g, 10 + v, 0.3, 0.18, 0.3, 0xa8623c, false); K.clump(q[1], L.X + q[0], g + 0.12, L.Z + 10 + v, 0.52, 0.46, r() * 1.5, 0.95); } for (let i = 0; i < 4; i++) { const x = -4.9 + i * 0.86, g = L.g(x, 12.2) + 0.85; G.tex(T.plaster); L.a(x, g, 12.2, 0.8, 0.06, 0.6, 0x2c2f30, false); for (const v of [-0.18, 0, 0.18]) K.card(1, L.X + x, g + 0.05, L.Z + 12.2 + v, 0.78, 0.26, 0, 0.95); } });
    L.sign(-3.6, L.g(-3.6, 9) + 1.98, 9.04, 'n', 2.6, 0.42, '모종 · 꽃 · 참외', '#e9e2cf', '#23402c'); L.loot(-3.6, 11.1); L.solid(-6.7, -0.5, L.g(-3.6, 11) + 2.3, L.g(-3.6, 11) + 2.55, 9.3, 12.5);
    /* 급수지: 둥근 콘크리트 물통과 밸브 */
    { const x = -14.6, z = 0.4, g = L.g(x, z); G.tex(T.concrete); L.cyl(x, g - 0.3, z, 1.7, 1.7, 1.25, 16, 0xa9aba2); G.tex(T.plaster); L.cyl(x, g + 0.93, z, 1.5, 1.5, 0.04, 16, 0x2f6472); K.round(L.X + x, L.Z + z, 1.7, g, g + 0.97); G.tex(T.steel); L.a(x + 1.2, g + 0.9, z, 0.12, 0.8, 0.12, 0x4f7a86, false); L.a(x + 0.8, g + 1.62, z, 0.9, 0.11, 0.11, 0x4f7a86, false); L.a(x + 0.38, g + 1.2, z, 0.1, 0.44, 0.1, 0x4f7a86, false); K.drumH(L.X + x + 1.36, g + 1.2, L.Z + z, 0.2, 0.05, 'x', 8, 0xb08a2e, 0xb08a2e); L.foot(x - 1.7, x + 1.7, z - 1.7, z + 1.7); }
    /* 찬 모판(유리 뚜껑이 열린 낮은 틀) 넷 */
    for (const q of [[4.0, 12.4, 1], [7.4, 12.4, 0], [4.0, 14.4, 0], [7.4, 14.4, 1]]) { const g = L.g(q[0], q[1]); G.tex(T.wood); for (const s of [-0.55, 0.55]) L.a(q[0], g, q[1] + s, 2.7, s < 0 ? 0.72 : 0.5, 0.08, C.OLDW, false); for (const s of [-1.35, 1.35]) L.a(q[0] + s, g, q[1], 0.08, 0.6, 1.1, C.OLDW, false); G.tex(T.dirt); L.a(q[0], g, q[1], 2.6, 0.3, 1.02, 0x4a3828, false); for (const v of [-0.3, 0, 0.3]) for (const u of [-0.66, 0.66]) K.card(q[2] ? 1 : 3, L.X + q[0] + u, g + 0.28, L.Z + q[1] + v, 1.28, 0.34, 0, 0.9); L.solid(q[0] - 1.38, q[0] + 1.38, g, g + 0.66, q[1] - 0.58, q[1] + 0.58); const up = q[2] ? 1.25 : 0.76; K.glassQuad([L.X + q[0] - 1.32, g + up, L.Z + q[1] - 0.56 - (up > 1 ? 0.2 : 0)], [L.X + q[0] + 1.32, g + up, L.Z + q[1] - 0.56 - (up > 1 ? 0.2 : 0)], [L.X + q[0] + 1.32, g + 0.54, L.Z + q[1] + (up > 1 ? 0.2 : 0.58)], [L.X + q[0] - 1.32, g + 0.54, L.Z + q[1] + (up > 1 ? 0.2 : 0.58)]); }
    /* 화분 더미, 바퀴 선반, 흙더미, 호스 */
    for (const q of [[-10.4, 11.4], [12.6, -11.6], [9.4, 14.0], [-28.0, 8.6]]) { const g = L.g(q[0], q[1]); G.tex(T.plaster); for (let i = 0; i < 5; i++) { const u = q[0] + (i % 3) * 0.44 - 0.44, v = q[1] + (i > 2 ? 0.46 : 0); L.cyl(u, g, v, 0.14, 0.21, 0.36, 7, 0xa8623c); L.cyl(u, g + 0.34, v, 0.15, 0.22, 0.3 + (i % 2) * 0.3, 7, 0xb56c44); } L.solid(q[0] - 0.65, q[0] + 0.65, g, g + 0.8, q[1] - 0.2, q[1] + 0.66); }
    for (const q of [[13.4, -2.6, 1], [-16.4, -5.0, 0]]) { const g = L.g(q[0], q[1]); G.tex(T.steel); for (const a of [-0.78, 0.78]) for (const b of [-0.32, 0.32]) L.a(q[0] + a, g, q[1] + b, 0.05, 1.75, 0.05, 0xb9c0bd, false); for (const h of [0.22, 0.82, 1.42]) { G.tex(T.steel); L.a(q[0], g + h, q[1], 1.6, 0.05, 0.7, 0x9aa3a2, false); for (const u of [-0.4, 0.4]) K.clump(h > 1 ? 4 + q[2] * 2 : 1, L.X + q[0] + u, g + h + 0.05, L.Z + q[1], 0.75, 0.42, r(), 0.95); } L.solid(q[0] - 0.8, q[0] + 0.8, g + 0.2, g + 1.6, q[1] - 0.35, q[1] + 0.35); }
    G.tex(T.dirt); { const x = -27.6, z = -0.8, g = L.g(x, z); L.cyl(x, g - 0.2, z, 1.9, 0.5, 1.35, 9, 0x4f3a28); L.solid(x - 1.1, x + 1.1, g, g + 0.8, z - 1.1, z + 1.1); } G.tex(T.wood); K.beam([L.X - 26.6, L.g(-26.6, 0.4), L.Z + 0.4], [L.X - 27.2, L.g(-27, 0) + 1.5, L.Z - 0.2], 0.05, 0.05, C.WOOD, true);
    sackPile(L, 11.8, 24.4, 3, false); sackPile(L, -16.6, 16.2, 3, true); L.pallet(6.0, 9.6, 3, 0xc8452b); L.pallet(7.4, 9.8, 2, 0xd9b23a); L.barrel(-8.2, 12.4, 0x4f7a86); L.barrel(8.8, -8.4, 0x4f7a86);
    /* 무너진 온실을 삼킨 덩굴 */
    for (let i = 0; i < 26; i++) { const x = 12.4 + r() * 16, s = r() < 0.5 ? -1 : 1; K.card(3, L.X + x, L.g(x, 30.2 + s * 3.6), L.Z + 30.2 + s * (3.55 + r() * 0.3), 1.7, 0.9 + r() * 1.5, (r() - 0.5) * 0.4, 0.55 + r() * 0.3); }
    G.tex(prev);
  });

  /* ═════════ 물레방앗간 ═════════ */
  K.place('mill', () => {
    const L = at('mill'), r = L.r, prev = G.tex(T.plaster);
    /* 연자방아: 둥근 돌판 위에 누운 굴림돌, 소를 매던 나무 멍에 */
    { const x = -10.2, z = -6.4, g = Math.max(L.g(x - 1.5, z), L.g(x + 1.5, z), L.g(x, z - 1.5), L.g(x, z + 1.5));
      G.tex(T.stone); L.cyl(x, g - 0.7, z, 1.95, 1.85, 1.25, 16, 0x8d877d); G.tex(T.rock); L.cyl(x, g + 0.55, z, 1.8, 1.8, 0.09, 16, 0xb4aea2); L.cyl(x, g + 0.62, z, 0.34, 0.3, 0.34, 10, 0x9a968c); K.round(L.X + x, L.Z + z, 1.88, g - 0.4, g + 0.62);
      K.drumH(L.X + x + 0.95, g + 1.2, L.Z + z, 0.58, 0.85, 'x', 14, 0xa9a398, 0xbab4a8); L.solid(x + 0.5, x + 1.4, g + 0.6, g + 1.75, z - 0.5, z + 0.5);
      G.tex(T.wood); L.a(x, g + 0.62, z, 0.2, 1.3, 0.2, C.DARKW, false); K.beam([L.X + x - 0.5, g + 1.14, L.Z + z], [L.X + x + 3.2, g + 1.14, L.Z + z], 0.13, 0.14, C.OLDW, true); K.beam([L.X + x + 0.3, g + 1.75, L.Z + z], [L.X + x + 1.6, g + 1.26, L.Z + z], 0.09, 0.1, C.OLDW, true); L.a(x + 3.15, g + 0.95, z, 0.12, 0.12, 1.3, C.DARKW, false);
      G.tex(T.grass); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4; L.a(x + Math.cos(a) * 1.35, g + 0.64, z + Math.sin(a) * 1.35, 0.6, 0.05, 0.5, 0xd2a862, false); }
      L.sign(x - 0.2, g + 0.28, z + 1.97, 's', 1.0, 0.3, '연자방아', '#b9b3a6', '#33302a'); L.foot(x - 1.9, x + 1.9, z - 1.9, z + 1.9); }
    /* 멍석: 널어 말리는 곡식과 고무래, 볏가리 */
    for (const q of [[-14.6, -1.6, 0xd2a862, 0xd9c48a], [-10.2, -1.4, 0xb8a06a, 0xb5452e]]) { const g = Math.max(L.g(q[0] - 1.4, q[1] - 1), L.g(q[0] + 1.4, q[1] + 1), L.g(q[0], q[1])); if (g - L.g(q[0], q[1]) > 0.3) continue; G.tex(T.wood); L.a(q[0], g - 0.15, q[1], 3.2, 0.2, 2.2, q[2], false); G.tex(T.dirt); L.a(q[0], g + 0.05, q[1], 2.7, 0.05, 1.7, q[3], false); }
    G.tex(T.wood); { const g = L.g(-12.4, -0.6); K.beam([L.X - 12.4, g + 0.05, L.Z - 0.4], [L.X - 12.3, g + 1.5, L.Z - 2.4], 0.05, 0.05, C.WOOD, true); }
    for (const q of [[-17.4, -5.6, 1.35, 2.3], [-15.0, -6.6, 1.05, 1.8]]) { const g = L.g(q[0], q[1]); G.tex(T.grass); L.cyl(q[0], g - 0.3, q[1], q[2], q[2] * 0.86, q[3] * 0.62 + 0.3, 11, 0xd2a862); L.cyl(q[0], g + q[3] * 0.62, q[1], q[2] * 1.12, 0.14, q[3] * 0.5, 11, 0xbe9450); K.round(L.X + q[0], L.Z + q[1], q[2] * 0.95, g, g + q[3] * 0.8); for (let i = 0; i < 8; i++) { const a = i * 0.785; K.card(7, L.X + q[0] + Math.cos(a) * q[2] * 1.02, g - 0.04, L.Z + q[1] + Math.sin(a) * q[2] * 1.02, 1.0, 0.36, a + 1.57, 0.95); } }
    /* 떡 좌판: 창고 옆 길가의 천막 */
    { const x = -3.4, z = 6.2; awning(L, x, z, 3.4, 2.2, 2.35, -1, 0xe6e2d4, 0xa86a34); table(L, x, z - 0.5, 2.8, 0.8); L.solid(x - 1.6, x + 1.6, L.g(x, z) + 2.1, L.g(x, z) + 2.35, z - 1.1, z + 1.0); L.sign(x, L.g(x, z) + 1.92, z - 1.42, 'n', 1.7, 0.36, '떡 · 메밀묵', '#e9e2cf', '#5a2a1c'); L.in0(() => { const g = L.g(x, z) + 0.85; G.tex(T.wood); for (const u of [-0.9, 0, 0.9]) L.a(x + u, g, z - 0.5, 0.74, 0.08, 0.56, 0x7d6a52, false); G.tex(T.plaster); for (let i = 0; i < 9; i++) L.a(x - 1.12 + (i % 3) * 0.22 + ((i / 3) | 0) * 0.9, g + 0.08, z - 0.5 + (i % 2) * 0.16 - 0.08, 0.17, 0.1, 0.14, i < 3 ? 0xf0ece0 : i < 6 ? 0x8a9a5a : 0xb08a6a, false); });  L.loot(x, z + 0.6); }
    sackPile(L, 9.6, 9.0, 3, true); sackPile(L, -7.2, -2.4, 3, false);
    G.tex(prev);
  });

  /* ═════════ 감귤 과수원 ═════════ */
  K.place('grove', () => {
    const L = at('grove'), r = L.r, prev = G.tex(T.plaster), pile = (x, y, z, w, d) => { G.tex(T.plaster); for (let k = 0; k < 2; k++) for (let i = 0; i < 4 - k; i++) for (let j = 0; j < 2; j++) L.cyl(x + (i - (3 - k) / 2) * w, y + k * 0.1, z + (j - 0.5) * d, 0.085, 0.055, 0.14, 6, (i + j) % 2 ? 0xf0953a : 0xe07a24); };
    /* 길가의 귤 판매대 */
    { const x = 21.6, z = 0.78; awning(L, x, z, 4.6, 2.0, 2.4, -1, 0xe6e2d4, 0xd98a35); table(L, x, z - 0.5, 4.0, 0.8); L.solid(x - 2.2, x + 2.2, L.g(x, z) + 2.2, L.g(x, z) + 2.4, z - 1.0, z + 0.9); L.in0(() => { for (const u of [-1.4, -0.45, 0.5, 1.45]) { const g = L.g(x + u, z - 0.5) + 0.85; G.tex(T.wood); L.a(x + u, g, z - 0.5, 0.82, 0.12, 0.6, 0x9a7a4e, false); pile(x + u, g + 0.1, z - 0.5, 0.17, 0.26); } }); L.sign(x, L.g(x, z) + 1.96, z - 1.32, 'n', 2.4, 0.42, '노지 감귤 한 봉지', '#e6dcc0', '#a34a12'); G.tex(T.wood); L.b(x + 3.1, 0, z + 0.4, 0.6, 0.45, 0.6, C.WOOD); L.loot(x + 0.6, z + 0.6); }
    /* 빈 궤짝과 거름 자루, 물뿌리개 통: 밭 사이 몸 숨길 자리 */
    for (const q of [[-22.6, -9.6, 3, true], [2.0, 15.6, 2, true], [29.8, 26.0, 2, false], [-29.6, 23.6, 3, true], [20.2, -13.0, 2, false]]) sackPile(L, q[0], q[1], q[2], q[3]);
    for (const q of [[-12.0, 3.4], [23.6, -24.4], [-21.6, -24.2]]) { const g = L.g(q[0], q[1]); G.tex(T.plaster); L.cyl(q[0], g, q[1], 0.62, 0.62, 1.05, 12, 0x4f7a86); L.cyl(q[0], g + 1.05, q[1], 0.62, 0.2, 0.16, 12, 0x4f7a86); G.tex(T.steel); for (const h of [0.3, 0.72]) L.cyl(q[0], g + h, q[1], 0.65, 0.65, 0.05, 12, 0x7f8886); K.round(L.X + q[0], L.Z + q[1], 0.62, g, g + 1.12); }
    /* 돌담 위에 얹힌 귤나무 낙과 */
    G.tex(T.plaster); for (let i = 0; i < 46; i++) { const x = -31 + r() * 62, z = r() < 0.5 ? -29 + r() * 18 : 19 + r() * 13; if (G.pathD(L.X + x, L.Z + z) < 4) continue; L.b(x, 0, z, 0.11, 0.1, 0.11, ORANGE, false); }
    G.tex(prev);
  });
})();
