/* 잿빛 고리 · lamp — 등불: 방 안의 전등과 길가의 가로등. 해가 지거나 비가 오면 켜져 둘레를 비추고, 멀리서도 불빛이 보인다. 총에 맞으면 꺼진다.
   빛이 퍼지는 모양(벽 그림자, 창밖으로 새는 빛)은 inlight.js가 G.lamps를 보고 미리 잰다. 여기서는 등을 달고, 밝기를 정하고, 불빛 번짐을 그린다.
   다른 파일은 G.lamp(x, y, z, {r: 닿는 거리(11까지), k: 세기, cool: 형광등, out: 바깥 등})로 등을 단다(섬을 짓는 동안에만) */
(function () {
  'use strict';
  const G = window.G, Q = G.isQuest;
  G.lamps = G.lamps || [];
  G.lampDead = [];                                         // 처음부터 나간 등의 자리 [x, y, z](둘 다 달지 않게)
  G.lampK = 0;                                             // 지금 등불이 얼마나 도드라지는가: 0(맑은 한낮)~1(밤)
  G.lamp = function (x, y, z, o) { const L = Object.assign({ x: x, y: y, z: z, r: 9, k: 1, cool: false, out: false, on: true }, o); L.r = Math.min(11, L.r); L.i = G.lamps.length; G.lamps.push(L);
    G.boxes.push({ x0: x - 0.2, x1: x + 0.2, y0: y - 0.06, y1: y + 0.24, z0: z - 0.2, z1: z + 0.2, lamp: L });      // 총에 맞을 갓(빛을 잴 때는 뺀다)
    return L;
  };

  /* 등이 없는 집과 방에 갓등을 달고, 사람 사는 곳의 길가에 가로등을 세운다. 섬을 다 지은 뒤, 메시로 굳히기 바로 전에 한다 */
  const WILD = { crater: 1, camp: 1, stones: 1, islet: 1, geo: 1, quarry: 1, wind: 1, salt: 1, scrap: 1, grove: 1, fort: 1, cabin: 1 };
  function place() {
    const T = G.TEX, prev = G.tex(T.steel), r = G.mulberry(20261), L = G.lamps, has = (x0, x1, z0, z1, y0, y1) => L.some((l) => l.x > x0 && l.x < x1 && l.z > z0 && l.z < z1 && l.y > y0 && l.y < y1) || G.lampDead.some((l) => l[0] > x0 && l[0] < x1 && l[2] > z0 && l[2] < z1 && l[1] > y0 && l[1] < y1);
    const hang = (x, y, z, big) => {
      const w = G.indoor(true); G.box(x, y - 0.17, z, 0.02, 0.34, 0.02, 0x2a2c30, false);
      G.cyl(x, y - 0.5, z, big ? 0.3 : 0.22, big ? 0.12 : 0.08, 0.17, 7, big ? 0x3f5a52 : [0xc9b27a, 0x5d7488, 0xb8684a, 0xd8d0b8][(r() * 4) | 0]); G.box(x, y - 0.52, z, 0.11, 0.05, 0.11, 0xffe2a8, false); G.indoor(w);
      G.lamp(x, y - 0.56, z, { r: big ? 11 : 9, k: big ? 0.3 : 0.19 });
    };
    const rooms = G.houses.map((H) => ({ cx: H.cx, cz: H.cz, w: H.w, d: H.d, h: H.h, y: H.y })).concat(G.roomLamps ? [] : (G.rooms || []));
    for (const H of rooms) {
      if (!(H.w > 2.2 && H.d > 2.2) || has(H.cx - H.w / 2, H.cx + H.w / 2, H.cz - H.d / 2, H.cz + H.d / 2, H.y, H.y + H.h + 0.5) || r() > 0.68) continue;
      const big = H.h > 4, long = Math.max(H.w, H.d) > 10, n = long ? 2 : 1;
      for (let i = 0; i < n; i++) { const u = long ? (i - 0.5) * Math.max(H.w, H.d) * 0.5 : 0, ax = H.w >= H.d; hang(H.cx + (ax ? u : 0), H.y + H.h - (big ? 0.2 : 0.02), H.cz + (ax ? 0 : u), big); }
    }
    /* 상자를 16 m 칸에 나눠 담아 두고 그 칸의 것만 본다 */
    const cell = new Map(), at = (x, z) => Math.floor((x + 1500) / 16) * 1000 + Math.floor((z + 1500) / 16);
    for (const k of G.boxes) { if (k.y0 > 300 || k.y1 < -50) continue; for (let a = Math.floor((k.x0 + 1499) / 16); a <= Math.floor((k.x1 + 1501) / 16); a++) for (let b = Math.floor((k.z0 + 1499) / 16); b <= Math.floor((k.z1 + 1501) / 16); b++) { const q = a * 1000 + b, l = cell.get(q); if (l) l.push(k); else cell.set(q, [k]); } }
    const blocked = (x, y, z) => { const l = cell.get(at(x, z)); if (l) for (const k of l) if (k.x0 < x + 0.9 && k.x1 > x - 0.9 && k.z0 < z + 0.9 && k.z1 > z - 0.9 && k.y1 > y + 0.2 && k.y0 < y + 5) return true; return false; };
    /* 가로등: 나무 기둥에 휘어진 쇠팔과 갓. 길 가장자리 바깥에 25 m쯤마다 번갈아 선다 */
    G.tex(T.wood);
    const put = []; let n = 0;
    for (const p of G.PATHS) {
      if (p.w < 1.2) continue;
      let left = 9 + r() * 8, side = r() < 0.5 ? 1 : -1;
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
        for (let t = left; t < l; t += 25) {
          const o = p.w + 1.0, x = a[0] + ux * t - uz * o * side, z = a[1] + uz * t + ux * o * side, y = G.heightAt(x, z);
          const near = G.POI.find((q) => !WILD[q.id] && Math.hypot(q.x - x, q.z - z) < Math.min(62, (q.r || q.R || 40) + 12));
          if (!near || y < 1.2 || put.some((q) => Math.hypot(q[0] - x, q[1] - z) < 17) || L.some((q) => q.out && Math.hypot(q.x - x, q.z - z) < 13)) continue;
          if (G.pathD(x, z) < 1.1 || blocked(x, y, z)) continue;      // 다른 길 위, 담·건물에 겹치는 자리
          const ax = uz * side, az = -ux * side, hx = x + ax * 1.15, hz = z + az * 1.15;      // 팔은 길 쪽으로
          G.tex(T.wood); G.cyl(x, y - 0.3, z, 0.11, 0.075, 4.9, 6, 0x6b5a48); G.solid(x - 0.1, x + 0.1, y, y + 4.6, z - 0.1, z + 0.1);
          G.tex(T.steel);
          for (let k = 0; k < 4; k++) { const e = (k + 0.5) / 4, f = Math.sin(e * 1.57); G.box(x + ax * 1.15 * e, y + 4.25 + f * 0.42, z + az * 1.15 * e, 0.05 + Math.abs(ax) * 0.27, 0.05 + (1 - e) * 0.08, 0.05 + Math.abs(az) * 0.27, 0x4a5257, false); }
          G.cyl(hx, y + 4.42, hz, 0.27, 0.07, 0.2, 8, 0x3f5a52); G.box(hx, y + 4.41, hz, 0.13, 0.05, 0.13, 0xffe2a8, false);
          G.lamp(hx, y + 4.3, hz, { r: 11, k: 2.1, out: true }); put.push([x, z]); side = -side; n++;
        }
        left = (25 - ((l - left) % 25)) % 25;
      }
    }
    G.lampPosts = n; G.tex(prev);
  }
  const fin = G.finishStatic;
  G.finishStatic = function () { place(); fin.apply(this, arguments); };

  /* 불빛 번짐: 등마다 점 하나. 벽에 가리면 안 보이고, 멀어도 창 너머로 작은 불빛이 남는다 */
  let pts = null, uK, uFog, aOn;
  function glow() {
    const n = G.lamps.length; if (!n) return;
    const p = new Float32Array(n * 3), c = new Float32Array(n * 4), g = new THREE.BufferGeometry();
    G.lamps.forEach((l, i) => { p[i * 3] = l.x; p[i * 3 + 1] = l.y; p[i * 3 + 2] = l.z; c[i * 4] = l.cool ? 0.85 : 1; c[i * 4 + 1] = l.cool ? 0.93 : 0.72; c[i * 4 + 2] = l.cool ? 1 : 0.4; c[i * 4 + 3] = l.out ? 3.6 : l.cool ? 0.9 : 1.4; });
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); aOn = new THREE.BufferAttribute(c, 4); g.setAttribute('lc', aOn);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, fog: false,
      uniforms: { k: (uK = { value: 0 }), fogF: (uFog = { value: 500 }), px: { value: 600 } },
      vertexShader: ['attribute vec4 lc; uniform float k, fogF, px; varying vec4 vC;', 'void main() {', '  vec4 mv = viewMatrix * vec4(position, 1.0); float d = max(0.5, -mv.z); mv.xyz *= 1.0 - min(0.35, d * 0.3) / d;',
        '  gl_Position = projectionMatrix * mv; float s = px * lc.a * (0.9 + d * 0.006) / d; gl_PointSize = clamp(s, 2.0, 240.0);',
        '  vC = vec4(lc.rgb, k * exp(-d * 1.1 / fogF) * min(1.0, 0.35 + s * 0.05) * step(0.01, lc.a)); if (vC.a < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);', '}'].join('\n'),
      fragmentShader: ['varying vec4 vC;', 'void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q); if (r > 1.0) discard; float a = 1.0 - r; float h = a * a * (0.3 + a * 0.5) + smoothstep(0.1, 0.0, r) * 1.5;',
        '  gl_FragColor = vec4(vC.rgb * h * vC.a, 0.0); }'].join('\n')
    });
    pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6; pts.matrixAutoUpdate = false; G.scene.add(pts); G.lampPts = pts;
    pts.onBeforeRender = (R, s, cam) => { const h = R.xr.isPresenting ? 1700 : R.domElement.height; m.uniforms.px.value = h * 0.42 * cam.projectionMatrix.elements[5]; };
  }

  /* 날씨마다 등불의 세기 */
  function level() {
    const S = (G.SKIES && G.SKIES[G.skyIdx]) || null; if (!S) return 0;
    return S.night ? 1 : S.sun[1] < 0.24 ? 0.6 : S.rain ? 0.5 : S.drizzle || S.sun[1] < 0.3 ? 0.4 : S.cover > 0.25 ? 0.3 : 0.12;
  }
  /* 등이 깨진다. 여럿이 할 때는 깬 사람이 알린다(remote면 남이 깬 것) */
  G.lampBreak = function (i, remote) {
    const l = G.lamps[i]; if (!l || !l.on) return;
    l.on = false; if (aOn) { aOn.array[i * 4 + 3] = 0; aOn.needsUpdate = true; }
    if (G.inLight) G.inLight.relight(l.x, l.z, l.r);
    const d = Math.hypot(l.x - G.player.hx, l.z - G.player.hz);
    if (d < 90 && G.audio && G.audio.glass) G.audio.glass(d, G.panTo ? G.panTo(l.x, l.z) : 0);
    if (!remote && G.net && G.net.inGame && G.net.inGame()) { if (G.netOut) G.netOut('lamp', { i: i }); else G.net.send({ t: 'lamp', i: i }); }
  };
  /* 총알이 갓에 맞으면 깨진다 */
  function hookHits() {
    const im = G.impact; if (!im) return;
    G.impact = function (x, y, z) {
      if (y > 1) for (const l of G.lamps) if (l.on && Math.abs(l.x - x) < 0.4 && Math.abs(l.z - z) < 0.4 && Math.abs(l.y + 0.1 - y) < 0.4) { G.lampBreak(l.i); return im(x, y, z, 'glass'); }
      return im.apply(this, arguments);
    };
  }
  /* 새 판에는 모두 고쳐져 있다 */
  G.lampReset = function () { let n = 0; for (const l of G.lamps) if (!l.on) { l.on = true; n++; if (aOn) aOn.array[l.i * 4 + 3] = l.out ? 3.6 : l.cool ? 0.9 : 1.4; if (G.inLight) G.inLight.relight(l.x, l.z, l.r); } if (n && aOn) aOn.needsUpdate = true; };
  G.on('init', () => {
    glow(); hookHits();
    if (G.netOn) { if (G.netType) G.netType('lamp', { i: 'i:0:5000' }); G.netOn('lamp', (d) => G.lampBreak(d.i, true)); } else if (G.net && G.net.handlers) G.net.handlers.lamp = (d) => G.lampBreak(d.i, true);
  });
  G.on('match', G.lampReset);
  /* 방 안의 바탕 밝기(kitmesh.js의 G.roomLit)도 하늘을 따라간다: 밤에는 등이나 창빛이 없으면 어둑하고 푸르스름하다 */
  let room0 = null, room = 0.85;
  function roomBase() {
    const S = (G.SKIES && G.SKIES[G.skyIdx]) || null, R = G.roomLit; if (!S || !R) return;
    if (!room0) room0 = R.value.clone();
    const k = S.night ? 0.22 : S.sun[1] < 0.24 ? 0.5 : S.rain ? 0.52 : S.drizzle ? 0.62 : S.cover > 0.25 ? 0.72 : 0.85;
    room += (k - room) * 0.05; const n = G.clamp((0.5 - room) / 0.28, 0, 1);
    R.value.set(room0.x * room * (1 - 0.22 * n), room0.y * room, room0.z * room * (1 + 0.42 * n));
  }
  G.on('tick', () => {
    const k = level(); G.lampK += (k - G.lampK) * 0.05; if (Math.abs(k - G.lampK) < 0.004) G.lampK = k;
    roomBase();
    if (!pts) return;
    pts.visible = G.lampK > 0.2; uK.value = Math.min(1, (G.lampK - 0.15) * 1.25); const f = G.scene.fog; if (f) uFog.value = f.far || 500;
  });
})();
