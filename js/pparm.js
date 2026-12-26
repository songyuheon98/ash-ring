/* 잿빛 고리 · pparm — 맨팔과 소매의 치수 */
(function () {
  'use strict';
  const G = window.G, PP = G.PP, K = PP.kit, C_ = PP.cut, RG = G.RIG, H0 = K.H0, st = K.st, mix = K.mix, cl = K.cl, D = Math.PI / 180, TAU = Math.PI * 2;
  const AR = K.AL1 + K.AL2, V3 = [0, 0, 0], spread = C_.spread;
  /* 소매의 여유: 어깨 위에는 천이 얹히고(바깥은 적게) 아래로 처진다(안쪽은 많이) */
  const easeArm = (sex, list) => { const t = K.table(list), o = K.ARMS[sex].map((r) => [r[0]].concat(r.slice(1, 5).map((v, i) => v + K.at(t, r[0], 0) * (i === 0 ? mix(0.45, 1, st(0.08, 0.34, r[0])) : i === 1 ? mix(1.5, 1, st(0.1, 0.3, r[0])) : 1)), r.slice(5))); o.sex = sex; return o; };
  /* 소맷부리 쪽은 살이 아니라 천의 통: s1부터는 반지름을 r로 고른다 */
  const tubeArm = (rows, s1, r1, r2) => { if (rows.sex === 0) { r1 *= 0.89; r2 *= 0.92; } return rows.filter((r) => r[0] < s1).concat([[s1, r1, r1, r1, r1, 0, 0], [(s1 + 0.57) / 2, mix(r1, r2, 0.55), mix(r1, r2, 0.55), mix(r1, r2, 0.55), mix(r1, r2, 0.55), 0, 0], [0.57, r2 * 0.95, r2 * 0.95, r2, r2, 0, 0]]); };

  PP.layer('arm', 0.26, 0.42, (L) => { L.line([[0.42, 0.1], [0.4, 0.5], [0.45, 0.9]], { w: 0.006, h: 0.0007 }); L.line([[0.2, 0.55], [0.24, 0.75], [0.22, 0.98]], { w: 0.004, h: 0.0006 });  L.each((u, v, i) => { L.h[i] += 0.0012 * (PP.noise(u * 9, v * 9) - 0.5); }); }, 0.5);
  /* 맨팔(반소매에서 손목까지) */
  function bareArms(C, s0) { const m = C.m, B = C.body || (C.body = K.volume(C.sex)), n = C.q ? 10 : 18, R = C.q ? 7 : 14, f = spread(R, (s) => 1 + Math.exp(-(((s - 0.3) / 0.05) ** 2)), s0, 0.556); for (let sd = 0; sd < 2; sd++) { const sg = sd ? 1 : -1, id = []; for (let i = 0; i <= R; i++) { const r = []; for (let k = 0; k < n; k++) { const s = mix(s0, 0.5475, f[i]), a = (-90 + (360 * k) / n) * D, x = Math.sin(a), z = Math.cos(a), q = K.armR(B, s, x, z) * (i === R ? 0.88 : 1) + (s > 0.27 && s < 0.32 ? 0.0025 * Math.exp(-(((a / D - 180) / 28) ** 2) - ((s - 0.296) / 0.014) ** 2) : 0); K.armPoint(B, s, x * q + K.at(B.arm, s, 4), z * q + K.at(B.arm, s, 5), V3); r.push(m.cp(sg * V3[0], V3[1] + H0, V3[2], 1, sd)); } id.push(r); }
    m.patch({ R: R, C: n, id: (i, k) => id[i][k % n], uv: (i, k) => [k / n, f[i]], lay: 'arm', wv: 'skin', met: [0.26, 0.42], a: 4, rough: 0.52, k: 0, flip: !!sd, ao: (i) => mix(0.4, 1, st(0, 0.16, f[i])), tint: (i, k) => 0.35 * Math.exp(-(((mix(s0, 0.556, f[i]) - 0.3) / 0.03) ** 2)) * (Math.cos((k / n) * TAU - Math.PI) < 0.3 && k > n / 2 ? 1 : 0.1) }); } }
  /* VR에서 내려다보는 내 몸: 팔은 두 손(pparms)이 대신하므로 어깨 아래의 소매를 뺀다 */
  /* 어깨에서 21 cm까지는 남긴다: 몸의 어깨가 진짜 팔을 따라 돌고(pmavatar legsOnly), 따로 그리는 소매(pparms)가 남은 소매의 겉을 감싸 겨드랑이가 비지 않는다. 남은 끝은 소매 속에 숨도록 10% 가늘게 */
  PP.noArms = (b, sex) => {
    const I = [], J = { SHX: RG.BUILD[sex === 0 ? 0 : 1].SHX }, S = new Float32Array(b.n || b.kind.length).fill(-9), P = b.pos.slice(), T = [0, 0, 0];
    for (let v = 0; v < S.length; v++) { if (b.kind[v] !== 1) continue; const s = (S[v] = C0(b, v, J)); if (s < 0.1) continue; const g = P[v * 3] < 0 ? -1 : 1, k = mix(1, 0.9, st(0.1, 0.15, s)); K.armPoint(J, s, 0, 0, T); P[v * 3] = T[0] * g + (P[v * 3] - T[0] * g) * k; P[v * 3 + 1] = T[1] + H0 + (P[v * 3 + 1] - T[1] - H0) * k; P[v * 3 + 2] = T[2] + (P[v * 3 + 2] - T[2]) * k; }
    for (let i = 0; i < b.idx.length; i += 3) { const x = b.idx[i], y = b.idx[i + 1], z = b.idx[i + 2]; if (S[x] > 0.21 && S[y] > 0.21 && S[z] > 0.21) continue; I.push(x, y, z); }
    const E = [0, 0, 0]; for (let v = 0; v < S.length; v++) { if (S[v] <= 0.21) continue; const g = P[v * 3] < 0 ? -1 : 1; K.armPoint(J, S[v], 0, 0, T); K.armPoint(J, 0.21, 0, 0, E); P[v * 3] += (E[0] - T[0]) * g; P[v * 3 + 1] += E[1] - T[1]; P[v * 3 + 2] += E[2] - T[2]; }      // 끝을 한 고리로 가지런히
    return Object.assign({}, b, { idx: Uint16Array.from(I), pos: P });
  };
  const C0 = (b, v, J) => K.armLocal(J, Math.abs(b.pos[v * 3]), b.pos[v * 3 + 1] - H0, b.pos[v * 3 + 2])[0];
  Object.assign(PP.cut, { easeArm: easeArm, tubeArm: tubeArm, bareArms: bareArms });
})();
