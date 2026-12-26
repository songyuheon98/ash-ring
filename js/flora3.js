/* 잿빛 고리 · flora3 — 나무와 풀의 그림과 재질. 잎가지·껍질을 코드로 그려 한 장(4×4칸, PC 2048²·헤드셋 1024²)에 모으고,
   바람(줄기·가지·잎 세 크기)과 비쳐 드는 햇빛, 거리마다 점묘로 이어 바꾸는 재질을 만든다. 모양은 flora4.js, 심기는 flora.js */
(function () {
  'use strict';
  const G = window.G, S = 256, TS = G.isQuest ? 256 : 512, TAU = Math.PI * 2;
  /* 그림 칸 번호 */
  G.LEAF = { pineA: 0, pineB: 1, twig: 2, bark: 3, broad: 4, pale: 5, camellia: 6, bark2: 7, mandarin: 8, palm: 9, bush: 10, hedge: 11, reed: 12, fern: 13, crop: 14, flower: 15 };

  const css = (c, k) => 'rgb(' + c.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join(',') + ')';
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  /* 그림 칸마다 그리는 법. g는 칸의 왼쪽 위가 (0, 0)인 붓, r은 고정된 난수. 가지의 밑동은 아래(y 256), 끝은 위 */
  function line(g, x0, y0, x1, y1, w, c) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  function leaf(g, x, y, a, l, w, c, k, rib) {               // 잎 한 장: 반쪽은 밝고 반쪽은 어둡다
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = css(c, k * 0.82); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); g.fill();
    g.fillStyle = css(c, k * 1.12); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.lineTo(0, 0); g.fill();
    if (rib) { g.strokeStyle = css(c, k * 1.35); g.lineWidth = 0.9; g.beginPath(); g.moveTo(1, 0); g.lineTo(l * 0.9, 0); g.stroke(); }
    g.restore();
  }
  const FINE = G.isQuest ? 1.4 : 1;                          // 그림이 촘촘한 PC에서는 바늘잎을 가늘고 많게
  /* 솔가지: 잔가지마다 끝 쪽에만 바늘잎 다발이 달려 다발 사이로 하늘이 보인다. o: n 잔가지 수, len 잔가지 길이, tuft 다발 크기 */
  function pine(g, r, o) {
    const D = [34, 46, 32], M = [62, 82, 50], T = [112, 126, 74], W = [78, 60, 46], twigs = [];
    const brush = (x, y, a, len, k, sp, n) => {                // 붓 모양 다발: 잔가지를 따라 앞으로 눕는 바늘잎
      for (let i = 0; i < n; i++) {
        const t = r(), s = r() < 0.5 ? -1 : 1, b = a + s * (0.12 + (1 - t) * sp + r() * 0.22), q = r(), l = o.tuft * (0.72 + r() * 0.5), px = x + Math.cos(a) * len * t, py = y + Math.sin(a) * len * t;
        line(g, px, py, px + Math.cos(b) * l, py + Math.sin(b) * l, FINE * (1.05 + r() * 0.6), css(q < 0.3 ? D : mix(M, T, r()), k * (0.8 + r() * 0.4)));
      }
    };
    for (let i = 0; i < o.n; i++) {
      const t = 0.14 + (i / o.n) * 0.8, side = i % 2 ? 1 : -1, y = 252 - t * 206, x = 128 + Math.sin(t * 3) * 5, L = o.len * (0.55 + 0.6 * Math.sin(Math.min(1, t * 1.1 + 0.1) * 2.6)) * (0.72 + r() * 0.5) * (1 - 0.62 * t * t), a = -Math.PI / 2 + side * (1.12 - t * 0.55 + (r() - 0.5) * 0.4);
      twigs.push([x, y, a, L]);
      if (L > 52 && i % 3 !== 2) twigs.push([x + Math.cos(a) * L * 0.42, y + Math.sin(a) * L * 0.42, a - side * (0.55 + r() * 0.3), L * 0.5]);
    }
    line(g, 128, 254, 128, 44, 4, css(W, 1));
    for (const q of twigs) line(g, q[0], q[1], q[0] + Math.cos(q[2]) * q[3], q[1] + Math.sin(q[2]) * q[3], 2.2, css(W, 0.9));
    twigs.push([128, 88, -Math.PI / 2, 44], [128, 134, -Math.PI / 2 + 0.1, 30]);
    for (let pass = 0; pass < 2; pass++) for (const q of twigs) {
      const s = 0.38, x = q[0] + Math.cos(q[2]) * q[3] * s, y = q[1] + Math.sin(q[2]) * q[3] * s + (pass ? -2 : 4);
      brush(x, y, q[2], q[3] * (1 - s), pass ? 1.06 : 0.6, 0.75, Math.round(((pass ? 26 : 20) + q[3] * 0.25) * (FINE < 1.2 ? 1.75 : 1.1)));
    }
  }
  /* 잎 뭉치: 잔가지 몇 갈래와 둥글게 모인 잎. o: n 잎 수, l·w 잎 크기, c 잎 색들, R 뭉치 반지름, rib 잎맥 */
  function cluster(g, r, o) {
    const R = o.R || 112;
    for (let i = 0; i < 7; i++) { const a = r() * TAU, l = R * (0.4 + r() * 0.45); line(g, 128, 132, 128 + Math.cos(a) * l, 128 + Math.sin(a) * l, 2.2, css([66, 52, 38], 0.8)); }
    for (let i = 0; i < o.n; i++) {
      const d = i / o.n, a = r() * TAU, q = Math.sqrt(r()) * R * (0.8 + 0.2 * Math.sin(a * 5 + o.ph)), x = 128 + Math.cos(a) * q, y = 128 + Math.sin(a) * q * 0.94;
      const c = o.c[(r() * o.c.length) | 0], k = (0.5 + 0.62 * d) * (0.86 + r() * 0.26) * (1.06 - (y / 256) * 0.22);
      leaf(g, x, y, a + (r() - 0.5) * 2.2, o.l * (0.7 + r() * 0.5), o.w * (0.8 + r() * 0.4), c, k, o.rib && d > 0.5);
    }
  }
  function bark(g, x, w, h, r, base, dark, plate) {            // 껍질: 세로 결과 갈라진 골, 골 사이 비늘 조각. 좌우 끝이 이어지게 넘친 만큼 반대편에도 그린다
    g.save(); g.beginPath(); g.rect(x, 0, w, h); g.clip();
    g.fillStyle = css(base, 0.92); g.fillRect(x, 0, w, h);
    const both = (px, f) => { for (const o of [-w, 0, w]) if (px + o > x - 14 && px + o < x + w + 14) f(px + o); };
    for (let i = 0; i < 520; i++) { const px = x + r() * w, y = r() * h, l = 8 + r() * 34, c = css(mix(dark, base, r()), 0.72 + r() * 0.62), t = 0.8 + r() * 1.7, d = (r() - 0.5) * 5; g.globalAlpha = 0.5; both(px, (q) => line(g, q, y, q + d, y + l, t, c)); }
    g.globalAlpha = 0.55;
    for (let i = 0; i < plate; i++) {
      const c = css(dark, 0.55 + r() * 0.35), pts = [[x + ((i + r() * 0.6) / plate) * w, -6]];
      while (pts[pts.length - 1][1] < h) { const p = pts[pts.length - 1]; pts.push([p[0] + (r() - 0.5) * 7.5, p[1] + 9 + r() * 15]); }
      const t = 0.8 + r() * 1.5; both(pts[0][0], (q) => { g.strokeStyle = c; g.lineWidth = t; g.beginPath(); pts.forEach((p, k) => (k ? g.lineTo(p[0] + q - pts[0][0], p[1]) : g.moveTo(q, p[1]))); g.stroke(); });
      for (const p of pts) if (r() < 0.32) { const l = (r() < 0.5 ? -1 : 1) * (4 + r() * 7), d = (r() - 0.5) * 6; line(g, p[0], p[1], p[0] + l, p[1] + d, 1.1, c); }
    }
    g.globalAlpha = 1; g.restore();
  }
  const DRAW = [
    (g, r) => pine(g, r, { n: 11, len: 92, tuft: 25 }), (g, r) => pine(g, r, { n: 8, len: 84, tuft: 30 }),
    (g, r) => {                                                // 마른 가지: 두 번 갈라진 잔가지
      const go = (x, y, a, l, w, d) => { const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; line(g, x, y, x1, y1, w, css([112, 102, 92], 0.75 + r() * 0.35)); if (d > 0) for (let i = 0; i < 4; i++) { const t = 0.3 + i * 0.22; go(G.lerp(x, x1, t), G.lerp(y, y1, t), a + (i % 2 ? 1 : -1) * (0.5 + r() * 0.5), l * (0.62 - t * 0.2), Math.max(1.5, w * 0.6), d - 1); } };
      go(128, 254, -Math.PI / 2 + 0.03, 226, 7, 3);
    },
    (g, r) => {                                                // 곰솔 껍질(왼쪽 반), 나이테와 이끼(오른쪽 반)
      bark(g, 0, 128, 256, r, [126, 106, 90], [58, 48, 43], 9);
      g.fillStyle = css([140, 104, 66], 1); g.fillRect(128, 0, 128, 128);
      for (let i = 13; i > 0; i--) { g.fillStyle = css(i % 2 ? [150, 114, 74] : [112, 80, 50], 0.9 + r() * 0.15); g.beginPath(); g.ellipse(192 + (r() - 0.5) * 3, 64, i * 4.9, i * 4.7, 0, 0, TAU); g.fill(); }
      g.strokeStyle = css([60, 42, 28], 1); g.lineWidth = 1.5; for (let i = 0; i < 5; i++) { const a = r() * TAU; g.beginPath(); g.moveTo(192, 64); g.lineTo(192 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); g.stroke(); }
      g.fillStyle = css([58, 74, 32], 1); g.fillRect(128, 128, 128, 128);
      for (let i = 0; i < 420; i++) { g.fillStyle = css([[84, 104, 40], [46, 62, 28], [112, 124, 56]][(r() * 3) | 0], 0.8 + r() * 0.4); g.beginPath(); g.arc(128 + r() * 128, 128 + r() * 128, 2 + r() * 4, 0, TAU); g.fill(); }
    },
    (g, r) => cluster(g, r, { n: 430, l: 20, w: 6.8, ph: 1, c: [[76, 98, 46], [92, 114, 54], [60, 82, 42], [110, 124, 60]], rib: true }),
    (g, r) => cluster(g, r, { n: 250, l: 13.5, w: 6, ph: 3, c: [[104, 132, 60], [126, 146, 66], [86, 116, 54], [150, 152, 72]], R: 116 }),
    (g, r) => {                                                // 동백: 두꺼운 짙은 잎, 붉은 꽃에 노란 술
      cluster(g, r, { n: 380, l: 20, w: 8, ph: 2, c: [[50, 78, 44], [64, 96, 52], [42, 66, 42]], rib: true });
      for (let i = 0; i < 7; i++) {
        const a = i * 0.92 + r() * 0.5, q = 30 + r() * 68, x = 128 + Math.cos(a) * q, y = 128 + Math.sin(a) * q;
        for (let k = 0; k < 6; k++) { g.fillStyle = css([176, 30, 44], 0.75 + r() * 0.4); g.beginPath(); g.ellipse(x + Math.cos(k * 1.047) * 5, y + Math.sin(k * 1.047) * 5, 5.4, 4.4, k * 1.047, 0, TAU); g.fill(); }
        g.fillStyle = css([236, 196, 70], 1); g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill();
      }
    },
    (g, r) => {                                                // 흰 껍질(왼쪽 반), 매끈한 잿빛 껍질(오른쪽 반)
      g.fillStyle = css([196, 192, 180], 1); g.fillRect(0, 0, 128, 256);
      for (let i = 0; i < 90; i++) { g.fillStyle = css(r() < 0.6 ? [168, 162, 150] : [210, 206, 196], 0.9 + r() * 0.12); g.globalAlpha = 0.5; g.fillRect(r() * 128 - 10, r() * 256, 10 + r() * 50, 2 + r() * 7); } g.globalAlpha = 1;
      for (let i = 0; i < 34; i++) { g.fillStyle = css([48, 44, 42], 0.8 + r() * 0.6); g.beginPath(); g.ellipse(r() * 128, r() * 256, 4 + r() * 15, 1 + r() * 2.6, 0, 0, TAU); g.fill(); }
      bark(g, 128, 128, 256, r, [134, 122, 106], [82, 73, 64], 7);
    },
    (g, r) => {                                                // 감귤: 윤기 도는 잎과 주황 열매
      cluster(g, r, { n: 360, l: 19, w: 7.4, ph: 4, c: [[44, 84, 36], [58, 100, 42], [36, 70, 34], [80, 116, 50]], rib: true });
      for (let i = 0; i < 9; i++) { const a = i * 0.72 + r(), q = 30 + r() * 72, x = 128 + Math.cos(a) * q, y = 134 + Math.sin(a) * q, k = 7.4 + r() * 2.4; const gr = g.createRadialGradient(x - 3, y - 4, 1, x, y, k); gr.addColorStop(0, css([250, 176, 66], 1)); gr.addColorStop(0.6, css([226, 126, 28], 1)); gr.addColorStop(1, css([160, 78, 18], 1)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, k, 0, TAU); g.fill(); }
    },
    (g, r) => {                                                // 야자 잎: 가운데 대와 양쪽 긴 쪽잎
      for (const s of [-1, 1]) for (let i = 0; i < 46; i++) { const t = i / 46, y = 252 - t * 236, L = 112 * Math.pow(Math.max(0, Math.sin(Math.min(1, t * 0.88 + 0.12) * Math.PI)), 0.6) * (1 - Math.pow(t, 6)) + 3, a = -Math.PI / 2 + s * (1.02 - t * 0.55); leaf(g, 128, y, a, L * (0.9 + r() * 0.12), 4.4, mix([60, 96, 40], [120, 138, 58], r() * 0.7), 0.7 + r() * 0.45, true); }
      line(g, 128, 256, 128, 14, 4.5, css([132, 134, 70], 1));
    },
    (g, r) => cluster(g, r, { n: 520, l: 13, w: 5.4, ph: 5, c: [[64, 84, 42], [82, 100, 50], [50, 68, 38], [102, 112, 58]], R: 118 }),
    (g, r) => {                                                // 산울타리: 빈틈없는 잔잎
      g.fillStyle = css([36, 52, 30], 1); g.fillRect(0, 0, S, S);
      for (let i = 0; i < 1500; i++) { const d = i / 1500; leaf(g, r() * 272 - 8, r() * 272 - 8, r() * TAU, 11 + r() * 5, 4.8, [[70, 96, 48], [88, 114, 56], [58, 82, 42], [104, 126, 64]][(r() * 4) | 0], (0.5 + 0.65 * d) * (0.85 + r() * 0.3)); }
    },
    (g, r) => {                                                // 갈대: 꼿꼿한 줄기, 늘어진 잎, 갈색 이삭
      for (let i = 0; i < 27; i++) {
        const x = 36 + (i / 26) * 184 + (r() - 0.5) * 12, top = 22 + r() * 58 + Math.pow(Math.abs(x - 128) / 88, 2) * 42, lean = (r() - 0.5) * 34 + (x - 128) * 0.1, k = 0.72 + r() * 0.4, c = mix([128, 128, 66], [158, 142, 84], r());
        g.strokeStyle = css(c, k * 0.9); g.lineWidth = 1.9; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x, 130, x + lean, top); g.stroke();
        for (let j = 0; j < 5; j++) { const t = 0.12 + j * 0.16 + r() * 0.05, y = 256 - t * (256 - top), s = r() < 0.5 ? -1 : 1, l = 34 + r() * 30; g.fillStyle = css(mix(c, [96, 118, 52], r() * 0.8), k); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * l * 0.35, y - l * 0.75, x + s * l * 0.8, y - l * 0.35); g.quadraticCurveTo(x + s * l * 0.36, y - l * 0.66, x + s * 1.5, y + 3); g.fill(); }
        if (i % 2 === 0) for (let j = 0; j < 26; j++) { const t = j / 26; line(g, x + lean, top + t * 34, x + lean + (r() - 0.35) * 11, top + t * 34 - 11 - r() * 6, 1.1, css([152, 126, 92], 0.75 + r() * 0.45)); }
      }
    },
    (g, r) => {                                                // 고사리: 잎줄기 하나에 깃꼴 쪽잎
      for (const s of [-1, 1]) for (let i = 0; i < 25; i++) { const t = i / 25, y = 250 - t * 234, L = 106 * Math.pow(1 - t, 0.62) * Math.min(1, t * 5 + 0.35), a = -Math.PI / 2 + s * (1.22 - t * 0.35); const c = mix([58, 92, 34], [104, 132, 50], r() * 0.8), x1 = 128 + Math.cos(a) * L, y1 = y + Math.sin(a) * L; line(g, 128, y, x1, y1, 1.6, css(c, 0.7)); for (let j = 1; j < 11; j++) { const q = j / 11, w = 11.5 * (1 - q * 0.75); for (const z of [-1, 1]) leaf(g, G.lerp(128, x1, q), G.lerp(y, y1, q), a + z * 1.0, w, 3.4, c, 0.8 + r() * 0.35); } }
      line(g, 128, 256, 128, 20, 2.6, css([104, 96, 46], 1));
    },
    (g, r) => {                                                // 밭작물 네 가지: 배추, 고구마 덩굴, 대파, 콩
      const at = (x, y, f) => { g.save(); g.beginPath(); g.rect(x, y, 128, 128); g.clip(); g.translate(x, y); f(); g.restore(); };
      at(0, 0, () => { for (let i = 0; i < 13; i++) { const a = -Math.PI / 2 + ((i % 7) / 6 - 0.5) * 2.5, d = i > 6 ? 1.1 : 0.8; g.save(); g.translate(64, 118); g.rotate(a); g.fillStyle = css(mix([92, 130, 60], [156, 176, 104], r()), d); g.beginPath(); g.ellipse(48 - (i > 6 ? 12 : 0), 0, 46, 22, 0, 0, TAU); g.fill(); g.strokeStyle = css([204, 212, 168], 1); g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(66, 0); g.stroke(); g.lineWidth = 1.2; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(k * 12, 0); g.lineTo(k * 12 + 10, 14); g.moveTo(k * 12, 0); g.lineTo(k * 12 + 10, -14); g.stroke(); } g.restore(); } });
      at(128, 0, () => { for (let i = 0; i < 46; i++) { const x = 10 + r() * 108, y = 34 + r() * 84; g.fillStyle = css(mix([52, 88, 44], [96, 124, 58], r()), 0.6 + (i / 46) * 0.5); g.beginPath(); g.moveTo(x, y + 9); g.bezierCurveTo(x - 17, y, x - 9, y - 13, x, y - 5); g.bezierCurveTo(x + 9, y - 13, x + 17, y, x, y + 9); g.fill(); } });
      at(0, 128, () => { for (let i = 0; i < 26; i++) { const x = 14 + r() * 100, l = 66 + r() * 52, q = (r() - 0.5) * 34; g.strokeStyle = css(mix([64, 104, 62], [120, 148, 96], r()), 0.75 + r() * 0.4); g.lineWidth = 4 + r() * 2; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x, 128 - l * 0.6, x + q, 128 - l); g.stroke(); } });
      at(128, 128, () => { for (let i = 0; i < 52; i++) leaf(g, 14 + r() * 100, 20 + r() * 96, r() * TAU, 24, 9, mix([74, 110, 48], [128, 142, 62], r()), 0.6 + (i / 52) * 0.5, true); });
    },
    (g, r) => {                                                // 꽃 무더기 네 가지: 유채(노랑), 들국화(흰색), 자운영(보라), 철쭉(연분홍)
      [[[236, 198, 44], 4.6, 34], [[236, 232, 220], 5.4, 20], [[142, 112, 206], 5, 24], [[226, 132, 158], 6.6, 22]].forEach((f, k) => {
        g.save(); g.beginPath(); g.rect((k % 2) * 128, (k >> 1) * 128, 128, 128); g.clip(); g.translate((k % 2) * 128, (k >> 1) * 128);
        for (let i = 0; i < 26; i++) { const x = 10 + r() * 108, h = 40 + r() * 66; line(g, x + (r() - 0.5) * 12, 128, x, 128 - h, 1.9, css([78, 108, 48], 0.75 + r() * 0.4)); leaf(g, x, 128 - h * (0.25 + r() * 0.4), -Math.PI / 2 + (r() - 0.5) * 2.4, 22, 5, [84, 116, 52], 0.8 + r() * 0.3); }
        for (let i = 0; i < f[2] * 2; i++) { const x = 10 + r() * 108, y = 12 + r() * 62 + Math.abs(x - 64) * 0.25, c = f[0], q = 0.78 + r() * 0.3; for (let j = 0; j < 5; j++) { g.fillStyle = css(c, q * (0.9 + r() * 0.15)); g.beginPath(); g.arc(x + Math.cos(j * 1.257) * f[1] * 0.75, y + Math.sin(j * 1.257) * f[1] * 0.75, f[1] * 0.62, 0, TAU); g.fill(); } g.fillStyle = k === 0 ? css([206, 150, 30], 1) : css([222, 178, 60], 1); g.beginPath(); g.arc(x, y, f[1] * 0.36, 0, TAU); g.fill(); }
        g.restore();
      });
    }
  ];

  /* 그림 칸들을 한 장으로: 투명한 자리도 그 칸의 평균색으로 채워, 멀리서 흐려질 때 가장자리가 검어지지 않게 한다.
     칠하기는 켜는 시간을 늘리지 않게 뒤로 미뤄, 첫 화면이 뜬 다음 프레임마다 몇 칸씩 한다(G.floraWork). 다 칠하기 전까지는 잎이 보이지 않을 뿐이다 */
  const jobs = [];
  G.floraLater = (fn) => { jobs.push(fn); };
  G.floraWork = function (ms) { const T = performance.now(); while (jobs.length && performance.now() - T < ms) jobs.shift()(); return jobs.length; };
  let pc = null;
  G.leafSheet = function (list, cols, rows, size, seed) {
    const W = cols * size, H = rows * size, all = new Uint32Array(W * H), t = new THREE.DataTexture(new Uint8Array(all.buffer), W, H, THREE.RGBAFormat);
    t.encoding = THREE.sRGBEncoding; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = G.isQuest ? 2 : 4; t.means = [];
    list.forEach((f, i) => G.floraLater(() => {
      if (!pc) pc = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const g = pc; g.canvas.width = g.canvas.height = size; g.lineCap = 'round'; g.lineJoin = 'round'; g.scale(size / S, size / S);
      f(g, G.mulberry(seed + i * 17));
      const px = g.getImageData(0, 0, size, size).data, u32 = new Uint32Array(px.buffer), o = ((i / cols) | 0) * size * W + (i % cols) * size;
      let R = 0, Gn = 0, B = 0, n = 0;
      for (let y = 0; y < size; y += 3) for (let x = 0; x < size; x += 3) { const k = (y * size + x) * 4; if (px[k + 3] > 200) { R += px[k]; Gn += px[k + 1]; B += px[k + 2]; n++; } }
      n = n || 1; R = (R / n) | 0; Gn = (Gn / n) | 0; B = (B / n) | 0; t.means[i] = [R, Gn, B, n / Math.pow(Math.ceil(size / 3), 2)];
      const v = (B << 16) | (Gn << 8) | R;
      for (let k = 0; k < u32.length; k++) if (u32[k] >>> 24 < 8) u32[k] = v;
      for (let y = 0; y < size; y++) all.set(u32.subarray(y * size, (y + 1) * size), o + y * W);
      if (i === list.length - 1) t.needsUpdate = true;
    }));
    return t;
  };
  G.initLeafTex = function () { if (!G.leafTex) G.leafTex = G.leafSheet(DRAW, 4, 4, TS, 8101); return G.leafTex; };

  /* ── 재질 ── 인스턴스 하나가 숫자 여덟 개: iA = 자리와 크기, iB = 방향, 키 늘임, 빛깔 치우침, 밝기.
     U.wind: 바람 방향(x, z), 시각, 세기. U.eye: 추린 카메라 자리와 1/배율 */
  const U = (G.floraU = { wind: { value: new THREE.Vector4(0.86, 0.5, 0, 1) }, eye: { value: new THREE.Vector4(0, 0, 0, 1) }, far: { value: 900 } });
  /* 거리가 바뀌는 띠에서 두 모양을 같은 점무늬로 나눠 그린다: 가까운 쪽은 무늬가 q 이상인 점만, 먼 쪽은 q 미만인 점만 */
  G.FLORA_DITHER = 'float dz = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));\nif (dz >= vQ.x || dz < vQ.y) discard;\n';
  const HEAD = 'attribute vec4 iA;\nattribute vec4 iB;\nattribute vec4 aW;\nattribute vec4 aC;\nuniform vec4 uWind;\nuniform vec4 uEye;\nuniform vec4 uBand;\nvarying vec2 vQ;\nvarying vec3 vTint;\nvarying float vLeaf;\n';
  const BEND = [
    'float cr = cos(iB.x), sr = sin(iB.x);',
    'vec3 lp = vec3(position.x, position.y * iB.y, position.z) * iA.w;',
    'lp = vec3(lp.x * cr + lp.z * sr, lp.y, lp.z * cr - lp.x * sr);',
    'float gst = 0.55 + 0.45 * sin(uWind.z * 0.8 - dot(iA.xz, uWind.xy) * 0.055), ph = uWind.z + iA.x * 0.37 + iA.z * 0.21;',        // 돌풍은 바람을 타고 숲을 훑고 지나간다
    'lp.xz += uWind.xy * (min(lp.y * lp.y, 90.0) * 0.0014 * uWind.w * (gst + 0.4 * sin(ph * 1.25)));',                                // 줄기: 높을수록 크게 휜다
    'lp += vec3(uWind.x, 0.6, uWind.y) * (aW.y * iA.w * uWind.w * 0.11 * gst * sin(ph * 1.8 + aW.x * 6.283));',                       // 가지
    'lp += vec3(sin(ph * 7.1 + aW.x * 40.0), cos(ph * 6.3 + aW.x * 25.0), sin(ph * 5.7 + aW.x * 31.0)) * (aW.z * 0.024 * uWind.w * (0.35 + gst));'      // 잎
  ].join('\n') + '\n';
  const QS = 'float ed = distance(iA.xyz, uEye.xyz) * uEye.w;\nvQ = vec2(uBand.y > 0.0 ? clamp((ed - uBand.x) / (uBand.y - uBand.x), 0.0, 1.0) : 2.0, uBand.w > 0.0 ? clamp((ed - uBand.z) / (uBand.w - uBand.z), 0.0, 1.0) : -1.0);\n';
  /* 잎이 멀어져 흐려지면 구멍이 늘어 성겨 보인다: 흐려진 단계만큼 불투명도를 올려 메운다 */
  const ALPHA = 'vec4 tx = texture2D(map, vUv);\nfloat ml = max(0.0, 0.5 * log2(max(dot(dFdx(vUv), dFdx(vUv)), dot(dFdy(vUv), dFdy(vUv))) * ' + (TS * TS * 16).toFixed(1) + '));\n' +
    'float al = vLeaf > 0.02 ? clamp((tx.a * (1.0 + min(ml, 4.0) * 0.24) - 0.42) / max(fwidth(tx.a), 0.02) + 0.5, 0.0, 1.0) : 1.0;\nif (al < 0.4) discard;\n';
  /* 잎에 비쳐 드는 빛: 해를 마주 보면 잎이 노란 풀빛으로 환해진다. 그늘진 쪽도 조금 감싸듯 받는다. 그림자·구름 그늘은 directLight에 이미 들어 있다 */
  G.LEAF_LIGHT = '#undef RE_Direct\nvoid RE_Direct_Leaf(const in IncidentLight directLight, const in GeometricContext geometry, const in LambertMaterial material, inout ReflectedLight reflectedLight) {\n' +
    'float nl = dot(geometry.normal, directLight.direction), lf = min(vLeaf, 1.0), sb = saturate(dot(geometry.viewDir, -directLight.direction));\n' +
    'float df = mix(saturate(nl), saturate(nl * 0.72 + 0.28), lf), tr = lf * (0.16 * saturate(0.4 - nl) + 0.85 * sb * sb * sb * sb);\n' +
    'vec3 b = BRDF_Lambert(material.diffuseColor);\nreflectedLight.directDiffuse += directLight.color * (df * b + tr * b * vec3(1.5, 1.35, 0.55));\n}\n#define RE_Direct RE_Direct_Leaf\n';

  /* 나무·풀·바위 재질. rock이면 그림 칸 대신 바위 무늬를 세 방향에서 입히고 위를 보는 면에 이끼를 얹는다 */
  G.floraMat = function (rock) {
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: rock ? THREE.FrontSide : THREE.DoubleSide });
    if (!rock) { mat.map = G.leafTex; mat.alphaToCoverage = true; }
    mat.defines = rock ? { FL_ROCK: 1 } : { FL_LEAF: 1 };
    const band = (mat.band = { value: new THREE.Vector4(0, 0, 0, 0) });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uWind = U.wind; sh.uniforms.uEye = U.eye; sh.uniforms.uBand = band; sh.uniforms.texArr = { value: G.texArr }; sh.uniforms.wetK = G.wetK;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + HEAD + 'varying vec3 vTp;\nvarying vec3 vTn;\nvarying float vMoss;')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal.x * cos(iB.x) + normal.z * sin(iB.x), normal.y, normal.z * cos(iB.x) - normal.x * sin(iB.x));')
        .replace('#include <begin_vertex>', BEND + 'vec3 transformed = lp + iA.xyz;\n' + QS +
          'vLeaf = aW.w * 2.0;\nvTint = aC.rgb * 2.0 * iB.w * mix(vec3(1.0), vec3(1.0 + iB.z * 0.55, 1.0 + iB.z * 0.12, 1.0 - iB.z * 0.4), min(1.0, aW.w * 2.0));\nvTp = position * iA.w; vTn = normal; vMoss = iB.z;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray texArr;\nuniform float wetK;\nvarying vec2 vQ;\nvarying vec3 vTint;\nvarying float vLeaf;\nvarying vec3 vTp;\nvarying vec3 vTn;\nvarying float vMoss;')
        .replace('#include <map_fragment>', G.FLORA_DITHER + '#ifdef FL_ROCK\nfloat al = 1.0;\nvec3 an = pow(abs(normalize(vTn)), vec3(4.0)); an /= an.x + an.y + an.z;\n' +
          'vec3 rt = texture(texArr, vec3(vTp.zy * 0.45, 2.0)).rgb * an.x + texture(texArr, vec3(vTp.xz * 0.45, 2.0)).rgb * an.y + texture(texArr, vec3(vTp.xy * 0.45, 2.0)).rgb * an.z;\n' +
          'float ms = smoothstep(0.35, 0.75, vTn.y + (texture(texArr, vec3(vTp.xz * 0.21, 1.0)).g - 0.5) * 1.5 + vMoss - 0.5) * step(0.01, vMoss);\n' +
          'diffuseColor.rgb = mix(vTint * rt * 2.06, vec3(0.085, 0.115, 0.035) * (0.55 + rt.g * 0.9), ms * 0.9);\n#else\n' + ALPHA +
          'if (vLeaf > 0.9) { float eg = abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), normalize(vViewPosition))); al *= smoothstep(0.18, 0.34, eg); if (al < 0.4) discard; }\n' +      // 옆날로 보이는 잎 판은 실금처럼 늘어나 보이므로 지운다
          'vec3 qx = dFdx(vTp), qy = dFdy(vTp);\nif (vLeaf < 0.02) { vec2 bw = abs(vTn.xz) + 0.001; bw /= bw.x + bw.y; const vec2 BS = vec2(1.9, 0.62); float bk = textureGrad(texArr, vec3(vTp.zy * BS, 2.0), qx.zy * BS, qy.zy * BS).g * bw.x + textureGrad(texArr, vec3(vTp.xy * BS, 2.0), qx.xy * BS, qy.xy * BS).g * bw.y; diffuseColor.rgb *= clamp(0.1 + bk * 1.85, 0.35, 1.7); }\n' +
          'diffuseColor.rgb *= tx.rgb * vTint;\n#endif\ndiffuseColor.rgb *= 1.0 - 0.2 * wetK;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(vNormal); geometryNormal = normal;')
        .replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + G.LEAF_LIGHT)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= 1.0 + 0.75 * min(vLeaf, 1.0);')      // 그늘진 잎은 둘레 잎이 되비춘 빛을 더 받는다
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = al;');
    };
    return G.cloudify(mat);
  };
  /* 그림자용: 잎 모양대로 구멍이 뚫리고 바람에 같이 흔들린다 */
  G.floraDepth = function (rock) {
    const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    if (!rock) mat.map = G.leafTex;
    mat.defines = rock ? { FL_ROCK: 1 } : { FL_LEAF: 1 };
    const band = (mat.band = { value: new THREE.Vector4(0, 0, 0, 0) });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uWind = U.wind; sh.uniforms.uEye = U.eye; sh.uniforms.uBand = band;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', BEND + 'vec3 transformed = lp + iA.xyz;\nvQ = vec2(2.0, -1.0); vTint = aC.rgb; vLeaf = aW.w * 2.0;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;\nvarying vec3 vTint;\nvarying float vLeaf;')
        .replace('#include <map_fragment>', '#ifdef FL_LEAF\nif (vLeaf > 0.02 && texture2D(map, vUv).a < 0.4) discard;\n#endif');
    };
    mat.customProgramCacheKey = () => 'floraDepth' + (rock ? 1 : 0);
    return mat;
  };
})();
