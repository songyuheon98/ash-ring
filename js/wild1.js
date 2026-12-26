/* 잿빛 고리 · wild1 — 들판의 땅 다듬기: 용암 굴이 지나는 둔덕, 물 빠진 도랑, 바닷가 모래 언덕. 지형을 그리기 전(terrain.js 바로 뒤)에 높이 격자를 고친다.
   여기 적은 자리(G.wildland)를 wild2·wild6이 그대로 써서 그 위에 돌과 나무를 얹는다 */
(function () {
  'use strict';
  const G = window.G, SEG = G.cfg.SEG, SIZE = G.cfg.SIZE, N = SEG + 1, cell = SIZE / SEG, H = SIZE / 2, hg = G.hgrid, sm = (v) => G.smooth(v < 0 ? 0 : v > 1 ? 1 : v);
  const L = (G.wildland = {});
  /* 네모 안의 격자점마다 fn(x, z, 지금 높이) → 새 높이. 길과 다진 땅은 건드리지 않는다 */
  function each(x0, x1, z0, z1, fn) {
    for (let iz = Math.max(0, Math.ceil((z0 + H) / cell)); iz <= Math.min(SEG, Math.floor((z1 + H) / cell)); iz++) for (let ix = Math.max(0, Math.ceil((x0 + H) / cell)); ix <= Math.min(SEG, Math.floor((x1 + H) / cell)); ix++) {
      const x = -H + ix * cell, z = -H + iz * cell; if (G.pathD(x, z) < 5 || G.flatW(x, z) > 0) continue;
      const i = iz * N + ix; hg[i] = fn(x, z, hg[i]);
    }
  }

  /* ── 용암 굴 ── 길쭉한 둔덕을 세우고 가운데를 바닥까지 판다. 지붕과 벽은 wild6이 덮는다.
     s 굴을 따라 -36~36 m, d 굴 가운데에서 옆으로. ax 1이면 x축 방향, 0이면 z축 방향. bend 휘는 정도 */
  L.tubes = [
    { id: 'tubeN', name: '바람 굴', x: -220, z: -680, ax: 0, bend: 2.6, seed: 31 },
    { id: 'tubeW', name: '검은 목 굴', x: -440, z: -200, ax: 1, bend: -3.0, seed: 47 },
    { id: 'tubeE', name: '솔뿌리 굴', x: 500, z: -220, ax: 1, bend: 2.8, seed: 59 }
  ];
  const HALF = 23, LEN = 40;                                  // HALF 지붕이 덮는 절반 길이, LEN 땅을 고치는 절반 길이
  L.HALF = HALF; L.ROOF = 3.5;
  for (const t of L.tubes) {
    const at = (t.at = (s, d) => (t.ax ? [t.x + s, t.z + d] : [t.x + d, t.z + s]));
    t.mid = (s) => t.bend * Math.sin(s * 0.105);               // 굴 가운데가 옆으로 휜 만큼
    const e = [-1, 1].map((k) => { const p = at(k * LEN, t.mid(k * LEN)); return G.heightAt(p[0], p[1]); });
    t.floor = (s) => e[0] + ((e[1] - e[0]) * (s + LEN)) / (LEN * 2);
    t.hump = (s, d) => 5.8 * sm((38 - Math.abs(s)) / 21) * sm((17 - Math.abs(d)) / 13.5);
    const W = 19, old = {}; t.top = (s, d) => { const p = at(s, d + t.mid(s)); return (old.f ? old.f(p[0], p[1]) : 0) + t.hump(s, d); };
    /* 파기 전의 높이를 기억해 둔다(지붕 거죽이 그 위를 덮는다) */
    const c0 = Math.floor((t.x - LEN - 6 + H) / cell), r0 = Math.floor((t.z - LEN - 6 + H) / cell), n = Math.ceil((LEN * 2 + 12) / cell) + 2, keep = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) keep[j * n + i] = hg[(r0 + j) * N + c0 + i];
    old.f = (x, z) => { const fx = (x + H) / cell - c0, fz = (z + H) / cell - r0, i = Math.max(0, Math.min(n - 2, fx | 0)), j = Math.max(0, Math.min(n - 2, fz | 0)), u = fx - i, v = fz - j, k = j * n + i; return (keep[k] * (1 - u) + keep[k + 1] * u) * (1 - v) + (keep[k + n] * (1 - u) + keep[k + n + 1] * u) * v; };
    each(t.x - (t.ax ? LEN : W), t.x + (t.ax ? LEN : W), t.z - (t.ax ? W : LEN), t.z + (t.ax ? W : LEN), (x, z, h) => {
      const s = t.ax ? x - t.x : z - t.z, d = (t.ax ? z - t.z : x - t.x) - t.mid(s), up = h + t.hump(s, d), ad = Math.abs(d);
      if (ad > (Math.abs(s) < 10 ? 5.7 : 4.7)) return up;
      const k = sm((LEN - Math.abs(s)) / 6), dig = Math.min(up, G.lerp(h, t.floor(s), k)); return dig;      // 가운데 두 줄(폭 6 m 남짓)이 바닥이 된다
    });
  }

  /* ── 도랑 ── 논밭에 물을 대던 자리. 마르고 풀이 자라, 웅크리면 머리까지 숨는다. [x, z, x축 방향인가, 절반 길이, 깊이] */
  L.ditches = [[75, 585, 1, 27, 1.35], [585, 45, 0, 24, 1.3], [810, -45, 1, 27, 1.3], [-45, 105, 0, 27, 1.35], [60, 246, 1, 24, 1.3], [-15, 555, 0, 21, 1.25]];
  for (const q of L.ditches) {
    q[0] = Math.round(q[0] / cell) * cell; q[1] = Math.round(q[1] / cell) * cell;
    each(q[0] - (q[2] ? q[3] : 4), q[0] + (q[2] ? q[3] : 4), q[1] - (q[2] ? 4 : q[3]), q[1] + (q[2] ? 4 : q[3]), (x, z, h) => {
      const s = q[2] ? x - q[0] : z - q[1], d = q[2] ? z - q[1] : x - q[0], k = sm((q[3] - Math.abs(s)) / 6);
      return Math.abs(d) < 1 ? Math.max(0.7, h - q[4] * k) : h + 0.22 * k;                                    // 파낸 흙이 양옆에 낮은 둑으로 쌓인다
    });
  }

  /* ── 모래 언덕 ── [x, z, 절반 너비, 높이] */
  L.dunes = [[900, -45], [885, -255], [-90, -915], [-720, 720], [-585, -660], [-765, 60], [120, -900], [900, 420]];
  L.dunes.forEach((q, n) => {
    const r = G.mulberry(880 + n), B = []; for (let i = 0; i < 6; i++) B.push([q[0] + (r() - 0.5) * 46, q[1] + (r() - 0.5) * 46, 7 + r() * 6, 1.1 + r() * 1.1]); q.push(B);
    each(q[0] - 38, q[0] + 38, q[1] - 38, q[1] + 38, (x, z, h) => { if (h < 0.7) return h; let a = 0; for (const b of B) { const u = (x - b[0]) / (b[2] * 1.5), v = (z - b[1]) / b[2], l = Math.sqrt(u * u + v * v); if (l < 1) a = Math.max(a, b[3] * sm(1 - l)); } return h + a * Math.min(1, (h - 0.7) / 0.8); });
  });

  /* ── 무덤 봉분 ── 땅을 둥글게 돋운다(풀이 저절로 자란다). [x, z, 반지름, 높이] */
  L.mounds = [[-633, 672, 7.4, 3.1]];
  for (const q of L.mounds) each(q[0] - 9, q[0] + 9, q[1] - 9, q[1] + 9, (x, z, h) => h + q[3] * sm((q[2] - Math.hypot(x - q[0], z - q[1])) / 5.6));

  /* ── 땅 빛 ── 굴 바닥은 맨흙, 도랑 바닥도 맨흙, 짐승 길은 가는 흙줄(wild6이 채운다) */
  L.bare = [];                                               // [x, z, 반지름, 짙기]
  G.on('groundmask', (g, P, k) => {
    g.lineCap = g.lineJoin = 'round'; g.filter = 'blur(' + Math.max(1, 0.7 * k).toFixed(1) + 'px)';
    for (const t of L.tubes) { g.strokeStyle = 'rgb(190,0,0)'; g.lineWidth = 11 * k; g.beginPath(); for (let s = -LEN; s <= LEN; s += 4) { const p = t.at(s, t.mid(s)); if (s === -LEN) g.moveTo(P(p[0]), P(p[1])); else g.lineTo(P(p[0]), P(p[1])); } g.stroke(); }
    for (const q of L.ditches) { g.strokeStyle = 'rgb(150,0,0)'; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(P(q[0] - (q[2] ? q[3] : 0)), P(q[1] - (q[2] ? 0 : q[3]))); g.lineTo(P(q[0] + (q[2] ? q[3] : 0)), P(q[1] + (q[2] ? 0 : q[3]))); g.stroke(); }
    for (const b of L.bare) { g.fillStyle = 'rgb(' + b[3] + ',0,0)'; g.beginPath(); g.arc(P(b[0]), P(b[1]), b[2] * k, 0, 6.2832); g.fill(); }
    for (const t of G.wilds ? G.wilds.trails : []) { g.strokeStyle = 'rgb(105,0,0)'; g.lineWidth = 1.15 * k; g.beginPath(); t.forEach((p, i) => (i ? g.lineTo(P(p[0]), P(p[1])) : g.moveTo(P(p[0]), P(p[1])))); g.stroke(); }
    g.filter = 'none';
  });
})();
