/* 잿빛 고리 · fx2 — 재질별 착탄(흙·모래·돌·나무·쇠·유리·물·천), 탄흔, 탄 궤적과 연기 꼬리, 먼지·불꽃·파편.
   그리기 호출은 넷뿐이다: 띠(궤적·불꽃 줄기·연기 꼬리), 판(먼지·연기·물보라·섬광), 파편, 탄흔. 모두 미리 만들어 두고 돌려쓴다(프레임마다 새로 만드는 것이 없다) */
(function () {
  'use strict';
  const G = window.G, Q = G.isQuest, P = G.player, rnd = Math.random;
  const NB = Q ? 52 : 120, NR = Q ? 44 : 96, NS = Q ? 18 : 48, NT = Q ? 12 : 24, NL = Q ? 5 : 8, NC = Q ? 44 : 120, ND = Q ? 48 : 96;
  const n = new THREE.Vector3(), d = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), Z = new THREE.Vector3(0, 0, 1), cam = new THREE.Vector3(), q0 = new THREE.Quaternion(), tint = new THREE.Color();
  let ready = false, clock = 0;

  /* ---- 무엇에 맞았나 ---- 상자를 쌓을 때의 무늬(G.TEX)와 색을 충돌 상자에 적어 둔다. 나무 둥치는 나무, 바위는 돌이다 */
  let flora = false;
  const BY_TEX = ['grass', 'dirt', 'stone', 'stone', 'stone', 'wood', 'metal', 'stone', 'stone', 'metal'];
  if (G.solid && G.tex) {
    const solid0 = G.solid, box0 = G.box, flora0 = G.initFlora;
    G.solid = function (x0, x1, y0, y1, z0, z1) {
      const k = G.boxes.length, r = solid0.apply(this, arguments), b = G.boxes.length > k ? G.boxes[G.boxes.length - 1] : null, t = G.tex(0); G.tex(t);
      if (b && b.sf === undefined) b.sf = flora ? (x1 - x0 < 0.7 && y1 - y0 > 1 ? 'wood' : 'stone') : BY_TEX[t] || 'stone';
      return r;
    };
    G.box = function (cx, cy, cz, sx, sy, sz, color, solid) {
      const k = G.boxes.length, r = box0.apply(this, arguments);
      if (G.boxes.length > k) G.boxes[G.boxes.length - 1].col = color;
      return r;
    };
    if (flora0) G.initFlora = function () { flora = true; try { return flora0.apply(this, arguments); } finally { flora = false; } };
  }
  const inBox = (b, x, y, z, e) => x > b.x0 - e && x < b.x1 + e && y > b.y0 - e && y < b.y1 + e && z > b.z0 - e && z < b.z1 + e;
  function boxAt(x, y, z) {
    const h = G.hitBox, B = G.boxes;
    if (h && inBox(h, x, y, z, 0.06)) return h;
    for (let i = B.length - 1; i >= 0; i--) if (inBox(B[i], x, y, z, 0.03)) return B[i];
    return null;
  }
  function ground(x, z, h) {                                   // 맨땅: 물가 모래, 흙길과 마당, 분화구와 비탈은 돌, 나머지는 풀
    if (h < 1.25) return 'sand';
    if (G.crater && G.crater(x, z) < 40) return 'stone';
    if ((G.pathK && G.pathK(x, z) > 0.4) || (G.flatW && G.flatW(x, z) > 0.45)) return 'dirt';
    return Math.hypot(G.heightAt(x + 1.5, z) - G.heightAt(x - 1.5, z), G.heightAt(x, z + 1.5) - G.heightAt(x, z - 1.5)) / 3 > 0.56 ? 'stone' : 'grass';
  }
  /* 한 발이 먼지·탄흔·소리로 같은 자리를 서너 번 묻는다: 같은 프레임의 같은 자리는 한 번만 찾는다(섬이 크면 상자가 만 개를 넘는다) */
  const last = { x: 1e9, y: 0, z: 0, t: -1, h: null, b: null };
  function look(x, y, z) {
    if (last.x === x && last.y === y && last.z === z && last.t === clock && last.h === G.hitBox) return last.b;
    last.x = x; last.y = y; last.z = z; last.t = clock; last.h = G.hitBox;
    return (last.b = boxAt(x, y, z));
  }
  G.surfaceAt = function (x, y, z) {
    const h = G.heightAt(x, z), b = look(x, y, z);
    if (b) return b.sf || 'metal';                             // 표시가 없는 상자는 차·보급 상자처럼 움직이는 것이다
    if (h < 0.02 && y < 0.12) return 'water';
    for (const k of G.decks) if (Math.abs(y - k.y) < 0.12 && x >= k.x0 && x <= k.x1 && z >= k.z0 && z <= k.z1) return 'wood';
    if (y - h < 0.5) for (const k of G.houses) if (Math.abs(x - k.cx) < k.w / 2 && Math.abs(z - k.cz) < k.d / 2 && y - k.y < 0.4) return 'stone';      // 집 바닥
    return ground(x, z, h);
  };
  /* 맞은 면의 바깥 방향. 방금 쏜 광선이 닿은 상자와 자리가 어긋나면(다른 총알의 기록) 직접 찾은 상자를 쓴다 */
  function normalAt(x, y, z, out) {
    const b = look(x, y, z), keep = G.hitBox;
    G.hitBox = b; G.hitNormal(x, y, z, out); G.hitBox = keep;
    return out;
  }

  /* ---- 그림 ---- 한 장에 여덟 칸: 0 둥근 점, 1 뭉친 먼지, 2 물기둥, 3 고리, 4 섬광, 5 튀는 흙, 6 물방울, 7 불꽃 혀. r은 밝기, a는 짙기 */
  function atlas(draw, cols, rows) {
    const S = G.isQuest ? 64 : 128, W = S * cols, H = S * rows, px = new Uint8Array(W * H * 4), o = [0, 0];
    for (let c = 0; c < cols * rows; c++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = (x + 0.5) / S * 2 - 1, v = (y + 0.5) / S * 2 - 1, k = ((Math.floor(c / cols) * S + y) * W + (c % cols) * S + x) * 4, e = Math.min(1, (1 - Math.max(Math.abs(u), Math.abs(v))) * 16);
      o[0] = 1; o[1] = 0; o[2] = o[3] = -1; draw(c, u, v, Math.hypot(u, v), o);
      px[k] = G.clamp(o[0], 0, 1) * 255; px[k + 1] = (o[2] < 0 ? G.clamp(o[0], 0, 1) : o[2]) * 255; px[k + 2] = (o[3] < 0 ? G.clamp(o[0], 0, 1) : o[3]) * 255; px[k + 3] = G.clamp(o[1] * e, 0, 1) * 255;
    }
    const t = new THREE.DataTexture(px, W, H, THREE.RGBAFormat);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  }
  const st = (a, b, x) => { const t = G.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function drawPuff(c, u, v, r, o) {
    if (c === 0) o[1] = Math.pow(Math.max(0, 1 - r), 1.6);
    else if (c === 1) { const f = G.fbm(u * 2.2 + 9, v * 2.2 + 4, 4); o[1] = st(0.02, 0.5, 1 - r - (f - 0.28) * 0.75) * (0.7 + 0.3 * f); o[0] = 0.66 + 0.5 * G.fbm(u * 3 + 31, v * 3 + 7, 3) * (0.8 + 0.3 * v); }
    else if (c === 2 || c === 5) {                             // 밑에서 부채꼴로 솟는 줄기
      const py = (v + 1) * 0.5, th = Math.atan2(u, py * 2 + 0.12), R = Math.hypot(u * 0.6, py), soil = c === 5;
      const L = (soil ? 0.5 : 0.62) + 0.62 * (G.fbm(th * 5 + (soil ? 40 : 3), 1.5, 3) - 0.35), g = G.fbm(u * 9 + 2, v * 9 - R * 3, 3);
      o[1] = st(L, L * 0.45, R) * st(1.05, 0.6, Math.abs(th)) * (soil ? st(0.36, 0.52, g + (0.35 - R) * 0.5) : 0.55 + 0.6 * g); o[0] = soil ? 0.55 + 0.7 * g : 0.82 + 0.3 * g;
    } else if (c === 3) { const f = G.fbm(Math.atan2(u, v) * 2.5 + 20, r * 3, 2); o[1] = Math.exp(-Math.pow((r - 0.8) / (0.06 + 0.05 * f), 2)) * (0.5 + 0.7 * f) + Math.exp(-Math.pow((r - 0.5) / 0.05, 2)) * 0.25; }
    else if (c === 4) { o[1] = Math.pow(Math.max(0, 1 - r), 2.6) * 1.5; for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4, x = u * Math.cos(a) + v * Math.sin(a), y = v * Math.cos(a) - u * Math.sin(a); if (x > 0) o[1] += Math.exp(-Math.abs(y) * 26) * Math.max(0, 1 - x * (i % 2 ? 1.05 : 1.5)) * 0.9; } }
    else if (c === 6) { for (let i = 0; i < 22; i++) { const a = i * 2.4, R = 0.16 + 0.78 * ((i * 0.618) % 1), s = 0.03 + 0.05 * ((i * 0.37) % 1); o[1] = Math.max(o[1], st(s, s * 0.4, Math.hypot(u - Math.cos(a) * R, v - Math.sin(a) * R))); } }
    else { const w = 0.55 * (1 - Math.pow((v + 1) / 2, 1.4)) * st(-1, -0.6, v) + 0.02, f = G.fbm(u * 3 + 60, v * 2.4, 3); o[1] = st(1, 0.15, Math.abs(u + (f - 0.5) * 0.5) / w) * (0.6 + 0.6 * f); }
  }

  /* ---- 띠: 두 점을 잇는, 늘 나를 향하는 얇은 판 ---- */
  let rb = null, rA, rB, rC, rD, rn = 0;
  const VFOG = 'float fg; vec3 fogC; { vec3 fv = w - cameraPosition; fg = fxFogK(fv, cameraPosition.y); fogC = fxFogC(fv, fg); }';
  function inst(mesh, name, size, count) { const a = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size); a.setUsage(THREE.DynamicDrawUsage); mesh.setAttribute(name, a); return a; }
  const uni = (o) => Object.assign({ fxD: G.fxU.fxD, fogNear: G.fxU.fogNear, fogFar: G.fxU.fogFar, fxA: G.fxU.fxA, fxB: G.fxU.fxB, fxC: G.fxU.fxC, pl: G.fxU.pl }, o);
  const PRE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false };      // 짙기를 미리 곱해 내보낸다: 빛나는 것(더하기)과 연기(덮기)를 한 번에 그린다
  function makeRibbons() {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
    rA = inst(g, 'iA', 4, NR); rB = inst(g, 'iB', 4, NR); rC = inst(g, 'iC', 4, NR); rD = inst(g, 'iD', 2, NR); g.instanceCount = 0;
    rb = new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({}, PRE, { side: THREE.DoubleSide, uniforms: uni({ noise: G.fxU.noise, px: { value: 0.0014 } }),
      vertexShader: ['attribute vec4 iA, iB, iC; attribute vec2 iD; varying vec4 vC; varying vec4 vF; varying vec4 vU; varying float vB; uniform float px;', G.fogGLSL,
        'void main() { float t = position.y; vec3 w = mix(iA.xyz, iB.xyz, t), dr = iB.xyz - iA.xyz; float L = length(dr); dr /= max(L, 1e-4);',
        ' vec3 vd = cameraPosition - w; float ds = length(vd); vec3 sd = cross(dr, vd); sd /= max(length(sd), 1e-4);',
        ' float wd = mix(iA.w, iB.w, t), mn = ds * px * (iD.x < 0.5 ? 2.4 : iD.x), wk = min(1.0, wd / mn); if (iD.x < 0.5) wk = 0.62 + 0.38 * wk; wd = max(wd, mn);',        // 멀어도 한 점보다 가늘어지지 않게(대신 옅게)
        VFOG, ' vF = vec4(fogC, fg); vU = vec4(position.x, t, L * t, iD.y); vC = vec4(iC.rgb, iC.a * (iD.x < 0.5 ? wk : iD.x > 1.5 ? 1.0 : 0.55 + 0.45 * wk)); vB = step(1.5, iD.x); if (iD.x < 0.5) vC.a *= smoothstep(0.3, 1.6, ds);',
        ' w += sd * position.x * wd; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }'].join('\n'),
      fragmentShader: ['varying vec4 vC, vF, vU; varying float vB; uniform vec3 pl; uniform sampler2D noise;',
        'void main() { float s = abs(vU.x), a;',
        ' if (vU.w < 0.5) { float core = smoothstep(0.42, 0.05, s), gl = (1.0 - s) * (1.0 - s), tl = mix(vU.y * vU.y, vU.y * (0.45 + 0.55 * vU.y), vB) * smoothstep(1.0, 0.985, vU.y);',      // 궤적·불꽃: 앞머리가 희게 달아오르고 꼬리로 갈수록 붉게 옅어진다
        '   a = vC.a * tl; vec3 c = mix(vC.rgb * vec3(1.0, 0.75, 0.55), mix(vC.rgb, vec3(1.0), 0.75), core * vU.y); gl_FragColor = vec4(c * a * (core + gl * (0.5 + 0.4 * vB)) * (1.0 + 0.5 * vB) * (1.0 - vF.a * 0.7), a * mix(core * 0.35, max(core, gl) * 0.8, vB));',      // vB: 남이 쏜 탄. 밝은 하늘 앞에서도 보이게 뒤를 조금 가린다
        ' } else { float f = texture2D(noise, vec2(vU.z * 0.11, vU.w * 0.37)).r, q = 1.0 - abs(vU.x + (f - 0.5) * 1.1);',      // 연기 꼬리
        '   a = vC.a * smoothstep(0.0, 0.8, q) * smoothstep(0.0, 0.02, vU.y) * smoothstep(1.0, 0.9, vU.y) * (0.45 + f); gl_FragColor = vec4(mix(vC.rgb * pl, vF.rgb, vF.a) * a, a); }',
        '}'].join('\n') })));
    rb.frustumCulled = false; rb.renderOrder = 4; G.scene.add(rb);
  }
  function band(ax, ay, az, bx, by, bz, w0, w1, r, g, b, a, add, kind) {
    if (rn >= NR) return;
    const k = rn * 4, A = rA.array, B = rB.array, C = rC.array;
    A[k] = ax; A[k + 1] = ay; A[k + 2] = az; A[k + 3] = w0; B[k] = bx; B[k + 1] = by; B[k + 2] = bz; B[k + 3] = w1; C[k] = r; C[k + 1] = g; C[k + 2] = b; C[k + 3] = a;
    rD.array[rn * 2] = add; rD.array[rn * 2 + 1] = kind; rn++;
  }

  /* ---- 판: 먼지·연기·물보라·섬광 ---- mode 0 나를 향한다, 1 면에 눕는다, 2 면에서 솟는다 */
  let bl = null, bP, bQ, bR, bN, bi = 0, bLive = 0;
  const BF = 16, bs = new Float32Array(NB * BF);              // x y z vx vy vz 나이 수명 크기0 크기1 짙기 끌림 회전 회전속도 더하기 칸+mode*8
  const bc = new Float32Array(NB * 3), bn = new Float32Array(NB * 3);
  function makePuffs() {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
    bP = inst(g, 'iP', 4, NB); bQ = inst(g, 'iQ', 4, NB); bR = inst(g, 'iR', 3, NB); bN = inst(g, 'iN', 3, NB); g.instanceCount = 0;
    bl = new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({}, PRE, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: uni({ map: { value: atlas(drawPuff, 4, 2) } }),
      vertexShader: ['attribute vec4 iP, iQ; attribute vec3 iR, iN; varying vec2 vU; varying vec4 vC, vF; varying float vAdd; uniform vec3 pl;', G.fogGLSL,
        'void main() { float md = floor(iQ.w / 8.0), cl = iQ.w - md * 8.0; vec3 w = iP.xyz, X, Y, vd = cameraPosition - w; float ds = length(vd); vd /= ds;',
        ' if (md < 0.5) { X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float c = cos(iQ.x), s = sin(iQ.x); vec3 q = X * c + Y * s; Y = Y * c - X * s; X = q; }',
        ' else if (md < 1.5) { X = normalize(cross(iN, vec3(0.31, 0.2, 0.93))); Y = cross(iN, X); }',
        ' else { Y = iN; X = cross(Y, vd); X *= 0.8 / max(length(X), 0.05); w += Y * iP.w * 0.46; }',
        ' w += (X * position.x + Y * position.y) * iP.w;', VFOG,
        ' vU = (vec2(mod(cl, 4.0), floor(cl / 4.0)) + position.xy + 0.5) * vec2(0.25, 0.5); vF = vec4(fogC, fg); vAdd = iQ.z; vC = vec4(iQ.z > 0.5 ? iR : iR * pl, iQ.y * (iQ.z > 0.5 ? 1.0 : smoothstep(0.2, 1.1, ds)));',
        ' gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }'].join('\n'),
      fragmentShader: ['varying vec2 vU; varying vec4 vC, vF; varying float vAdd; uniform sampler2D map;',
        'void main() { vec4 t = texture2D(map, vU); float a = t.a * vC.a; if (a < 0.004) discard;',
        ' if (vAdd > 0.5) gl_FragColor = vec4(vC.rgb * a * (1.0 - vF.a * 0.6), a * 0.25); else gl_FragColor = vec4(mix(vC.rgb * t.r, vF.rgb, vF.a) * a, a); }'].join('\n') })));
    bl.frustumCulled = false; bl.renderOrder = 3; G.scene.add(bl);
  }
  function puff(cell, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, drag, add, nx, ny, nz) {
    const i = bi, k = i * BF, m = i * 3; bi = (bi + 1) % NB;
    bs[k] = x; bs[k + 1] = y; bs[k + 2] = z; bs[k + 3] = vx; bs[k + 4] = vy; bs[k + 5] = vz; bs[k + 6] = 0; bs[k + 7] = life; bs[k + 8] = s0; bs[k + 9] = s1; bs[k + 10] = a; bs[k + 11] = drag;
    bs[k + 12] = rnd() * 6.283; bs[k + 13] = (rnd() - 0.5) * 0.9; bs[k + 14] = add || 0; bs[k + 15] = cell;
    bc[m] = r; bc[m + 1] = g; bc[m + 2] = b; bn[m] = nx || 0; bn[m + 1] = ny === undefined ? 1 : ny; bn[m + 2] = nz || 0;
    bLive = 1;
  }

  /* ---- 파편: 작은 흙덩이·돌조각·나무 가시 ---- */
  let ch = null, ci = 0, cLive = false;
  const CF = 18, cs = new Float32Array(NC * CF);              // x y z vx vy vz rx ry rz wx wy wz sx sy sz 나이 수명 바닥
  function makeChips() {
    const tg = new THREE.TetrahedronGeometry(1, 0); tg.setAttribute('normal', new THREE.BufferAttribute(tg.attributes.position.array.slice(), 3)); tg.normalizeNormals();      // 둥근 법선: 그늘진 면이 새까맣게 보이지 않는다
    ch = new THREE.InstancedMesh(tg, new THREE.MeshLambertMaterial({ color: 0xffffff }), NC);
    ch.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ch.frustumCulled = false;
    for (let i = 0; i < NC; i++) { ch.setMatrixAt(i, ZERO); ch.setColorAt(i, tint.setRGB(1, 1, 1)); cs[i * CF + 15] = 9; cs[i * CF + 16] = 1; }
    G.scene.add(ch);
  }
  function chip(x, y, z, vx, vy, vz, sx, sy, sz, r, g, b, life, fl) {
    const i = ci, k = i * CF; ci = (ci + 1) % NC;
    cs[k] = x; cs[k + 1] = y; cs[k + 2] = z; cs[k + 3] = vx; cs[k + 4] = vy; cs[k + 5] = vz;
    for (let j = 0; j < 3; j++) { cs[k + 6 + j] = rnd() * 6; cs[k + 9 + j] = (rnd() - 0.5) * 26; }
    cs[k + 12] = sx; cs[k + 13] = sy; cs[k + 14] = sz; cs[k + 15] = 0; cs[k + 16] = life; cs[k + 17] = fl;
    ch.setColorAt(i, tint.setRGB(r, g, b).convertSRGBToLinear().multiplyScalar(1.9)); ch.instanceColor.needsUpdate = true; cLive = true;
  }

  /* ---- 불꽃 줄기 ---- */
  const SF = 12, ss = new Float32Array(NS * SF);              // x y z vx vy vz 나이 수명 r g b 바닥
  let si = 0;
  function spark(x, y, z, vx, vy, vz, life, r, g, b, fl) {
    const k = si * SF; si = (si + 1) % NS;
    ss[k] = x; ss[k + 1] = y; ss[k + 2] = z; ss[k + 3] = vx; ss[k + 4] = vy; ss[k + 5] = vz; ss[k + 6] = 0; ss[k + 7] = life; ss[k + 8] = r; ss[k + 9] = g; ss[k + 10] = b; ss[k + 11] = fl;
  }

  /* ---- 탄흔 ---- 여덟 칸: 돌(깨진 테두리), 흙구멍, 나무(가시), 쇠(찌그러진 고리), 모래, 그을음, 유리 금, 풀밭. 45초 뒤 6초에 걸쳐 스러진다 */
  const DL = 45, CELL = { stone: 0, dirt: 1, wood: 2, metal: 3, sand: 4, glass: 6, grass: 7 }, dU = { value: 0 };
  let dc = null, dF, di = 0;
  function drawDecal(c, u, v, r, o) {
    const a = Math.atan2(v, u), f = G.fbm(u * 5 + c * 17, v * 5 + 3, 3), e = G.fbm(Math.cos(a) * 2.2 + c * 9, Math.sin(a) * 2.2 + 5, 3), rgb = (x, y, z) => { o[0] = x; o[2] = y; o[3] = z; };
    if (c === 0) { const R = 0.3 + 0.55 * (e - 0.3), hole = st(0.2, 0.12, r); o[1] = Math.max(st(R + 0.12, R - 0.06, r) * 0.85, hole); const l = hole > 0.5 ? 0.05 : 0.52 + 0.35 * f - 0.3 * st(0.3, 0.14, r); rgb(l, l * 0.97, l * 0.92); if (r > R) o[1] = Math.max(o[1], 0.6 * st(0.03, 0, Math.abs(Math.sin(a * 2.5 + f * 2)) * r) * st(0.8, 0.35, r)); }
    else if (c === 1 || c === 7) { const R = 0.34 + 0.6 * (e - 0.3); o[1] = st(R + 0.22, R - 0.08, r) * (0.65 + 0.4 * f); const l = 0.1 + 0.2 * st(0.05, 0.5, r) + 0.1 * f; rgb(l * 1.25, l, l * 0.72); }
    else if (c === 2) { const q = Math.hypot(u * 2.3, v * 0.95), R = 0.26 + 0.75 * (G.fbm(u * 11 + 3, v * 1.5, 3) - 0.32); o[1] = Math.max(st(R + 0.15, R - 0.08, q), st(0.17, 0.1, r)); const k = r < 0.14 ? 0 : 1; rgb(0.06 + k * (0.55 + 0.3 * f), 0.045 + k * (0.41 + 0.25 * f), 0.03 + k * (0.26 + 0.16 * f)); }
    else if (c === 3) { const rim = Math.exp(-Math.pow((r - 0.25) / 0.055, 2)), hole = st(0.21, 0.13, r); o[1] = Math.max(hole, rim, 0.55 * st(0.55, 0.26, r) * (0.4 + f)); const l = hole > 0.4 ? 0.035 : 0.24 + 0.72 * rim * (0.55 + 0.45 * (v - u)); rgb(l, l, l * 1.03); }
    else if (c === 4) { o[1] = st(0.62, 0.12, r) * 0.75; const l = 0.34 + 0.36 * st(0.02, 0.5, r); rgb(l * 1.12, l, l * 0.8); }
    else if (c === 5) { const R = 0.5 + 0.9 * (e - 0.35); o[1] = st(R + 0.4, R - 0.35, r) * (0.55 + 0.6 * f) + 0.35 * st(0.06, 0, Math.abs(Math.sin(a * 6 + e * 6)) * r) * st(1, 0.4, r); const l = 0.035 + 0.05 * f; rgb(l * 1.1, l, l * 0.9); }
    else { let k = st(0.13, 0.07, r); for (let i = 0; i < 9; i++) { const b = i * 0.698 + 0.3 * Math.sin(i * 7.3), x = u * Math.cos(b) + v * Math.sin(b), y = v * Math.cos(b) - u * Math.sin(b); if (x > 0) k = Math.max(k, st(0.022, 0.005, Math.abs(y + 0.03 * Math.sin(x * 9 + i))) * st(0.45 + 0.4 * ((i * 0.37) % 1), 0.1, x)); } o[1] = k * 0.9; rgb(0.86, 0.92, 0.95); }
  }
  function makeDecals() {
    const mat = new THREE.MeshLambertMaterial({ map: atlas(drawDecal, 4, 2), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    mat.map.encoding = THREE.sRGBEncoding;
    mat.onBeforeCompile = (sh) => {                            // iF: 칸, 태어난 시각
      sh.uniforms.dT = dU;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 iF;\nuniform float dT;\nvarying float vDA;')
        .replace('#include <uv_vertex>', 'vUv = (vec2(mod(iF.x, 4.0), floor(iF.x / 4.0)) + uv) * vec2(0.25, 0.5);\nvDA = 1.0 - smoothstep(' + (DL - 6).toFixed(1) + ', ' + DL.toFixed(1) + ', dT - iF.y);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDA;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vDA;');
    };
    const g = new THREE.PlaneGeometry(1, 1);
    dF = new THREE.InstancedBufferAttribute(new Float32Array(ND * 2), 2); dF.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iF', dF);
    dc = new THREE.InstancedMesh(g, mat, ND);
    dc.instanceMatrix.setUsage(THREE.DynamicDrawUsage); dc.frustumCulled = false; dc.receiveShadow = true; dc.renderOrder = 1;
    for (let i = 0; i < ND; i++) dc.setMatrixAt(i, ZERO);
    G.scene.add(dc);
  }
  /* s: 크기 배율(폭발 그을음은 크게). surface가 없으면 자리로 찾는다 */
  G.decal = function (x, y, z, s, surface) {
    if (!ready) return;
    s = s || 1;
    const sf = surface || G.surfaceAt(x, y, z), scorch = s >= 5;
    if (sf === 'water' || sf === 'cloth') return;
    normalAt(x, y, z, n);
    const w = (scorch ? 0.17 * s : sf === 'sand' || sf === 'dirt' || sf === 'grass' ? 0.24 : sf === 'stone' ? 0.2 : sf === 'wood' ? 0.19 : 0.13) * (0.8 + rnd() * 0.5) * (scorch ? 1 : s);
    d.position.set(x + n.x * 0.012, y + n.y * 0.012, z + n.z * 0.012);
    d.quaternion.setFromUnitVectors(Z, n);
    if (sf === 'wood' && Math.abs(n.y) < 0.5) { d.up.set(0, 1, 0); d.lookAt(d.position.x + n.x, d.position.y + n.y, d.position.z + n.z); }      // 나뭇결은 위아래로 선다
    else d.quaternion.multiply(q0.setFromAxisAngle(Z, rnd() * 6.283));
    d.scale.setScalar(w); d.updateMatrix(); dc.setMatrixAt(di, d.matrix);
    dF.array[di * 2] = scorch ? 5 : CELL[sf] || 0; dF.array[di * 2 + 1] = clock; di = (di + 1) % ND;
    dc.instanceMatrix.needsUpdate = true; dF.needsUpdate = true;
  };

  /* ---- 예전 함수들(다른 파일이 부른다) ---- */
  /* 먼지·연기 한 덩이. r g b는 맑은 낮에 화면에 보일 색, size는 다 퍼졌을 때의 지름(m) */
  G.dust = function (x, y, z, r, g, b, size, life, rise) {
    if (!ready) return;
    const S = (size || 0.6) * 1.15;
    puff(1, x, y, z, (rnd() - 0.5) * 0.15, rise === undefined ? 0.35 : rise, (rnd() - 0.5) * 0.15, life || 0.6 + rnd() * 0.25, S * 0.35, S, r, g, b, r + g + b > 2.25 ? 0.42 : 0.72, 0.4);
  };
  function puffFx(x, y, z, r, g, b, k, sp) {
    if (!ready) return;
    const hot = r > 0.9 && b < 0.6, far = Math.hypot(x - P.hx, z - P.hz) > 130;
    if (Q || far) k = Math.ceil(k * 0.5);
    if (hot && sp < 4) { for (let i = 0; i < k; i++) puff(0, x, y, z, (rnd() - 0.5) * sp, rnd() * sp * 0.6, (rnd() - 0.5) * sp, 0.2 + rnd() * 0.2, 0.26, 0.08, r, g, b, 0.9, 1, 1); return; }      // 작은 불꽃·불티
    if (hot) { const m = Math.min(k, 14); for (let i = 0; i < m; i++) spark(x, y, z, (rnd() - 0.5) * sp * 1.3, rnd() * sp, (rnd() - 0.5) * sp * 1.3, 0.25 + rnd() * 0.4, r, g, b, -99); return; }
    const m = Math.min(k, 16), fl = G.heightAt(x, z);
    for (let i = 0; i < m; i++) { const s = 0.014 + rnd() * 0.03; chip(x, y, z, (rnd() - 0.5) * sp, rnd() * sp * 0.8, (rnd() - 0.5) * sp, s, s * (0.7 + rnd() * 0.6), s, r, g, b, 0.5 + rnd() * 0.5, fl > -0.5 && y >= fl ? fl : -99); }
  }

  /* 물에 맞은 총알: 솟는 물기둥, 물방울, 수면에 번지는 고리(바다 면 y=0) */
  G.splash = function (x, z, k) {
    if (!ready) return;
    k = k || 1;
    puff(2 + 16, x, 0, z, 0, 0, 0, 0.42 + rnd() * 0.12, 0.5 * k, (1.25 + rnd() * 0.5) * k, 0.93, 0.97, 1, 0.85, 0, 0, (rnd() - 0.5) * 0.2, 1, (rnd() - 0.5) * 0.2);
    puff(3 + 8, x, 0.03, z, 0, 0, 0, 1.1, 0.25 * k, 1.9 * k, 0.9, 0.96, 1, 0.55, 0);
    if (!Q) { puff(6, x, 0.25, z, 0, 1.6, 0, 0.45, 0.25 * k, 1 * k, 0.95, 0.98, 1, 0.7, 0.5); puff(1, x, 0.1, z, 0, 0.35, 0, 0.8, 0.3 * k, 1 * k, 0.88, 0.93, 0.96, 0.3, 0.5); }
    if (G.audio.impact) hear('water', x, 0, z);
  };
  let heardT = 0;
  function hear(sf, x, y, z) {
    const D = Math.hypot(x - P.hx, y - P.hy, z - P.hz);
    if (D > 45 || clock - heardT < 0.05) return;
    heardT = clock; G.audio.impact(sf, D, G.panTo(x, z));
  }

  const gc = [0.5, 0.45, 0.35];
  function soil(x, z, h) { const c = G.groundRGB ? G.groundRGB(x, z, h, 0) : null; if (c) { gc[0] = c[0]; gc[1] = c[1]; gc[2] = c[2]; } return gc; }
  /* 착탄: 재질마다 다른 조각과 먼지, 불꽃. surface와 바깥 방향은 없어도 된다(자리로 찾는다) */
  G.impact = function (x, y, z, surface, nx, ny, nz) {
    if (!ready) return;
    const big = surface === true, sf = typeof surface === 'string' ? surface : G.surfaceAt(x, y, z), D = Math.hypot(x - P.hx, y - P.hy, z - P.hz);
    if (sf === 'water') { G.splash(x, z); return; }
    if (nx === undefined) { normalAt(x, y, z, n); nx = n.x; ny = n.y; nz = n.z; }
    if (G.audio.impact) hear(sf, x, y, z);
    if (D > 220) return;
    const lod = D > 70 ? 0.35 : Q ? 0.5 : 1, m = big ? 1.6 : 1, X = x + nx * 0.03, Y = y + ny * 0.03, Zz = z + nz * 0.03;
    let fl = G.heightAt(x, z);
    if (y - fl > 1.2 && D < 40) { const kb = G.hitBox, t = G.rayBoxes(x + nx * 0.2, y + 0.05, z + nz * 0.2, 0.001, -1, 0.001, y - fl); G.hitBox = kb; fl = y + 0.05 - t; }      // 이층이나 옥상에서는 그 바닥에 떨어진다
    const fly = (sp, up, s, r, g, b, life, thin) => {
      const a = rnd() * 6.283, q = 0.35 + rnd() * 0.8;
      chip(X, Y, Zz, nx * sp * q + Math.cos(a) * sp * 0.5, ny * sp * q + up * rnd(), nz * sp * q + Math.sin(a) * sp * 0.5, s, thin ? s * 0.22 : s * 0.75, thin ? s * 0.3 : s * 0.8, r, g, b, life + rnd() * 0.5, fl);
    };
    if (sf === 'grass' || sf === 'dirt' || sf === 'sand') {
      const c = soil(x, z, y), sand = sf === 'sand', r = sand ? 0.78 : 0.3 + c[0] * 0.3, g = sand ? 0.7 : 0.275 + c[1] * 0.29, b = sand ? 0.54 : 0.215 + c[2] * 0.26, k = Math.ceil((sand ? 4 : 6) * lod * m);
      puff(5 + 16, x, y - 0.02, z, 0, 0, 0, 0.3 + rnd() * 0.12, 0.28 * m, (1.1 + rnd() * 0.55) * m, r * 0.8, g * 0.78, b * 0.75, 0.95, 0, 0, nx * 0.8 + (rnd() - 0.5) * 0.4, ny, nz * 0.8 + (rnd() - 0.5) * 0.4);
      puff(1, X, Y + 0.08, Zz, nx * 0.5, 0.55 + ny * 0.3, nz * 0.5, 0.95 + rnd() * 0.4, 0.26 * m, (sand ? 1.75 : 1.4) * m, r + 0.26, g + 0.23, b + 0.18, sand ? 0.7 : 0.62, 1.4);
      for (let i = 0; i < k; i++) fly(2.1, 2.6, (sand ? 0.012 : 0.018) + rnd() * (sand ? 0.012 : 0.026), r * 0.62, g * 0.58, b * 0.52, 0.7);
      if (sf === 'grass') for (let i = 0; i < 3 * lod; i++) fly(1.6, 2.4, 0.045 + rnd() * 0.03, 0.5, 0.52, 0.24, 0.8, true);      // 뜯긴 풀잎
    } else if (sf === 'wood') {
      puff(1, X, Y, Zz, nx * 0.9, ny * 0.9 + 0.2, nz * 0.9, 0.75, 0.16, 0.8 * m, 0.74, 0.64, 0.5, 0.62, 2);
      for (let i = 0; i < 6 * lod * m; i++) fly(2.8, 1.6, 0.04 + rnd() * 0.06, 0.78, 0.6, 0.38, 0.8, true);
    } else if (sf === 'metal') {
      puff(4, X, Y, Zz, 0, 0, 0, 0.075, 0.5, 0.75, 1, 0.9, 0.65, 1, 0, 1);
      puff(1, X, Y, Zz, nx * 0.5, 0.4, nz * 0.5, 0.7, 0.1, 0.4, 0.75, 0.75, 0.76, 0.28, 2);
      for (let i = 0; i < 9 * lod * m; i++) { const a = rnd() * 6.283, q = 1.6 + rnd() * 5; spark(X, Y, Zz, nx * q + Math.cos(a) * 2.4, ny * q + (rnd() - 0.25) * 3.4, nz * q + Math.sin(a) * 2.4, 0.16 + rnd() * 0.36, 1, 0.78, 0.38, fl); }
      if (G.nightK && G.flashLight) G.flashLight(1, X + nx * 0.3, Y, Zz + nz * 0.3, 0.8, 0.6, 0.35, 4, 0.08);
    } else if (sf === 'glass') {
      puff(4, X, Y, Zz, 0, 0, 0, 0.06, 0.3, 0.45, 0.8, 0.9, 1, 0.7, 0, 1);
      for (let i = 0; i < 7 * lod; i++) fly(2.4, 1.4, 0.02 + rnd() * 0.03, 0.8, 0.9, 0.95, 0.9, true);
    } else if (sf === 'cloth') {                               // 사람: 옷에서 이는 먼지와 실밥뿐이다
      puff(1, X, Y, Zz, nx * 0.9, ny * 0.9 + 0.25, nz * 0.9, 0.46, 0.2, 0.72, 0.86, 0.84, 0.8, 0.78, 2.5);
      if (D < 50) for (let i = 0; i < 4 * lod; i++) fly(1.5, 1.2, 0.022 + rnd() * 0.02, 0.5, 0.5, 0.52, 0.4, true);
    } else {                                                   // 돌·회벽·콘크리트: 벽 색을 닮은 가루와 조각
      const bx = look(x, y, z), c = bx && bx.col !== undefined ? bx.col : 0x8a857c, r = 0.42 + ((c >> 16) & 255) / 255 * 0.42, g = 0.41 + ((c >> 8) & 255) / 255 * 0.42, b = 0.4 + (c & 255) / 255 * 0.42;
      puff(1, X, Y, Zz, nx * 1.5, ny * 1.5 + 0.15, nz * 1.5, 0.9 + rnd() * 0.4, 0.2, (1.3 + rnd() * 0.45) * m, r + 0.03, g + 0.01, b - 0.03, 0.76, 2.6);
      if (lod === 1) puff(1, X, Y, Zz, nx * 3.2, ny * 3.2 + 0.1, nz * 3.2, 0.4, 0.12, 0.6, r + 0.08, g + 0.08, b + 0.08, 0.8, 4);
      for (let i = 0; i < 6 * lod * m; i++) fly(2.6, 1.7, 0.012 + rnd() * 0.022, r * 0.8, g * 0.8, b * 0.8, 0.8);
      if (rnd() < 0.3) for (let i = 0; i < 2; i++) spark(X, Y, Zz, nx * 3 + (rnd() - 0.5) * 3, ny * 3 + rnd() * 2, nz * 3 + (rnd() - 0.5) * 3, 0.12 + rnd() * 0.12, 1, 0.8, 0.5, fl);
    }
  };

  /* ---- 탄 궤적 ---- 빛나는 짧은 줄이 총구에서 맞은 자리까지 날아간다. 저격총은 가는 연기 꼬리를 남긴다 */
  const TF = 13, ts = new Float32Array(NT * TF), LF = 9, ls = new Float32Array(NL * LF);       // 궤적: 시작 xyz, 방향 xyz, 길이, 지나온 거리, 빠르기, 꼬리, r g b(+폭은 r의 부호 대신 따로)
  const tw = new Float32Array(NT), tf = new Float32Array(NT), LT = 2.2;                    // LT: 연기 꼬리가 남는 시간(초)
  let ti = 0, li = 0;
  for (let i = 0; i < NT; i++) ts[i * TF + 7] = 1e9;
  for (let i = 0; i < NL; i++) ls[i * LF + 6] = 1e9;
  G.trail = function (ax, ay, az, bx, by, bz) {
    const k = li * LF; li = (li + 1) % NL;
    ls[k] = ax; ls[k + 1] = ay; ls[k + 2] = az; ls[k + 3] = bx; ls[k + 4] = by; ls[k + 5] = bz; ls[k + 6] = 0; ls[k + 7] = rnd() * 3; ls[k + 8] = 1;
    return k;
  };
  function heavyShot(list, x, z) {                             // 이 자리에서 쏜 사람이 저격총(굵은 탄)을 들었나
    for (const b of list) if (b.alive && Math.abs(b.x - x) < 1.6 && Math.abs(b.z - z) < 1.6) { const W = G.WEAPONS[b.weapon]; return b.weapon === 'sniper' || !!(W && W.ammo === 'big'); }
    return false;
  }
  function tracerFx(ax, ay, az, bx, by, bz, color) {
    if (!ready) return;
    let dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz);
    if (L < 0.3) return;
    dx /= L; dy /= L; dz /= L;
    const own = Math.hypot(ax - P.hx, ay - P.hy, az - P.hz) < 1.7;
    let w = own ? 0.02 : 0.03, near = false;
    if (!own && P.alive && G.state === 'play') {               // 귓가를 스치는 탄: 궤적이 뒤로 더 뻗어 지나가고, 한 번 밝게 번쩍인다
      const t = G.clamp((P.hx - ax) * dx + (P.hy - ay) * dy + (P.hz - az) * dz, 0, L + 30), m = Math.hypot(ax + dx * t - P.hx, ay + dy * t - P.hy, az + dz * t - P.hz);
      if (m < 2.6 && t > 3) {
        near = true; w = 0.045;
        if (m > 0.45) { const kb = G.hitBox; L += G.rayWorld(bx, by, bz, dx, dy, dz, 26); G.hitBox = kb; if (G.audio.crack) G.audio.crack(m, G.panTo(ax + dx * t, az + dz * t)); G.shake(0.05); if (G.passBy) G.passBy(m, ax, ay, az, dx, dy, dz, L); G.emit('nearmiss', m); }
      }
      if (L > 40 && (heavyShot(G.bots, ax, az) || heavyShot(G.others, ax, az))) G.trail(ax, ay, az, ax + dx * L, ay + dy * L, az + dz * L);
    }
    const k = ti * TF, ti0 = ti; tw[ti] = w; ti = (ti + 1) % NT;
    tint.setHex(color || 0xffd9a0); tint.convertLinearToSRGB();
    ts[k] = ax; ts[k + 1] = ay; ts[k + 2] = az; ts[k + 3] = dx; ts[k + 4] = dy; ts[k + 5] = dz; ts[k + 6] = L; ts[k + 7] = own ? 3 : 0.5; ts[k + 8] = own ? 420 : 260; ts[k + 9] = own ? Math.min(11, 3 + L * 0.12) : near ? 18 : Math.min(18, 10 + L * 0.08); tf[ti0] = own ? 1 : 2.5;      // 남의 탄은 더 굵고 길고 느리게 보인다: 어디서 쏘는지 눈으로 따라간다
    ts[k + 10] = tint.r; ts[k + 11] = tint.g; ts[k + 12] = tint.b;
  }

  /* 매 프레임: 살아 있는 것만 움직여 앞쪽에 모아 담는다 */
  function run(dt) {
    clock += dt; dU.value = clock; rn = 0;
    const px = G.camera.fov ? Math.tan(G.camera.fov * 0.00873) / Math.max(300, G.renderer.domElement.height) : 0.001;
    rb.material.uniforms.px.value = G.inVR ? 0.0009 : px * 1.5;
    for (let i = 0; i < NT; i++) {                             // 궤적
      const k = i * TF, L = ts[k + 6]; let s = ts[k + 7];
      if (s > L + ts[k + 9]) continue;
      const h = Math.min(L, s), t0 = Math.max(0, s - ts[k + 9]), nr = Math.min(1, (L + ts[k + 9] - s) / ts[k + 9]);
      if (h - t0 > 0.05) band(ts[k] + ts[k + 3] * t0, ts[k + 1] + ts[k + 4] * t0, ts[k + 2] + ts[k + 5] * t0, ts[k] + ts[k + 3] * h, ts[k + 1] + ts[k + 4] * h, ts[k + 2] + ts[k + 5] * h, tw[i] * 0.4, tw[i], ts[k + 10], ts[k + 11], ts[k + 12], nr, tf[i], 0);
      ts[k + 7] = s + ts[k + 8] * dt;
    }
    if (G.bullets) for (const b of G.bullets) {               // 날아가는 총알(돌격소총·저격총)
      if (!b.on) { b.tr = undefined; continue; }
      const big = b.id === 'sniper' || (b.W && b.W.ammo === 'big'), f = Math.max(0, 1 - b.dist / 30), v = Math.hypot(b.vx, b.vy, b.vz) || 1, L = Math.min(big ? 14 : 10, b.dist), x = b.x + b.fx * f, y = b.y + b.fy * f, z = b.z + b.fz * f;
      if (G.fxBullets) band(x - b.vx / v * L, y - b.vy / v * L, z - b.vz / v * L, x, y, z, 0.01, big ? 0.034 : 0.026, 1, 0.86, 0.6, 1, 1, 0);
      if (big) { if (b.tr === undefined) b.tr = G.trail(b.sx, b.sy, b.sz, x, y, z); else if (ls[b.tr + 6] < 1) { ls[b.tr + 3] = x; ls[b.tr + 4] = y; ls[b.tr + 5] = z; ls[b.tr + 6] = Math.min(ls[b.tr + 6], 0.12); } }
    }
    for (let i = 0; i < NL; i++) {                             // 연기 꼬리
      const k = i * LF, a = ls[k + 6];
      if (a > LT) continue;
      const q = a / LT, up = a * 0.12, wd = a * 0.2;
      band(ls[k] + wd, ls[k + 1] + up, ls[k + 2], ls[k + 3] + wd, ls[k + 4] + up, ls[k + 5], 0.035 + 0.24 * Math.sqrt(q), 0.035 + 0.2 * Math.sqrt(q), 0.92, 0.93, 0.94, 0.8 * (1 - q) * Math.sqrt(1 - q), 0, 1 + ls[k + 7]);
      ls[k + 6] = a + dt;
    }
    for (let i = 0; i < NS; i++) {                             // 불꽃 줄기
      const k = i * SF, a = ss[k + 6], T = ss[k + 7];
      if (!(a < T)) continue;
      ss[k + 4] -= 9.8 * dt;
      ss[k] += ss[k + 3] * dt; ss[k + 1] += ss[k + 4] * dt; ss[k + 2] += ss[k + 5] * dt; ss[k + 6] = a + dt;
      if (ss[k + 1] < ss[k + 11] + 0.01) { ss[k + 1] = ss[k + 11] + 0.01; ss[k + 4] *= -0.4; ss[k + 3] *= 0.6; ss[k + 5] *= 0.6; }
      const e = 0.028, q = 1 - a / T;
      band(ss[k] - ss[k + 3] * e, ss[k + 1] - ss[k + 4] * e, ss[k + 2] - ss[k + 5] * e, ss[k], ss[k + 1], ss[k + 2], 0.004, 0.011, ss[k + 8], ss[k + 9] * (0.5 + 0.5 * q), ss[k + 10] * q, Math.min(1, q * 2), 1, 0);
    }
    rb.geometry.instanceCount = rn; rb.visible = rn > 0;
    if (rn) for (let j = 0; j < 4; j++) { const a = j === 0 ? rA : j === 1 ? rB : j === 2 ? rC : rD; a.updateRange.count = rn * a.itemSize; a.needsUpdate = true; }

    let m = 0;
    if (bLive) for (let i = 0; i < NB; i++) {                  // 먼지·연기·물보라
      const k = i * BF, a = bs[k + 6] + dt, T = bs[k + 7];
      if (!(a < T)) continue;
      bs[k + 6] = a;
      const f = Math.exp(-bs[k + 11] * dt), q = a / T, c = bs[k + 15] % 8;
      bs[k + 3] *= f; bs[k + 4] *= f; bs[k + 5] *= f; bs[k] += bs[k + 3] * dt; bs[k + 1] += bs[k + 4] * dt; bs[k + 2] += bs[k + 5] * dt; bs[k + 12] += bs[k + 13] * dt;
      const j = m * 4, w = i * 3, e = m * 3, grow = c === 4 ? 1 : 1 - (1 - q) * (1 - q);
      bP.array[j] = bs[k]; bP.array[j + 1] = bs[k + 1]; bP.array[j + 2] = bs[k + 2]; bP.array[j + 3] = bs[k + 8] + (bs[k + 9] - bs[k + 8]) * grow;
      bQ.array[j] = bs[k + 12]; bQ.array[j + 1] = bs[k + 10] * (c === 2 || c === 5 ? Math.min(1, (1 - q) * 1.8) : (1 - q) * Math.min(1, a * 40 + 0.4)); bQ.array[j + 2] = bs[k + 14]; bQ.array[j + 3] = bs[k + 15];
      for (let p = 0; p < 3; p++) { bR.array[e + p] = bc[w + p]; bN.array[e + p] = bn[w + p]; }
      m++;
    }
    bLive = m; bl.geometry.instanceCount = m; bl.visible = m > 0;
    if (m) { bP.updateRange.count = bQ.updateRange.count = m * 4; bR.updateRange.count = bN.updateRange.count = m * 3; bP.needsUpdate = bQ.needsUpdate = bR.needsUpdate = bN.needsUpdate = true; }

    if (cLive) {                                               // 파편
      let any = false;
      for (let i = 0; i < NC; i++) {
        const k = i * CF, a = cs[k + 15], T = cs[k + 16];
        if (a > T + 0.1) continue;
        any = true; cs[k + 15] = a + dt;
        if (a + dt > T) { cs[k + 15] = 9; ch.setMatrixAt(i, ZERO); continue; }
        if (cs[k + 9] < 1e3) {
          cs[k + 4] -= 9.8 * dt;
          for (let j = 0; j < 3; j++) { cs[k + j] += cs[k + 3 + j] * dt; cs[k + 6 + j] += cs[k + 9 + j] * dt; }
          if (cs[k + 1] < cs[k + 17] + 0.008) { cs[k + 1] = cs[k + 17] + 0.008; if (cs[k + 4] < -1.4) { cs[k + 4] *= -0.32; cs[k + 3] *= 0.5; cs[k + 5] *= 0.5; } else { cs[k + 9] = 1e4; cs[k + 4] = 0; } }      // 한 번 튀고 눕는다(1e4: 멈춤 표시)
        }
        const q = Math.min(1, (T - a) * 4);
        d.position.set(cs[k], cs[k + 1], cs[k + 2]); d.rotation.set(cs[k + 6], cs[k + 7], cs[k + 8]); d.scale.set(cs[k + 12] * q, cs[k + 13] * q, cs[k + 14] * q); d.updateMatrix(); ch.setMatrixAt(i, d.matrix);
      }
      cLive = any; ch.visible = any; ch.instanceMatrix.needsUpdate = true;
    }
  }

  G.resetFx2 = function () {
    if (!ready) return;
    for (let i = 0; i < NT; i++) ts[i * TF + 7] = 1e9;
    for (let i = 0; i < NL; i++) ls[i * LF + 6] = 1e9;
    for (let i = 0; i < NS; i++) ss[i * SF + 6] = 1e9;
    for (let i = 0; i < NB; i++) bs[i * BF + 6] = 1e9;
    for (let i = 0; i < NC; i++) { cs[i * CF + 15] = 9; cs[i * CF + 16] = 1; ch.setMatrixAt(i, ZERO); }
    for (let i = 0; i < ND; i++) dc.setMatrixAt(i, ZERO);
    ch.instanceMatrix.needsUpdate = true; dc.instanceMatrix.needsUpdate = true;
  };

  G.on('init', function () {
    makeRibbons(); makePuffs(); makeChips(); makeDecals(); ready = true; G.resetFx2();
    G.puff = puffFx; G.tracer = tracerFx;                      // 네모 막대 궤적과 점 알갱이 대신 쓴다
    G.fxBullets = true;                                        // 날아가는 총알도 여기서 그린다(shoot.js는 이 표시를 보고 제 막대를 숨긴다)
    /* 사람이 맞은 자리: 피해 숫자가 뜨는 곳에 옷 먼지 */
    const num0 = G.damageNumber;
    G.damageNumber = function (x, y, z, dmg, head) { num0(x, y, z, dmg, head); const l = Math.hypot(P.hx - x, P.hy - y, P.hz - z) || 1; const a = (P.hx - x) / l, b = (P.hy - y) / l, c = (P.hz - z) / l; G.impact(x + a * 0.22, y + b * 0.22, z + c * 0.22, 'cloth', a, b, c); };      // 몸속에 묻히지 않게 쏜 쪽으로 조금 띄운다
    /* 총구 불꽃과 폭발이 둘레를 밝힌다 */
    const bf0 = G.botFlash, ex0 = G.explode;
    G.botFlash = function (x, y, z) { bf0(x, y, z); if (G.flashLight && Math.hypot(x - P.hx, z - P.hz) < 90) G.flashLight(1, x, y, z, 1.6, 1.05, 0.5, 9, 0.07); };
    if (ex0) G.explode = function (x, y, z) {
      ex0(x, y, z);
      const D = Math.hypot(x - P.hx, z - P.hz);
      if (G.flashLight && D < 260) { const q = (1 - 0.4 * (G.nightK || 0)) * (G.opt.softFlash ? 0.4 : 1); G.flashLight(1, x, y + 1.2, z, 2.2 * q, 1.2 * q, 0.5 * q, 17, 0.22); }
      if (D < 160) for (let i = 0, k = Q ? 5 : 10; i < k; i++) { const a = i / k * 6.283 + rnd(), s = 0.05 + rnd() * 0.07; chip(x, y + 0.2, z, Math.cos(a) * (3 + rnd() * 5), 4 + rnd() * 5, Math.sin(a) * (3 + rnd() * 5), s, s * 0.7, s * 0.8, 0.24, 0.2, 0.16, 1.4 + rnd(), G.floorAt(x, z)); }
    };
  });
  G.on('fire', function (id, W) {
    if (!ready || !G.flashLight || !G.getMuzzle) return;
    const q = W && W.quiet < 1 ? 0.25 : 1; G.getMuzzle(cam);
    G.flashLight(0, cam.x, cam.y, cam.z, 1.7 * q, 1.12 * q, 0.55 * q, 10, 0.07);
  });
  G.on('tick', run);
  if (!G.shake) G.shake = function () {};                      // fx3.js가 바꿔 끼운다
})();
