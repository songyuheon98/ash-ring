/* 잿빛 고리 · weather — 판 안에서 바뀌는 날씨. 판마다의 씨앗 하나와 구역 시계(zone.js)만으로 정해지므로 모두가 같은 하늘을 본다.
   하늘 = 시각(한낮 → 노을 → 달밤 → 새벽 → 아침)의 맑은 하늘에 날씨(구름·비·천둥·안개·흙먼지·재)를 얹은 것. 두 날씨 사이는 60~120초에 걸쳐 섞인다(render.js의 G.skyPaint에 수만 넘긴다).
   G.weather: wet 젖은 정도, rain 비, wind 바람 0~1.5, windA 바람이 부는 쪽(라디안: x = cos, z = sin), gust 돌풍, fog 안개, flash 번개, ash 재, dust 흙먼지, puddle 물웅덩이, dim 어두운 정도, t 날씨 시계(초)
   word·icon 지금 날씨의 말과 그림, title 오늘의 예보, list 예보 [{ t, word, icon }] · 사건: 'weather'(말이 바뀔 때), 'thunder'(소리가 닿는 때: 거리 m, 좌우)
   시험: G.weatherPlan(차례 번호, 씨앗)으로 고르고 G.weatherAt(초)로 시각을 붙든다(null이면 놓는다) */
(function () {
  'use strict';
  const G = window.G, K = G.SKYK, Q = G.isQuest, P = G.player, SK = G.SKIES;
  if (!K || !SK) return;
  const N = K.N, cl = G.clamp, ss = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const W = (G.weather = { wet: 0, rain: 0, wind: 0.3, windA: 0.527, gust: 0, fog: 0, flash: 0, ash: 0, t: 0, dust: 0, puddle: 0, dim: 0, night: 0, storm: 0, bow: 0, live: false, word: '맑음', icon: 'sun', title: '', list: [], total: 865, mask: 1 });

  /* ── 시각마다의 맑은 하늘 ── [d, 하늘]. d는 하루의 자리: 0 한낮, 1 늦은 오후, 2 노을, 3 해 진 뒤, 3.7 어스름, 5 달밤, 6.4 새벽 어스름, 7.1 해돋이, 8 아침, 9 낮 */
  const mix = (a, b) => Object.assign({}, a, b), DAY = SK[0], DUSK = SK[1], NIGHT = SK[5], MIST = SK[6];
  const GOLD = mix(DAY, { sunC: 0xffd49a, sunI: 2.75, hemi: 0.62, hs: 0xb6cdf0, hg: 0x806c50, hz: 0xe8d6b4, md: 0x9cb6cf, zn: 0x3a6ba6, ct: 0xffeccf, cb: 0x8590a8, cover: 0, ci: 0.45, cs: 0.5, fg: 0xc6cbcb, fs: 0xf3dcb4, fm: 0xa2b4c4, fa: 0.45, fog: [78, 455], band: 0.11, gs: [-0.03, 0, 0.06], gh: [0.035, 0.005, -0.045], glow: 1.4 });
  const AFTER = mix(DUSK, { sunC: 0xff8a4a, sunI: 1.35, hemi: 0.68, hs: 0x9fade0, hg: 0x665650, hz: 0xf58d4a, md: 0xa58599, zn: 0x274675, ct: 0xf59a6c, cb: 0x524e6e, cs: 0.2, fg: 0x9a8790, fs: 0xf0a468, fm: 0x7b7593, fog: [70, 440], band: 0.15, gs: [-0.05, 0, 0.08], gh: [0.04, 0, -0.04], lift: 0.004, ex: 1.05, night: 0.12, glow: 2 });
  const BLUE = mix(NIGHT, { sunC: 0xffb58c, sunI: 0, hemi: 0.98, hs: 0x93a9e0, hg: 0x4d5060, hz: 0x7c89ad, md: 0x425888, zn: 0x1a3258, ct: 0x8590b2, cb: 0x343f60, cover: 0, ci: 0.55, cs: 0, fg: 0x5a6b8c, fs: 0x927f94, fm: 0x475b80, fog: [70, 430], band: 0.18, gs: [-0.09, -0.02, 0.12], gh: [-0.03, 0, 0.05], lift: 0.01, sat: -0.05, ex: 1.1, night: 0.55, glow: 0.9 });
  const FIRST = mix(BLUE, { hz: 0xa79fb4, md: 0x56699a, zn: 0x213a66, ct: 0xa99fb8, fg: 0x6d7b98, fs: 0xb497a0, fm: 0x56688c, sunC: 0xffa67e, hemi: 0.95, night: 0.45, glow: 1.1 });
  const RISE = mix(MIST, { low: 0, gain: 0, fog: [66, 440], wet: 0, sunI: 1.9, ci: 0.6 });
  const MORN = mix(DAY, { sunC: 0xffe4c0, sunI: 2.4, hz: 0xd8dcda, md: 0x94b7d6, zn: 0x4479b2, fg: 0xc6d2da, fs: 0xf0e2cb, ci: 0.4, glow: 1.2 });
  const TOD = [[0, DAY], [1, GOLD], [2, DUSK], [3, AFTER], [3.7, BLUE], [4.9, NIGHT], [5.7, NIGHT], [6.4, FIRST], [7.1, RISE], [8, MORN], [9, DAY]].map((q) => [q[0], G.skyVec(q[1])]);
  /* 해와 달의 길: [d, 높이(도), 방위(도: x = cos, z = sin), 보이는 정도]. 해가 지면 빛이 스러진 뒤 달로 바뀐다 */
  const SUNP = [[0, 47, 122, 1], [1, 29, 143, 1], [2, 12.5, 157, 1], [3, 2.5, 165, 1], [3.35, -3, 168, 0], [4, -8, 170, 0], [6.5, -8, 8, 0], [6.75, -2, 10, 0], [7.1, 3.5, 13, 1], [7.5, 9.5, 16, 1], [8, 21, 24, 1], [9, 44, 48, 1]];
  const MOONP = [[3.6, 13, -78, 0], [4.7, 27, -58, 1], [5.2, 38, -47, 1], [5.9, 33, -30, 1], [6.35, 24, -20, 0], [7, 18, -10, 0]];

  /* ── 날씨 ── 낮의 모습(하늘 한 벌)과, 그것을 시각의 하늘에 얹는 정도: ca 빛깔, fa 안개 거리, ka 구름. 나머지는 비·바람·재 */
  const wx = (o, base, a) => Object.assign({ ca: 1, fa: 1, ka: 1, rain: 0, wind: 0.3, gust: 0.2, ash: 0, dust: 0, fog: 0, storm: 0 }, a, { v: G.skyVec(mix(base, o)) });
  const Y = {
    clear: wx({}, DAY, { ca: 0, fa: 0, ka: 0, wind: 0.25 }),
    high: wx({ cover: 0.0, ci: 1.0, cs: 0.35, sunI: 2.3, hz: 0xd0dce2, md: 0x9dbad2 }, DAY, { ca: 0.3, fa: 0.3, wind: 0.36 }),
    clouds: wx({ cover: 0.13, ci: 0.2, cs: 0.62, sunI: 2.3, cb: 0x7a8aa0, fog: [84, 470] }, DAY, { ca: 0.35, fa: 0.4, wind: 0.52, gust: 0.3 }),
    overcast: wx({}, SK[2], { wind: 0.36 }),
    drizzle: wx({ cover: 0.25 }, SK[7], { rain: 0.34, wind: 0.4, gust: 0.25 }),
    rain: wx({ fog: [40, 285], sunI: 0.8 }, SK[4], { rain: 0.72, wind: 0.62, gust: 0.4 }),
    /* 먹구름: 머리 위는 검푸르고 수평선 쪽만 환하게 트인, 비 오기 직전의 하늘. 돌풍이 먼저 온다 */
    dark: wx({ sunC: 0xd8d2c2, sunI: 0.95, hemi: 0.8, hs: 0xa9b8c8, hg: 0x5f5b50, hz: 0xc9c5ae, md: 0x6b7883, zn: 0x35414e, ct: 0x7d8892, cb: 0x323d49, cover: 0.42, cs: 0.3, fg: 0xa1a6a2, fs: 0xc3bda4, fm: 0x7b8892, fa: 0.45, fog: [62, 400], band: 0.1, gs: [-0.04, 0, 0.05], gh: [0.02, 0.005, -0.02], sat: 0.02, glow: 0.3 }, SK[4], { wind: 0.95, gust: 0.75, storm: 0.45 }),
    storm: wx({ sunC: 0xb4c2d0, sunI: 0.45, hemi: 0.9, hs: 0xa3b4c6, hg: 0x545449, hz: 0x77838b, md: 0x525e69, zn: 0x3e4a56, ct: 0x7d8991, cb: 0x3d4954, cover: 0.52, fg: 0x747f86, fs: 0x7f8a8f, fm: 0x65717b, fa: 0.35, fog: [34, 262], fe: 0.65, band: 0.2, gs: [-0.05, 0, 0.06], gh: [0, 0, 0.01], sat: 0, lift: 0.003, ex: 1.14, glow: 0 }, SK[4], { rain: 1, wind: 1.2, gust: 0.9, storm: 1 }),
    after: wx({ cover: 0.07, ci: 0.25, cs: 0.5, sunI: 2.45, hz: 0xd2e2ea, md: 0x82b0d6, zn: 0x376fa9, cb: 0x73839a, fog: [95, 520], sat: 0.08, fa: 0.35 }, DAY, { ca: 0.45, fa: 0.7, wind: 0.42 }),
    fog: wx({ sunI: 1.25, cover: 0.02, ci: 0.3, cs: 0, low: 30, gain: 2.1, fog: [12, 200], fe: 0.3, band: 0.3, fa: 0.25, fg: 0xc3cdd3, fs: 0xe2ddd2, fm: 0xb4c2cb }, SK[3], { fog: 1, wind: 0.1, gust: 0.05 }),
    mist: wx({ low: 0, gain: 0, fog: [40, 330], sunI: 1.9, cover: 0, cs: 0.2 }, SK[3], { ca: 0.7, fog: 0.45, wind: 0.16, gust: 0.1 }),
    dust: wx({ sunC: 0xffdca4, sunI: 1.9, hemi: 0.72, hs: 0xd9cba9, hg: 0x8a704c, hz: 0xdcc394, md: 0xbfad8a, zn: 0x7f8c98, ct: 0xeed9b2, cb: 0xa69676, cover: 0.0, ci: 0.6, cs: 0.2, fg: 0xcbb68f, fs: 0xe9d1a0, fm: 0xb8a482, fa: 0.4, fog: [30, 300], fe: 0.75, band: 0.24, gs: [0, 0, -0.03], gh: [0.03, 0.01, -0.05], sat: -0.04, glow: 1.5 }, DAY, { dust: 1, wind: 1.05, gust: 0.8 }),
    ash: wx({ sunC: 0xf2d9c0, sunI: 1.5, hemi: 0.78, hs: 0xc3c0c2, hg: 0x6f675f, hz: 0xb9aca2, md: 0x99928f, zn: 0x6c6c74, ct: 0xb7aca4, cb: 0x6b6768, cover: 0.3, ci: 0.2, cs: 0.15, fg: 0xa89f98, fs: 0xc7b19c, fm: 0x918b8a, fa: 0.4, fog: [48, 330], fe: 0.85, band: 0.18, gs: [-0.02, 0, 0.03], gh: [0.02, 0, -0.02], sat: -0.1, glow: 0.7 }, DAY, { ash: 1, wind: 0.32, gust: 0.15 })
  };
  const WORD = { clear: '맑음', high: '옅은 구름', clouds: '구름 많음', overcast: '흐림', drizzle: '이슬비', rain: '비', dark: '먹구름', storm: '천둥비', after: '비 갬', fog: '바다 안개', mist: '옅은 안개', dust: '흙바람', ash: '재 내림' };
  const ICON = { clear: 'sun', high: 'thin', clouds: 'part', overcast: 'cloud', drizzle: 'drip', rain: 'rain', dark: 'cloud', storm: 'bolt', after: 'bow', fog: 'fog', mist: 'fog', dust: 'wind', ash: 'ash' };

  /* ── 판의 줄거리 ── w 뽑힐 무게, d 하루의 자리 [판의 몫, d], s 날씨 [이름, 시작(판의 몫)]. 마지막 원은 노을이나 동틀 무렵에 놓이는 일이 많다 */
  const PLANS = (G.WEATHERS = [
    { n: '맑다가 천둥비, 저녁에 갬', w: 14, d: [[0, 0.15], [0.6, 1.1], [1, 2.45]], s: [['clear', 0], ['high', 0.1], ['dark', 0.24], ['storm', 0.34], ['after', 0.62], ['clear', 0.84]] },
    { n: '이슬비 내리는 아침, 차츰 맑음', w: 8, d: [[0, 7.3], [1, 8.9]], s: [['drizzle', 0], ['overcast', 0.3], ['after', 0.48], ['high', 0.74]] },
    { n: '바다 안개 낀 새벽, 해 뜨면 갬', w: 9, d: [[0, 6.6], [0.35, 7.2], [1, 8.5]], s: [['fog', 0], ['mist', 0.32], ['clear', 0.56], ['high', 0.8]] },
    { n: '맑은 낮, 붉은 저녁', w: 14, d: [[0, 0.4], [0.55, 1.5], [1, 2.95]], s: [['clear', 0], ['high', 0.28], ['clouds', 0.5], ['high', 0.74]] },
    { n: '노을 지나 달밤', w: 8, d: [[0, 1.75], [0.3, 2.8], [0.55, 4], [0.72, 5], [1, 5.3]], s: [['high', 0], ['clear', 0.3], ['clouds', 0.62], ['clear', 0.82]] },
    { n: '달밤에서 해돋이까지', w: 8, d: [[0, 5.1], [0.42, 5.7], [0.66, 6.5], [0.86, 7.1], [1, 7.5]], s: [['clear', 0], ['clouds', 0.2], ['mist', 0.46], ['high', 0.74]] },
    { n: '따뜻한 바람, 흙먼지', w: 8, d: [[0, 0.3], [1, 2.1]], s: [['clear', 0], ['dust', 0.2], ['clouds', 0.6], ['clear', 0.82]] },
    { n: '재 내리는 오후', w: 7, d: [[0, 0.3], [1, 2.3]], s: [['high', 0], ['ash', 0.22], ['overcast', 0.56], ['clear', 0.8]] },
    { n: '흐린 뒤 비, 늦게 갬', w: 9, d: [[0, 0], [1, 1.95]], s: [['overcast', 0], ['drizzle', 0.2], ['rain', 0.38], ['drizzle', 0.64], ['after', 0.8]] },
    { n: '저녁 바다 안개', w: 8, d: [[0, 0.9], [1, 2.7]], s: [['clear', 0], ['clouds', 0.2], ['fog', 0.4], ['mist', 0.66], ['clear', 0.84]] },
    { n: '밤 천둥비, 새벽에 갬', w: 6, d: [[0, 4.1], [0.25, 5], [0.6, 5.7], [1, 7.1]], s: [['dark', 0], ['storm', 0.16], ['rain', 0.44], ['after', 0.62], ['clear', 0.84]] },
    { n: '구름 흐르는 맑은 날', w: 13, d: [[0, 0], [1, 1.35]], s: [['clear', 0], ['clouds', 0.26], ['high', 0.52], ['clear', 0.78]] }
  ]);

  /* 지금 하늘을 옛 이름(G.SKIES[G.skyIdx])으로도 읽을 수 있게 같은 것을 두 칸에 둔다. 값이 눈에 띄게 달라지면 번호를 바꿔 끼워, 번호가 바뀔 때만 다시 셈하는 파일들(vfx·ambient)이 따라오게 한다 */
  const LIVE = mix(DAY, { live: true, w: 0, rain: false, drizzle: 0, night: 0, wet: 0, sun: [0, 1, 0], low: 0 }), L0 = SK.length;
  SK.push(LIVE, LIVE);

  let S = [], D = [], strikes = [], wetT = null, pudT = null, T = 865, seed = 16, hold = null, clock = 0, plan = null, pk = -1, r0 = null, gA = 0;
  const cur = new Float32Array(N), tod = new Float32Array(N), disc = new THREE.Vector3(0, 1, 0), INF = { a: Y.clear, b: Y.clear, an: 'clear', bn: 'clear', k: 1, d: 0 };

  function build(s, force) {
    seed = s;
    const r = (r0 = G.mulberry(s)), PH = G.ZONE_PHASES || [];
    for (let i = 0; i < 4; i++) r();
    T = 0; for (const p of PH) T += p.wait + p.shrink;
    if (!(T > 60)) T = 865;
    let q = r() * PLANS.reduce((a, p) => a + p.w, 0), i = 0;
    for (; i < PLANS.length - 1; i++) { q -= PLANS[i].w; if (q < 0) break; }
    if (force >= 0) i = force;
    plan = PLANS[i];
    const j = (r() - 0.5) * 0.14;                              // 하루의 자리도 판마다 조금 다르다
    D = plan.d.map((p) => [p[0] * T, p[1] + j]);
    S = plan.s.map((p, n) => ({ y: p[0], t: n ? (p[1] + (r() - 0.5) * 0.05) * T : 0, tr: n ? 60 + r() * 60 : 1 }));
    for (let n = 1; n < S.length; n++) { S[n].t = Math.max(S[n].t, S[n - 1].t + S[n - 1].tr + 20); S[n].tr = Math.min(S[n].tr, ((n + 1 < S.length ? plan.s[n + 1][1] * T : T * 1.2) - S[n].t) * 0.8); if (S[n].tr < 30) S[n].tr = 30; }
    gA = 0.3 + r() * 0.5;                                      // 오늘 바람이 부는 쪽
    /* 비·젖은 정도·물웅덩이를 1초마다 미리 셈해 둔다: 늦게 들어온 사람도 똑같이 젖은 땅을 본다 */
    const n = Math.ceil(T) + 240; wetT = new Float32Array(n); pudT = new Float32Array(n);
    let w = Y[S[0].y].rain > 0 ? 0.8 : 0, p = w * 0.6;
    for (let t = 0; t < n; t++) {
      const R = rainAt(t), y = Y[S[at(t)].y], dry = (0.6 + 0.6 * y.wind) * (y.v[K.sunI] > 1.5 ? 1.2 : 0.7);
      w = R > 0.03 ? Math.min(Math.max(w, Math.min(1, 0.45 + R)), w + (0.008 + R * 0.05)) : Math.max(0, w - dry / 210);
      p = R > 0.2 ? Math.min(1, p + R / 75) : Math.max(0, p - dry / 300);
      wetT[t] = w; pudT[t] = p;
    }
    /* 번개: 먹구름 때는 먼 데서 번쩍이고, 천둥비 때는 가까이도 떨어진다. 두 번개 사이는 적어도 3초 */
    strikes = [];
    let t = 4 + r() * 8, az = r() * 6.283;
    while (t < T + 200) {
      const y = Y[S[at(t)].y], k = kAt(t), pv = at(t) ? Y[S[at(t) - 1].y] : y, st = G.lerp(pv.storm, y.storm, k);
      az += (r() - 0.5) * 1.1;
      const near = r(), u = r(), e = r(), sd = (r() * 1e9) | 0;
      if (st > 0.2) strikes.push({ t: t, az: az, d: st > 0.75 && near < 0.3 ? 380 + u * 700 : st > 0.75 ? 1100 + u * 2200 : 2300 + u * 2600, two: e < 0.5, s: sd, heard: false });
      t += Math.max(3, (st > 0.75 ? 6 + e * 12 : 12 + e * 16));
    }
    W.title = plan.n; W.total = T; W.strikes = strikes;
    W.list = S.map((q2, n2) => ({ t: q2.t + (n2 ? q2.tr * 0.5 : 0), word: wordAt(q2.y, q2.t + q2.tr), icon: iconAt(q2.y, q2.t + q2.tr) }));
    pk = -1;
  }
  const at = (t) => { let i = S.length - 1; while (i > 0 && S[i].t > t) i--; return i; };
  const kAt = (t) => { const i = at(t); return i ? cl((t - S[i].t) / S[i].tr, 0, 1) : 1; };
  /* 비는 구름이 다 덮인 뒤에 시작하고, 갤 때는 구름보다 먼저 그친다 */
  function rainAt(t) { const i = at(t), a = i ? Y[S[i - 1].y].rain : Y[S[0].y].rain, b = Y[S[i].y].rain, k = kAt(t); return G.lerp(a, b, b > a ? ss(0.5, 1, k) : ss(0, 0.5, k)); }
  const dayAt = (t) => { let i = 0; while (i < D.length - 2 && D[i + 1][0] < t) i++; const a = D[i], b = D[i + 1]; return a[1] + (b[1] - a[1]) * cl((t - a[0]) / (b[0] - a[0]), 0, 1.15); };
  /* 하루의 자리에 맞춘 말과 그림: 맑은 하늘은 시각이 곧 이름이다. 모양이 저마다 달라 색을 몰라도 읽힌다 */
  const nightly = (d) => d > 4.2 && d < 6.3;
  function wordAt(y, t) {
    const d = dayAt(t);
    if (y === 'clear' || y === 'high') { if (nightly(d)) return '달밤'; if (d > 1.65 && d < 3.1) return '노을'; if (d >= 3.1 && d <= 4.2) return '저녁 어스름'; if (d >= 6.3 && d < 6.95) return '동틀 녘'; if (d >= 6.95 && d < 7.6) return '해돋이'; }
    if (nightly(d) && (y === 'rain' || y === 'drizzle')) return '밤비';
    if (nightly(d) && y === 'storm') return '밤 천둥비';
    return WORD[y];
  }
  function iconAt(y, t) { const d = dayAt(t); return y === 'clear' || y === 'high' ? (nightly(d) ? 'moon' : (d > 1.65 && d <= 4.2) || (d >= 6.3 && d < 7.6) ? 'half' : ICON[y]) : y === 'clouds' && nightly(d) ? 'mpart' : ICON[y]; }

  /* 시각 t의 하늘을 cur에 섞는다 */
  const path = (A, d, n) => { let i = 0; while (i < A.length - 2 && A[i + 1][0] < d) i++; const a = A[i], b = A[i + 1], k = cl((d - a[0]) / (b[0] - a[0]), 0, 1); return a[n] + (b[n] - a[n]) * k; };
  const lum = (v, i) => v[i] * 0.2126 + v[i + 1] * 0.7152 + v[i + 2] * 0.0722, D0 = TOD[0][1];
  function layer(y, w, kc) {                                   // 날씨 y를 w만큼 얹는다. 구름(kc)은 빛깔보다 먼저 온다
    const v = y.v, ca = y.ca * w, fa = y.fa * w, ka = y.ka * kc;
    if (ca > 0) {
      for (let c = 0; c < 33; c += 3) {                        // 날씨의 낮 빛깔을 이 시각의 밝기와 물빛에 맞춘다(구름 낀 저녁은 덜 붉고, 구름 낀 밤은 어둡다)
        const l = lum(tod, c) / Math.max(1e-4, lum(D0, c)), a = c === 0 ? ca * 0.75 : ca;
        for (let k = c; k < c + 3; k++) cur[k] += a * (v[k] * (l + (tod[k] / Math.max(1e-3, D0[k]) - l) * 0.45) - tod[k]);
      }
      const g = ca * (1 - 0.7 * tod[K.night]);
      for (let k = K.gs; k < K.gs + 6; k++) cur[k] += g * (v[k] - tod[k]);
      cur[K.sat] += g * (v[K.sat] - tod[K.sat]); cur[K.band] += ca * (v[K.band] - tod[K.band]); cur[K.fa] += ca * (v[K.fa] - tod[K.fa]);
    }
    cur[K.near] += fa * (v[K.near] - tod[K.near]); cur[K.far] += fa * (v[K.far] - tod[K.far]); cur[K.low] += fa * v[K.low]; cur[K.gain] += fa * v[K.gain];
    cur[K.cover] += ka * (v[K.cover] - tod[K.cover]); cur[K.ci] += ka * (v[K.ci] - tod[K.ci]); cur[K.cs] += ka * tod[K.cs] * (v[K.cs] / 0.55 - 1);
    cur[K.sunI] += w * tod[K.sunI] * (v[K.sunI] / 2.55 - 1); cur[K.hemi] += w * tod[K.hemi] * (v[K.hemi] / 0.6 - 1) * (1 - 0.45 * tod[K.night]);
    cur[K.glow] += w * tod[K.glow] * (v[K.glow] - 1); cur[K.ex] += w * (v[K.ex] - 1);
  }
  const X = G.skyX;
  function sample(t) {
    const i = at(t), k = kAt(t), a = i ? Y[S[i - 1].y] : Y[S[0].y], b = Y[S[i].y], d = dayAt(t), kl = ss(0, 1, k), kc = b.v[K.cover] * b.ka > a.v[K.cover] * a.ka ? ss(0, 0.75, k) : ss(0.15, 1, k);
    let n = 0; while (n < TOD.length - 2 && TOD[n + 1][0] < d) n++;
    const A = TOD[n], B = TOD[n + 1], u = cl((d - A[0]) / (B[0] - A[0]), 0, 1), va = A[1], vb = B[1];
    for (let q = 0; q < N; q++) cur[q] = tod[q] = va[q] + (vb[q] - va[q]) * u;
    layer(a, 1 - kl, 1 - kc); layer(b, kl, kc);
    /* 해와 달 */
    const moon = d > 3.62 && d < 6.62, M = moon ? MOONP : SUNP, on = path(M, d, 3), pr = cl(t / T, 0, 1), el = path(M, d, 1) + (moon ? (pr - 0.5) * 6 : 0), az = path(M, d, 2) * 0.017453, ce = Math.cos(el * 0.017453);
    disc.set(Math.cos(az) * ce, Math.sin(el * 0.017453), Math.sin(az) * ce);
    cur[K.sunI] = Math.max(0, cur[K.sunI] * on * (moon ? 1 : ss(-1.5, 4, el))); cur[K.glow] *= moon ? on : ss(-7.5, 0, el); cur[K.cs] = Math.max(0, cur[K.cs] * on);
    const cv = cl(cur[K.cover] / 0.3, 0, 1);
    X.moon = moon ? 1 : 0; X.disc = moon ? on * (1 - cv * 0.85) : 1; X.star = ss(0.4, 0.95, tod[K.night]);
    /* 비·바람·안개·재 */
    const R = rainAt(t), iw = cl(t, 0, wetT.length - 1.01), i0 = iw | 0, f = iw - i0, wind = G.lerp(a.wind, b.wind, b.wind > a.wind ? ss(0, 0.6, k) : kl), gu = G.lerp(a.gust, b.gust, kl);
    W.rain = R; W.wet = wetT[i0] + (wetT[i0 + 1] - wetT[i0]) * f; W.puddle = pudT[i0] + (pudT[i0 + 1] - pudT[i0]) * f;
    if (W.wet < 0.004) W.wet = 0;
    cur[K.wet] = W.wet; cur[K.rain] = R;
    const nz = G.noise2(t * 0.09, (seed % 97) + 0.5), n2 = G.noise2(t * 0.31, (seed % 89) + 7.5);
    W.gust = cl(gu * ss(0.42, 0.8, nz * 0.65 + n2 * 0.35) * 1.15, 0, 1); W.wind = wind; W.windA = gA + (G.noise2(t * 0.006, (seed % 53) + 3.5) - 0.5) * 1.1;
    W.fog = G.lerp(a.fog, b.fog, kl); W.ash = G.lerp(a.ash, b.ash, kl); W.dust = G.lerp(a.dust, b.dust, kl); W.storm = G.lerp(a.storm, b.storm, kl); W.night = tod[K.night];
    cur[K.hemi] *= 1 + W.night * Math.max(0.75 * W.storm, 0.4 * R);                // 한밤의 천둥비도 발밑과 사람은 알아볼 수 있게
    /* 무지개: 비가 그친 뒤 해가 낮게(40도 아래) 비칠 때 */
    const bn = S[i].y === 'after' ? t - S[i].t : -1;
    W.bow = bn > 0 && !moon ? ss(S[i].tr * 0.35, S[i].tr * 0.9, bn) * (1 - ss(150, 235, bn)) * ss(2, 7, el) * (1 - ss(33, 40, el)) : 0;
    X.bow = W.bow * 0.9; X.speed = 0.7 + W.wind * 1.7; X.wa = W.windA; X.storm = W.storm; X.shelf = cl(W.storm * 2.2, 0, 1) * (1 - ss(0.1, 0.6, R)) * (S[i].y === 'after' ? 0 : 1);
    INF.a = a; INF.b = b; INF.k = k; INF.d = d;
    W.t = t;
  }
  /* 옛 이름으로 읽는 값들 */
  const hx = (k) => { const e = (v) => { v = cl(v, 0, 1); return Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255); }; return (e(cur[k]) << 16) | (e(cur[k + 1]) << 8) | e(cur[k + 2]); };
  let sig = 0, sigT = 0;
  function publish(dt) {
    LIVE.sunI = cur[K.sunI]; LIVE.hemi = cur[K.hemi]; LIVE.cover = cur[K.cover]; LIVE.cs = cur[K.cs]; LIVE.ci = cur[K.ci]; LIVE.glow = cur[K.glow]; LIVE.ex = cur[K.ex];
    LIVE.sun[0] = disc.x; LIVE.sun[1] = Math.max(0.02, disc.y); LIVE.sun[2] = disc.z;
    LIVE.night = tod[K.night] > 0.5 ? tod[K.night] : 0; LIVE.wet = W.wet; LIVE.rain = W.rain > 0.66; LIVE.drizzle = W.rain > 0.02 ? W.rain / 0.7 : 0;
    const e = lum(cur, K.sunC) * LIVE.sunI * Math.max(0.1, disc.y) + lum(cur, K.hs) * LIVE.hemi; W.dim = 1 - cl(e / 1.25, 0, 1);
    if ((sigT -= dt) <= 0) {
      sigT = 2; const s = LIVE.sunI + LIVE.hemi * 2 + LIVE.night + (LIVE.rain ? 1 : 0) + lum(cur, K.sunC);
      if (Math.abs(s - sig) > 0.05) { sig = s; LIVE.sunC = hx(K.sunC); LIVE.hs = hx(K.hs); LIVE.hg = hx(K.hg); LIVE.zn = hx(K.zn); LIVE.hz = hx(K.hz); G.skyIdx = G.skyIdx === L0 ? L0 + 1 : L0; }
    }
  }
  const names = () => { const i = at(W.t), y = INF.k < 0.5 && i ? S[i - 1].y : S[i].y; return [wordAt(y, W.t), iconAt(y, W.t)]; };

  /* 구역 시계: 모두가 방장에게서 같은 구역 값을 받으므로 날씨 시계도 같다. 늦게 들어와도 맞는다 */
  function zoneClock() {
    const Z = G.zone, PH = G.ZONE_PHASES; if (!Z || !PH || !PH[Z.phase]) return G.matchT || 0;
    let t = 0; for (let i = 0; i < Z.phase; i++) t += PH[i].wait + PH[i].shrink;
    const p = PH[Z.phase]; return t + (Z.state === 'wait' ? p.wait - Z.t : Z.state === 'shrink' ? p.wait + p.shrink - Z.t : p.wait + p.shrink);
  }
  /* 방장이 새 판의 날씨를 뽑는다: 16 위의 수 하나가 씨앗이다(net3.js가 하늘 번호 자리에 실어 보낸다) */
  G.pickSky = () => 16 + ((Math.random() * 0xfffffff) | 0);
  G.weatherStart = function (s, force) {
    build(s, force === undefined ? -1 : force);
    W.live = true; hold = null; clock = zoneClock(); if (!(clock >= 0 && clock < T + 600)) clock = 0;
    G.skyIdx = L0; sig = -9; sigT = 0; acc = 9; flashT = -1; st = null; W.flash = X.flash = 0;
    for (const q of strikes) q.heard = q.t < clock;
    sample(clock); publish(0); G.skyPaint(cur, disc, true); W.word = said = ''; word();
  };
  G.weatherPlan = (i, s) => G.weatherStart(s || 4242, i);
  G.weatherAt = function (t) { hold = t; if (t === null || !W.live) return; clock = t; st = null; flashT = -1; sample(t); publish(9); G.skyPaint(cur, disc, true); for (const q of strikes) q.heard = q.t < t; word(); G.renderer.shadowMap.needsUpdate = true; };
  /* 붙박이 하늘(대기실, 연습장, 시험): 하늘의 값에서 비와 바람만 옮겨 적는다 */
  G.weatherStill = function (q, v) {
    W.live = false; W.flash = X.flash = 0; W.rain = v[K.rain]; W.wet = v[K.wet]; W.puddle = v[K.wet]; W.night = v[K.night]; W.fog = q.fog[1] < 300 && !q.rain ? 0.7 : q.low ? 0.6 : 0; W.ash = W.dust = W.storm = W.bow = 0;
    W.wind = q.rain ? 0.65 : q.drizzle ? 0.42 : 0.3; W.gust = 0; W.windA = 0.527; W.dim = q.night ? 0.8 : q.sunI < 1.2 ? 0.45 : 0.1; W.title = q.name; W.list = [];
    W.word = q.name; W.icon = q.night ? 'moon' : q.rain ? 'rain' : q.drizzle ? 'drip' : W.fog > 0.5 ? 'fog' : q.cover > 0.25 ? 'cloud' : q.sun[1] < 0.24 ? 'half' : 'sun';
  };
  const SAY = { dark: '먹구름이 몰려옵니다. 곧 비가 옵니다', storm: '천둥비: 빗소리에 발소리가 묻힙니다', rain: '비: 빗소리에 발소리가 묻힙니다', fog: '바다 안개: 멀리 보이지 않습니다', dust: '흙바람: 먼 곳이 흐려집니다', ash: '화산재가 내립니다', after: '비가 그칩니다' }; let said = '';
  function word() { const q = names(); if (q[0] === W.word && q[1] === W.icon) return; const first = !W.word; W.word = q[0]; W.icon = q[1]; LIVE.name = q[0]; G.emit('weather', W.word, W.icon);
    const y = S[at(W.t)].y; if (!first && hold === null && SAY[y] && said !== y && G.state === 'play' && G.feed) { said = y; G.feed(SAY[y], 'info'); }      // 놀이에 영향을 주는 날씨가 오면 한 줄로 알린다
  }

  /* ── 번개와 천둥 ── 한 번개는 부드럽게 솟았다 스러지는 빛 한두 번(어느 1초를 보아도 세 번을 넘지 않는다). '번쩍임 줄이기'를 켜면 천천히 밝아졌다 어두워지는 옅은 빛 한 번이다 */
  const OPT = 'calmFlash';
  if (G.OPTDEF && !(OPT in G.OPTDEF)) {
    G.OPTDEF[OPT] = false; let v = false;
    try { v = JSON.parse(window.localStorage.getItem('ash-ring-options') || '{}')[OPT] === true; } catch (e) { /* 저장소를 못 쓰면 끔 */ }
    G.opt[OPT] = v;
    const pg = G.MENU_PAGES && G.MENU_PAGES.find((q) => q.id === 'gfx');
    if (pg && !pg.rows.some((q) => q.k === OPT)) pg.rows.push({ k: OPT, def: false, label: '번쩍임 줄이기', note: '천둥이 칠 때 하늘이 번쩍이는 대신 천천히 옅게 밝아집니다. 번쩍이는 빛이 불편하면 켜세요.', opts: [[false, '끔'], [true, '켬']] });
  }
  let flashT = -1, st = null, acc = 0, bolt = null, bp = null;
  const env = (t, two) => (t < 0 ? 0 : t < 0.05 ? t / 0.05 : Math.exp(-(t - 0.05) / 0.11)) + (two && t > 0.36 ? 0.55 * (t < 0.42 ? (t - 0.36) / 0.06 : Math.exp(-(t - 0.42) / 0.16)) : 0);
  const cam = new THREE.Vector3();
  /* 가까운 번개의 줄기: 구름 밑에서 땅까지 꺾여 내려오는 가는 띠와 가지 몇 개. 번쩍이는 동안만 그린다 */
  function makeBolt() {
    const g = new THREE.BufferGeometry(); bp = new Float32Array(150 * 18); g.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    bolt = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying float vY; void main() { vY = position.y; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float k; varying float vY; void main() { gl_FragColor = vec4(vec3(0.72, 0.82, 1.0) * (k * smoothstep(400.0, 270.0, vY)), 1.0); }' }));
    bolt.frustumCulled = false; bolt.renderOrder = 6; bolt.visible = false; G.scene.add(bolt);
  }
  function drawBolt(q) {
    if (!bolt) makeBolt();
    const r = G.mulberry(q.s), ox = cam.x + Math.cos(q.az) * q.d, oz = cam.z + Math.sin(q.az) * q.d, nx = -Math.sin(q.az), nz = Math.cos(q.az), gy = Math.max(0, G.heightAt(ox, oz)), top = 330 + r() * 90, dw = q.d / 700;
    let n = 0;
    const seg = (u0, y0, u1, y1, w0, w1) => { if (n >= bp.length - 18) return; const p = (u, y) => { bp[n++] = ox + nx * u; bp[n++] = y; bp[n++] = oz + nz * u; }; p(u0 - w0, y0); p(u0 + w0, y0); p(u1 + w1, y1); p(u0 - w0, y0); p(u1 + w1, y1); p(u1 - w1, y1); };
    const run = (u, y, to, w, slope, depth) => { while (y > to) { const s = 9 + r() * 20, y1 = Math.max(to, y - s), u1 = u + (r() - 0.5 + slope) * s * 0.95; seg(u, y, u1, y1, w, w * 0.97); w *= 0.97; if (depth && r() < 0.17) run(u1, y1, y1 - 40 - r() * 90, w * 0.45, (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5), 0); u = u1; y = y1; } };
    run((r() - 0.5) * 80, top, gy - 2, 1.15 * dw, (r() - 0.5) * 0.3, 1);
    bolt.geometry.setDrawRange(0, n / 3); bolt.geometry.attributes.position.needsUpdate = true;
  }
  let lastTh = -99;
  function thunder(q) {                                         // 소리가 닿는 때. 소리 파일이 'thunder'를 듣고 스스로 울리면 여기서는 울리지 않는다
    const A = G.audio, x = cam.x + Math.cos(q.az) * 100, z = cam.z + Math.sin(q.az) * 100, pan = G.panTo ? G.panTo(x, z) : 0;
    lastTh = W.t; heard = 0; W.az = q.az;
    G.emit('thunder', q.d, pan);
    if (!heard && A && A.thunder && q.d < 3200) A.thunder(0);
    if (q.d < 1200 && G.shake) G.shake(0.1 * (1 - q.d / 1400));
  }
  let heard = 0;
  function lightning(dt, out) {
    let f = 0;
    if (W.live && out && G.state !== 'title') {
      for (let i = 0; i < strikes.length; i++) {
        const q = strikes[i];
        if (q.t > W.t) break;
        const age = W.t - q.t;
        if (age < 0.12 && st !== q) { st = q; flashT = 0; if (q.d < 1300 && !G.opt[OPT]) drawBolt(q); }
        if (!q.heard && age > q.d / 340) { q.heard = true; if (age < q.d / 340 + 1) thunder(q); }
      }
      if (st && flashT >= 0) {
        flashT += dt; const calm = !!G.opt[OPT], amp = G.lerp(1, 0.28, cl((st.d - 400) / 3600, 0, 1)) * (G.inVR ? 0.6 : 1);
        f = calm ? 0.3 * amp * Math.sin(Math.PI * cl(flashT / 1.1, 0, 1)) : Math.min(1, env(flashT, st.two)) * amp;
        if (flashT > 1.4) { flashT = -1; f = 0; }
        const e = st.d < 1300 ? 0.34 : 0.22, l = Math.hypot(1, e); X.fx = Math.cos(st.az) / l; X.fy = e / l; X.fz = Math.sin(st.az) / l;
      }
    } else { flashT = -1; st = null; }
    W.flash = X.flash = f * (1 - (G.stormK || 0) * 0.7);
    if (bolt) { bolt.visible = f > 0.03 && st && st.d < 1300 && !G.opt[OPT]; bolt.material.uniforms.k.value = Math.min(1.4, f * 1.7); }
  }

  /* ── 놀이에 미치는 것 ── */
  /* 안개 속에서 사람을 알아볼 수 있는 거리(m): 셰이더의 안개 식과 똑같이 눈과 상대의 높이로 잰다. 봇도 이 거리 너머는 보지 못한다(0.72: 안개가 82%를 덮어 그림에서도 사람이 막 묻히는 거리) */
  G.sight = function (ay, by) {
    const V = W.live ? cur : null, near = V ? V[K.near] : G.fogBase.near, far = V ? V[K.far] : G.fogBase.far, b = V ? V[K.low] : 0;
    let a = 1;
    if (b > 0) { const y0 = b * Math.max(ay, 0), y1 = b * Math.max(by, 0), h = y1 - y0; a = Math.abs(h) < 0.01 ? Math.exp(-y0) : (Math.exp(-y0) - Math.exp(-y1)) / h; }
    return (near + 0.72 * (far - near)) / Math.max(0.05, a * (V ? 1 + V[K.gain] : 1));
  };
  /* 소리를 가리는 정도: 빗소리와 천둥, 거센 바람이 발소리와 엔진 소리를 덮는다. 1이면 다 들린다 */
  const cover = () => 1 - 0.42 * W.rain - 0.12 * cl(W.wind + W.gust * 0.5 - 0.6, 0, 1) - (W.t - lastTh < 2.2 ? 0.2 : 0);
  G.on('init', function () {
    const A = G.audio, BA = G.BA;
    if (A && A.thunder) { const t0 = A.thunder; A.thunder = function () { heard++; return t0.apply(this, arguments); }; }
    if (BA && BA.noise && BA.range) {                          // 봇의 귀와 눈. 발소리와 엔진(70 m 아래)은 비에 묻히고, 총성은 조금만 준다
      const n0 = BA.noise, g0 = BA.range;
      BA.noise = function (x, z, r, who) { return n0.call(this, x, z, r * (r > 71 ? 1 - (1 - W.mask) * 0.3 : W.mask), who); };
      BA.range = function (b, t) {
        let r = g0.call(this, b, t); const lit = t.shotT && G.now - t.shotT < 2;
        r *= 1 - (lit || W.flash > 0.25 ? 0 : 0.24 * W.night + 0.1 * W.storm) - 0.12 * W.rain;      // 어둠 속에서는 늦게 보인다. 총구 불꽃과 번개는 자리를 드러낸다
        return Math.min(r, G.sight(b.y + 1.5, t.y === undefined ? P.hy : t.y + 1));
      };
    }
    if (A && A.stepSnd) { const s0 = A.stepSnd; A.stepSnd = function (s, run, d, pan, v) { return s0.call(this, s, run, d, pan, (v === undefined ? 1 : v) * (d > 0.5 ? W.mask : 1)); }; }
    if (A && A.vehicle) { const v0 = A.vehicle; A.vehicle = function (k, on, sp, d) { return v0.call(this, k, on, sp, d > 4 ? d * (1 + 0.5 * W.rain) : d); }; }
  });

  /* ── 매 프레임 ── 하늘을 새로 섞는 것은 초당 다섯 번(번개는 매 프레임). 배열을 만들지 않는다 */
  let flT = 0;
  G.on('tick', (G.weatherTick = function (dt, now, s) {
    const out = s === 'play' || s === 'over' || s === 'lobby';
    G.camera.getWorldPosition(cam);
    if (W.live) {
      if (hold !== null) { clock = hold; flT = 0; } else {
        const c = zoneClock(), q = c - clock; clock = Math.abs(q) > 4 ? c : clock + dt * (G.zone && G.zone.state === 'done' ? 0 : 1) * 1 + (q - dt) * Math.min(1, dt * 0.6);
      }
      W.t = clock;
      if ((acc += dt) >= 0.2) { const e = acc; acc = 0; sample(clock); publish(e); G.skyPaint(cur, disc, false); word(); }
    }
    lightning(dt, out);
    W.mask = cl(cover(), 0.4, 1);
    /* 총구 불꽃이 도드라지는 정도: 밤뿐 아니라 어두운 천둥비에서도 */
    if (W.live) G.nightK = Math.max(W.night, 0.42 * W.storm);
    /* 바람: 풀·나무(flora2.js가 먼저 적은 값을 덮는다), 연기, 낙하산 */
    const c = Math.cos(W.windA), z = Math.sin(W.windA), F = G.floraU && G.floraU.wind.value, V = G.vfx;
    if (F && out) { flT += (0.62 + W.wind * 1.15 + W.gust * 0.85 + (G.stormK || 0) * 1.3 - flT) * Math.min(1, dt * 1.6); F.x = c; F.y = z; F.w = flT; }
    if (V && V.wind !== undefined) { V.wx += (c - V.wx) * Math.min(1, dt * 0.05); V.wz += (z - V.wz) * Math.min(1, dt * 0.05); V.wind += ((out ? 0.16 + W.wind * 0.5 : 0.34) - V.wind) * Math.min(1, dt * 0.08); }
    if (s === 'play' && P.air && P.glide && !P.ride) { const a = (W.wind * 1.1 + W.gust * 0.7) * (G.inVR ? 0.6 : 1) * 3 * dt; P.vx += c * a; P.vz += z * a; }
  }));
  G.on('match', function () { if (W.live) { for (const q of strikes) q.heard = q.t < clock; if (G.feed) G.feed('예보 · ' + W.title, 'info'); } });

  /* ── 날씨 표시 ── 그림은 모양이 저마다 다르다: 해, 달, 반쪽 해, 구름, 빗줄기, 번개, 안개 줄, 바람 줄, 재 알갱이, 무지개 */
  const C0 = 'M7 17.5h10.2a3.8 3.8 0 0 0 .6-7.5 5.6 5.6 0 0 0-10.7-1.1A4.4 4.4 0 0 0 7 17.5z', C1 = 'M7 14h10.2a3.6 3.6 0 0 0 .5-7.1A5.4 5.4 0 0 0 7.3 5.8 4.2 4.2 0 0 0 7 14z', RAY = (cx, cy, r0, r1, a) => a.map((q) => 'M' + (cx + Math.cos(q) * r0).toFixed(1) + ' ' + (cy + Math.sin(q) * r0).toFixed(1) + 'L' + (cx + Math.cos(q) * r1).toFixed(1) + ' ' + (cy + Math.sin(q) * r1).toFixed(1)).join('');
  const ST = '<path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="', FI = '<path fill="currentColor" d="', E8 = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => i * 0.7854);
  const ART = {
    sun: '<circle cx="12" cy="12" r="4.4" fill="currentColor"/>' + ST + RAY(12, 12, 7, 9.6, E8) + '"/>', moon: FI + 'M15.8 3.2a9 9 0 1 0 5 12.6A7.6 7.6 0 0 1 15.8 3.2z"/>',
    half: FI + 'M7 15a5 5 0 0 1 10 0z"/>' + ST + 'M2.5 15H5M19 15h2.5M5 19h14' + RAY(12, 15, 7.4, 10, [4.0, 4.712, 5.42]) + '"/>', thin: '<circle cx="9.5" cy="9" r="3.6" fill="currentColor"/>' + ST + RAY(9.5, 9, 5.8, 7.8, [2.6, 3.4, 4.1, 4.9, 5.7]) + 'M6 16.5h12M10 20h9"/>',
    part: '<circle cx="8" cy="8" r="3.4" fill="currentColor"/>' + ST + RAY(8, 8, 5.4, 7.2, [2.7, 3.5, 4.3, 5.1]) + '"/><g transform="translate(2.5 3.2)" stroke="#10171b" stroke-width="1.6">' + FI + C0 + '"/></g>', mpart: FI + 'M10.6 2.6a6 6 0 1 0 3.4 7.6 5 5 0 0 1-3.4-7.6z"/><g transform="translate(2.5 3.2)" stroke="#10171b" stroke-width="1.6">' + FI + C0 + '"/></g>',
    cloud: FI + C0 + '"/>', drip: FI + C1 + '"/>' + ST + 'M9 17.5v1.6M15 17.5v1.6M12 20v1.4"/>', rain: FI + C1 + '"/>' + ST + 'M8.6 17l-1.2 4M12.6 17l-1.2 4M16.6 17l-1.2 4"/>', bolt: FI + C1 + '"/>' + FI + 'M13.4 14.6L8.6 19h3l-1.4 4 5-5h-3.2z"/>',
    fog: ST + 'M4 7h11M8 11h12M4 15h13M8 19h9"/>', wind: ST + 'M3 9h11.5a2.6 2.6 0 1 0-2.4-3.6M3 13h16a2.4 2.4 0 1 1-2.2 3.4M3 17h8.5a2 2 0 1 1-1.8 2.9"/>', ash: FI + C1 + '"/><g fill="currentColor"><circle cx="8" cy="17.5" r="1.3"/><circle cx="12.5" cy="19.5" r="1.3"/><circle cx="16.5" cy="17" r="1.3"/><circle cx="9.5" cy="21.8" r="1"/></g>', bow: ST + 'M3 19a9 9 0 0 1 18 0M6.6 19a5.4 5.4 0 0 1 10.8 0"/>'
  };
  G.weatherIcon = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ART[k] || ART.cloud) + '</svg>';
  let chip = null, fore = null, chipK = '', foreK = '', uiT = 0;
  const mk = (t, c, p) => { const e = document.createElement(t); e.className = c; if (p) p.appendChild(e); return e; };
  function makeUI() {
    const css = document.createElement('style');
    css.textContent = '.wxchip{display:flex;align-items:center;gap:.3rem;align-self:flex-end;padding:.1rem .5rem .1rem .35rem;font-size:.74rem;font-weight:600;line-height:1.5;color:#eef3f1;background:rgba(14,20,24,.62);border-radius:.25rem;white-space:nowrap}.wxchip svg{width:1.15rem;height:1.15rem;flex:none}' +
      '.wxfore{position:absolute;left:.35rem;bottom:2.45rem;display:flex;flex-direction:column;gap:0;padding:.3rem .5rem;color:#eef3f1;background:rgba(12,18,22,.8);border-radius:.3rem;font-size:.72rem;line-height:1.45;pointer-events:none}.wxfore b{font-size:.68rem;font-weight:600;opacity:.8}.wxfore div{display:flex;align-items:center;gap:.4rem}.wxfore svg{width:1.1rem;height:1.1rem;flex:none}.wxfore time{min-width:3.3rem;font-variant-numeric:tabular-nums;opacity:.85}.wxfore .now{font-weight:700}.wxfore .now time{opacity:1}';
    document.head.appendChild(css);
    const box = document.querySelector('.mapbox'), big = document.querySelector('#bigmap .bigbox');
    if (box) { chip = mk('div', 'wxchip'); chip.hidden = true; const m = box.querySelector('#mini'); box.insertBefore(chip, m ? m.nextSibling : null); }
    if (big) { fore = mk('div', 'wxfore', big); fore.hidden = true; if (getComputedStyle(big).position === 'static') big.style.position = 'relative'; }
  }
  const mm = (s) => { s = Math.max(0, Math.round(s / 10) * 10); return s < 60 ? s + '초 뒤' : ((s / 60) | 0) + '분' + (s % 60 >= 30 ? ' 반' : '') + ' 뒤'; };
  /* 예보 한 줄(VR 손목 지도와 안내에서도 쓴다): '천둥비 · 2분 뒤 비 갬' */
  G.weatherLine = function () { const n = W.live ? W.list.find((q) => q.t > W.t + 8 && q.word !== W.word) : null; return W.word + (n ? ' · ' + mm(n.t - W.t) + ' ' + n.word : ''); };
  /* VR 손목 지도의 날씨 띠(xrtab.js가 지도를 그린 뒤 부른다): 그림과 말, 다음 날씨. 그림은 처음 쓸 때 한 번 만들어 둔다 */
  const IMG = {};
  G.weatherStrip = function (g, x, y, font) {
    if (!W.live) return;
    const k = W.icon; let im = IMG[k];
    if (!im) { im = IMG[k] = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" color="#fff">' + (ART[k] || ART.cloud) + '</svg>'); }
    const t = G.weatherLine(); g.save(); g.font = '700 27px ' + (font || G.FB || 'sans-serif'); g.textAlign = 'left'; g.textBaseline = 'middle';
    const w = g.measureText(t).width + 72; g.fillStyle = 'rgba(15,20,23,0.82)'; g.fillRect(x, y, w, 46);
    if (im.complete && im.naturalWidth) g.drawImage(im, x + 10, y + 4, 38, 38);
    g.fillStyle = '#f3ead7'; g.fillText(t, x + 58, y + 24); g.restore();
  };
  /* 구역 벽(zone.js)은 안개를 받지 않아 폭풍우 속에서도 수평선에 주황 점선으로 떠 보였다: 먼 곳은 다른 땅처럼 안개에 잠기게 한다. 가까운 벽은 그대로다. 벽의 빗금은 멀리서 점선처럼 아른거리므로 110 m부터 고르게 뭉갠다 */
  function fogWall() {
    for (const o of G.scene.children) {
      const m = o.material, g = o.geometry; if (!m || !m.isMeshBasicMaterial || m.fog || !g || g.type !== 'CylinderGeometry' || g.parameters.radialSegments !== 72 || !G.fogGLSL) continue;
      m.onBeforeCompile = (sh) => {
        for (const k of ['fxD', 'fxA', 'fxB', 'fxC', 'fogNear', 'fogFar']) if (G.fxU[k]) sh.uniforms[k] = G.fxU[k];
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWv;').replace('#include <project_vertex>', '#include <project_vertex>\nvWv = mvPosition.xyz * mat3(viewMatrix);');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWv;\n' + G.fogGLSL).replace('#include <map_fragment>', 'vec4 wc = texture2D(map, vUv); wc = mix(wc, texture2DLodEXT(map, vUv, 5.0), smoothstep(110.0, 260.0, length(vWv))); diffuseColor *= wc;\ndiffuseColor.a *= 1.0 - 0.94 * fxFogK(vWv, -(viewMatrix[3].xyz * mat3(viewMatrix)).y);');
      };
      m.customProgramCacheKey = () => 'wall|fog'; m.needsUpdate = true;
    }
  }
  G.on('init', function () {
    makeUI(); makeBolt(); fogWall();
    for (const o of G.scene.children) { const u = o.material && o.material.uniforms; if (u && u.lay && u.col && u.box) o.onBeforeRender = () => { if (G.puffCol) u.col.value.copy(G.puffCol); }; }      // 비행선 곁의 낮은 구름도 하늘빛을 따른다(밤과 폭풍 속에서 하얗게 뜨지 않게)
  });
  G.on('tick', function (dt, now, s) {
    if ((uiT -= dt) > 0) return;
    uiT = 0.5;
    const on = W.live && (s === 'play' || s === 'over');
    if (chip) {
      if (chip.hidden === on) chip.hidden = !on;
      if (on && chipK !== W.word + W.icon) { chipK = W.word + W.icon; chip.innerHTML = G.weatherIcon(W.icon); mk('span', '', chip).textContent = W.word; }
    }
    if (fore) {
      const f = on && !!G.bigMap; if (fore.hidden === f) { fore.hidden = !f; if (f) { const b = fore.parentNode, m = b.querySelector('canvas'); if (m) fore.style.bottom = Math.round(b.getBoundingClientRect().bottom - m.getBoundingClientRect().bottom + 6) + 'px'; } }      // 설명 줄이 두 줄로 접히는 작은 화면에서도 지도 안쪽 구석에 놓는다
      if (f) {
        const i = at(W.t), key = i + W.word + Math.round(W.t / 10);
        if (key !== foreK) {
          foreK = key; fore.textContent = ''; mk('b', '', fore).textContent = '예보 · ' + W.title;
          const row = (ic, t, w, now2) => { const e = mk('div', now2 ? 'now' : '', fore); e.innerHTML = G.weatherIcon(ic); mk('time', '', e).textContent = t; mk('span', '', e).textContent = w; };
          row(W.icon, '지금', W.word, true); let last = W.word, n = 0;
          for (const q of W.list) if (q.t > W.t + 8 && q.word !== last && n < 3) { row(q.icon, mm(q.t - W.t), q.word); last = q.word; n++; }
        }
      }
    }
  });
})();
