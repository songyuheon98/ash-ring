/* 잿빛 고리 · placesnd — 장소마다의 소리와 짐승 소리.
   이름난 곳마다 자리가 있는 소리 한둘에서 셋(항구의 밧줄, 부두 크레인의 삐걱임, 발전기의 웅웅거림, 철탑을 스치는 바람, 갱도의 물방울, 화덕 타는 소리…),
   바닷가는 모래밭과 바위가 다른 파도, 못가의 갈대, 밤에는 들·숲·늪이 다른 벌레와 개구리.
   폭풍의 새 단계가 시작될 때마다 읍내 시계탑과 언덕 예배당의 종이 단계 수만큼 울린다: 종소리로 읍내가 어느 쪽인지 알 수 있다.
   한꺼번에 다섯을 넘지 않고, 싸움 중에는 작아지고, 지붕 밑에서는 바깥 소리가 먹먹해진다. 발소리를 덮지 않도록 가까이서도 작다.
   앞부분(소리 만들기)은 소리를 굽는 작업자(Worker)에서도 돈다: 거기에는 G.foley 말고 아무것도 없다 */
(function () {
  'use strict';
  const G = window.G, F = G.foley;
  if (F && F.def) {
    const def = F.def, rr = F.rr, nz = F.nz, tn = F.tn, md = F.md, gr = F.gr, eq = F.eq, sat = F.sat, LO = G.isQuest ? 11025 : 16000, HI = G.isQuest ? 16000 : 22050;
    if (F.part) F.part((typeof document !== 'undefined' && document.currentScript) || null);
    const hold = (o, v, type, f, q) => nz(o, 0, 99, v, 0.0001, 1e6, type, f, f, q);
    const lfo = (o, fn) => { const S = F.sr(); for (let i = 0; i < o.length; i++) o[i] *= fn(i / S); };
    /* 삐걱임: 물렸다 미끄러지기를 되풀이하는 잔 울림의 줄. r0→r1 초마다 몇 번 */
    const crk = (o, t, dur, f, r0, r1, v, tau) => { let u = 0; while (u < dur) { const k = u / dur, e = Math.sin(Math.PI * Math.min(1, k * 1.05)) + 0.08; md(o, t + u, v * e * rr(0.6, 1), [[f * rr(0.985, 1.015), 1, tau || 0.007], [f * 1.63, 0.6, 0.005], [f * 2.71, 0.35, 0.003]]); u += rr(0.85, 1.15) / (r0 + (r1 - r0) * k); } };
    const L = (n, dur, sr, fn) => def(n, { dur: dur, sr: sr, loop: true }, fn);

    L('L.rope', 6, LO, (o) => { for (let i = 0; i < 6; i++) { const t = i + rr(0, 0.6); nz(o, t, 0.7, rr(0.2, 0.42), 0.09, 0.14, 0, 720, 300, 0.7); nz(o, t + 0.05, 0.5, 0.12, 0.05, 0.1, 1, 1500, 900, 0.8); } crk(o, 0.5, 0.9, 640, 26, 40, 0.5); crk(o, 2.7, 0.6, 720, 30, 22, 0.36); crk(o, 4.3, 0.8, 590, 34, 24, 0.42); });
    L('L.crane', 7, LO, (o) => { for (const p of [[0.4, 1.7, 94, 88], [3.6, 1.3, 118, 104], [5.3, 1.1, 86, 92]]) { tn(o, p[0], p[1], 0.3, 0.45, 0.4, p[2], p[3], 0.6, 2); tn(o, p[0], p[1], 0.18, 0.4, 0.4, p[2] * 2.76, p[3] * 2.7, 0.6, 1); } eq(o, 0, 900, 0.7); crk(o, 0.9, 0.7, 1240, 38, 24, 0.24, 0.012); crk(o, 4.0, 0.9, 1010, 22, 36, 0.2, 0.012); for (let i = 0; i < 7; i++) md(o, 2.4 + i * 0.09 + rr(0, 0.05), rr(0.05, 0.14), [[rr(1900, 2400), 1, 0.05], [rr(3300, 4100), 0.6, 0.03]]); });
    L('L.hum', 2, LO, (o) => { for (const p of [[50, 0.3], [100, 0.7], [150, 0.16], [200, 0.36], [300, 0.2], [400, 0.12], [600, 0.06]]) tn(o, 0, 99, p[1], 0.0001, 1e6, p[0], p[0], 1, 0, p[0] * 0.013); hold(o, 0.12, 1, 780, 0.6); lfo(o, (t) => 0.93 + 0.07 * Math.sin(6.2832 * 1.5 * t)); });
    L('L.mast', 7, LO, (o) => { const a = new Float32Array(o.length), b = new Float32Array(o.length); hold(a, 1, 1, 410, 14); hold(b, 0.8, 1, 655, 16); lfo(a, (t) => 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.8976 + 0.4), 1.6)); lfo(b, (t) => 0.15 + 0.85 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.7952 + 2), 2)); hold(o, 0.1, 0, 300, 0.7); for (let i = 0; i < o.length; i++) o[i] += a[i] + b[i]; });
    L('L.sheet', 6, LO, (o) => { hold(o, 0.05, 0, 420, 0.7); for (const t0 of [0.3, 1.9, 2.5, 4.6]) { const n = 4 + (rr(0, 5) | 0); let t = t0; for (let i = 0; i < n; i++) { md(o, t, rr(0.25, 0.8) * (1 - i / (n + 2)), [[rr(410, 450), 1, 0.03], [rr(1050, 1200), 0.7, 0.022], [2350, 0.4, 0.014]]); nz(o, t, 0.03, 0.2, 0.0006, 0.004, 1, 2400, 1800, 1); t += rr(0.045, 0.12); } } });
    L('L.cloth', 5, LO, (o) => { let t = 0.05; while (t < 4.8) { const v = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.2566), 1.3); nz(o, t, 0.16, v * rr(0.5, 1), 0.012, 0.03, 0, 1100, 260, 0.7); nz(o, t + 0.01, 0.09, v * 0.3, 0.004, 0.014, 1, 2300, 1500, 0.8); t += rr(0.13, 0.34); } });
    L('L.clock', 4, LO, (o) => { for (let i = 0; i < 4; i++) { const e = i % 2; md(o, i + 0.05, 0.8, [[e ? 1480 : 1850, 1, 0.007], [e ? 2600 : 3150, 0.5, 0.004], [e ? 310 : 370, 0.8, 0.02]]); md(o, i + 0.11, 0.2, [[900, 1, 0.006]]); } });
    L('L.turb', 5, LO, (o) => { hold(o, 0.12, 0, 150, 0.7); for (let i = 0; i < 4; i++) nz(o, i * 1.25 + 0.06, 1.15, 0.85, 0.36, 0.26, 1, 430, 250, 0.8, 0.5); });
    L('L.steam', 3, HI, (o) => { hold(o, 0.5, 2, 3600, 0.6); hold(o, 0.4, 1, 1700, 0.7); lfo(o, (t) => 0.82 + 0.12 * Math.sin(t * 4.19) + 0.06 * Math.sin(t * 14.66)); });
    L('L.bubble', 4, LO, (o) => { hold(o, 0.08, 0, 260, 0.7); for (let i = 0; i < 70; i++) { const f = rr(150, 520), t = rr(0, 3.9); tn(o, t, 0.09, rr(0.1, 0.6), 0.004, 0.016, f, f * rr(1.4, 2), 0.04, 0); } });
    L('L.brook', 5, HI, (o) => { hold(o, 0.16, 1, 900, 0.6); hold(o, 0.07, 1, 2600, 0.6); for (let i = 0; i < 130; i++) { const f = rr(420, 1500), t = rr(0, 4.9); tn(o, t, 0.06, rr(0.04, 0.3), 0.003, 0.011, f, f * rr(1.2, 1.7), 0.03, 0); } });
    L('L.creak', 4.5, LO, (o) => { for (let i = 0; i < 3; i++) { const t = i * 1.5 + 0.1; crk(o, t, 0.42, 880 + i * 30, 34, 52, 0.6, 0.009); crk(o, t + 0.75, 0.3, 700, 46, 30, 0.36, 0.009); md(o, t + 1.12, 0.32, [[520, 1, 0.03], [1240, 0.6, 0.02]]); } });
    L('L.reed', 6, HI, (o) => { hold(o, 0.5, 2, 3600, 0.6); hold(o, 0.2, 1, 2100, 0.6); gr(o, 0, 5.9, 230, 0.5, 2800, 7600, 0.004); lfo(o, (t) => 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.0472), 1.6)); });
    L('L.surfS', 8, LO, (o) => { for (const t of [0.2, 4.1]) { const v = rr(0.8, 1); nz(o, t, 3.9, v, 0.9, 0.9, 1, 520, 900, 0.5, 1); nz(o, t + 1.3, 3.0, 0.5 * v, 0.5, 0.8, 2, 3200, 2400, 0.6, 1); gr(o, t + 2.2, t + 3.8, 90, 0.16, 1800, 5200, 0.004); } hold(o, 0.05, 0, 400, 0.7); });
    L('L.surfR', 7, LO, (o) => { for (const t of [0.1, 2.5, 4.7]) { const v = rr(0.6, 1); tn(o, t + 0.25, 0.9, 0.6 * v, 0.03, 0.2, 74, 42, 0.2, 0); nz(o, t, 1.9, 0.9 * v, 0.24, 0.32, 0, 1300, 380, 0.6, 0.5); nz(o, t + 0.3, 1.5, 0.36 * v, 0.1, 0.3, 2, 2600, 3400, 0.6); gr(o, t + 0.9, t + 2.1, 26, 0.3, 480, 1500, 0.012, 3); } hold(o, 0.06, 0, 300, 0.7); });
    L('L.frog', 5, LO, (o) => { for (const p of [[700, 0, 1.25, 1], [860, 0.35, 0.95, 0.6], [560, 0.7, 1.7, 0.8]]) for (let t = p[1]; t < 4.4; t += p[2]) { const n = 7 + (rr(0, 4) | 0); for (let i = 0; i < n; i++) { const e = Math.sin((Math.PI * (i + 1)) / (n + 1)); tn(o, t + i * 0.042, 0.036, p[3] * e * 0.7, 0.004, 0.012, p[0], p[0] * 1.06, 0.02, 2); nz(o, t + i * 0.042, 0.03, p[3] * e * 0.2, 0.003, 0.008, 1, p[0] * 2.2, p[0] * 2, 4); } } eq(o, 0, 2600, 0.7); });
    L('L.cric', 4, HI, (o) => { for (const p of [[4300, 0.02, 0.8, 1, 4], [4750, 0.31, 1.0, 0.55, 3], [3950, 0.1, 1.33, 0.4, 5]]) for (let t = p[1]; t < 3.8; t += p[2]) for (let i = 0; i < p[4]; i++) tn(o, t + i * 0.036, 0.03, p[3] * (0.6 + 0.1 * i), 0.006, 0.008, p[0], p[0] * 0.985, 0.02, 0); });

    def('bell', { dur: 4.6, sr: 22050 }, (o) => { const f = 233; md(o, 0, 0.8, [[f * 0.5, 0.55, 1.5], [f, 0.9, 1.25], [f * 1.19, 0.6, 0.95], [f * 1.5, 0.34, 0.7], [f * 2, 0.8, 0.72], [f * 2.53, 0.3, 0.4], [f * 2.98, 0.36, 0.3], [f * 4.1, 0.24, 0.17], [f * 5.4, 0.2, 0.08]]); nz(o, 0, 0.04, 0.5, 0.0006, 0.006, 1, 2400, 1500, 0.8); lfo(o, (t) => 0.86 + 0.14 * Math.cos(6.2832 * 1.3 * t)); });
    def('ding', { n: 3, dur: 0.5, sr: 22050 }, (o) => { md(o, 0, 0.8, [[rr(2250, 2450), 1, 0.07], [rr(3700, 4000), 0.6, 0.045], [6100, 0.4, 0.02]]); if (rr(0, 1) < 0.6) md(o, rr(0.09, 0.2), 0.4, [[2380, 1, 0.05], [3900, 0.5, 0.03]]); });
    def('drip', { n: 4, dur: 0.75, sr: 22050 }, (o) => { const f = rr(720, 1150); for (const e of [[0, 1], [0.13, 0.26], [0.27, 0.12], [0.4, 0.06]]) { tn(o, e[0], 0.09, e[1], 0.0012, 0.018, f, f * 1.9, 0.03, 0); nz(o, e[0], 0.02, e[1] * 0.2, 0.0006, 0.004, 1, 3000, 2200, 1); } });
    def('creak', { n: 3, dur: 1.4, sr: 16000 }, (o) => { const f = rr(210, 300); crk(o, 0.02, rr(0.7, 1.15), f, rr(16, 22), rr(26, 38), 0.8, 0.018); tn(o, 0.05, 1.1, 0.14, 0.3, 0.3, f * 0.5, f * 0.46, 0.4, 2); });
    def('chime', { n: 3, dur: 2.2, sr: 22050 }, (o) => { const S = [1318, 1568, 1760, 2093, 2349]; for (let i = 0, t = 0; i < 4; i++) { const f = S[(rr(0, 5)) | 0]; md(o, t, rr(0.3, 0.8), [[f, 1, 0.42], [f * 2.76, 0.4, 0.16], [f * 5.4, 0.16, 0.05]]); t += rr(0.1, 0.4); } });
    def('peck', { n: 2, dur: 1.0, sr: 16000 }, (o) => { const n = 13; for (let i = 0; i < n; i++) md(o, i * rr(0.05, 0.056), 0.5 + 0.5 * Math.sin((Math.PI * i) / n), [[rr(880, 940), 1, 0.012], [1580, 0.6, 0.008], [420, 0.4, 0.014]]); });
    def('flit', { n: 3, dur: 1.2, sr: 22050 }, (o) => { for (let i = 0; i < 26; i++) nz(o, i * 0.034 + rr(0, 0.012), 0.04, rr(0.4, 1) * (1 - i / 32), 0.006, 0.009, 1, rr(1300, 2300), 1000, 0.8); for (let i = 0; i < 6; i++) { const f = rr(3300, 4600); tn(o, rr(0, 0.8), 0.06, 0.3, 0.006, 0.02, f, f * rr(0.75, 1.2), 0.03, 0); } });
    def('pheasant', { n: 2, dur: 1.9, sr: 22050 }, (o) => { for (const p of [[0, 0.15, 1], [0.21, 0.24, 0.9]]) { tn(o, p[0], p[1], 0.7 * p[2], 0.01, 0.07, 800, 610, 0.09, 2); nz(o, p[0], p[1], 0.5 * p[2], 0.01, 0.06, 1, 1900, 1400, 1.6); } eq(o, 3, 1500, 1, 3); for (let i = 0; i < 22; i++) nz(o, 0.06 + i * 0.066, 0.07, 0.75 * (1 - i / 26), 0.01, 0.014, 0, rr(800, 1200), 340, 0.7); });
    def('bark', { n: 2, dur: 0.7, sr: 22050 }, (o) => { const f = rr(380, 450); tn(o, 0, 0.3, 0.7, 0.012, 0.075, f * 1.3, f * 0.72, 0.1, 2); nz(o, 0, 0.28, 0.8, 0.012, 0.06, 1, 1000, 620, 1); eq(o, 3, 850, 0.9, 4); sat(o, 1.8); });
    def('croak', { n: 2, dur: 1.5, sr: 16000 }, (o) => { for (const p of [[0, 0.42, 1], [0.62, 0.3, 0.6]]) { const f = rr(205, 235); tn(o, p[0], p[1], 0.7 * p[2], 0.03, 0.12, f * 1.1, f * 0.86, 0.12, 2); nz(o, p[0], p[1], 0.5 * p[2], 0.03, 0.1, 1, 900, 620, 1.2); } eq(o, 3, 780, 1, 4); sat(o, 1.6); const S = F.sr(); for (let i = 0; i < o.length; i++) o[i] *= 0.6 + 0.4 * Math.sin((i / S) * 176); });
    def('hooves', { n: 2, dur: 1.5, sr: 16000 }, (o) => { for (let i = 0; i < 15; i++) { const t = i * 0.092 + rr(0, 0.03), v = (1 - i / 18) * rr(0.5, 1); tn(o, t, 0.08, v, 0.002, 0.018, 122, 58, 0.02, 0); nz(o, t, 0.06, v * 0.5, 0.002, 0.012, 0, 1000, 320, 0.7); } });
    def('snort', { n: 2, dur: 0.8, sr: 22050 }, (o) => { nz(o, 0, 0.7, 0.9, 0.05, 0.16, 1, 900, 420, 0.7, 0.3); const S = F.sr(); for (let i = 0; i < o.length; i++) o[i] *= 0.45 + 0.55 * Math.abs(Math.sin((i / S) * 72)); });
    def('meow', { n: 3, dur: 0.85, sr: 22050 }, (o) => { const f = rr(500, 620); tn(o, 0, 0.3, 0.6, 0.07, 0.3, f * 0.85, f * 1.3, 0.12, 2); tn(o, 0.22, 0.5, 0.6, 0.06, 0.14, f * 1.3, f * 0.8, 0.2, 2); eq(o, 3, 1250, 1.4, 4); eq(o, 0, 3400, 0.7); });
    def('plop', { n: 3, dur: 0.6, sr: 22050 }, (o) => { const f = rr(230, 330); tn(o, 0, 0.12, 1, 0.003, 0.03, f, f * 2.6, 0.05, 0); nz(o, 0.01, 0.4, 0.4, 0.008, 0.06, 1, 1800, 1000, 0.6); for (let i = 0; i < 5; i++) { const g = rr(600, 1400); tn(o, rr(0.05, 0.3), 0.05, 0.16, 0.002, 0.01, g, g * 1.5, 0.03, 0); } });
  }
  if (typeof document === 'undefined' || !G.on || !G.alive) return;

  const P = G.player, Q = !!G.isQuest, X = G.alive, clamp = G.clamp, S = (X.sound = { list: [], now: [], on: true });
  /* 장소마다: [소리, x, z(장소 가운데에서), 땅에서 높이, 크기, 들리는 거리, 그 밖]. 크기는 바로 옆에서의 세기다.
     그 밖: in 집·굴 안의 소리, rate 빠르기, wind 바람이 셀수록 크다, every [가장 짧은, 가장 긴] 한 번씩 나는 소리의 사이(초) */
  const W1 = { wind: 1 }, IN = { in: 1 }, T = (a, b, o) => Object.assign({ every: [a, b] }, o);
  const MAP = {
    village: [['L.cloth', 4, 10, 2, 0.12, 9, W1], ['chime', -14, 6, 2.4, 0.2, 12, T(9, 24, W1)], ['ding', 12, -14, 4, 0.12, 12, T(7, 18, W1)]],
    town: [['L.clock', 13.5, 8.5, 12, 0.12, 13], ['L.cloth', -6, -30, 2, 0.1, 9, W1], ['L.hum', 20, -14, 3, 0.05, 8]],
    harbor: [['L.rope', 0, 0, 0, 0.18, 15, { shore: 1 }], ['L.crane', 0, 0, 7, 0.1, 22, { shore: 1, wind: 1 }], ['L.cloth', 10, -12, 7, 0.09, 12, W1]],
    dock: [['L.rope', 0, 0, 0, 0.17, 15, { shore: 1 }], ['L.crane', 20.6, 27.4, 8, 0.2, 24, W1], ['chain', 11, 19, 3, 0.14, 12, T(6, 16, W1)]],
    port: [['L.crane', -60, 75, 15, 0.22, 24, W1], ['L.crane', -24, 75, 15, 0.22, 24, W1], ['L.hum', 14, -12, 1.5, 0.11, 14]],
    ferry: [['L.rope', 0, 0, 0, 0.17, 15, { shore: 1 }], ['L.cloth', -8, -16, 7, 0.09, 12, W1], ['ding', 6, 6, 6, 0.12, 14, T(6, 15, W1)]],
    depot: [['L.hum', -8, 10, 2, 0.13, 13], ['L.sheet', 10, -6, 5, 0.13, 16, W1], ['creak', -14, -8, 3, 0.13, 12, T(10, 26, W1)]],
    light: [['L.mast', 0, 0, 20, 0.15, 24, W1], ['L.hum', 0, 0, 22, 0.07, 12, { night: 1 }]],
    wind: [['L.turb', 0, 0, 22, 0.24, 34, { turbine: 1, wind: 1 }], ['L.hum', -11, 10, 1.5, 0.13, 11]],
    station: [['L.hum', 6, -8, 2, 0.08, 10], ['L.mast', -6, -10, 9, 0.14, 18, W1], ['ding', -3.6, -3.2, 7, 0.12, 13, T(6, 15, W1)]],
    cabin: [['L.fire', -5.6, -5, 1, 0.14, 7, IN], ['L.brook', 6, 14, 0, 0.09, 12, { river: 1 }]],
    post: [['L.hum', -10, 6, 1.5, 0.12, 12], ['L.mast', 9, -11, 8, 0.12, 16, W1], ['ding', 1.2, -4.6, 8, 0.12, 13, T(6, 15, W1)]],
    crater: [['L.rumble', 0, 0, -4, 0.2, 40], ['L.steam', 45, -8, 0, 0.13, 13], ['creak', 13, 3, 3, 0.1, 10, T(12, 30, W1)]],
    farm: [['L.creak', -4, -23, 8, 0.15, 19, W1], ['L.cloth', -14, -17, 2, 0.12, 9, W1]],
    radar: [['L.motor', 0, 0, 12, 0.15, 22], ['L.hum', 14, 10, 1.5, 0.12, 12], ['L.mast', -14, -8, 10, 0.1, 18, W1]],
    quarry: [['L.crane', 15, -13.8, 9, 0.17, 26, W1], ['drip', -8, 6, 0, 0.12, 12, T(3, 9)], ['L.sheet', -16, -10, 4, 0.1, 14, W1]],
    camp: [['L.fire', 0, 0, 0.3, 0.16, 8], ['L.cloth', -19, 2, 2, 0.12, 10, W1], ['creak', 10, -8, 2, 0.1, 9, T(12, 28)]],
    fort: [['L.cloth', -6, -17, 7, 0.17, 18, W1], ['L.mast', 0, 0, 8, 0.1, 18, Object.assign({ rate: 0.72 }, W1)]],
    school: [['ding', 0, 0, 6, 0.18, 18, T(2.4, 8, Object.assign({ flag: 1 }, W1))], ['L.creak', 20, 22, 1.6, 0.09, 12, Object.assign({ rate: 1.35 }, W1)], ['L.sheet', -14, -12, 5, 0.09, 13, W1]],
    tanks: [['L.steam', 24, 21, 17, 0.2, 26, { rate: 0.62 }], ['L.hum', -6, 10, 1.5, 0.12, 13], ['L.crane', 0, -6, 6, 0.09, 20, Object.assign({ rate: 0.8 }, W1)]],
    air: [['L.cloth', 50, 24.4, 6, 0.16, 17, W1], ['L.sheet', -52, -10, 6, 0.13, 20, W1], ['L.hum', -25, -36, 3, 0.09, 12]],
    ranch: [['L.creak', 0, 0, 7, 0.14, 19, Object.assign({ pump: 1 }, W1)], ['creak', 1, -21, 3, 0.15, 13, T(8, 20)], ['snort', 0, 0, 1, 0.16, 12, T(16, 40, { pony: 1 })]],
    green: [['L.hum', 20, -25.6, 2, 0.13, 13], ['drip', -6, 4, 0, 0.14, 8, T(1.2, 3.4, IN)], ['L.motor', -14, -8, 3, 0.09, 13]],
    lodge: [['L.fire', -5.6, -5, 1, 0.12, 7, IN], ['chime', 6, 4, 2.6, 0.18, 12, T(10, 26, W1)]],
    mill: [['L.brook', 0, 0, 0, 0.2, 18, { river: 1 }], ['L.creak', 0, 0, 2, 0.18, 14, { rate: 0.68 }], ['creak', 6, -6, 4, 0.12, 10, T(9, 22)]],
    inn: [['L.fire', 0, 0, 1, 0.1, 7, IN], ['L.hum', 16, 10, 1.5, 0.09, 10], ['L.cloth', 12, -5, 9, 0.09, 12, W1]],
    apt: [['L.hum', -18, 26, 2, 0.14, 13], ['L.cloth', -1, 14, 10, 0.1, 14, W1], ['L.sheet', 16, -20, 9, 0.12, 18, W1]],
    brick: [['L.mast', -10.4, -18.2, 6, 0.17, 20, Object.assign({ rate: 0.55 }, W1)], ['L.sheet', 16, 14, 5, 0.12, 16, W1], ['creak', -21, 14, 3, 0.13, 11, T(9, 22, W1)]],
    hot: [['L.bubble', 0, 0, 0, 0.24, 11, { vent: 1 }], ['L.brook', 0, 0, 0, 0.1, 12, { vent: 2 }], ['chime', -8, 8, 2.6, 0.16, 11, T(12, 30, W1)]],
    geo: [['L.steam', 0, 0, 1, 0.24, 17, { vent: 1 }], ['L.hum', 10, 8, 3, 0.17, 17], ['L.steam', 0, 0, 1, 0.18, 15, { vent: 2, rate: 0.8 }]],
    bunker: [['L.hum', -15, -12, 1, 0.14, 11, IN], ['drip', 0, 0, 1, 0.17, 9, T(1.6, 5, { in: 1, drip: 1 })], ['L.mast', -15, 1, 5, 0.09, 16, W1]],
    salt: [['L.creak', 1, -21, 9, 0.12, 20, W1], ['L.brook', 8, 6, 0, 0.07, 12]],
    dive: [['L.rope', 0, 0, 0, 0.2, 16, { shore: 1 }], ['ding', 4, -6, 5, 0.13, 14, T(5, 14, W1)], ['L.cloth', 3, -27, 8, 0.1, 13, W1]],
    scrap: [['L.sheet', -6, 8, 2, 0.17, 18, W1], ['L.crane', -8, -4, 14, 0.15, 24, W1], ['chain', 6, 6, 3, 0.14, 12, T(7, 18, W1)]],
    grove: [['creak', 0, 0, 5, 0.18, 15, T(6, 16, { tree: 1 })], ['L.mast', 0, 0, 9, 0.08, 26, Object.assign({ rate: 0.45 }, W1)]],
    chapel: [['L.cloth', 0, -8, 6, 0.1, 13, W1], ['ding', 0, 0, 12, 0.13, 18, T(8, 20, W1)], ['chime', 13, 6, 2.6, 0.17, 11, T(11, 28, W1)]],
    mast: [['L.mast', 9, -4, 18, 0.26, 38, W1], ['L.hum', 15.4, 4.6, 1.5, 0.13, 11], ['ding', 9, -4, 6, 0.12, 14, T(5, 14, W1)]],
    dome: [['L.sheet', 5, 10, 7, 0.13, 20, W1], ['L.mast', 0, 0, 10, 0.12, 24, Object.assign({ rate: 0.6 }, W1)], ['drip', -6, 4, 0, 0.15, 11, T(2, 6, IN)]],
    yard: [['L.crane', -14, -14, 13, 0.21, 30, W1], ['L.hum', 14, 6, 1.5, 0.12, 13], ['chain', -14, 0, 8, 0.15, 15, T(6, 16, W1)]],
    north: [['L.rope', 0, 0, 0, 0.21, 16, { shore: 1 }], ['L.cloth', -5, -21, 2, 0.11, 9, W1], ['chime', 6, 8, 2.4, 0.16, 11, T(10, 26, W1)]],
    mine: [['drip', 0, 0, 1, 0.2, 10, T(1.1, 3.6, { in: 1, drip: 1 })], ['L.mast', 0, 0, 2, 0.12, 12, { in: 1, rate: 0.42, drip: 2 }], ['L.creak', -4, 2, 12, 0.1, 20, Object.assign({ rate: 0.8 }, W1)]],
    battery: [['L.mast', 2, 8, 6, 0.13, 20, Object.assign({ rate: 0.8 }, W1)], ['L.cloth', 13, 9, 4, 0.11, 12, W1], ['drip', 0, 0, 1, 0.13, 8, T(2, 6, { in: 1, drip: 1 })]],
    stones: [['L.mast', 0, 0, 3, 0.12, 20, Object.assign({ rate: 0.5 }, W1)]],
    islet: [['L.rope', 0, 0, 0, 0.2, 15, { shore: 1 }], ['L.cloth', 0, 8, 6, 0.12, 13, W1], ['chime', -8, -4, 2.4, 0.15, 11, T(11, 28, W1)]]
  };
  /* 다른 이름으로 돌려쓰는 소리: [파일, 빠르기, 낮은 쪽만] */
  const ALIAS = { 'L.rumble': ['L.storm', 0.5, 260], 'L.motor': ['L.hum', 1.5, 1500], chain: ['ding', 0.7, 0] };

  function shoreOf(p) {                                          // 장소에서 가장 가까운 물가(깊이 0.7 m)
    let b = null, bd = 1e9; for (let i = 0; i < 24; i++) for (let r = 4; r < 76; r += 4) { const x = p.x + Math.cos(i * 0.2618) * r, z = p.z + Math.sin(i * 0.2618) * r; if (G.heightAt(x, z) < -0.7) { if (r < bd) { bd = r; b = [x, z]; } break; } } return b;
  }
  function riverOf(p) { let b = null, bd = 34; if (G.riverD) for (let i = 0; i < 24; i++) for (let r = 0; r < 60; r += 5) { const x = p.x + Math.cos(i * 0.2618) * r, z = p.z + Math.sin(i * 0.2618) * r, d = G.riverD(x, z); if (d < bd) { bd = d; b = [x, z]; } } return b; }
  function build() {
    for (const n in MAP) {
      const p = G.poiById[n]; if (!p) continue; let k = 0;
      for (const q of MAP[n]) {
        const o = q[6] || {}, al = ALIAS[q[0]]; let x = p.x + q[1], z = p.z + q[2], y = null;
        if (o.shore) { const s = shoreOf(p); if (!s) { continue; } x = s[0]; z = s[1]; y = 0.4 + q[3]; }
        if (o.river) { const s = riverOf(p); if (s) { x = s[0]; z = s[1]; } else if (q[0] === 'L.brook') continue; }
        if (o.vent) { const V = (G.steamVents || []).map((v) => (v.x === undefined ? { x: v[0], z: v[1] } : v)).filter((v) => Math.hypot(v.x - p.x, v.z - p.z) < 90); if (V.length) { const v = V[Math.min(V.length - 1, (o.vent - 1) * 2)]; x = v.x; z = v.z; } else if (n !== 'hot') continue; }
        if (o.turbine && G.turbines && G.turbines.length) { G.turbines.slice(0, 4).forEach((t) => S.list.push({ n: 'L.turb', x: t.x, y: t.y - 4, z: t.z, v: q[4], ref: q[5], o: o, id: n, rate: 0.94 + X.hr(t.x, t.z) * 0.12, lp: 0, t: 0 })); continue; }
        if (o.drip) { const D = X.drips.filter((d) => Math.hypot(d.x - p.x, d.z - p.z) < 60); if (D.length) { const d = D[(o.drip * 3) % D.length]; x = d.x; z = d.z; y = d.y - d.h; } else if (n !== 'mine') continue; }
        if (o.flag) { const f = X.parts && G.poiById.school; if (f) { x = p.x + 0; z = p.z + 26; } }
        if (y === null) y = Math.max(0, G.heightAt(x, z)) + q[3];
        S.list.push({ n: al ? al[0] : q[0], x: x, y: y, z: z, v: q[4], ref: q[5], o: o, id: n, rate: (o.rate || 1) * (al ? al[1] : 1), lp: al ? al[2] : 0, t: 1 + 6 * X.hr(x, k++) });
      }
    }
    for (const f of X.floats || []) if (!f.boat) S.list.push({ n: 'ding', x: f.x, y: 1.4, z: f.z, v: 0.26, ref: 26, o: T(3.5, 9), id: 'sea', rate: 0.42, lp: 0, t: 8 * X.hr(f.x, f.z) });      // 종 달린 부표
  }

  /* ── 땅의 소리 ── 플레이어 둘레에서 찾아 따라다니는 자리: 물가, 갈대, 벌레·개구리 */
  const amb = { surf: { n: 'L.surfS', x: 0, y: 0.3, z: 0, v: 0, ref: 16, o: {}, id: 'coast', rate: 1, lp: 0 }, reed: { n: 'L.reed', x: 0, y: 1, z: 0, v: 0, ref: 9, o: { wind: 1 }, id: 'reed', rate: 1, lp: 0 }, bug: { n: 'L.cric', x: 0, y: 0.4, z: 0, v: 0, ref: 10, o: {}, id: 'night', rate: 1, lp: 0 }, frog: { n: 'L.frog', x: 0, y: 0.2, z: 0, v: 0, ref: 15, o: {}, id: 'marsh', rate: 1, lp: 0 } };
  let seekT = 0, bugT = 0;
  function seek() {
    const x0 = P.hx, z0 = P.hz, h0 = G.heightAt(x0, z0), W = X.W, dark = W.night > 0.5, sea = amb.surf, fresh = Math.hypot((x0 - 212) / 130, (z0 - 118) / 112) < 1 || (G.riverD && G.riverD(x0, z0) < 30); sea.v = 0; amb.reed.v = 0; amb.frog.v = 0;
    if (h0 < 14 && h0 > -4) {
      let bd = 60, bx = 0, bz = 0; for (let i = 0; i < 16; i++) for (let r = 3; r < bd; r += 5) { const x = x0 + Math.cos(i * 0.3927) * r, z = z0 + Math.sin(i * 0.3927) * r; if (G.heightAt(x, z) < 0) { bd = r; bx = x; bz = z; break; } }
      if (bd < 60) {
        const a = Math.atan2(z0 - bz, x0 - bx), up = G.heightAt(bx + Math.cos(a) * 9, bz + Math.sin(a) * 9), rock = up > 3.4;                      // 물가에서 9 m 안쪽이 3.4 m보다 높으면 바위 벼랑
        if (!fresh) { sea.n = rock ? 'L.surfR' : 'L.surfS'; sea.v = rock ? 0.22 : 0.15; sea.ref = rock ? 17 : 13; sea.rate = rock ? 0.96 : 1; sea.x = bx; sea.z = bz; }
        else { amb.reed.x = bx; amb.reed.z = bz; amb.reed.v = 0.13; if (dark || W.rain > 0.3) { amb.frog.x = bx + 3; amb.frog.z = bz - 2; amb.frog.v = W.rain > 0.3 && !dark ? 0.07 : 0.15; } }
      }
    }
    if (G.biome(x0, z0) === 'marsh') { amb.reed.v = 0.13; if (!amb.reed.x || Math.hypot(amb.reed.x - x0, amb.reed.z - z0) > 24) { amb.reed.x = x0 + 5; amb.reed.z = z0 + 3; } if (dark) { amb.frog.v = 0.15; if (Math.hypot(amb.frog.x - x0, amb.frog.z - z0) > 28) { amb.frog.x = x0 - 8; amb.frog.z = z0 + 6; } } }
    /* 풀벌레: 들은 높고 잦게, 솔숲은 낮고 드물게. 걸어가면 둘레의 다른 풀숲으로 자리를 옮긴다 */
    const B = amb.bug, b = G.biome(x0, z0), eve = dark || W.dusk > 0.5; B.v = eve && W.rain < 0.2 && h0 > 1 ? ({ field: 0.11, meadow: 0.1, pine: 0.075, dry: 0.08, marsh: 0.065 }[b] || 0) * (W.night > 0.5 ? 1 : 0.7) : 0; B.rate = b === 'pine' ? 0.62 : b === 'dry' ? 0.84 : 1;
    if (B.v && (Math.hypot(B.x - x0, B.z - z0) > 17 || (bugT -= 0.5) < 0)) { const a = Math.random() * 6.28, r = 6 + Math.random() * 7; B.x = x0 + Math.cos(a) * r; B.z = z0 + Math.sin(a) * r; bugT = 9; }
  }

  /* ── 섞기 ── */
  let fight = 0, sel = 0, bellN = 0, bellT = 0, woodT = 9, frame = 0; const top = S.now, live = new Map(), at3 = { x: 0, y: 0, z: 0 };
  const cond = (s) => (s.o.night && X.W.night < 0.5 ? 0 : 1) * (s.o.wind ? 0.35 + 1.15 * Math.min(1, X.W.k) : 1);
  function loud(s) {
    const d = Math.hypot(s.x - P.hx, s.y - P.hy, s.z - P.hz); s.d = d; if (d > s.ref * 5) return 0;
    const A = G.audio, roof = A.roof ? 1 : 0, edge = clamp(2 - d / (s.ref * 2.5), 0, 1);
    s.cut = s.o.in ? (roof ? 1 : 0.3) : roof ? 0.4 : 1;
    return (0.68 * s.v * cond(s) * s.cut * edge) / (1 + Math.pow(d / s.ref, 1.4));
  }
  function choose() {
    const L = S.list; top.length = 0;
    const offer = (s) => { const l = loud(s); s.l = l; if (l < 0.006) return; for (const t of top) if (t.n === s.n) { if (t.l < l) top[top.indexOf(t)] = s; return; } top.push(s); };
    for (let i = 0; i < L.length; i++) if (!L[i].o.every) offer(L[i]);
    offer(amb.surf); offer(amb.reed); offer(amb.bug); offer(amb.frog);
    top.sort((a, b) => b.l - a.l); if (top.length > (Q ? 4 : 5)) top.length = Q ? 4 : 5;
  }
  function lane(n, vol, s) {
    const A = G.audio, lp = (s.lp || 14000) * (s.cut < 1 ? 0.12 : 1) / (1 + s.d / 90);
    if (A.lane) A.lane('P.' + n, n, vol, s.rate, Math.max(300, lp), s.x, s.y, s.z, 'amb');
    else A.bed('P.' + n, vol, 0.3, s.rate, Math.max(300, lp), G.panTo(s.x, s.z), n);
  }
  const quiet = (n) => { const A = G.audio; if (A.lane) A.lane('P.' + n, '', 0, 1, 0, 0, 0, 0, 'amb'); else A.bed('P.' + n, 0, 0.4); };
  function once(s, dt) {
    if ((s.t -= dt) > 0) return; const e = s.o.every, k = s.o.wind ? 1.5 - 0.8 * Math.min(1, X.W.k) : 1; s.t = (e[0] + Math.random() * (e[1] - e[0])) * k;
    const l = loud(s); if (l < 0.006 || (s.o.night && X.W.night < 0.5)) return;
    if (s.o.pony) { const g = X.beasts && X.beasts.act.find((q) => q.k === 'pony'); if (!g) return; s.x = g.x; s.z = g.z; }
    at3.x = s.x; at3.y = s.y; at3.z = s.z;
    const v = G.audio.play(s.n, s.v * cond(s) * s.cut * (1 - 0.6 * fight), s.ref, s.ref * 5, s.d, at3, 2, 'pl' + s.n, 2, 'amb');
    if (v && s.rate !== 1) { const c = v.src || v.s || v; if (c && c.playbackRate) c.playbackRate.value *= s.rate; }
  }
  G.on('init', build);
  G.on('zone', function (phase, st) { if (st === 'shrink' && G.state === 'play') { bellN = Math.min(8, (phase | 0) + 1); bellT = 0.6; } });
  G.on('fire', function () { fight = 1; }); G.on('hurt', function () { fight = 1; });
  G.on('match', function () { bellN = 0; fight = 0; });
  G.on('tick', function (dt) {
    const A = G.audio; if (!A.M || !S.on) return;
    frame++; fight = Math.max(0, fight - dt * 0.16);
    if (P.air || P.alive === false && !G.spec) { S.mute = 1; } else S.mute = 0;
    if (bellN > 0 && (bellT -= dt) <= 0) {                       // 읍내 시계탑과 예배당의 종: 읍내가 먼저, 예배당은 반 박자 늦게
      bellT = 2.1; bellN--;
      for (const q of [['town', 13.5, 8.5, 15, 1], ['chapel', 0, -2, 13, 0.62]]) { const p = G.poiById[q[0]]; if (!p) continue; at3.x = p.x + q[1]; at3.y = p.y + q[3]; at3.z = p.z + q[2]; const d = Math.hypot(at3.x - P.hx, at3.z - P.hz); if (d < 1200) A.play('bell', 0.7 * q[4], 95, 1900, d, at3, 4, 'bell' + q[0], 2, 'amb'); }
    }
    if ((seekT -= dt) <= 0) { seekT = 0.5; seek(); }
    if ((sel -= dt) <= 0) { sel = 0.25; if (S.mute) top.length = 0; else choose(); for (const n of live.keys()) if (!top.some((s) => s.n === n)) { quiet(n); live.delete(n); } }
    if (frame % 2 === 0) for (let i = 0; i < top.length; i++) { const s = top[i]; live.set(s.n, 1); lane(s.n, loud(s) * (1 - 0.55 * fight), s); }
    if (S.mute) return;
    for (let i = frame % 6; i < S.list.length; i += 6) { const s = S.list[i]; if (s.o.every && Math.abs(s.x - P.hx) < 190 && Math.abs(s.z - P.hz) < 190) once(s, dt * 6); }
    /* 숲: 바람에 삐걱이는 줄기, 낮의 딱따구리 */
    if ((woodT -= dt) <= 0) {
      woodT = 9 + Math.random() * 16; if (fight > 0.3 || G.biome(P.hx, P.hz) !== 'pine' || A.roof) return;
      const a = Math.random() * 6.28, r = 14 + Math.random() * 26, peck = X.W.night < 0.5 && X.W.rain < 0.2 && Math.random() < 0.4; at3.x = P.hx + Math.cos(a) * r; at3.z = P.hz + Math.sin(a) * r; at3.y = G.heightAt(at3.x, at3.z) + 6;
      A.play(peck ? 'peck' : 'creak', peck ? 0.3 : 0.14 + 0.2 * Math.min(1, X.W.k), 16, 120, r, at3, 2, 'wood', 2, 'amb');
    }
  });
  const stop = () => { live.forEach((_, n) => quiet(n)); live.clear(); top.length = 0; };
  G.on('over', stop); G.on('title', stop);
  S.at = (x, z) => S.list.filter((s) => Math.hypot(s.x - x, s.z - z) < 70); S.loud = loud; S.choose = choose; S.amb = amb; S.seek = seek;
})();
