/* 잿빛 고리 · nademodel — 던지는 것 네 가지와 쥔 손. 날아가는 것·손에 든 것을 모두 그리기 호출 하나로 그린다(꼭짓점마다 번호를 달고, 자기 번호가 아닌 것은 접어 숨긴다) */
(function () {
  'use strict';
  const G = window.G, OL = 0x47542f, OL2 = 0x38432a, DK = 0x24262a, M = 0x8f9a9c, CAN = 0x5b6a72, CAN2 = 0x39444a, WH = 0xe8ecea, GL = 0x22242a, SL = 0x4d5340;
  const T = 6.2832, ring = (y, z, r, c) => { const o = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * T, b = ((i + 1) / 8) * T; o.push(['bone', c, Math.cos(a) * r, y + Math.sin(a) * r, z, Math.cos(b) * r, y + Math.sin(b) * r, z, 0.0024]); } return o; };
  const lever = (x, y0, y1) => [['box', M, x * 0.5, y0, 0, x, 0.006, 0.017], ['box', M, x, (y0 + y1) / 2, 0, 0.006, y0 - y1, 0.017, 0, 0, -0.1]];
  const fing = (a, b, c, r) => [['bone', GL, a[0], a[1], a[2], b[0], b[1], b[2], r, r * 0.96], ['sph', GL, b[0], b[1], b[2], r, r, r], ['bone', GL, b[0], b[1], b[2], c[0], c[1], c[2], r * 0.96, r * 0.86], ['sph', GL, c[0], c[1], c[2], r * 0.88, r * 0.88, r * 0.88]];
  const PARTS = [
    /* 수류탄: 홈이 팬 달걀꼴 몸통, 신관 목, 손잡이, 고리, 밝은 띠 */
    [].concat([['sph', OL, 0, 0, 0, 0.04, 0.05, 0.04], ['cyl', DK, 0, 0.05, 0, 0.016, 0.03, 0.016], ['cyl', M, 0, 0.066, 0, 0.013, 0.01, 0.013], ['cyl', 0xe2b53c, 0, 0.026, 0, 0.0358, 0.007, 0.0358]],
      [-0.022, -0.002].map((y) => ['cyl', OL2, 0, y, 0, y < -0.01 ? 0.0372 : 0.0408, 0.004, y < -0.01 ? 0.0372 : 0.0408]), [0, 1, 2, 3].map((i) => ['box', OL2, 0, -0.004, 0, 0.083, 0.062, 0.004, 0, i * 0.785, 0]), lever(0.032, 0.07, 0.0), ring(0.066, 0.022, 0.012, M)),
    /* 연막탄: 굵은 깡통과 흰 띠, 윗면의 구멍 */
    [].concat([['cyl', CAN, 0, -0.012, 0, 0.036, 0.13, 0.036], ['cyl', CAN2, 0, 0.055, 0, 0.0385, 0.009, 0.0385], ['cyl', CAN2, 0, -0.077, 0, 0.0385, 0.009, 0.0385], ['cyl', WH, 0, -0.02, 0, 0.0368, 0.036, 0.0368], ['cyl', DK, 0, 0.068, 0, 0.015, 0.022, 0.015]],
      [0.8, 2.3, 3.9, 5.5].map((a) => ['cyl', 0x101214, Math.cos(a) * 0.025, 0.058, Math.sin(a) * 0.025, 0.006, 0.006, 0.006]), lever(0.04, 0.08, 0.0), ring(0.074, 0.02, 0.012, M)),
    /* 섬광탄: 구멍 난 겉통 속에 흰 심지, 위아래 두꺼운 마개 */
    [].concat([['cyl', 0xf0ecd6, 0, -0.004, 0, 0.019, 0.1, 0.019], ['cyl', 0x33373c, 0, 0.052, 0, 0.032, 0.018, 0.032], ['cyl', 0x33373c, 0, -0.06, 0, 0.032, 0.018, 0.032], ['cyl', 0x454b50, 0, -0.004, 0, 0.0285, 0.012, 0.0285], ['cyl', DK, 0, 0.07, 0, 0.013, 0.022, 0.013]],
      [0, 1, 2, 3, 4, 5].map((i) => ['box', 0x454b50, Math.cos(i * 1.0472) * 0.0265, -0.004, Math.sin(i * 1.0472) * 0.0265, 0.008, 0.1, 0.011, 0, -i * 1.0472, 0]), lever(0.034, 0.082, 0.0), ring(0.074, 0.018, 0.0115, M)),
    /* 화염병: 갈색 유리병, 어깨와 목, 목에 감은 천, 비어져 나온 심지 */
    [['cyl', 0x52300f, 0, -0.03, 0, 0.033, 0.13, 0.033], ['sph', 0x52300f, 0, 0.034, 0, 0.033, 0.026, 0.033], ['bone', 0x63401a, 0, 0.045, 0, 0, 0.1, 0, 0.018, 0.0125], ['cyl', 0x382008, 0, -0.092, 0, 0.0335, 0.008, 0.0335], ['cyl', 0xd8cba2, 0, -0.03, 0, 0.0336, 0.05, 0.0336], ['cyl', 0x8c7a4e, 0, -0.03, 0, 0.0339, 0.01, 0.0339],
      ['cyl', 0xcfc6b4, 0, 0.094, 0, 0.0165, 0.022, 0.0165], ['bone', 0xcfc6b4, 0, 0.1, 0, 0.012, 0.134, 0.004, 0.009, 0.007], ['bone', 0xb8ad98, 0.006, 0.098, 0.004, 0.028, 0.07, 0.012, 0.006, 0.009]],
    /* 쥔 왼손과 소매(원점이 쥔 물건의 가운데, +z가 나 쪽) */
    [].concat([['sph', GL, -0.034, -0.02, 0.022, 0.022, 0.046, 0.03, 0, 0.5, 0], ['sph', GL, -0.026, -0.052, 0.034, 0.03, 0.026, 0.034]],
      [0.026, 0.006, -0.014, -0.033].map((y, i) => fing([-0.047, y, 0.004], [-0.034, y + 0.002, -0.036], [0.01, y + 0.001, -0.046 + i * 0.001], i === 3 ? 0.0088 : 0.0102)).flat(), fing([-0.03, 0.006, 0.044], [-0.004, 0.024, 0.047], [0.026, 0.034, 0.034], 0.0115),
      [['bone', GL, -0.034, -0.05, 0.04, -0.056, -0.1, 0.075, 0.03, 0.028], ['cyl', 0x17181b, -0.058, -0.104, 0.078, 0.034, 0.022, 0.034, 0.6, 0, -0.35], ['bone', SL, -0.058, -0.104, 0.078, -0.16, -0.34, 0.24, 0.036, 0.055]])
  ];
  G.nadeMesh = function (max) {
    const pos = [], nor = [], c = [], kd = [];
    PARTS.forEach((p, k) => { const g = G.assemble(p), n = g.attributes.position.count, put = (o, a) => { for (let i = 0; i < a.length; i++) o.push(a[i]); }; put(pos, g.attributes.position.array); put(nor, g.attributes.normal.array); put(c, g.attributes.color.array); for (let i = 0; i < n; i++) kd.push(k); });
    const g = new THREE.BufferGeometry(), iK = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(kd, 1)); g.setAttribute('iKind', iK);
    const mat = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x30343a, shininess: 36 });
    mat.onBeforeCompile = (sh) => { sh.vertexShader = 'attribute float aKind, iKind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= step(abs(aKind - iKind), 0.5);'); };
    mat.customProgramCacheKey = () => 'nadeKinds';
    const m = new THREE.InstancedMesh(g, mat, max);
    m.frustumCulled = false; m.visible = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); iK.setUsage(THREE.DynamicDrawUsage); m.userData.kind = iK;
    return m;
  };
})();
