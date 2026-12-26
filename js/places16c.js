/* 잿빛 고리 · places16c — 들판의 작은 자리(4/4): 놓을 곳의 목록, 터 다지기, 땅 칠, 짓기.
   자리는 섬의 빈틈(가장 가까운 장소의 가장자리에서 90 m 넘게 떨어진 땅)을 재어 정했다.
   한 줄: [종류, x, z, 덧붙임]  덧붙임: q 앞이 보는 쪽(0 남, 1 서, 2 북, 3 동), m 좌우 뒤집기, v 모양, n 층수, c 색, t 글씨, car 차 자리 */
(function () {
  'use strict';
  const G = window.G, K = G.wild, SIZE = G.cfg.SIZE, SEG = G.cfg.SEG, HALF = SIZE / 2;

  const LIST = [
    /* 농가 */
    ['farm', -296, 474, { q: 1, n: 2, v: 0, c: 0, car: 1 }], ['farm', 12, 138, { q: 1, v: 1, c: 1 }], ['farm', 852, 40, { q: 2, n: 2, v: 2, c: 3 }], ['farm', 334, -618, { q: 2, v: 3, c: 2, m: 1 }],
    ['farm', -450, -58, { q: 3, n: 2, v: 1, c: 4, m: 1 }], ['farm', 376, 222, { q: 1, v: 2, c: 2 }], ['farm', 180, 586, { q: 1, v: 3, c: 0, m: 1 }], ['farm', 194, -114, { q: 0, v: 0, c: 3 }],
    /* 길가 */
    ['fuel', -307, 160, { q: 1 }], ['shop', -220, 348, { q: 2, n: 2, c: 0, t: '세갈래 상회|담배 · 음료 · 철물', car: 1 }], ['shop', 423, -656, { q: 2, c: 1, t: '등대길 휴게소|국수 · 커피' }],
    ['stop', -70, 147, { q: 1, v: 0, t: '밭머리' }], ['stop', -267, 46, { q: 0, v: 1, t: '돌담 들머리', c: 1 }], ['stop', 245, 494, { q: 0, v: 2, t: '물방아 앞', c: 2 }], ['stop', -145, -834, { q: 0, v: 0, t: '북끝 고개', c: 3 }], ['stop', 578, 275.5, { q: 2, v: 2, t: '목장 갈림', c: 1 }],
    ['block', 450, -3, { q: 0 }], ['block', -341, 507, { q: 1, v: 1 }],
    ['convoy', -150, 41, { q: 2, v: 0 }], ['convoy', 335, -282, { q: 0, v: 1 }],
    ['bus', 400, -6.5, { q: 0, c: 1, t: '섬 순환 3' }], ['bus', -668, -116, { q: 2, c: 0, t: '소금밭 7' }],
    /* 언덕과 높은 자리 */
    ['relay', -240, 610, { q: 0, v: 1 }], ['relay', 668, 208, { q: 0, v: 0, m: 1 }], ['relay', -394, -520, { q: 0, v: 0 }],
    ['tower', -562, 92, { q: 0, v: 0, t: '산불 감시소' }], ['tower', -310, -338, { q: 3, v: 1, t: '산불 감시 2호' }], ['tower', 850, 428, { q: 0, v: 0, t: '바다 감시소', m: 1 }],
    ['stand', 320, -352, { q: 0 }], ['stand', -198, -646, { q: 0, v: 1 }], ['stand', -394, -366, { q: 1, v: 1 }],
    ['pill', 96, -618, { q: 0 }], ['pill', -114, -962, { q: 2, v: 1 }], ['pill', -744, 306, { q: 1, v: 1 }],
    ['water', -170, 100, { q: 0, v: 0, t: '들물 1' }], ['water', 360, 62, { q: 2, v: 1, t: '들물 2' }],
    /* 들과 밭 */
    ['pen', -562, 222, { q: 0, v: 1, c: 0 }], ['pen', 474, 418, { q: 2, c: 1 }], ['pen', 716, 84, { q: 1, v: 0, c: 3 }],
    ['terrace', 12, 334, { q: 0, v: 1 }], ['terrace', -310, -152, { q: 1 }],
    ['hay', -408, 194, { q: 1, v: 1 }], ['hay', 369, -77, { q: 0 }],
    ['solar', -646, 334, { q: 0 }], ['bee', -310, 262, { q: 1 }],
    ['grave', -758, 624, { q: 0, v: 1 }], ['grave', 166, -350, { q: 0, v: 0 }],
    ['shrine', -1020, 40, { q: 3, v: 0 }], ['pavil', 250, 390, { q: 3, v: 0, c: 0, t: '물굽이 쉼터' }], ['pavil', 138, 28, { q: 3, v: 1, c: 1, t: '호숫가 쉼터' }], ['pavil', 212, -818, { q: 2, v: 1, c: 2, t: '북쪽 쉼터' }],
    /* 숲 */
    ['saw', -2, -604, { q: 0, v: 1 }], ['saw', -590, -338, { q: 3, v: 0 }], ['logs', 418, -130, { q: 0, v: 1 }], ['logs', -548, 446, { q: 1 }], ['kiln', 418, -506, { q: 0 }], ['kiln', -204, -830, { q: 2, v: 1, m: 1 }],
    ['camper', 670, 418, { q: 2, v: 1, c: 0 }], ['camper', 30, -862, { q: 0, v: 1, c: 1 }], ['round', -142, -268, { q: 3, c: 0, v: 1 }],
    ['pipes', -556, -462, { q: 0, v: 1 }], ['drop', -114, 456, { q: 0, v: 0 }], ['drop', 60, -494, { q: 0, v: 1 }],
    /* 물가 */
    ['hut', 880, 96, { q: 0, c: 0 }], ['hut', -440, 978, { q: 0, v: 1, c: 1 }], ['slip', 592, -424, { q: 2, c: 0 }], ['slip', -768, 712, { q: 0, v: 1 }], ['rack', 392, 652, { q: 3, v: 0 }],
    /* 몸을 숨길 돌담과 바위 */
    ['wind', -268, -492, { v: 0 }], ['wind', -820, 510, { v: 1, l: 1 }], ['wind', -590, -226, { v: 2 }], ['wind', -120, 752, { v: 3, l: 1 }], ['wind', 460, -632, { v: 4 }], ['rocks', -128, -506, {}], ['rocks', -338, 632, { v: 1 }], ['rocks', 196, 222, { l: 1 }], ['rocks', -320, -776, { v: 1, l: 1 }], ['rocks', 48, -726, {}], ['rocks', -40, -404, { v: 1 }], ['rocks', 806, -412, {}], ['rocks', 766, 186, {}], ['rocks', -470, 842, {}]
  ];
  /* 종류마다 다지는 반경 r, 나무와 풀을 비우는 반경 c, 드러난 흙의 짙기 m */
  const KIND = { farm: [12, 15, 130], fuel: [13, 16, 120], shop: [8, 10, 130], stop: [3, 5, 90], block: [0, 9, 60], convoy: [0, 13, 60], bus: [5, 7, 80], relay: [7, 9, 110], tower: [4, 7, 110], stand: [2.5, 5, 70], pill: [4.5, 7, 100], water: [5, 8, 110],
    pen: [0, 10, 90], terrace: [0, 9, 40], hay: [0, 12, 30], solar: [0, 11, 60], bee: [6, 9, 60], grave: [6, 10, 40], shrine: [5, 8, 90], pavil: [5, 8, 80], saw: [6, 10, 140], logs: [0, 6, 90], kiln: [7, 10, 150], camper: [5, 8, 80], round: [8, 10, 130], pipes: [7, 10, 160],
    drop: [0, 8, 120], hut: [8, 10, 90], slip: [0, 9, 60], rack: [7, 10, 80], wind: [0, 7, 40], rocks: [0, 5, 0] };

  for (const l of LIST) { const k = KIND[l[0]], s = Object.assign({ kind: l[0], x: l[1], z: l[2], r: Math.max(6, k[0]), pad: k[0], clear: k[1], mud: k[2] }, l[3]); K.sites.push(s); }
  G.SITES16 = K.sites;

  /* 터 다지기: 반경 r은 가운데 높이로 고르고, 바깥 r × 0.7 + 4 m에서 원래 땅으로 잇는다. 길 가까이는 길의 높이를 지킨다 */
  (function level() {
    const N = SEG + 1, cell = SIZE / SEG, hg = G.hgrid;
    for (const s of K.sites) {
      if (!s.pad) continue;
      const r = s.pad, w = r * 0.7 + 4, R = Math.ceil((r + w) / cell) + 1, gx = Math.round((s.x + HALF) / cell), gz = Math.round((s.z + HALF) / cell);
      let y = 0, n = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { y += G.heightAt(s.x + a * r * 0.6, s.z + b * r * 0.6); n++; }
      y = Math.max(1.35, y / n);
      for (let iz = gz - R; iz <= gz + R; iz++) for (let ix = gx - R; ix <= gx + R; ix++) {
        if (ix < 0 || iz < 0 || ix >= N || iz >= N) continue;
        const x = -HALF + ix * cell, z = -HALF + iz * cell, d = Math.hypot(x - s.x, z - s.z);
        if (d >= r + w || G.riverD(x, z) < 5 || G.flatW(x, z) > 0) continue;
        const k = (d <= r ? 1 : G.smooth(1 - (d - r) / w)) * G.clamp((G.pathD(x, z) - 3.2) / 5, 0, 1), i = iz * N + ix;
        if (hg[i] > 0.4) hg[i] = G.lerp(hg[i], y, k);
      }
    }
  })();

  /* 다진 땅으로 친다: 나무·풀·들판의 궤짝이 마당에 서지 않는다(24 m 칸에 나눠 담아 그 칸의 자리만 본다) */
  const CELL = 24, cells = new Map(), key = (x, z) => Math.floor((x + HALF) / CELL) * 512 + Math.floor((z + HALF) / CELL);
  K.yard = function (x, z, r) { for (let a = Math.floor((x - r * 1.35 + HALF) / CELL); a <= Math.floor((x + r * 1.35 + HALF) / CELL); a++) for (let b = Math.floor((z - r * 1.35 + HALF) / CELL); b <= Math.floor((z + r * 1.35 + HALF) / CELL); b++) { const k = a * 512 + b; if (!cells.has(k)) cells.set(k, []); cells.get(k).push([x, z, r]); } };
  for (const s of K.sites) K.yard(s.x, s.z, s.clear);
  const flat0 = G.flatW;
  G.flatW = function (x, z) {
    let w = flat0(x, z);
    const L = cells.get(key(x, z));
    if (L) for (let i = 0; i < L.length; i++) { const d = Math.hypot(x - L[i][0], z - L[i][1]) / L[i][2], k = d < 1 ? 1 : d < 1.35 ? G.smooth((1.35 - d) / 0.35) : 0; if (k > w) w = k; }
    return w;
  };

  /* 땅 칠: 마당의 드러난 흙, 주유소의 포장 */
  G.on('groundmask', (g, P, k) => {
    for (const s of K.sites) {
      if (!s.mud) continue;
      const x = P(s.x), z = P(s.z), R = s.clear * 1.1 * k, gr = g.createRadialGradient(x, z, 0, x, z, R);
      gr.addColorStop(0, 'rgb(' + s.mud + ',0,0)'); gr.addColorStop(0.55, 'rgb(' + ((s.mud * 0.8) | 0) + ',0,0)'); gr.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, z, R, 0, 6.2832); g.fill();
    }
    const f = K.sites.find((s) => s.kind === 'fuel'); if (f) { const F = K.frame(f), a = F.q & 1; g.fillStyle = 'rgb(0,0,215)'; const w = Math.round((a ? 14 : 17) * k), d = Math.round((a ? 17 : 14) * k); g.fillRect(Math.round(P(F.X(0, 1.2)) - w / 2), Math.round(P(F.Z(0, 1.2)) - d / 2), w, d);  /* 흐리게 칠하면 가장자리가 밭이랑으로 읽힌다 */ }
  });

  G.place(function () {
    let thin = 0;
    for (const s of K.sites) {
      const b0 = G.boxes.length, l0 = G.lootSpots.length, p = G.tex(G.TEX.plaster);
      if (s.kind === 'terrace') {                             // 돌담이 등고선을 따라가게 돌린다
        const dx = Math.abs(G.heightAt(s.x + 7, s.z) - G.heightAt(s.x - 7, s.z)), dz = Math.abs(G.heightAt(s.x, s.z + 7) - G.heightAt(s.x, s.z - 7)); s.q = dx > dz ? 1 : 0;
      }
      K.kinds[s.kind](K.frame(s), s);
      /* 물자가 너무 흔하지 않게, 세 자리에 한 번은 마지막 한 점(땅에 놓인 것)을 거둔다 */
      if (thin++ % 3 === 1 && G.lootSpots.length - l0 > 1 && G.lootSpots[G.lootSpots.length - 1].y === undefined) G.lootSpots.pop();
      G.tex(p); s.b = [b0, G.boxes.length]; s.l = [l0, G.lootSpots.length];
    }
  });
})();
