/* 잿빛 고리 · spray — 자국: 벽과 바닥에 뿌리는 작은 그림 스물넷. 모두 이 섬에서 가져와 코드로 그렸다(먹과 종이색의 밝기 차이만으로도 무엇인지 알아볼 수 있다).
   붙일 때 면에 맞춰 잘게 나눈 판을 한 장 만든다: 모서리 밖으로 삐져나온 칸은 버리고, 바닥에서는 땅의 굴곡을 따라 눕는다. 한 사람에 셋까지, 5분이 지나면 바랜다.
   G.spray(x, y, z, nx, ny, nz, id, 누구) · G.sprayUse(id) 보고 있는 곳에 뿌린다 · G.sprayCanvas(id) 그림 */
(function () {
  'use strict';
  const G = window.G, LOW = G.isQuest, CO = G.COL, TAU = Math.PI * 2;
  const INK = '#1b2429', PAP = '#f4efe1', EMB = '#e25a2c', AMB = '#f0bb4c', SEA = '#2f86ab', MOS = '#6d8550', STO = '#9aa5a6';
  /* 그림판: 100×100 자리. 붓 도구 몇 가지 */
  const P = (g, d) => new Path2D(d);
  const fill = (g, c, d) => { g.fillStyle = c; g.fill(P(g, d)); }, line = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(P(g, d)); };
  const dot = (g, c, x, y, r, ry) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry || r, 0, 0, TAU); g.fill(); };
  const PIC = {
    ring(g) { for (const q of [[38, INK, 0.3, 5.7], [26, PAP, 2.2, 5.5], [16, INK, 4.4, 5.6]]) { g.strokeStyle = q[1]; g.lineWidth = q[0] === 38 ? 10 : 7; g.beginPath(); g.arc(50, 50, q[0], q[2], q[2] + q[3]); g.stroke(); } dot(g, EMB, 50, 50, 7); for (const a of [0.4, 2.1, 3.9]) dot(g, EMB, 50 + Math.cos(a) * 32, 50 + Math.sin(a) * 32, 2.6); },
    here(g) { fill(g, INK, 'M50 94C33 72 20 60 20 40a30 30 0 1 1 60 0C80 60 67 72 50 94z'); dot(g, PAP, 50, 40, 19); fill(g, EMB, 'M43 27h14v14h9L50 58 34 41h9z'); },
    warn(g) { fill(g, INK, 'M50 7 97 89H3z'); fill(g, AMB, 'M50 22 84 82H16z'); fill(g, INK, 'M45 40h10l-2 24h-6z'); dot(g, INK, 50, 73, 4.6); },
    tang(g) { dot(g, INK, 50, 58, 38, 35); dot(g, '#e8852a', 50, 58, 33, 30); g.save(); g.beginPath(); g.ellipse(38, 47, 13, 8, -0.6, 0, TAU); g.fillStyle = '#f9bf6b'; g.fill(); g.restore(); fill(g, INK, 'M47 30c0-8 1-12 4-18l5 2c-3 6-4 10-4 16z'); fill(g, INK, 'M54 22c8-13 22-15 35-10-7 13-22 18-35 10z'); fill(g, MOS, 'M60 20c7-7 15-9 23-6-6 7-14 10-23 6z'); for (const q of [[30, 66], [42, 76], [62, 74], [70, 60], [57, 62]]) dot(g, '#b35e16', q[0], q[1], 1.7); },
    arrow(g) { fill(g, INK, 'M6 38h46V16l44 34-44 34V62H6z'); fill(g, PAP, 'M13 44h46V30l26 20-26 20V56H13z'); fill(g, EMB, 'M18 47.500h44v-6L74 50 62 58.500v-6H18z'); },
    light(g) { fill(g, 'rgba(240,187,76,.85)', 'M44 24 2 10v26zM56 24l42-14v26z'); fill(g, INK, 'M37 90l5-56h16l5 56z'); fill(g, PAP, 'M41.500 85 43 68h14l1.500 17zM44.500 52l.8-14h9.400l.8 14z'); fill(g, INK, 'M39 34h22v-5H39zM43 29V18h14v11zM41 18l9-10 9 10z'); dot(g, AMB, 50, 24, 4); fill(g, INK, 'M14 95c5-9 14-9 20-5h32c8-5 16-3 20 5z'); },
    gull(g) { fill(g, INK, 'M3 40C16 22 33 24 47 42l3 5 3-5c14-18 31-20 44-2-15-6-26-1-35 13-4 7-7 12-12 12s-8-5-12-12C29 39 18 34 3 40z'); fill(g, PAP, 'M14 34c12-6 21 0 30 13l6 9 6-9c9-13 18-19 30-13-14 0-21 8-28 18-3 5-5 8-8 8s-5-3-8-8c-7-10-14-18-28-18z'); fill(g, INK, 'M16 74q9-8 18 0t18 0 18 0 18 0v6q-9 8-18 0t-18 0-18 0-18 0z'); },
    heart(g) { fill(g, INK, 'M50 92C22 70 6 54 6 34 6 18 18 9 30 9c9 0 16 4 20 12C54 13 61 9 70 9c12 0 24 9 24 25 0 20-16 36-44 58z'); fill(g, '#c9434a', 'M50 81C26 62 14 49 14 34c0-11 8-17 16-17 10 0 16 7 20 17 4-10 10-17 20-17 8 0 16 6 16 17 0 15-12 28-36 47z'); fill(g, PAP, 'M22 34c0-6 4-9 9-10l1 5c-3 1-5 3-5 7z'); line(g, PAP, 4, 'M34 54l8-6 8 9 8-9 8 6'); },
    anchor(g) { g.lineCap = 'round'; const D = 'M50 30v54M32 40h36M14 58c2 16 16 28 36 28s34-12 36-28M14 58l-6 10M14 58l10 8M86 58l6 10M86 58l-10 8'; line(g, INK, 15, D); line(g, PAP, 6.5, D); g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.arc(50, 19, 9, 0, TAU); g.stroke(); g.strokeStyle = SEA; g.lineWidth = 6; g.beginPath(); g.arc(50, 19, 9, 0, TAU); g.stroke(); },
    cat(g) { fill(g, INK, 'M22 62V26l13 9q15-6 30 0l13-9v36z'); fill(g, PAP, 'M27 58V36l7 5q16-6 32 0l7-5v22z'); for (const x of [38, 62]) { dot(g, INK, x, 49, 4.6, 5.6); dot(g, AMB, x, 48, 1.8, 3.6); } fill(g, EMB, 'M46.500 54.500h7L50 58.500z'); line(g, INK, 2, 'M20 53l12 2M20 60l12-2M80 53l-12 2M80 60l-12-2'); fill(g, INK, 'M4 62h92v32H4z'); for (const q of [[8, 66, 26, 11], [38, 66, 20, 11], [62, 66, 30, 11], [8, 80, 18, 10], [30, 80, 32, 10], [66, 80, 26, 10]]) { g.fillStyle = STO; g.fillRect(q[0], q[1], q[2], q[3]); } line(g, INK, 6, 'M80 62c10-2 14-10 10-18'); },
    boot(g) { fill(g, INK, 'M28 6h36v44c4 9 30 7 30 28v14H24z'); fill(g, '#8a6a42', 'M34 24h24v28c4 12 28 10 30 22H31z'); fill(g, PAP, 'M34 12h24v7H34zM30 80h58v6H30z'); line(g, INK, 3.4, 'M58 34H46M58 43H47M62 52l-12 4'); line(g, INK, 3.4, 'M4 92h14M8 80h10'); },
    ship(g) { fill(g, INK, 'M4 56h92L82 82H18z'); fill(g, PAP, 'M16 62h70l-3 6H18z'); fill(g, EMB, 'M20 72h61l-3.500 6H22z'); fill(g, INK, 'M24 56V38h12V22h26v16h14v18z'); fill(g, PAP, 'M29 43h42v8H29zM41 27h16v8H41z'); for (const x of [36, 47, 58]) { g.fillStyle = INK; g.fillRect(x, 44.5, 6, 5); } line(g, INK, 4, 'M70 38V16'); line(g, INK, 5, 'M4 92q11-8 23 0t23 0 23 0 23 0'); },
    peak(g) { fill(g, INK, 'M2 90 32 36q18-9 36 0l30 54z'); fill(g, '#5c676a', 'M14 84 36 43q14-6 28 0l22 41z'); fill(g, EMB, 'M36 42q14-6 28 0l-5 8q-4-3-7 6t-8-1-4-5z'); for (const q of [[50, 24, 12], [38, 15, 9], [62, 13, 10], [51, 8, 8]]) dot(g, INK, q[0], q[1], q[2]); for (const q of [[50, 24, 7.5], [38, 15, 5], [62, 13, 6], [51, 8, 4]]) dot(g, STO, q[0], q[1], q[2]); },
    tea(g) { fill(g, INK, 'M16 44h58v14c0 18-10 30-29 30S16 76 16 58z'); g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.ellipse(76, 58, 12, 11, 0, -1.5, 1.7); g.stroke(); fill(g, PAP, 'M22 50h46v9c0 14-8 23-23 23s-23-9-23-23z'); fill(g, SEA, 'M22 60h46c0 3-.4 5-1 7H23c-.6-2-1-4-1-7z'); fill(g, INK, 'M10 89h72v6H10z'); g.lineCap = 'round'; line(g, INK, 6, 'M32 34c-6-8 6-12 0-22M46 34c-6-8 6-12 0-22M60 34c-6-8 6-12 0-22'); },
    flag(g) { fill(g, INK, 'M16 6h9v88h-9z'); fill(g, INK, 'M25 10c20-10 34 10 66 0L78 34l13 24c-32 10-46-10-66 0z'); fill(g, PAP, 'M25 17c19-7 33 8 54 1l-9 16 9 17c-21 6-35-8-54-2z'); g.strokeStyle = EMB; g.lineWidth = 5; g.beginPath(); g.arc(47, 34, 8, 0.4, 5.9); g.stroke(); },
    flower(g) { line(g, INK, 5, 'M50 60c2 14-2 24-6 34M48 78c-8-8-16-9-24-6M49 72c8-6 16-7 24-3'); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - 1.57; dot(g, INK, 50 + Math.cos(a) * 20, 38 + Math.sin(a) * 20, 17); } for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - 1.57; dot(g, PAP, 50 + Math.cos(a) * 20, 38 + Math.sin(a) * 20, 12.5); } dot(g, INK, 50, 38, 11); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; dot(g, AMB, 50 + Math.cos(a) * 6, 38 + Math.sin(a) * 6, 2.6); } dot(g, EMB, 50, 38, 2.6); },
    storm(g) { g.lineCap = 'round'; const D = 'M50 50c4-8 16-4 15 6-2 14-22 18-32 6-12-14-2-36 18-38 24-2 40 20 34 42'; line(g, INK, 17, D); line(g, PAP, 7, D); line(g, INK, 7, 'M6 30h16M4 44h10M10 82h20M78 88h14M82 10h12'); dot(g, EMB, 50, 50, 5); },
    fish(g) { fill(g, INK, 'M4 50C20 24 50 20 70 42l24-18c-5 18-5 34 0 52L70 58C50 80 20 76 4 50z'); fill(g, SEA, 'M14 50c14-18 36-20 52-2l3 2-3 2c-16 18-38 16-52-2z'); fill(g, PAP, 'M28 39c14-7 27-4 37 7-12-4-24-5-37-7z'); dot(g, PAP, 25, 47, 5); dot(g, INK, 25, 47, 2.6); line(g, INK, 3, 'M38 42c5 5 5 11 0 16M49 41c5 6 5 12 0 18M74 45l12-9M74 55l12 9'); },
    stone(g) { fill(g, INK, 'M20 88C4 66 10 24 34 12c18-9 40-2 50 18 11 24 6 48-6 58z'); fill(g, STO, 'M26 82C14 62 18 30 37 19c16-7 32-1 40 15 9 20 6 38-3 48z'); g.lineCap = 'round'; line(g, INK, 6, 'M34 42q6-7 12 0M58 42q6-7 12 0'); line(g, INK, 6, 'M36 58q15 15 31 0'); dot(g, EMB, 30, 54, 4.2); dot(g, EMB, 73, 54, 4.2); fill(g, INK, 'M8 88h84v7H8z'); },
    crate(g) { fill(g, INK, 'M12 44h76v50H12z'); fill(g, '#b3874c', 'M18 50h64v38H18z'); fill(g, INK, 'M12 62h76v7H12zM46 44h8v50h-8z'); fill(g, PAP, 'M42 58h16v15H42z'); fill(g, SEA, 'M47.500 60.500h5v3.500h3.500v4h-3.500v3h-5v-3H44v-4h3.500z'); fill(g, INK, 'M14 24C18 8 34 3 50 3s32 5 36 21c-7-4-13-4-18 0-6-4-12-4-18 0-6-4-12-4-18 0-5-4-11-4-18 0z'); fill(g, PAP, 'M34 17c3-6 8-9 16-9s13 3 16 9c-6-2-11-1-16 2-5-3-10-4-16-2z'); line(g, INK, 3, 'M16 24l18 20M84 24 66 44M50 24v20'); },
    moon(g) { g.fillStyle = INK; g.beginPath(); g.arc(46, 52, 41, 0, TAU); g.fill(); fill(g, AMB, 'M58 20C36 18 18 34 18 54c0 19 15 32 32 32 13 0 24-7 29-18-24 8-46-12-39-34 3-7 9-12 18-14z'); const st = (x, y, r) => { let d = ''; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, q = i & 1 ? r * 0.36 : r; d += (i ? 'L' : 'M') + (x + Math.sin(a) * q).toFixed(1) + ' ' + (y - Math.cos(a) * q).toFixed(1); } return d + 'z'; }; fill(g, INK, st(78, 24, 20)); fill(g, PAP, st(78, 24, 13)); fill(g, PAP, st(62, 52, 8)); fill(g, PAP, st(48, 34, 5)); },
    lamp(g) { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(50, 28, 19, Math.PI * 1.02, Math.PI * 1.98); g.stroke(); fill(g, INK, 'M38 14h24l6 16H32zM24 84h52l5 12H19zM27 28h7v58h-7zM66 28h7v58h-7z'); dot(g, INK, 50, 56, 24, 29); dot(g, '#f7dc92', 50, 56, 18, 23); fill(g, EMB, 'M50 38c12 13 10 30 0 30s-13-13 0-30z'); fill(g, PAP, 'M50 52c5 6 4 13 0 13s-5-6 0-13z'); line(g, INK, 5, 'M6 44l9 4M3 62h10M94 44l-9 4M97 62H87'); },
    whale(g) { fill(g, INK, 'M4 58c0-20 22-30 46-26 16 3 24 12 30 22 4-4 4-12 0-20 8 0 12 4 13 10 3-2 4-4 5-7 3 14-3 25-12 28C80 82 56 90 34 86 16 83 4 74 4 58z'); fill(g, SEA, 'M10 56c1-13 19-22 39-18 15 3 22 12 28 22-12 8-28 12-44 9C18 67 11 63 10 56z'); fill(g, PAP, 'M13 65c14 9 40 11 60 0-7 11-22 16-38 14-11-1-19-6-22-14z'); dot(g, PAP, 25, 54, 4); dot(g, INK, 25, 54, 2); line(g, INK, 2.6, 'M24 72v6M34 74v6M44 75v5'); g.lineCap = 'round'; line(g, INK, 5.5, 'M42 26V14M42 14c-3-8-12-8-14-1M42 14c3-8 12-8 14-1'); },
    crown(g) { fill(g, INK, 'M8 30l22 16L50 12l20 34 22-16-8 54H16z'); fill(g, AMB, 'M18 46l14 10 18-28 18 28 14-10-4 25H22z'); fill(g, INK, 'M20 72h60v5H20z'); g.strokeStyle = PAP; g.lineWidth = 4; g.beginPath(); g.arc(50, 59, 7, 0.5, 5.9); g.stroke(); dot(g, EMB, 50, 59, 2.6); for (const q of [[8, 28], [50, 10], [92, 28]]) { dot(g, INK, q[0], q[1], 6.5); dot(g, STO, q[0], q[1], 3.4); } for (const q of [[22, 10], [34, 4], [68, 5], [80, 12]]) dot(g, INK, q[0], q[1], 2.4); }
  };
  /* 그림 한 장: 종이색 테를 두른 뒤 칠한다(어두운 벽에서도, 밝은 벽에서도 보인다). grit: 분무기로 뿌린 듯 가장자리가 거칠고 조금 흘러내린다 */
  const CAN = {};
  function canvas(id, W, grit) {
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: !!grit }); c.width = c.height = W; const s = W / 100;
    const o = document.createElement('canvas'), h = o.getContext('2d'); o.width = o.height = W; h.scale(s * 0.86, s * 0.86); h.translate(8.1, 8.1); h.lineJoin = 'round'; PIC[id](h);
    g.save(); g.globalAlpha = 1; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.drawImage(o, Math.cos(a) * 2.6 * s, Math.sin(a) * 2.6 * s); } g.globalCompositeOperation = 'source-in'; g.fillStyle = PAP; g.fillRect(0, 0, W, W); g.restore(); g.drawImage(o, 0, 0);
    if (grit) {
      const r = G.mulberry(id.length * 131 + id.charCodeAt(0) * 7 + id.charCodeAt(1)), q = g.getImageData(0, 0, W, W), d = q.data, N = G.skinArt;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4 + 3; if (!d[i]) continue; const n = N.noise(x, y, 64, 3) * 0.6 + N.noise(x, y, 10, 5) * 0.4; d[i] = d[i] * (n < 0.2 ? 0.35 : n < 0.3 ? 0.75 : 0.97); }
      g.putImageData(q, 0, 0);
      g.globalCompositeOperation = 'destination-over'; for (let i = 0; i < 260; i++) { const a = r() * TAU, l = (30 + r() * 19) * s; g.fillStyle = 'rgba(244,239,225,' + (0.1 + r() * 0.35).toFixed(2) + ')'; g.beginPath(); g.arc(W / 2 + Math.cos(a) * l, W / 2 + Math.sin(a) * l, (0.25 + r() * 0.6) * s, 0, TAU); g.fill(); }
      g.globalCompositeOperation = 'source-over';
    }
    return c;
  }
  Object.setPrototypeOf(PIC, null);                          // 'constructor' 같은 이름이 그림으로 통하지 않게
  G.sprayCanvas = function (id) { if (!PIC[id]) return null; return CAN[id] || (CAN[id] = canvas(id, 128)); };

  G.sprayArt = (id, size, grit) => (PIC[id] ? canvas(id, size, grit) : null);

  /* ───── 그림철 ───── 스물넷을 층층이 쌓은 그림 한 벌(배열 텍스처). 벽 그림이 몇 개든 그리기 호출은 하나다.
     첫 화면에서 한 장씩 짬짬이 그려 두고, 아직 없는 그림을 뿌리면 그 자리에서 그린다 */
  const W = LOW ? 192 : 256, IDS = G.SPRAYS.map((s) => s.id).filter((k) => PIC[k]), have = []; let arr = null, nHave = 0, pend = false;
  const US = { spT: { value: null }, spN: { value: 0 } };
  function layer(id, quiet) {
    const n = IDS.indexOf(id);
    if (!arr) { arr = new THREE.DataArrayTexture(new Uint8Array(W * W * 4 * IDS.length), W, W, IDS.length); arr.encoding = THREE.sRGBEncoding; arr.magFilter = THREE.LinearFilter; arr.minFilter = THREE.LinearMipmapLinearFilter; arr.generateMipmaps = true; arr.anisotropy = LOW ? 2 : 8; US.spT.value = arr; }
    if (!have[n]) {
      have[n] = true; nHave++; pend = true; const s = canvas(id, W, true).getContext('2d').getImageData(0, 0, W, W).data, d = arr.image.data;
      for (let i = 0; i < s.length; i += 4) if (!s[i + 3]) { s[i] = 244; s[i + 1] = 239; s[i + 2] = 225; }      // 빈 자리도 종이색으로: 가장자리에 검은 테가 생기지 않는다
      for (let y = 0; y < W; y++) d.set(s.subarray((W - 1 - y) * W * 4, (W - y) * W * 4), (n * W + y) * W * 4);
    }
    if (pend && !quiet) { pend = false; arr.needsUpdate = true; } return n;
  }

  /* ───── 붙이기 ───── */
  const live = [], MAX = LOW ? 14 : 30, LIFE = 300, FADE = 12, SIZE = 1.15, N = LOW ? 7 : 10, N1 = N + 1, NV = N1 * N1, FAR = LOW ? 42 : 85, V3 = THREE.Vector3, O = new V3(), U = new V3(), R = new V3(), M = new V3(), nn = new V3();
  const AP = new Float32Array(MAX * NV * 3), AN = new Float32Array(MAX * NV * 3), AU = new Float32Array(MAX * NV * 2), AS = new Float32Array(MAX * NV * 3), IX = new Uint16Array(MAX * N * N * 6), ok = new Uint8Array(NV), cells = new Uint16Array(N * N * 6);
  const free = []; for (let i = MAX - 1; i >= 0; i--) free.push(i);
  let mesh = null, geo = null;
  function stuff() {
    const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    m.onBeforeCompile = (s) => {
      s.uniforms.spT = US.spT; s.uniforms.spN = US.spN;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aU; attribute vec3 aS; varying vec2 vSu; varying vec3 vSs;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSu = aU; vSs = aS;');
      /* aS: 층, 뿌린 때, 걷기 시작한 때. 위에서 아래로 뿜어 내려오듯 나타나고, 오래되면 바랜다 */
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray spT; uniform float spN; varying vec2 vSu; varying vec3 vSs;').replace('#include <map_fragment>', [
        '{ vec4 t = texture(spT, vec3(vSu, floor(vSs.x + 0.5))); float a = spN - vSs.y, z = length(vViewPosition);',
        '  float w = (1.0 - vSu.y) * 0.8 + 0.1 * sin(vSu.x * 17.0 + vSu.y * 9.0) + 0.1, k = smoothstep(0.0, 0.3, a * 2.1 - w);',
        '  k *= 1.0 - smoothstep(' + (LIFE - FADE).toFixed(1) + ', ' + LIFE.toFixed(1) + ', a); if (vSs.z > 0.0) k *= 1.0 - smoothstep(0.0, 1.2, spN - vSs.z);',
        '  diffuseColor = vec4(t.rgb * mix(1.0, 0.86, smoothstep(20.0, 280.0, a)), t.a * 0.96 * k * (1.0 - smoothstep(' + (FAR - 8).toFixed(1) + ', ' + FAR.toFixed(1) + ', z))); if (diffuseColor.a < 0.012) discard; }'].join('\n'));
    };
    m.customProgramCacheKey = () => 'spray2'; return m;
  }
  function build() {
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(AP, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(AN, 3)); geo.setAttribute('aU', new THREE.BufferAttribute(AU, 2)); geo.setAttribute('aS', new THREE.BufferAttribute(AS, 3)); geo.setIndex(new THREE.BufferAttribute(IX, 1)); geo.setDrawRange(0, 0); geo.boundingSphere = new THREE.Sphere(new V3(), 1e5);
    mesh = new THREE.Mesh(geo, stuff()); mesh.frustumCulled = false; mesh.receiveShadow = !LOW; mesh.renderOrder = 3; mesh.matrixAutoUpdate = false; mesh.visible = false; G.scene.add(mesh); G.sprayMesh = mesh;
  }
  /* 면에 맞춰 잘게 나눈 판을 자리 s에 적는다. 붙을 데가 모자라면 0 */
  function grid(s, x, y, z, yaw) {
    /* 위쪽: 벽에서는 하늘, 바닥에서는 뿌린 사람이 보던 쪽 */
    if (Math.abs(M.y) > 0.75) U.set(-Math.sin(yaw), 0, -Math.cos(yaw)); else U.set(0, 1, 0); U.addScaledVector(M, -U.dot(M)).normalize(); R.crossVectors(U, M);
    const v0 = s * NV; let c = 0;
    for (let j = 0; j < N1; j++) for (let i = 0; i < N1; i++) {
      const a = (i / N - 0.5) * SIZE, b = (j / N - 0.5) * SIZE, q = j * N1 + i, k = (v0 + q) * 3; O.set(x, y, z).addScaledVector(R, a).addScaledVector(U, b).addScaledVector(M, 0.32); const t = G.rayWorld(O.x, O.y, O.z, -M.x, -M.y, -M.z, 0.62);
      let hit = t < 0.6 && t > 0.06; if (hit) { G.hitNormal(O.x - M.x * t, O.y - M.y * t, O.z - M.z * t, nn); if (nn.dot(M) < 0.55) hit = false; } if (!hit) nn.copy(M);
      ok[q] = hit ? 1 : 0; O.addScaledVector(M, -(hit ? t : 0.32) + 0.014); AP[k] = O.x; AP[k + 1] = O.y; AP[k + 2] = O.z; AN[k] = nn.x; AN[k + 1] = nn.y; AN[k + 2] = nn.z; AU[(v0 + q) * 2] = i / N; AU[(v0 + q) * 2 + 1] = j / N;
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * N1 + i, e = a + N1; if (ok[a] && ok[a + 1] && ok[e] && ok[e + 1]) { cells[c++] = v0 + a; cells[c++] = v0 + a + 1; cells[c++] = v0 + e + 1; cells[c++] = v0 + a; cells[c++] = v0 + e + 1; cells[c++] = v0 + e; } }
    return c >= N * N * 1.5 ? c : 0;
  }
  function stamp(s) { const a = s.n * NV; for (let i = a; i < a + NV; i++) { AS[i * 3] = s.l; AS[i * 3 + 1] = s.t; AS[i * 3 + 2] = s.end; } geo.attributes.aS.needsUpdate = true; }
  function reindex() { let c = 0; for (const s of live) { IX.set(s.ix, c); c += s.ix.length; } geo.setDrawRange(0, c); geo.index.needsUpdate = true; }
  function drop(s) { const i = live.indexOf(s); if (i >= 0) { live.splice(i, 1); free.push(s.n); } }
  const fadeOut = (s) => { if (!s.end) { s.end = G.now; stamp(s); } };
  G.spray = function (x, y, z, nx, ny, nz, id, who, yaw) {
    if (!PIC[id] || !mesh) return false; M.set(nx, ny, nz); if (!(M.lengthSq() > 0.5)) return false; M.normalize();
    if (!free.length) { drop(live[0]); reindex(); }
    const n = free[free.length - 1], c = grid(n, x, y, z, yaw === undefined ? (who && who.yaw !== undefined ? who.yaw : G.rig ? G.rig.rotation.y : 0) : yaw); if (!c) return false; free.pop();
    const w = who || G.player, mine = live.filter((s) => s.who === w && !s.end); if (mine.length > 2) fadeOut(mine[0]);
    const s = { n: n, l: layer(id), id: id, who: w, t: G.now, end: 0, x: x, y: y, z: z, nx: M.x, ny: M.y, nz: M.z, ix: cells.slice(0, c) }; live.push(s);
    stamp(s); reindex(); for (const k of ['position', 'normal', 'aU']) geo.attributes[k].needsUpdate = true;
    const cam = G.camera.matrixWorld.elements, far = Math.hypot(x - cam[12], z - cam[14]);
    if (far < 24 && G.dust) for (let i = 0; i < 5; i++) G.dust(x + s.nx * 0.25 + (Math.random() - 0.5) * 0.7, y + s.ny * 0.25 + (Math.random() - 0.5) * 0.5, z + s.nz * 0.25 + (Math.random() - 0.5) * 0.7, 0.86, 0.85, 0.8, 0.42, 0.7, 0.12);
    if (far < 22 && G.audio && G.audio.smokePop) G.audio.smokePop(far + 7, G.panTo ? G.panTo(x, z) : 0); return true;
  };
  G.sprays = live;
  let cd = 0; const o = new V3(), d = new V3();
  const say = (t) => { if (G.feed) G.feed(t, 'info'); };
  G.sprayUse = function (id) {
    const Pl = G.player, st = G.state; if ((st !== 'play' && st !== 'room') || !Pl.alive || Pl.down || Pl.vehicle || Pl.air) return false;
    if (G.now < cd) return false; const x = CO.item('spray', id); if (!x || !CO.has(x)) return false;
    if (G.inVR && G.getAim) G.getAim(o, d); else { G.camera.getWorldPosition(o); G.camera.getWorldDirection(d); if (G.emoteMe && G.emoteMe.k > 0) o.set(Pl.hx, Pl.y + 1.55, Pl.hz); } let t = G.rayWorld(o.x, o.y, o.z, d.x, d.y, d.z, 4.2);
    if (!(t < 4.15)) { say('벽이나 바닥에 조금 더 다가가세요'); return false; }
    const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t; G.hitNormal(px, py, pz, nn); const n = nn.clone(); if (n.dot(d) > 0) n.negate(); const yaw = Math.atan2(-d.x, -d.z);
    if (!G.spray(px, py, pz, n.x, n.y, n.z, id, Pl, yaw)) { say('이 자리에는 뿌릴 수 없어요'); return false; } cd = G.now + 1.1;
    if (G.net && G.net.on && !G.solo) send({ i: id, p: [px, py, pz, n.x, n.y, n.z, yaw].map((v) => Math.round(v * 1000) / 1000) }); return true;
  };
  function send(m) { if (G.netOut) G.netOut('spray', m); else G.net.send(Object.assign({ t: 'spray' }, m)); }
  /* 다른 사람이 보낸 것: 숫자가 말이 되는지, 너무 잦지 않은지 본다 */
  function recv(m, pp) {
    const who = pp || (G.others && G.others[m.id]); if (!who || typeof m.i !== 'string' || !PIC[m.i] || !Array.isArray(m.p) || m.p.length !== 7 || !m.p.every((v) => typeof v === 'number' && isFinite(v) && Math.abs(v) < 4000)) return; if (who.sprT > G.now) return; who.sprT = G.now + 0.8;
    if (who.hx !== undefined || who.x !== undefined) { const wx = who.x !== undefined ? who.x : who.hx, wz = who.z !== undefined ? who.z : who.hz; if (Math.hypot(wx - m.p[0], wz - m.p[2]) > 14) return; }
    G.spray(m.p[0], m.p[1], m.p[2], m.p[3], m.p[4], m.p[5], m.i, who, m.p[6]);
  }
  G.on('init', () => {                                       // 벽 그림 셰이더도 켠 다음 뒤에서 만들어 둔다
    build(); if (!G.shadeLate) return; const g = new THREE.PlaneGeometry(0.01, 0.01); g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(8), 2)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(12), 3)); const m = new THREE.Mesh(g, stuff()); m.receiveShadow = !LOW; G.shadeLate(m);
  });
  G.on('init', () => { if (!G.net) return; if (G.netOn) { if (G.netType) G.netType('spray', { i: 's:8', p: 'a:7' }); G.netOn('spray', recv); } else if (G.net.handlers) G.net.handlers.spray = recv; });
  G.on('match', () => { while (live.length) drop(live[0]); if (geo) reindex(); cd = 0; botT = 14; for (const b of G.bots) b.sprayed = false; });

  let botT = 14, chk = 0, ci = 0, art = 0;
  G.on('tick', (dt, now, state) => {
    if (!mesh) return; US.spN.value = now;
    if (nHave < IDS.length && state === 'title' && ++art > 90 && art % 6 === 0) { layer(IDS.find((k, i) => !have[i]), true); if (nHave === IDS.length) { pend = false; arr.needsUpdate = true; } }
    let see = false;
    if (live.length) {
      const c = G.camera.matrixWorld.elements; let gone = false;
      for (let i = live.length - 1; i >= 0; i--) { const s = live[i]; if ((s.end && now - s.end > 1.3) || now - s.t > LIFE) { drop(s); gone = true; continue; } if (see) continue; const dx = s.x - c[12], dy = s.y - c[13], dz = s.z - c[14]; see = dx * dx + dy * dy + dz * dz < FAR * FAR && -(dx * c[8] + dy * c[9] + dz * c[10]) > -1.5; }
      if (gone) reindex();
      /* 붙어 있던 문이 열리거나 상자가 부서지면 허공에 남지 않게 걷는다. 0.2초에 하나씩만 살핀다 */
      if (live.length && (chk -= dt) <= 0) { chk = 0.2; const s = live[ci++ % live.length]; if (!s.end && !(G.rayWorld(s.x + s.nx * 0.2, s.y + s.ny * 0.2, s.z + s.nz * 0.2, -s.nx, -s.ny, -s.nz, 0.4) < 0.32)) fadeOut(s); }
    }
    mesh.visible = see && state !== 'title';
    /* 봇: 한가할 때 가까운 벽에 하나씩 남긴다(내 둘레에서만) */
    if (state !== 'play' || (G.puppet && G.puppet()) || (botT -= dt) > 0) return; botT = 9 + Math.random() * 12;
    const Pl = G.player; for (const b of G.bots) { if (!b.alive || b.sprayed || b.down || b.ride || b.speed > 1.2 || (b.ai && b.ai.foe) || Math.abs(b.x - Pl.hx) > 45 || Math.abs(b.z - Pl.hz) > 45) continue; const y = b.y + 1.25; for (let i = 0; i < 6; i++) { const a = b.yaw + (i * TAU) / 6, sx = Math.sin(a), sz = Math.cos(a), t = G.rayWorld(b.x, y, b.z, sx, 0, sz, 2.4); if (t < 2.35 && t > 0.4 && G.hitBox) { G.hitNormal(b.x + sx * t, y, b.z + sz * t, nn); if (nn.x * sx + nn.z * sz > -0.6) continue; const L = G.SPRAYS; b.sprayed = true; G.spray(b.x + sx * t, y, b.z + sz * t, nn.x, nn.y, nn.z, L[(Math.random() * L.length) | 0].id, b); return; } } }
  });
})();
