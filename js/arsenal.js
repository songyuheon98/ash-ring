/* 잿빛 고리 · arsenal — 새 무기의 모양(지정사수소총·점사소총·경기관총·리볼버·개인방어화기·연발 산탄총·손도끼), 쏠 때 움직이는 부품, 손도끼 휘두르기, VR 단추 */
(function () {
  'use strict';
  const G = window.G, P = G.player;
  const D = 0x2b2b2e, M = 0x55585c, F = 0x38383c, K = 0x111214, GR = 0x2f2f33, RUB = 0x17181a, BRASS = 0xb08d3c, COP = 0xa86a3a, LENS = 0xcfd6d2, RED = 0xf2542d, TAN = 0x7d6f52, WOOD = 0x7a5a3a, WOODK = 0x5a4028;
  const OLV = 0x4c5340, OLK = 0x3b4132, SLT = 0x46525c, SLK = 0x37414a, STL = 0x74787c, STD = 0x5b5f64, EDGE = 0xc3c8ca, OD = 0x5c6748, ODK = 0x4a5439;
  const LMB = 0x474c49, LMC = 0x3b3f3d, ASB = 0x434750, PDB = 0x3d4048;      // 경기관총·연발 산탄총·개인방어화기의 총몸(모두 까만 덩어리로 보이지 않게 저마다 조금 다른 잿빛)
  const X90 = 1.5708;

  /* ── 자주 쓰는 조각 ── (형식은 model.js, 좌표는 gun.js: -z가 총구, 손잡이가 원점 근처, 총열 가운데는 y 0.03쯤) */
  const rail = (y, z0, z1, n, w) => { const o = []; for (let i = 0; i < n; i++) o.push(['box', F, 0, y, z0 + ((z1 - z0) * (i + 0.5)) / n, w || 0.022, 0.006, (Math.abs(z1 - z0) / n) * 0.55]); return o; };
  const both = (x, y, z0, z1, n, h, len, c) => { const o = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]) o.push(['box', c || K, s * x, y, z0 + ((z1 - z0) * (i + 0.5)) / n, 0.004, h, len]); return o; };
  const guard = (z0, z1, y, c) => [['bone', c || D, 0, -0.012, z0, 0, y, z0 + 0.012, 0.0036], ['bone', c || D, 0, y, z0 + 0.012, 0, y, z1 - 0.012, 0.0036], ['bone', c || D, 0, y, z1 - 0.012, 0, -0.014, z1, 0.0036]];
  const trig = (z) => [['box', M, 0, -0.019, z, 0.006, 0.024, 0.006, 0.3]];
  const screw = (x, y, z, r) => ['cyl', M, x, y, z, r || 0.0045, 0.003, r || 0.0045, 0, 0, X90];
  /* 속이 빈 각진 통(n각, 없으면 팔각)(조준할 때 가운데로 들여다보인다): 가운데 높이 y, 반지름 r, z0~z1 */
  const hollow = (c, y, r, z0, z1, t, n) => { const o = [], N = n || 8, w = 2 * r * Math.tan(Math.PI / N) * 1.06; for (let i = 0; i < N; i++) { const a = (i * 2 * Math.PI) / N; o.push(['box', c, Math.sin(a) * r, y + Math.cos(a) * r, (z0 + z1) / 2, w, t || 0.0045, Math.abs(z1 - z0), 0, 0, -a]); } return o; };
  /* 통의 옆과 위에 뚫린 둥근 구멍 */
  const holes = (y, r, z0, z1, n, s) => { const o = []; for (let i = 0; i < n; i++) { const z = z0 + ((z1 - z0) * (i + 0.5)) / n; for (const a of [-1.2, 0, 1.2]) o.push(['cyl', K, Math.sin(a) * r, y + Math.cos(a) * r, z, s, 0.0035, s, 0, 0, -a]); } return o; };
  const fins = (c, y, r, z0, z1, n, w) => { const o = []; for (let i = 0; i < n; i++) o.push(['cyl', c, 0, y, z0 + ((z1 - z0) * (i + 0.5)) / n, r, w, r, X90]); return o; };

  /* ── 모양 ── parts: 멀리서도 보이는 덩어리, GUN_DETAIL: 잔부품, GUN_MOVE: 쏠 때 움직이는 것.
     sight 가늠자의 높이, fov 조준했을 때의 화각, left 왼손이 받치는 자리 [z, 총몸 밑면의 y, 소매 끝 x, z] */
  const E = (G.GUN_EXTRA = G.GUN_EXTRA || {}), DT = (G.GUN_DETAIL = G.GUN_DETAIL || {}), MV = (G.GUN_MOVE = G.GUN_MOVE || {});

  /* 지정사수소총: 길고 곧은 총열과 톱니 소염기, 길쭉한 올리브색 총열 덮개, 짧고 곧은 탄창, 뺨 받침을 세운 뼈대 개머리판, 들여다볼 수 있는 배율 조준기 */
  E.dmr = { muzzle: -0.93, sight: 0.125, fov: 24, left: [-0.45, 0.004, -0.21, 0.05], parts: [].concat([
    ['bz', D, 0, 0.046, -0.12, 0.044, 0.05, 0.34], ['bz', D, 0, 0.007, -0.09, 0.038, 0.038, 0.23], ['by', D, 0, -0.01, -0.166, 0.037, 0.05, 0.082, 0.06],
    ['bone', M, 0, 0.036, -0.28, 0, 0.036, -0.86, 0.0125, 0.0098], ['bone', D, 0, 0.036, -0.845, 0, 0.036, -0.93, 0.0165, 0.0185], ['bz', D, 0, 0.042, -0.685, 0.022, 0.036, 0.034],
    ['bz', OLV, 0, 0.034, -0.465, 0.05, 0.056, 0.36], ['bz', OLK, 0, 0.034, -0.288, 0.054, 0.06, 0.016], ['bz', OLK, 0, 0.034, -0.642, 0.052, 0.058, 0.012],
    ['by', F, 0, -0.066, -0.17, 0.029, 0.078, 0.07, 0.06], ['box', D, 0, -0.107, -0.1725, 0.032, 0.009, 0.075, 0.06],
    ['bz', D, 0, -0.012, 0.01, 0.032, 0.022, 0.06], ['by', OLV, 0, -0.056, 0.013, 0.031, 0.108, 0.046, -0.3], ['by', OLV, 0, -0.045, 0.036, 0.026, 0.074, 0.012, -0.3],
    ['bz', D, 0, 0.034, 0.07, 0.03, 0.036, 0.06], ['bz', OLV, 0, 0.036, 0.185, 0.034, 0.036, 0.2], ['by', OLV, 0, -0.004, 0.298, 0.037, 0.128, 0.034], ['bz', OLV, 0, -0.046, 0.215, 0.026, 0.024, 0.18, -0.16], ['by', OLV, 0, -0.012, 0.118, 0.026, 0.08, 0.024, -0.3],
    ['bz', F, 0, 0.071, 0.195, 0.036, 0.024, 0.135], ['box', D, 0, 0.056, 0.195, 0.02, 0.012, 0.1], ['by', RUB, 0, -0.004, 0.322, 0.039, 0.132, 0.015],
    ['box', D, 0, 0.0755, -0.14, 0.032, 0.012, 0.15], ['box', D, 0, 0.0865, -0.095, 0.026, 0.016, 0.022], ['box', D, 0, 0.0865, -0.185, 0.026, 0.016, 0.022],
    ['cyl', D, 0.0415, 0.125, -0.11, 0.0115, 0.018, 0.0115, 0, 0, X90], ['cyl', D, 0, 0.1655, -0.11, 0.0115, 0.016, 0.0115],
    ['box', RED, 0, 0.125, -0.15, 0.0022, 0.0022, 0.002], ['box', K, 0, 0.1095, -0.15, 0.0013, 0.0265, 0.002], ['box', K, 0.0185, 0.125, -0.15, 0.0275, 0.0013, 0.002], ['box', K, -0.0185, 0.125, -0.15, 0.0275, 0.0013, 0.002],
    ['box', K, 0, 0.115, -0.15, 0.006, 0.001, 0.002], ['box', K, 0, 0.107, -0.15, 0.009, 0.001, 0.002]
  ], hollow(D, 0.125, 0.0325, -0.062, -0.158, 0.004, 14), hollow(D, 0.125, 0.0372, -0.15, -0.178, 0.004, 14), hollow(F, 0.125, 0.0345, -0.05, -0.07, 0.005, 14), guard(-0.104, -0.012, -0.04)) };
  DT.dmr = [].concat(rail(0.074, -0.2, -0.29, 5), rail(0.0645, -0.3, -0.63, 17, 0.02), both(0.0252, 0.034, -0.31, -0.62, 6, 0.014, 0.03), both(0.0162, 0.036, -0.865, -0.92, 3, 0.02, 0.009), trig(-0.05), [
    ['box', K, 0.0222, 0.05, -0.13, 0.003, 0.02, 0.07], ['box', M, 0.0198, 0.004, -0.115, 0.003, 0.012, 0.014], ['box', M, -0.0198, 0.012, -0.04, 0.003, 0.009, 0.022],
    screw(0.0185, 0.07, 0.15), screw(0.0185, 0.07, 0.24), ['box', K, 0, -0.058, -0.2045, 0.02, 0.05, 0.003, 0.06],
    ['box', K, 0.015, -0.064, -0.168, 0.002, 0.05, 0.006, 0.06], ['box', K, -0.015, -0.064, -0.168, 0.002, 0.05, 0.006, 0.06], ['box', D, 0, 0.074, -0.685, 0.006, 0.034, 0.01], ['bone', K, 0, 0.036, -0.92, 0, 0.036, -0.9315, 0.0075],
    ['box', EDGE, 0.0508, 0.133, -0.11, 0.0015, 0.004, 0.002], ['box', M, 0, -0.05, 0.27, 0.014, 0.02, 0.012], screw(0.0225, 0.028, -0.25), screw(-0.0225, 0.028, -0.25), screw(0.0198, -0.004, -0.02), screw(-0.0198, -0.004, -0.02)]);
  MV.dmr = [['bone', M, 0.021, 0.054, -0.055, 0.044, 0.056, -0.052, 0.0052], ['sph', D, 0.047, 0.0565, -0.051, 0.0085, 0.0085, 0.0085], ['box', M, 0.0224, 0.05, -0.105, 0.0036, 0.012, 0.03]];

  /* 점사소총: 탄창이 손잡이 뒤에 있는 짧은 총. 통짜 몸통, 앞으로 갈수록 가늘어지는 총열 덮개, 조준기를 얹은 다리 */
  E.burst = { muzzle: -0.58, sight: 0.122, fov: 40, left: [-0.24, -0.014, -0.2, 0.16], parts: [].concat([
    ['bz', SLT, 0, 0.034, 0.075, 0.05, 0.078, 0.43], ['bz', SLT, 0, 0.022, -0.215, 0.048, 0.062, 0.2], ['bz', SLK, 0, 0.024, -0.335, 0.04, 0.048, 0.06], ['bz', D, 0, 0.074, -0.06, 0.03, 0.02, 0.46],
    ['by', SLT, 0, -0.022, 0.128, 0.044, 0.05, 0.1], ['by', SLK, 0, -0.012, 0.235, 0.043, 0.056, 0.11, -0.25],
    ['by', F, 0, -0.068, 0.127, 0.028, 0.062, 0.06, 0.05], ['by', F, 0, -0.114, 0.1215, 0.028, 0.05, 0.0595, 0.17], ['by', F, 0, -0.154, 0.112, 0.028, 0.048, 0.059, 0.3], ['box', D, 0, -0.178, 0.1045, 0.032, 0.01, 0.063, 0.3],
    ['by', SLK, 0, -0.055, 0.01, 0.033, 0.11, 0.047, -0.26], ['by', SLK, 0, -0.05, 0.034, 0.027, 0.08, 0.012, -0.26], ['by', SLK, 0, -0.026, -0.16, 0.034, 0.052, 0.032, -0.55],
    ['bone', M, 0, 0.034, -0.35, 0, 0.034, -0.52, 0.0112], ['bone', D, 0, 0.034, -0.505, 0, 0.034, -0.58, 0.0165], ['bone', D, 0, 0.034, -0.36, 0, 0.034, -0.385, 0.0165],
    ['by', RUB, 0, 0.018, 0.296, 0.052, 0.122, 0.016], ['bz', F, 0, 0.077, 0.2, 0.04, 0.018, 0.16],
    ['by', D, 0, 0.09, -0.15, 0.02, 0.02, 0.036, -0.4], ['by', D, 0, 0.09, 0.0, 0.02, 0.02, 0.036, 0.4], ['box', D, 0, 0.1005, -0.075, 0.036, 0.007, 0.12],
    ['box', D, 0, 0.1465, -0.075, 0.04, 0.006, 0.066], ['box', D, 0.0195, 0.123, -0.075, 0.005, 0.046, 0.066, 0, 0, 0.08], ['box', D, -0.0195, 0.123, -0.075, 0.005, 0.046, 0.066, 0, 0, -0.08], ['box', RED, 0, 0.122, -0.09, 0.0036, 0.0036, 0.003]
  ], guard(-0.125, -0.014, -0.05, SLK)) };
  DT.burst = [].concat(rail(0.0865, -0.17, -0.29, 6), both(0.0242, 0.03, -0.14, -0.3, 4, 0.01, 0.026), both(0.0242, 0.012, -0.14, -0.3, 4, 0.008, 0.026), both(0.0165, 0.034, -0.525, -0.575, 3, 0.016, 0.008), trig(-0.052), [
    ['box', K, 0.0254, 0.044, 0.125, 0.003, 0.024, 0.075], ['box', F, 0.0262, 0.044, 0.172, 0.006, 0.03, 0.014], ['box', K, 0.0254, 0.006, 0.06, 0.002, 0.004, 0.3], ['box', K, -0.0254, 0.006, 0.06, 0.002, 0.004, 0.3],
    ['box', K, -0.0254, 0.052, 0.09, 0.002, 0.004, 0.32], ['box', M, -0.0258, 0.022, 0.012, 0.004, 0.01, 0.024], ['box', M, 0.0258, 0.022, 0.012, 0.004, 0.01, 0.024], ['box', M, 0, -0.045, 0.086, 0.016, 0.024, 0.006, 0.1],
    ['box', K, 0.0145, -0.11, 0.122, 0.002, 0.11, 0.008, 0.18], ['box', K, -0.0145, -0.11, 0.122, 0.002, 0.11, 0.008, 0.18], ['box', D, 0, 0.0945, -0.285, 0.005, 0.03, 0.008], ['box', RED, 0, 0.108, -0.2815, 0.004, 0.004, 0.003],
    ['cyl', M, 0.024, 0.107, -0.06, 0.007, 0.01, 0.007, 0, 0, X90], ['bone', K, 0, 0.034, -0.575, 0, 0.034, -0.5815, 0.0072], screw(0.0255, 0.05, -0.02), screw(-0.0255, 0.05, -0.02), screw(0.0255, 0.05, 0.24), screw(-0.0255, 0.05, 0.24), ['box', RUB, 0, 0.044, 0.306, 0.044, 0.006, 0.004], ['box', RUB, 0, 0.0, 0.306, 0.044, 0.006, 0.004]]);
  MV.burst = [['bone', M, -0.024, 0.062, -0.205, -0.047, 0.066, -0.205, 0.0055], ['sph', D, -0.049, 0.0665, -0.205, 0.0085, 0.0085, 0.01]];

  /* 경기관총: 네모난 총몸과 뚜껑, 구멍 뚫린 총열 덮개, 탄띠가 나오는 큰 탄통, 접은 양각대, 위의 운반 손잡이 */
  const beltN = 7, belt = [];
  for (let i = 0; i < beltN; i++) { const a = i / (beltN - 1), x = -0.03 - Math.sin(a * 2.4) * 0.03 - a * 0.004, y = 0.062 - a * 0.088; belt.push(['bone', BRASS, x, y, -0.085, x, y, -0.128, 0.0052], ['bone', COP, x, y, -0.127, x, y, -0.146, 0.0044, 0.0014], ['box', K, x, y, -0.102, 0.013, 0.0115, 0.006]); }
  E.lmg = { muzzle: -0.92, sight: 0.123, fov: 46, left: [-0.31, -0.03, -0.22, 0.08], parts: [].concat([
    ['bz', LMB, 0, 0.03, -0.065, 0.058, 0.082, 0.37], ['bz', LMC, 0, 0.0805, -0.07, 0.052, 0.026, 0.27], ['box', D, -0.03, 0.062, -0.115, 0.02, 0.03, 0.09], ['bz', D, 0, 0.03, -0.262, 0.05, 0.062, 0.05],
    ['bone', M, 0, 0.034, -0.28, 0, 0.034, -0.86, 0.0142], ['cyl', D, 0, 0.034, -0.415, 0.0275, 0.27, 0.0275, X90], ['cyl', F, 0, 0.034, -0.288, 0.0305, 0.014, 0.0305, X90], ['cyl', F, 0, 0.034, -0.545, 0.0305, 0.014, 0.0305, X90],
    ['bone', D, 0, 0.034, -0.845, 0, 0.034, -0.92, 0.0145, 0.0225], ['bone', M, 0, -0.004, -0.26, 0, -0.004, -0.64, 0.0092], ['bz', D, 0, 0.014, -0.645, 0.026, 0.06, 0.036],
    ['bz', GR, 0, -0.016, -0.335, 0.048, 0.034, 0.15],
    ['by', OD, -0.014, -0.082, -0.118, 0.102, 0.112, 0.128], ['by', ODK, -0.014, -0.0245, -0.118, 0.106, 0.014, 0.132], ['box', ODK, -0.0665, -0.082, -0.118, 0.006, 0.08, 0.1], ['box', ODK, 0.0385, -0.082, -0.118, 0.006, 0.08, 0.1],
    ['by', GR, 0, -0.06, 0.014, 0.034, 0.112, 0.048, -0.28], ['by', GR, 0, -0.05, 0.037, 0.028, 0.076, 0.012, -0.28],
    ['bz', GR, 0, 0.026, 0.165, 0.042, 0.06, 0.12], ['bz', GR, 0, 0.004, 0.245, 0.046, 0.104, 0.09], ['by', RUB, 0, 0.004, 0.298, 0.048, 0.132, 0.018], ['bz', F, 0, 0.066, 0.22, 0.036, 0.022, 0.14],
    ['bone', M, -0.022, 0.072, -0.262, -0.047, 0.05, -0.27, 0.0055], ['bone', GR, -0.049, 0.048, -0.32, -0.049, 0.048, -0.226, 0.0105], ['sph', GR, -0.049, 0.048, -0.32, 0.0105, 0.0105, 0.0105], ['sph', GR, -0.049, 0.048, -0.226, 0.0105, 0.0105, 0.0105],      // 나르는 손잡이: 왼쪽으로 눕혀 둔다(세우면 조준경 앞을 가린다)
   
    ['bone', M, 0.013, -0.008, -0.66, 0.026, -0.03, -0.4, 0.0062], ['bone', M, -0.013, -0.008, -0.66, -0.026, -0.03, -0.4, 0.0062], ['box', D, 0.027, -0.032, -0.392, 0.014, 0.018, 0.026], ['box', D, -0.027, -0.032, -0.392, 0.014, 0.018, 0.026], ['box', D, 0, -0.012, -0.665, 0.044, 0.016, 0.026],
    ['box', D, 0, 0.081, -0.66, 0.007, 0.078, 0.012], ['by', D, 0, 0.052, -0.66, 0.022, 0.024, 0.026], ['box', D, 0.011, 0.112, -0.66, 0.003, 0.034, 0.014], ['box', D, -0.011, 0.112, -0.66, 0.003, 0.034, 0.014], ['box', RED, 0, 0.121, -0.6535, 0.004, 0.004, 0.002],
    ['box', D, 0.0125, 0.114, 0.03, 0.007, 0.05, 0.012], ['box', D, -0.0125, 0.114, 0.03, 0.007, 0.05, 0.012], ['box', D, 0, 0.0975, 0.03, 0.03, 0.012, 0.018]
  ], belt, guard(-0.082, -0.012, -0.04)) };
  DT.lmg = [].concat(holes(0.034, 0.0277, -0.3, -0.53, 7, 0.0068), rail(0.0955, -0.02, -0.19, 8, 0.024), trig(-0.036), fins(F, 0.034, 0.0175, -0.6, -0.8, 7, 0.006), both(0.0195, 0.034, -0.865, -0.91, 2, 0.016, 0.01), [
    ['box', K, 0.0296, 0.036, -0.09, 0.003, 0.022, 0.08], ['box', K, 0.0296, 0.008, -0.03, 0.002, 0.005, 0.2], ['box', K, -0.0296, 0.008, 0.04, 0.002, 0.005, 0.12], ['box', M, 0.0215, 0.094, 0.052, 0.012, 0.012, 0.02], ['bone', M, -0.026, 0.07, 0.064, 0.026, 0.07, 0.064, 0.005],
    ['box', M, -0.014, -0.05, -0.0515, 0.03, 0.02, 0.005], ['box', K, -0.014, -0.082, -0.0535, 0.07, 0.004, 0.002], ['box', K, -0.014, -0.105, -0.0535, 0.07, 0.004, 0.002], ['box', 0xc9b25a, -0.014, -0.092, -0.1825, 0.05, 0.012, 0.002], ['box', 0xc9b25a, -0.014, -0.073, -0.1825, 0.034, 0.008, 0.002],
    ['cyl', M, 0, 0.066, -0.004, 0.006, 0.062, 0.006, 0, 0, X90], ['box', K, 0, 0.034, 0.309, 0.04, 0.006, 0.003], ['box', K, 0, 0.004, 0.309, 0.04, 0.006, 0.003], ['box', K, 0, -0.026, 0.309, 0.04, 0.006, 0.003], ['bone', K, 0, 0.034, -0.912, 0, 0.034, -0.9215, 0.0125], ['box', M, 0, -0.044, 0.225, 0.014, 0.02, 0.014],
    screw(0.0296, 0.055, 0.09), screw(-0.0296, 0.055, 0.09), screw(0.0296, 0.0, 0.09), screw(-0.0296, 0.0, 0.09), ['box', K, 0, -0.034, -0.335, 0.044, 0.004, 0.012], ['box', K, 0, -0.034, -0.305, 0.044, 0.004, 0.012], ['box', K, 0, -0.034, -0.365, 0.044, 0.004, 0.012]]);
  MV.lmg = [['bone', M, 0.029, 0.026, -0.05, 0.056, 0.024, -0.046, 0.0066], ['bone', D, 0.056, 0.01, -0.046, 0.056, 0.038, -0.046, 0.0078]];

  /* 리볼버: 굵은 총열과 위 덮개, 여섯 발 돌림통, 뒤로 젖힌 공이치기, 아래가 벌어진 나무 손잡이 */
  E.revolver = { muzzle: -0.262, sight: 0.0715, fov: 56, left: 'pistol', parts: [].concat([
    ['bone', STL, 0, 0.038, -0.085, 0, 0.038, -0.262, 0.0135], ['bz', STL, 0, 0.0145, -0.168, 0.0185, 0.026, 0.17], ['box', STL, 0, 0.0535, -0.165, 0.013, 0.012, 0.185], ['cyl', STD, 0, 0.038, -0.257, 0.0152, 0.012, 0.0152, X90],
    ['bz', STL, 0, 0.058, -0.045, 0.021, 0.014, 0.1], ['bz', STL, 0, -0.007, -0.046, 0.024, 0.016, 0.1], ['by', STL, 0, 0.024, 0.004, 0.031, 0.062, 0.022], ['by', STL, 0, 0.026, -0.0865, 0.024, 0.066, 0.014], ['by', STL, 0, 0.004, 0.022, 0.026, 0.044, 0.03, -0.2],
    ['cyl', STD, 0, 0.0265, -0.044, 0.0255, 0.062, 0.0255, X90],
    ['by', WOOD, 0, -0.03, 0.014, 0.033, 0.054, 0.042, -0.25], ['by', WOOD, 0, -0.068, 0.025, 0.036, 0.054, 0.046, -0.32], ['by', WOOD, 0, -0.101, 0.037, 0.038, 0.034, 0.054, -0.36], ['by', STD, 0, -0.05, 0.041, 0.012, 0.1, 0.008, -0.31], ['box', STD, 0, -0.1185, 0.0435, 0.03, 0.006, 0.05, -0.36],
    ['box', RED, 0, 0.0655, -0.243, 0.005, 0.013, 0.018, 0.12], ['box', STD, 0.007, 0.0675, -0.004, 0.006, 0.011, 0.01], ['box', STD, -0.007, 0.0675, -0.004, 0.006, 0.011, 0.01],
    ['by', STD, 0, 0.049, 0.021, 0.009, 0.03, 0.013, 0.55], ['box', STD, 0, 0.063, 0.0315, 0.012, 0.007, 0.016, 0.1]
  ], guard(-0.082, -0.01, -0.037, STL)) };
  DT.revolver = [].concat([0, 1, 2, 3].map((i) => ['box', K, 0, 0.0525, -0.112 - i * 0.034, 0.0138, 0.005, 0.02]), trig(-0.042), [
    ['bone', M, 0, 0.0085, -0.09, 0, 0.0085, -0.155, 0.0048], ['sph', M, 0, 0.0085, -0.157, 0.0062, 0.0062, 0.0062], ['bone', K, 0, 0.038, -0.258, 0, 0.038, -0.2632, 0.0082], ['cyl', BRASS, 0.017, -0.055, 0.022, 0.0052, 0.003, 0.0052, 0, 0, X90], ['cyl', BRASS, -0.017, -0.055, 0.022, 0.0052, 0.003, 0.0052, 0, 0, X90],
    ['box', STD, -0.0165, 0.02, 0.006, 0.004, 0.01, 0.016], screw(0.0125, -0.005, -0.075, 0.0036), screw(0.0135, 0.0, 0.022, 0.0036)], [-0.062, -0.074, -0.086].map((y) => ['box', WOODK, 0.0182, y, 0.027 + (-0.062 - y) * 0.3, 0.002, 0.004, 0.032, -0.32]), [-0.062, -0.074, -0.086].map((y) => ['box', WOODK, -0.0182, y, 0.027 + (-0.062 - y) * 0.3, 0.002, 0.004, 0.032, -0.32]));
  MV.revolver = [];                                          // 돌림통의 홈과 앞뒤 약실(축은 y 0.0265)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.2832, b = a + 0.5236, c = Math.cos(a), s = Math.sin(a), c2 = Math.cos(b), s2 = Math.sin(b);
    MV.revolver.push(['box', K, s2 * 0.0245, 0.0265 + c2 * 0.0245, -0.053, 0.009, 0.0035, 0.034, 0, 0, -b], ['cyl', K, s * 0.0155, 0.0265 + c * 0.0155, -0.0752, 0.0062, 0.0018, 0.0062, X90], ['cyl', BRASS, s * 0.0155, 0.0265 + c * 0.0155, -0.0122, 0.0068, 0.003, 0.0068, X90]);
  }

  /* 개인방어화기: 탄창이 손잡이 속으로 들어가 길게 나온 작은 총. 짧은 총열, 앞 손잡이, 한 줄 버팀대 개머리판 */
  E.pdw = { muzzle: -0.35, sight: 0.0975, fov: 56, left: [-0.185, -0.034, -0.19, 0.2], parts: [].concat([
    ['bz', PDB, 0, 0.044, -0.105, 0.045, 0.054, 0.31], ['bz', TAN, 0, 0.008, -0.075, 0.04, 0.034, 0.23], ['bz', TAN, 0, 0.018, -0.225, 0.043, 0.05, 0.075], ['by', D, 0, 0.044, 0.056, 0.038, 0.05, 0.016],
    ['bone', M, 0, 0.04, -0.255, 0, 0.04, -0.32, 0.0105], ['bone', D, 0, 0.04, -0.3, 0, 0.04, -0.35, 0.0165], ['bone', F, 0, 0.04, -0.335, 0, 0.04, -0.343, 0.0182],
    ['by', TAN, 0, -0.055, 0.008, 0.034, 0.108, 0.049, -0.2], ['by', TAN, 0, -0.05, 0.032, 0.028, 0.08, 0.012, -0.2], ['by', D, 0, -0.106, 0.019, 0.038, 0.014, 0.055, -0.2],
    ['by', F, 0, -0.142, 0.026, 0.024, 0.072, 0.038, -0.2], ['box', D, 0, -0.179, 0.0335, 0.028, 0.01, 0.044, -0.2],
    ['by', TAN, 0, -0.045, -0.212, 0.03, 0.086, 0.034, -0.14], ['by', D, 0, -0.09, -0.2055, 0.032, 0.008, 0.036, -0.14],
    ['bone', M, 0, 0.056, 0.06, 0, 0.05, 0.19, 0.0078], ['bone', M, 0, 0.034, 0.06, 0, 0.004, 0.188, 0.0055], ['by', RUB, 0, 0.022, 0.198, 0.03, 0.09, 0.016],
    ['box', D, 0, 0.0745, -0.11, 0.024, 0.008, 0.26], ['box', D, 0, 0.0835, 0.0, 0.026, 0.011, 0.014], ['box', D, 0, 0.0845, -0.232, 0.006, 0.02, 0.009], ['box', RED, 0, 0.0955, -0.2278, 0.0042, 0.0042, 0.002]
  ], hollow(D, 0.0975, 0.0098, -0.004, 0.008, 0.003), guard(-0.096, -0.012, -0.036, TAN)) };
  DT.pdw = [].concat(rail(0.0805, -0.03, -0.21, 9, 0.02), both(0.0226, 0.05, -0.165, -0.245, 4, 0.018, 0.009), both(0.0162, 0.04, -0.312, -0.332, 1, 0.012, 0.012), trig(-0.048), [
    ['box', K, 0.0228, 0.05, -0.075, 0.003, 0.018, 0.055], ['box', K, 0.0222, 0.024, -0.09, 0.002, 0.004, 0.2], ['box', K, -0.0222, 0.024, -0.09, 0.002, 0.004, 0.2], ['box', M, -0.0215, 0.012, -0.006, 0.004, 0.009, 0.02],
    ['box', D, 0.012, 0.0905, -0.232, 0.003, 0.022, 0.012], ['box', D, -0.012, 0.0905, -0.232, 0.003, 0.022, 0.012], ['box', K, 0, -0.04, -0.23, 0.024, 0.005, 0.003, -0.14], ['box', K, 0, -0.056, -0.2277, 0.024, 0.005, 0.003, -0.14], ['box', K, 0, -0.072, -0.2254, 0.024, 0.005, 0.003, -0.14],
    ['box', LENS, 0.0122, -0.143, 0.026, 0.002, 0.05, 0.006, -0.2], ['box', LENS, -0.0122, -0.143, 0.026, 0.002, 0.05, 0.006, -0.2], ['bone', K, 0, 0.04, -0.345, 0, 0.04, -0.3516, 0.0062], screw(0.0204, 0.006, -0.15), screw(-0.0204, 0.006, -0.15), ['box', K, 0, 0.044, 0.207, 0.028, 0.005, 0.003], ['box', K, 0, 0.004, 0.207, 0.028, 0.005, 0.003]]);
  MV.pdw = [['box', M, 0.027, 0.058, -0.13, 0.014, 0.011, 0.016], ['box', K, 0.0235, 0.058, -0.105, 0.002, 0.006, 0.07]];

  /* 연발 산탄총: 둥근 탄창 통, 굵은 총열과 방열 덮개, 톱니 총구, 두툼한 반동 패드 */
  E.autoshot = { muzzle: -0.69, sight: 0.1, fov: 58, left: [-0.38, -0.018, -0.21, 0.1], parts: [].concat([
    ['bz', ASB, 0, 0.032, -0.055, 0.053, 0.08, 0.34], ['bz', F, 0, 0.076, -0.055, 0.034, 0.014, 0.33], ['bz', D, 0, 0.032, -0.235, 0.046, 0.06, 0.04],
    ['bone', M, 0, 0.042, -0.24, 0, 0.042, -0.66, 0.0168], ['cyl', F, 0, 0.042, -0.545, 0.0262, 0.16, 0.0262, X90], ['bone', D, 0, 0.042, -0.625, 0, 0.042, -0.69, 0.0215], ['bone', M, 0, 0.006, -0.25, 0, 0.006, -0.52, 0.0105], ['bz', D, 0, 0.022, -0.515, 0.026, 0.06, 0.026],
    ['bz', TAN, 0, 0.016, -0.36, 0.052, 0.062, 0.2], ['bz', TAN, 0, 0.012, -0.47, 0.046, 0.05, 0.022],
    ['by', D, 0, -0.022, -0.128, 0.036, 0.04, 0.066], ['cyl', D, 0, -0.092, -0.128, 0.064, 0.07, 0.064, X90], ['cyl', F, 0, -0.092, -0.128, 0.0665, 0.014, 0.0665, X90], ['cyl', F, 0, -0.092, -0.1665, 0.05, 0.008, 0.05, X90], ['cyl', M, 0, -0.092, -0.172, 0.012, 0.01, 0.012, X90], ['cyl', F, 0, -0.092, -0.0895, 0.05, 0.008, 0.05, X90],
    ['by', TAN, 0, -0.056, 0.014, 0.034, 0.11, 0.048, -0.3], ['by', TAN, 0, -0.046, 0.037, 0.028, 0.076, 0.012, -0.3],
    ['bz', D, 0, 0.03, 0.135, 0.036, 0.046, 0.06], ['bz', TAN, 0, 0.024, 0.195, 0.042, 0.062, 0.12], ['by', TAN, 0, 0.0, 0.265, 0.044, 0.12, 0.05], ['by', RUB, 0, 0.0, 0.302, 0.046, 0.128, 0.026],
    ['box', D, 0, 0.0905, 0.06, 0.03, 0.012, 0.016], ['box', D, 0, 0.084, -0.6, 0.007, 0.036, 0.012], ['box', RED, 0, 0.099, -0.5935, 0.0055, 0.0055, 0.002]
  ], hollow(D, 0.1, 0.0125, 0.053, 0.067, 0.0035), guard(-0.082, -0.01, -0.041)) };
  DT.autoshot = [].concat(holes(0.042, 0.0264, -0.475, -0.615, 4, 0.0082), rail(0.0855, 0.03, -0.2, 11), both(0.0262, 0.02, -0.28, -0.44, 5, 0.03, 0.009), trig(-0.036),
    [0, 1, 2, 3, 4, 5].map((i) => ['box', D, Math.sin(i * 1.0472) * 0.0185, 0.042 + Math.cos(i * 1.0472) * 0.0185, -0.695, 0.009, 0.006, 0.014, 0, 0, -i * 1.0472]), [0, 1, 2].map((i) => ['box', D, 0, -0.092, -0.171, 0.092, 0.007, 0.004, 0, 0, i * 1.0472]), [
      ['box', K, 0.0272, 0.044, -0.08, 0.003, 0.03, 0.085], ['box', K, 0.0268, 0.006, 0.0, 0.002, 0.004, 0.2], ['box', K, -0.0268, 0.006, 0.0, 0.002, 0.004, 0.2], ['box', M, -0.0275, 0.016, 0.036, 0.004, 0.012, 0.024], ['box', M, 0, -0.03, -0.085, 0.02, 0.024, 0.006], ['bone', K, 0, 0.042, -0.684, 0, 0.042, -0.6912, 0.0138],
      ['box', K, 0, 0.038, 0.316, 0.042, 0.006, 0.002], ['box', K, 0, 0.014, 0.316, 0.042, 0.006, 0.002], ['box', K, 0, -0.01, 0.316, 0.042, 0.006, 0.002], ['box', K, 0, -0.034, 0.316, 0.042, 0.006, 0.002], ['box', LENS, 0.036, -0.056, -0.1705, 0.012, 0.007, 0.003, 0, 0, -0.8], screw(0.0268, 0.055, 0.075), screw(-0.0268, 0.055, 0.075), screw(0.0268, 0.055, -0.19), screw(-0.0268, 0.055, -0.19)]);
  MV.autoshot = [['bone', M, -0.026, 0.05, -0.17, -0.052, 0.053, -0.17, 0.0065], ['bone', D, -0.05, 0.053, -0.184, -0.05, 0.053, -0.156, 0.0082]];

  /* 손도끼: 손잡이는 쥔 손의 기울기를 따라 곧게 서고 위가 살짝 앞으로 휜다. 날은 앞(-z)을 보고, 뒤는 망치 머리 */
  const hz = (y) => -0.004 - 0.288 * y;                        // 손잡이 가운데 선의 z
  const hd = (sh, c, u, f, sx, sy, sz, tilt) => [sh, c, 0, 0.287 + u * 0.961 - f * 0.277, hz(0.287) - u * 0.277 - f * 0.961, sx, sy, sz, -0.281 + (tilt || 0)];
  const seg = (c, y0, y1, r0, r1, dz) => ['bone', c, 0, y0, hz(y0), 0, y1, hz(y1) + (dz || 0), r0, r1];
  E.axe = { muzzle: -0.14, sight: 0.05, fov: 72, left: null, parts: [
    seg(WOOD, -0.15, -0.09, 0.0195, 0.0165), seg(WOOD, -0.09, 0.05, 0.0165, 0.0145), seg(WOOD, 0.05, 0.2, 0.0145, 0.0138), seg(WOOD, 0.2, 0.345, 0.0138, 0.0145),
    /* 머리는 손잡이에 직각: hd(위로, 앞으로)가 손잡이를 따라 잰 자리다 */
    hd('by', STD, 0, 0, 0.032, 0.066, 0.046), hd('by', STD, -0.006, -0.036, 0.03, 0.044, 0.036), hd('by', STL, -0.006, -0.056, 0.034, 0.05, 0.01),
    hd('box', STD, 0.002, 0.036, 0.022, 0.054, 0.042), hd('box', STD, 0.0, 0.066, 0.0155, 0.07, 0.034), hd('box', STL, -0.004, 0.09, 0.0095, 0.096, 0.026),
    hd('box', EDGE, -0.004, 0.106, 0.0045, 0.084, 0.014), hd('box', EDGE, 0.045, 0.1, 0.0045, 0.03, 0.017, 0.42), hd('box', EDGE, -0.055, 0.099, 0.0045, 0.034, 0.017, -0.42), hd('box', STL, -0.052, 0.076, 0.011, 0.024, 0.036, 0)
  ] };
  DT.axe = [].concat([-0.12, -0.103, -0.086, -0.069, -0.052, -0.035, -0.018, -0.001, 0.016].map((y) => ['cyl', K, 0, y, hz(y), 0.0178, 0.0105, 0.0178, -0.281]), [
    ['cyl', RED, 0, 0.034, hz(0.034), 0.0166, 0.012, 0.0166, -0.281], ['cyl', RUB, 0, 0.243, hz(0.243), 0.0165, 0.02, 0.0165, -0.281], ['cyl', K, 0.0112, 0.277, hz(0.287) - 0.04, 0.007, 0.0015, 0.007, 0, 0, X90], ['cyl', K, -0.0112, 0.277, hz(0.287) - 0.04, 0.007, 0.0015, 0.007, 0, 0, X90],
    ['bone', TAN, 0, -0.146, hz(-0.146), 0.012, -0.176, hz(-0.15) + 0.014, 0.0028], ['bone', TAN, 0.012, -0.176, hz(-0.15) + 0.014, 0.002, -0.2, hz(-0.15) + 0.004, 0.0028], ['bone', TAN, 0.002, -0.2, hz(-0.15) + 0.004, -0.008, -0.172, hz(-0.15) - 0.004, 0.0028]]);

  /* ── 옆모습 그림 ── 모델의 조각을 옆에서 본 윤곽을 그대로 그린다(총구가 왼쪽). 무기 칸·처치 소식의 총 그림에 쓴다 */
  G.gunSide = function (g, id, w, h) {
    const GM = G.GUN_MODELS && G.GUN_MODELS[id];
    if (!GM) return false;
    const L = GM.parts.concat(DT[id] || [], (G.GUN_PUMP && G.GUN_PUMP[id]) || [], MV[id] || []), Q = [];
    let z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of L) {
      const q = { c: p[1], o: null };
      if (p[0] === 'bone') {
        const dz = p[7] - p[4], dy = p[6] - p[3], l = Math.hypot(dz, dy), r0 = p[8], r1 = p[9] === undefined ? r0 : p[9];
        if (l < 1e-4) q.o = [[p[4] - r0, p[3] - r0], [p[4] + r0, p[3] - r0], [p[4] + r0, p[3] + r0], [p[4] - r0, p[3] + r0]];
        else { const nz = -dy / l, ny = dz / l; q.o = [[p[4] + nz * r0, p[3] + ny * r0], [p[7] + nz * r1, p[6] + ny * r1], [p[7] - nz * r1, p[6] - ny * r1], [p[4] - nz * r0, p[3] - ny * r0]]; }
      } else {
        const cyl = p[0] === 'cyl', rx = p[8] || 0, sph = p[0] === 'sph' || p[0] === 'dome';
        const hy = (sph || (cyl && p[10])) ? p[6] * (sph ? 1 : 0) + (cyl && p[10] ? p[5] : 0) : (Math.abs(Math.cos(p[10] || 0)) * p[6] + Math.abs(Math.sin(p[10] || 0)) * p[5]) / 2, hz2 = sph || cyl ? p[7] : p[7] / 2, c = Math.cos(rx), s = Math.sin(rx), n = sph || (cyl && p[10]) ? 12 : 4;
        q.o = [];
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.2832 + (n === 4 ? 0.7854 : 0), k = n === 4 ? 1.4142 : 1, y = Math.sin(a) * k * hy, z = Math.cos(a) * k * hz2;      // x축으로 rx만큼 돈다
          q.o.push([p[4] + y * s + z * c, p[3] + y * c - z * s]);
        }
      }
      if (id === 'axe') for (const v of q.o) { const z = v[0]; v[0] = -v[1]; v[1] = -z; }      // 긴 자루는 눕혀 그린다(머리가 왼쪽)
      for (const v of q.o) { z0 = Math.min(z0, v[0]); z1 = Math.max(z1, v[0]); y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1]); }
      Q.push(q);
    }
    const k = Math.min((w - 12) / (z1 - z0), (h - 8) / (y1 - y0)), ox = (w - (z1 - z0) * k) / 2, oy = (h + (y1 - y0) * k) / 2;
    g.clearRect(0, 0, w, h);
    for (const pass of [0, 1, 2]) for (const q of Q) {
      if ((q.c === RED ? 2 : q.c === K || q.c === RUB ? 1 : 0) !== pass) continue;
      g.fillStyle = pass === 2 ? '#f2542d' : pass ? 'rgba(10,18,22,0.62)' : '#eef3f1';
      g.beginPath();
      q.o.forEach((v, i) => { const x = ox + (v[0] - z0) * k, y = oy - (v[1] - y0) * k; if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.closePath(); g.fill();
    }
    return true;
  };

  /* ── 손에 든 것 ── */
  const mv = {}, lefts = {}, DUR = { dmr: 0.13, burst: 0.07, lmg: 0.085, pdw: 0.055, autoshot: 0.16, revolver: 0.16 }, BACK = { dmr: 0.06, burst: 0.05, lmg: 0.07, pdw: 0.045, autoshot: 0.06 };
  let shown = 'pistol', mt = 9, drum = 0, drumTo = 0, spent = 0, rlWas = 0;
  G.on('init', function () {
    if (!G.gun) return;
    let mat = null;
    for (const c of G.gun.children) if (c.isMesh && c.geometry.attributes.color) { mat = c.material; break; }
    mat = mat || new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: 0x444444 });
    for (const k in MV) { const m = new THREE.Mesh(G.assemble(MV[k]), mat); m.visible = false; G.gun.add(m); mv[k] = m; }
    /* 새 총을 받친 왼손(PC). arms.js처럼 다른 파일이 왼손을 모두 맡으면 G.leftHands = false로 이 손을 끈다 */
    if (G.leftHands !== false && G.handBuild && G.fingerParts) {
      const GLOVE = 0x2a2a2c, SLEEVE = 0x4d5340, fing = G.fingerParts, gy = (s) => -0.961 * s, gz = (s) => -0.004 + 0.277 * s;
      const lh = (z, y, ex, ez) => [['sph', GLOVE, -0.004, y - 0.02, z, 0.031, 0.015, 0.044]].concat(...[-0.03, -0.01, 0.01, 0.028].map((dz, i) => fing([0.02, y - 0.018, z + dz], [0.035, y + 0.004, z + dz], [0.027, y + 0.027 - i * 0.002, z + dz], i === 3 ? 0.0088 : 0.0096)),
        fing([-0.024, y - 0.016, z + 0.022], [-0.037, y + 0.01, z + 0.004], [-0.032, y + 0.03, z - 0.018], 0.0112), [['sph', GLOVE, -0.012, y - 0.034, z + 0.046, 0.027, 0.022, 0.03], ['bone', SLEEVE, -0.016, y - 0.035, z + 0.05, ex, -0.21, ez, 0.04, 0.052]]);
      const wrap = () => [['sph', GLOVE, -0.026, -0.058, 0.02, 0.014, 0.042, 0.03, 0.28], ['sph', GLOVE, -0.01, -0.112, 0.036, 0.026, 0.012, 0.034, 0.28]].concat(...[0.04, 0.058, 0.075].map((s) => fing([-0.026, gy(s), gz(s) - 0.012], [0.0, gy(s) - 0.002, gz(s) - 0.052], [0.028, gy(s), gz(s) - 0.032], 0.0094)),
        fing([-0.024, -0.03, 0.03], [-0.029, -0.02, 0.0], [-0.031, -0.012, -0.03], 0.0108), [['bone', SLEEVE, -0.035, -0.09, 0.05, -0.17, -0.2, 0.32, 0.04, 0.052]]);
      for (const k in E) {
        const l = E[k].left;
        if (!l || k === 'sniper') continue;
        const m = new THREE.Mesh(G.handBuild([], l === 'pistol' ? wrap() : lh(l[0], l[1], l[2], l[3])), mat);
        m.visible = false; G.gun.add(m); lefts[k] = m;
      }
      if (G.dressHands) G.dressHands();
    }
    const show0 = G.showGun;
    G.showGun = function (id) { show0(id); shown = id; mt = 9; };
    /* 무기 칸의 그림: 옆모습이 따로 없는 총은 모델에서 그린다(없으면 권총 그림이 나온다) */
    if (G.drawWeaponIcon) {
      const cv = () => { const c = document.createElement('canvas'); c.width = 300; c.height = 96; return c; }, a = cv(), b = cv(), draw0 = G.drawWeaponIcon, own = {};
      draw0(a.getContext('2d'), 'pistol'); const pic = a.toDataURL();
      for (const k in G.WEAPONS) if (k !== 'pistol') { draw0(b.getContext('2d'), k); if (b.toDataURL() === pic) own[k] = true; }
      G.drawWeaponIcon = function (g, id) { if (!own[id] || !G.gunSide(g, id, 300, 96)) draw0(g, id); };
    }
    /* 드는 총에 따라 걸음이 조금 달라진다 */
    const sp0 = G.speedK;
    G.speedK = () => (sp0 ? sp0() : 1) * (G.WEAPONS[P.weapons[P.cur]].move || 1);
    /* 배낭 화면이 버린 '탄약'은 지금 든 총의 탄약 묶음으로 바꿔 놓는다(섞인 탄약통으로 바꾸면 남의 탄이 생긴다) */
    const drop0 = G.dropItem;
    G.dropItem = function (kind, x, z, e) { const W = G.WEAPONS[P.weapons[P.cur]]; return drop0(kind === 'ammo' && e && e.hold && W && W.ammo ? G.AMMO[W.ammo].kind : kind, x, z, e); };
    /* 숫자 단추로 칸을 고르던 옛 방식(desk.js·inv.js가 G.SLOTS의 차례로 찾는다)도 새 네 칸을 따른다 */
    const four = ['', '', '', ''];
    try { Object.defineProperty(G, 'SLOTS', { configurable: true, get: () => { for (let i = 0; i < 4; i++) four[i] = G.slotWeapon(i + 1) || ''; return four; }, set: () => {} }); } catch (err) { /* 이미 굳어 있으면 그대로 둔다 */ }
    /* 남이 도끼를 휘두른 모습 */
    if (G.net && G.net.handlers) {
      const H = G.net.handlers;
      H.axe = (m, p) => {
        if (!p || !p.av) return;
        if (m.q && p.weapon !== 'axe') { p.axW = p.weapon; p.axT = WIND + CUT + REST; }      // 총을 든 채 한 번 친 것이면 곧 총을 다시 든 모습으로
        p.weapon = 'axe'; G.kickAvatar(p.av); if (G.audio.melee) G.audio.melee(false, Math.hypot(p.x - P.hx, p.z - P.hz), G.panTo(p.x, p.z));
      };
      H.hold = (m, p) => { if (p && G.WEAPONS[m.w]) { p.weapon = m.w; p.axT = 0; } };      // 쏘지 않아도 무엇을 들었는지 보인다
    }
  });
  G.on('fire', function (id) { mt = 0; if (id === 'revolver') { drumTo += Math.PI / 3; spent++; } });

  /* 부품의 움직임: 노리쇠 손잡이는 뒤로 갔다 돌아오고, 리볼버의 돌림통은 한 칸씩 돈다. 재장전할 때 빈 탄피 여섯이 떨어진다 */
  function parts(dt) {
    const pc = G.gun.parent === G.camera;
    for (const k in mv) mv[k].visible = k === shown;
    for (const k in lefts) lefts[k].visible = k === shown && pc;
    mt += dt;
    const m = mv[shown], T = DUR[shown];
    if (!m) return;
    if (shown === 'revolver') {
      const re = P.reloadT > 0 && P.weapons[P.cur] === 'revolver';
      if (re && !(rlWas > 0)) spent = Math.min(6, spent);
      if (re && spent > 0 && P.reloadT < (P.reloadMax || 2.3) * 0.72) { for (let i = 0; i < spent; i++) G.ejectShell('revolver'); spent = 0; }
      if (re) drumTo += dt * 9;
      rlWas = re ? P.reloadT : 0;
      drum += (drumTo - drum) * (1 - Math.exp(-26 * dt));
      const c = 0.0265;
      m.rotation.z = drum; m.position.set(Math.sin(drum) * c, c - Math.cos(drum) * c, 0);
      if (drum > 62.83) { drum -= 62.8319; drumTo -= 62.8319; }
    } else m.position.z = mt < T ? Math.sin((Math.PI * mt) / T) * BACK[shown] : shown !== 'burst' && P.reloadT > 0 && P.reloadT < 0.24 ? Math.sin((Math.PI * P.reloadT) / 0.24) * BACK[shown] : 0;      // 장전을 마칠 때 한 번 당긴다
  }

  /* ── 손도끼 ── 뒤로 젖혔다가(0.15초) 앞을 비스듬히 쓸어 내린다(0.14초). 날이 지나가는 순간 그 방향에 있는 것이 맞는다. 좌우로 번갈아 휘두른다.
     손에 총을 들고 있어도 근접 단추(G.melee)로 한 번 휘두를 수 있다: 도끼를 뽑아 치고 총을 다시 든다 */
  const WIND = 0.15, CUT = 0.14, REST = 0.33, ARC = 0.8, REACH = 2.15, GAP = 0.75;
  const SW = { on: false, t: 9, dir: 1, quick: false, solid: false, hits: 0, again: false, stick: 0, done: [] }, o = new THREE.Vector3(), d = new THREE.Vector3(), v = new THREE.Vector3(), tip = new THREE.Vector3(), tip0 = new THREE.Vector3();
  let cd = 0, tipOk = false;
  const axeId = () => G.slotWeapon(4);
  function begin(quick) {
    if (SW.on || cd > 0 || !P.alive || P.down || P.swim) return false;
    if (P.healT > 0) { if (G.healStop) G.healStop('치료를 멈췄다 · 근접 공격'); else P.healT = 0; }
    Object.assign(SW, { on: true, t: 0, dir: -SW.dir, quick: quick, solid: false, hits: 0, again: false, stick: 0 }); SW.done.length = 0;
    cd = GAP; P.reloadT = 0;
    if (quick) G.showGun(axeId());
    if (G.audio.melee) G.audio.melee(false); else if (G.audio.whiz) G.audio.whiz(0);
    const N = G.net;
    if (N && N.inGame && N.inGame()) N.send(quick ? { t: 'axe', q: 1 } : { t: 'axe' });
    return true;
  }
  /* 근접 단추: 도끼를 들었으면 그대로, 총을 들었으면 잠깐 뽑아 친다. 휘둘렀으면 true */
  G.melee = function () {
    if ((G.state !== 'play' && G.state !== 'room') || P.vehicle || !axeId()) return false;
    if (SW.on && SW.t > WIND + CUT) { SW.again = true; return true; }
    return begin(P.weapons[P.cur] !== axeId());
  };
  G.quickMelee = G.melee;                                     // keys.js·desk.js가 부르는 이름
  G.swingStop = function () { SW.on = false; SW.quick = false; };
  /* 휘두르는 호가 th0에서 th1로 지나는 동안 그 방향에 있는 상대를 친다. rad: 조준한 쪽에서 왼쪽이 + */
  function sweep(th0, th1) {
    const yaw = Math.atan2(d.x, d.z), hl = Math.max(0.2, Math.hypot(d.x, d.z)), lo = Math.min(th0, th1), hi = Math.max(th0, th1);
    const hit = (b) => {
      if (!b.alive || b.hide || SW.done.indexOf(b) >= 0 || (G.state !== 'room' && G.mate(b, P))) return;
      const dx = b.x - o.x, dz = b.z - o.z, dist = Math.hypot(dx, dz);
      if (dist > REACH + 0.34) return;
      const rel = G.angDiff(yaw, Math.atan2(dx, dz)), pad = dist < 0.7 ? 0.9 : Math.asin(Math.min(1, 0.36 / dist));
      if (rel < lo - pad || rel > hi + pad) return;
      const tall = b.down ? 0.95 : b.prone ? 0.6 : b.crouch ? 1.32 : 1.8, up = o.y + (d.y / hl) * dist - b.y;
      if (up < -0.35 || up > tall + 0.4) return;
      const l3 = Math.hypot(dx, b.y + tall * 0.6 - o.y, dz) || 1;
      if (G.rayWorld(o.x, o.y, o.z, dx / l3, (b.y + tall * 0.6 - o.y) / l3, dz / l3, l3) < l3 - 0.45) return;      // 벽 너머
      const q = G.bladeHit ? G.bladeHit(b, o, d, lo, hi, REACH + 0.15) : undefined;
      if (q === null) return;                                 // 날이 몸에 닿지 않았다
      SW.done.push(b);
      const y = q ? q.y - b.y : G.clamp(up, 0.15, tall - 0.08), head = q ? q.part === 'head' : y > (b.down || b.prone ? 9 : b.crouch ? 0.98 : 1.46), zone = q ? q.part : head ? 'head' : !b.down && !b.prone && y < (b.crouch ? 0.57 : 0.78) ? 'limb' : 'body';
      const dmg = G.WEAPONS.axe.dmg * (head ? 0.72 : 1) * (SW.hits ? 0.6 : 1) * (q && q.back ? G.BACK : 1);      // 머리 배율이 커서 조금 덜고, 둘째부터는 힘이 빠진다
      SW.hits++;
      G.landHit(b, zone, dmg, dist, 'axe', b.x - (dx / (dist || 1)) * 0.3, b.y + y, b.z - (dz / (dist || 1)) * 0.3);
      feel(true);
    };
    for (const b of G.state === 'room' ? G.dummies : G.bots) hit(b);
    if (G.state !== 'room') for (const b of G.others) if (b.seen) hit(b);
  }
  function feel(flesh) {
    SW.stick = flesh ? 0.055 : 0.04;                           // 날이 박힌 순간 잠깐 멎는다(때린 무게가 느껴지게)
    if (G.audio.melee) G.audio.melee(true); else if (flesh) G.audio.clink(0, 0);
    if (G.haptic) G.haptic('right', flesh ? 0.9 : 0.6, 70);
    if (G.shake) G.shake(flesh ? 0.35 : 0.2);
  }
  /* 날이 가운데를 지날 때: 유리를 깨고, 차와 벽·상자를 찍는다 */
  function chop() {
    const L = Math.hypot(d.x, d.y, d.z) || 1, dx = d.x / L, dy = d.y / L, dz = d.z / L, w = G.rayWorld(o.x, o.y, o.z, dx, dy, dz, REACH);
    for (const a of [-0.35, 0, 0.35]) { const c = Math.cos(a), s = Math.sin(a), gx = dx * c + dz * s, gz = dz * c - dx * s; G.glassHit(o.x, o.y, o.z, gx, dy, gz, Math.min(REACH, a ? REACH : w)); }
    const car = G.rayVehicles && G.rayVehicles(o.x, o.y, o.z, dx, dy, dz, Math.min(w, REACH));
    if (car && car.v) {
      SW.solid = true;
      if (G.hurtVehicle) G.hurtVehicle(car.v, G.WEAPONS.axe.dmg * 0.5, P);
      strikeAt(o.x + dx * car.t, o.y + dy * car.t, o.z + dz * car.t, 'metal');
    } else if (w < REACH && !SW.hits) { SW.solid = true; strikeAt(o.x + dx * w, o.y + dy * w, o.z + dz * w, ''); }
  }
  function strikeAt(x, y, z, surf) {
    if (!surf && G.breakAt) G.breakAt(x, y, z, 0.4, G.WEAPONS.axe.dmg);      // 나무 상자와 가구를 찍어 부순다
    const s = surf || (G.surfaceAt ? G.surfaceAt(x, y, z) : '');
    if (s) G.impact(x, y, z, s); else G.impact(x, y, z);
    if (s === 'metal' || s === 'stone' || !s) G.puff(x, y, z, 1, 0.82, 0.45, 5, 2.4); else if (s === 'wood') G.puff(x, y, z, 0.62, 0.45, 0.26, 8, 2.2);
    if (G.audio.impact && s) G.audio.impact(s, 1, 0); else G.audio.clink(1, 0);
    feel(false);
  }
  /* shoot.js의 fireTick이 매 프레임 부른다. held: 도끼를 들고 있는가. 도끼가 손을 쓰고 있으면 true(그동안 총은 쏘지 않는다) */
  G.meleeTick = function (dt, held) {
    if (cd > 0) cd -= dt;
    if (held) P.adsWant = false;                               // 도끼로는 겨누지 않는다
    const free = P.alive && !P.down && !P.swim && !(G.invOpen && !G.inVR) && !P.vehicle;
    if (held && P.trig && free && !(P.fireCd > 0) && !(P.healT > 0 && P.trigPrev)) begin(false);
    if (G.inVR && held && free) wave(dt); else tipOk = false;
    if (!SW.on) return held;
    if (!free) { finish(); return held; }
    P.adsWant = false;
    if (SW.stick > 0) { SW.stick -= dt; return true; }
    const t0 = SW.t;
    SW.t += dt;
    if (SW.t > WIND && t0 < WIND + CUT) {
      const th = (t) => ARC * (1 - 2 * G.clamp((t - WIND) / CUT, 0, 1)) * SW.dir, a = th(t0), b = th(SW.t);
      if (G.inVR) { G.camera.getWorldPosition(o); G.gun.getWorldDirection(d).negate(); } else G.getAim(o, d);      // VR: 머리에서, 손이 가리키는 쪽으로
      sweep(a, b);
      if (!SW.solid && a * b <= 0) chop();
    }
    if (SW.t > WIND + CUT + REST) { const more = SW.again, q = SW.quick; if (more) { SW.on = false; cd = 0; if (begin(q)) return true; } finish(); }
    return held || SW.on;
  };
  function finish() {
    const q = SW.quick;
    SW.on = false; SW.quick = false;
    if (q) { G.showGun(P.weapons[P.cur]); P.fireCd = Math.max(P.fireCd, 0.22); }
  }
  /* VR: 단추를 누르지 않아도 실제로 휘두르면 맞는다(날 끝이 초속 2.6 m를 넘을 때. 16 m를 넘는 것은 몸을 돌리거나 자리를 옮긴 것이라 뺀다) */
  function wave(dt) {
    G.gun.updateWorldMatrix(true, false);
    G.gun.localToWorld(tip.set(0, 0.3, -0.18));
    if (tipOk && cd <= 0 && !SW.on && dt > 0) {
      const mx = tip.x - tip0.x, my = tip.y - tip0.y, mz = tip.z - tip0.z, sx = mx - P.vx * dt, sy = my - P.vy * dt, sz = mz - P.vz * dt, len = Math.hypot(mx, my, mz), sp = Math.hypot(sx, sy, sz) / dt;
      if (sp > 2.6 && sp < 16 && len > 1e-4) {
        const list = G.state === 'room' ? G.dummies : G.bots;
        let got = false;
        for (let pass = 0; pass < 2 && !got; pass++) for (const b of pass ? (G.state === 'room' ? [] : G.others) : list) {
          if (!b.alive || b.hide || (pass && !b.seen) || (G.state !== 'room' && G.mate(b, P))) continue;
          const tall = b.down ? 0.95 : b.prone ? 0.6 : b.crouch ? 1.32 : 1.8, y = tip.y - b.y;
          if (Math.hypot(b.x - tip.x, b.z - tip.z) > 0.5 || y < -0.1 || y > tall + 0.15) continue;
          const tp = G.touchPart ? G.touchPart(b, tip.x, tip.y, tip.z, 0.16) : undefined;
          if (tp === null) continue;
          const zone = tp ? tp : !b.down && !b.prone && y > (b.crouch ? 0.98 : 1.46) ? 'head' : !b.down && y < 0.78 && !b.crouch ? 'limb' : 'body';
          G.landHit(b, zone, G.WEAPONS.axe.dmg * (zone === 'head' ? 0.72 : 1) * G.clamp(0.6 + (sp - 2.6) * 0.12, 0.6, 1.15) * (G.fromBack && G.fromBack(b) ? G.BACK : 1), 1, 'axe', tip.x, tip.y, tip.z);
          feel(true); cd = 0.5; got = true; break;
        }
        if (!got) {
          v.set(mx / len, my / len, mz / len); G.glassHit(tip0.x, tip0.y, tip0.z, v.x, v.y, v.z, len);
          if (G.rayWorld(tip0.x, tip0.y, tip0.z, v.x, v.y, v.z, len) < len) { cd = 0.35; strikeAt(tip.x, tip.y, tip.z, ''); }
        }
      }
    }
    tip0.copy(tip); tipOk = true;
  }

  /* 휘두르는 모습(PC와 단추로 휘두른 VR): gun.js가 자리를 잡은 뒤에 덧붙인다 */
  const ease = (x) => x * x * (3 - 2 * x), mix = (a, b, k) => a + (b - a) * k;
  function pose() {
    if (shown !== 'axe') return;
    const g = G.gun, pc = g.parent === G.camera, s = SW.dir;
    if (G.ammoDisp) G.ammoDisp.visible = false;
    let up = 0, cut = 0;                                       // up: 젖힌 정도, cut: 내려친 정도
    if (SW.on) {
      const t = SW.t;
      if (t < WIND) up = ease(t / WIND);
      else if (t < WIND + CUT) { const k = (t - WIND) / CUT; cut = 1 - (1 - k) * (1 - k); up = 1 - cut; }
      else { cut = 1 - ease(Math.min(1, (t - WIND - CUT) / REST)); if (SW.solid) cut *= 0.75; }
    }
    if (pc) {
      g.position.x += -0.02 + up * (s > 0 ? -0.24 : 0.07) + cut * (s > 0 ? 0.1 : -0.36);
      g.position.y += -0.02 + up * 0.13 - cut * (s > 0 ? 0.12 : 0.17); g.position.z += up * 0.1 - cut * 0.07;
      g.rotation.x += -0.12 + up * 0.62 - cut * 0.95;
      g.rotation.z += 0.16 + up * (s > 0 ? 0.8 : -0.55) + cut * (s > 0 ? -1.1 : 0.55);
      g.rotation.y += 0.62 * (1 - cut) - 0.12 + mix(0, s > 0 ? -0.45 : 0.55, cut);
    } else if (SW.on) g.rotation.x += up * 0.35 - cut * 0.7;
  }
  /* 날이 지나간 자리에 남는 흐린 빛 자락(PC): 날 끝과 날 뿌리의 지난 자리 열두 개를 잇는다. 카메라에 붙어 있고, 내려치는 동안에만 그린다 */
  const NT = 12, TR = { m: null, n: 0, pos: null, col: null };
  G.on('init', function () {
    const g = new THREE.BufferGeometry(), ix = [];
    TR.pos = new THREE.BufferAttribute(new Float32Array(NT * 6), 3); TR.col = new THREE.BufferAttribute(new Float32Array(NT * 6), 3);
    for (let i = 0; i < NT - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', TR.pos); g.setAttribute('color', TR.col); g.setIndex(ix);
    TR.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    TR.m.frustumCulled = false; TR.m.renderOrder = 4; TR.m.visible = false; G.camera.add(TR.m);
  });
  function trail() {
    if (!TR.m) return;
    const t = SW.t - WIND, on = SW.on && !G.inVR && G.gun.parent === G.camera && t > 0 && t < CUT + 0.1;
    TR.m.visible = on && TR.n > 0;
    if (!on) { TR.n = 0; return; }
    const p = TR.pos.array, c = TR.col.array;
    G.gun.updateMatrix(); tr.set(0, 0.36, -0.2).applyMatrix4(G.gun.matrix); tr2.set(0, 0.255, -0.185).applyMatrix4(G.gun.matrix);
    if (!TR.n) for (let i = 0; i < NT; i++) { p[i * 6] = tr.x; p[i * 6 + 1] = tr.y; p[i * 6 + 2] = tr.z; p[i * 6 + 3] = tr2.x; p[i * 6 + 4] = tr2.y; p[i * 6 + 5] = tr2.z; }
    p.copyWithin(6, 0, (NT - 1) * 6);
    p[0] = tr.x; p[1] = tr.y; p[2] = tr.z; p[3] = tr2.x; p[4] = tr2.y; p[5] = tr2.z;
    const f = G.clamp((CUT + 0.1 - t) / 0.12, 0, 1);
    for (let i = 0; i < NT; i++) { const a = f * Math.pow(1 - i / (NT - 1), 2.2); for (let k = 0; k < 3; k++) { c[i * 6 + k] = a * 0.3; c[i * 6 + 3 + k] = a * 0.03; } }
    TR.n = 1; TR.pos.needsUpdate = TR.col.needsUpdate = true; TR.m.visible = true;
  }
  const tr = new THREE.Vector3(), tr2 = new THREE.Vector3();
  G.on('tick', function (dt) {
    if (!G.gun) return;
    parts(dt); pose(); trail(); held();
    for (const p of G.others) if (p.axT > 0 && (p.axT -= dt) <= 0 && p.weapon === 'axe') p.weapon = p.axW || 'pistol';
    if (shown !== 'axe' && G.ammoDisp && G.gun.parent !== G.camera) G.ammoDisp.visible = true;
  });
  /* 든 무기가 바뀌면 남에게 알린다(판이 시작할 때도 한 번). 맞바꿀 총이 손 닿는 데 있으면 VR에서는 손목판에 글로 알려 준다(PC는 화면에 뜬다) */
  let told = '', hint = '', arms = false;
  function held() {
    const N = G.net, id = P.weapons[P.cur], S = G.swapOffer;
    if (!N || !N.inGame || !N.inGame() || !P.alive) told = ''; else if (id !== told) { told = id; N.send({ t: 'hold', w: id }); }
    if (!S || !G.inVR || !arms) { if (!S) hint = ''; } else if (S.kind !== hint) { hint = S.kind; G.feed('A 길게 · ' + S.outName + ' → ' + S.name, 'pick'); }
  }
  const calm = () => { SW.on = false; SW.quick = false; cd = 0; spent = 0; };
  G.on('match', calm); G.on('title', calm); G.on('over', calm);

  /* ── VR 단추 ── (xr.js가 매 프레임 부른다) 총 든 손 A: 짧게 재장전, 맞바꿀 총이 있으면 길게 눌러 바꾼다. B: 짧게 다음 무기, 길게 발사 방식 */
  const press = { a: { on: false, t: 0, done: false }, b: { on: false, t: 0, done: false } };
  let taking = false;
  G.xrArms = function (now, prev, dt) {
    if (G.xrTake && !taking) return;                           // xrTake로 이미 받고 있다
    arms = true;
    const A = press.a, B = press.b;
    if (now.a) {
      if (!prev.a) { A.on = true; A.t = 0; A.done = false; }     // 누르기 시작한 순간을 내가 받았을 때만(다른 손동작이 먼저 쓴 누름은 뗄 때까지 모른 체한다)
      if (A.on && !A.done) {
        A.t += dt;
        if (!G.swapOffer) { A.done = true; G.reload(); } else if (A.t > 0.35) { A.done = true; G.takeSwap(); }
      }
    } else { if (prev.a && A.on && !A.done) G.reload(); A.on = false; }
    if (now.b) {
      if (!prev.b) { B.on = true; B.t = 0; B.done = false; }
      if (B.on && !B.done && (B.t += dt) > 0.4) { B.done = true; if (!G.nextMode()) G.swapWeapon(); }
    } else { if (prev.b && B.on && !B.done) G.swapWeapon(); B.on = false; }
  };
  /* xr.js가 단추를 나눠 주는 자리(G.xrTake)가 있으면 거기서 받는다 */
  const mine = { a: false, b: false };
  G.on('init', function () {
    if (G.xrTake) G.xrTake.push(function (dt, I) {
      if (G.state !== 'play' && G.state !== 'room') return;
      mine.a = !!I.now.a && !I.use.a; mine.b = !!I.now.b && !I.use.b;
      taking = true; G.xrArms(mine, I.prev, dt); taking = false;
      if (I.now.a) I.use.a = true;
      if (I.now.b) I.use.b = true;
    });
  });
  /* 단추 배치(keys.js)가 아직 없을 때의 임시 단추: E 맞바꾸기, B 발사 방식, X 근접 */
  window.addEventListener('keydown', (e) => {
    if (G.KEY || e.repeat || G.inVR || G.paused || (G.state !== 'play' && G.state !== 'room')) return;
    if (e.code === 'KeyE' && G.swapOffer) G.takeSwap(); else if (e.code === 'KeyB') G.nextMode(); else if (e.code === 'KeyX') G.melee();
  });
})();
