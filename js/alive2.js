/* 잿빛 고리 · alive2 — 둘레를 떠다니는 작은 것들: 나비, 잠자리, 박쥐, 바람에 구르는 낙엽과 종이, 물 위로 뛰는 물고기.
   플레이어 둘레의 칸마다 무엇이 있는지는 위치로 정해져 있고(같은 풀밭에는 늘 나비가 있다), 12 m쯤 움직일 때마다 가까운 칸만 다시 채운다.
   날아다니는 길과 날갯짓은 정점 셰이더가 시각으로 계산한다. 모두 그리기 한 번.
   나비·잠자리는 맑은 낮에만, 박쥐는 밤과 저녁에, 낙엽과 종이는 바람이 불 때만 구른다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, Q = !!G.isQuest, A = G.alive;
  if (!A) return;
  const hr = A.hr, NM = Q ? 26 : 56, F = (A.flutter = {}), rgb = (c) => G.hexRGB(c);
  let mesh = null, a = null, b = null, c = null, n = 0, px = 1e9, pz = 1e9, wait = 0, mode = -1;
  const fish = [];

  /* 한 마리의 그물: 날개 둘(앞뒤 두 조각씩), 가는 몸, 물고기 몸. pt 0 몸, 1 날개, 2 물고기 */
  function geometry() {
    const p = [], q = [], t = (u, v, w, k) => { for (const e of [u, v, w]) { p.push(e[0], e[1], e[2]); q.push(k); } };
    for (const s of [-1, 1]) { t([s * 0.04, 0, 0.1], [s * 1, 0, 0.72], [s * 0.9, 0, 0.02], 1); t([s * 0.04, 0, 0.1], [s * 0.9, 0, 0.02], [s * 0.04, 0, -0.1], 1); t([s * 0.04, 0, 0], [s * 0.72, 0, -0.12], [s * 0.5, 0, -0.75], 1); }
    t([0.05, 0.02, 0.55], [-0.05, 0.02, 0.55], [0, 0.02, -0.6], 0); t([0, 0.07, 0.5], [0, -0.05, 0.5], [0, 0.02, -0.6], 0);
    t([0, 0, 1], [0, 0.3, 0.25], [0, -0.3, 0.2], 2); t([0, 0.3, 0.25], [0, 0, -0.6], [0, -0.3, 0.2], 2); t([0, 0, -0.5], [0, 0.3, -1], [0, -0.3, -1], 2);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('pt', new THREE.Float32BufferAttribute(q, 1));
    a = new THREE.InstancedBufferAttribute(new Float32Array(NM * 4), 4); b = new THREE.InstancedBufferAttribute(new Float32Array(NM * 4), 4); c = new THREE.InstancedBufferAttribute(new Float32Array(NM * 3), 3);
    g.setAttribute('ia', a); g.setAttribute('ib', b); g.setAttribute('ic', c); g.instanceCount = 0; return g;
  }
  /* ia: 자리, 갈래(0 나비 1 잠자리 2 박쥐 3 낙엽·종이 4 물고기). ib: 어긋남, 크기, 땅의 기울기 x·z(물고기는 뛰는 쪽) */
  const VS = ['#include <common>', 'attribute vec4 ia, ib; attribute vec3 ic; attribute float pt; uniform vec4 alW, alV; varying vec3 vIc;',
    'float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }',
    'vec3 alPath(float t) { float K = ia.w, h = ib.x * 40.0; vec3 p = ia.xyz;',
    ' if (K < 0.5) return p + vec3(sin(t * 0.31 + h) * 2.6 + sin(t * 1.13 + h * 3.0) * 0.6, 1.05 + 0.35 * sin(t * 0.9 + h) + 0.13 * sin(t * 4.3 + h * 2.0), cos(t * 0.27 + h * 2.0) * 2.6 + cos(t * 1.31 + h) * 0.6);',
    ' if (K < 1.5) { float u = t / 1.5 + ib.x * 9.0, i = floor(u), f = smoothstep(0.0, 0.3, fract(u)); vec3 m = vec3(h1(i + h) - 0.5, h1(i * 1.7 + h) * 0.35, h1(i * 2.3 + h) - 0.5), o = vec3(h1(i + 1.0 + h) - 0.5, h1((i + 1.0) * 1.7 + h) * 0.35, h1((i + 1.0) * 2.3 + h) - 0.5); return p + mix(m, o, f) * vec3(5.5, 1.6, 5.5) + vec3(0.0, 0.55 + 0.02 * sin(t * 9.0), 0.0); }',
    ' if (K < 2.5) { float s = t * 0.8 + h + 0.7 * sin(t * 0.53 + h); return p + vec3(cos(s) * 7.0 + sin(t * 2.1 + h) * 1.1, 1.3 * sin(t * 1.3 + h) + 0.5 * sin(t * 3.7), sin(s * 1.31) * 6.0 + cos(t * 1.7 + h) * 1.1); }',
    ' return p; }'].join('\n');
  const MOVE = [
    'float K = ia.w, t = alW.x, w = alW.y, h = ib.x * 40.0, s = ib.y; vec3 q = position, C, nn = vec3(0.0, 1.0, 0.0); vIc = ic;',
    'if (K < 2.5) { C = alPath(t); vec3 v = alPath(t + 0.12) - C; float yaw = atan(v.x, v.z), fl, sp = length(v) / 0.12;',
    ' if (K < 0.5) fl = 0.25 + 1.05 * abs(sin(t * 8.5 + h)) * smoothstep(-0.5, 0.1, sin(t * 0.9 + h * 2.0)) ; else if (K < 1.5) { fl = 0.12 * sin(t * 70.0 + h); if (pt > 0.5) { q.z *= 0.32; q.x *= 1.25; } else { q.z *= 1.5; q.y *= 1.2; } } else { fl = 0.15 + 0.85 * sin(t * 26.0 + h); q.z *= 0.75; if (pt > 0.5) { q.x *= 1.2; vIc *= 0.8; } else q *= vec3(2.0, 2.0, 0.8); }',
    ' if (pt > 1.5) q = vec3(0.0); else if (pt > 0.5) { float x = abs(q.x); nn = vec3(-sign(q.x) * sin(fl), cos(fl), 0.0); q = vec3(sign(q.x) * x * cos(fl), x * sin(fl) + q.y, q.z); } else vIc *= 0.35;',
    ' float cy = cos(yaw), sy = sin(yaw); q = vec3(q.x * cy + q.z * sy, q.y + clamp(v.y, -0.3, 0.3) * q.z, -q.x * sy + q.z * cy); nn = vec3(nn.x * cy, nn.y, -nn.x * sy);',
    ' vec2 e = C.xz - cameraPosition.xz; float el = length(e); if (K < 1.5) { C.xz += e / max(el, 0.05) * smoothstep(2.0, 0.3, el) * 1.2; C.y += smoothstep(2.0, 0.3, el) * 0.5; }',
    '} else if (K < 3.5) { float L = 15.0, r = 0.05 + 0.05 * h1(h), u = fract(alV.x * r + ib.x), k = (u - 0.5) * L, o = alV.x * (2.0 + 3.0 * h1(h + 2.0)); vec2 D = alW.zw, S = vec2(-D.y, D.x); vec2 m = D * k + S * (sin(u * 9.0 + h) * 0.9);',
    ' C = ia.xyz + vec3(m.x, m.x * ib.z + m.y * ib.w + 0.05 + abs(sin(o * 0.7)) * (0.06 + 0.4 * w * h1(h + 5.0)), m.y); if (pt < 0.5 || pt > 1.5) q = vec3(0.0); else { q.y = q.x * q.x * 0.35; float ca = cos(o), sa = sin(o), cb = cos(o * 0.63 + h), sb = sin(o * 0.63 + h); q = vec3(q.x, q.y * ca - q.z * sa, q.y * sa + q.z * ca); q = vec3(q.x * cb + q.z * sb, q.y, -q.x * sb + q.z * cb); nn = normalize(vec3(0.2 * cb, abs(ca) + 0.2, 0.3 * sa)); }',
    ' s *= smoothstep(0.0, 0.08, u) * smoothstep(1.0, 0.92, u) * smoothstep(0.12 + 0.25 * h1(h + 9.0), 0.3 + 0.25 * h1(h + 9.0), w);',
    '} else { float T = 24.0 + 40.0 * ib.x, e = fract(t / T + ib.x * 5.0) * T, vy = 3.6 - 9.0 * e; if (pt < 1.5 || e > 0.82) q = vec3(0.0); vec2 D = vec2(ib.z, ib.w); C = ia.xyz + vec3(D.x * e * 1.7, 3.6 * e - 4.5 * e * e - 0.05, D.y * e * 1.7); q.x += sin(t * 30.0) * 0.12 * q.z * step(q.z, 0.0); float p = atan(vy, 1.9), cp = cos(p), sp = sin(p); q = vec3(q.x, q.y * cp + q.z * sp, q.z * cp - q.y * sp); q = vec3(q.x * D.y + q.z * D.x, q.y, -q.x * D.x + q.z * D.y); nn = normalize(vec3(D.y, 0.7, -D.x)); }',
    'vec3 alP = C + q * s; objectNormal = nn;'].join('\n');
  function material() {
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.alW = A.uW; sh.uniforms.alV = A.uV;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', VS).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + MOVE).replace('#include <begin_vertex>', 'vec3 transformed = alP;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIc;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vIc;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.18;');
    };
    return m;
  }

  function add(x, y, z, k, ph, s, u, v, col) {
    if (n >= NM) return; const i = n++; a.array[i * 4] = x; a.array[i * 4 + 1] = y; a.array[i * 4 + 2] = z; a.array[i * 4 + 3] = k; b.array[i * 4] = ph; b.array[i * 4 + 1] = s; b.array[i * 4 + 2] = u; b.array[i * 4 + 3] = v; c.array[i * 3] = col[0]; c.array[i * 3 + 1] = col[1]; c.array[i * 3 + 2] = col[2];
  }
  const WING = [0xe8e2cc, 0xd9b23a, 0x4a7ab0, 0xc8742a, 0xe8e2cc, 0x7a8f4a].map(rgb), DRAG = [0x3f7f8f, 0x8a3f2a, 0x4a5f9a].map(rgb), BAT = rgb(0x2a2420), LEAF = [0x8a6a2c, 0x7a4a22, 0x5f6a2a, 0x9a7f3a].map(rgb), PAPER = [0xd8d2c2, 0xc9b98f, 0xb8c0c2].map(rgb), CIN = [0x55504c, 0x3f3b39].map(rgb), FISH = [0x9fb0ba, 0x7f97a4].map(rgb);
  const FLOW = { meadow: 0.44, field: 0.36, dry: 0.26, marsh: 0.24, pine: 0.14 };
  /* 플레이어 둘레 R m 안의 C m 칸을 돌며 fn(x, z, 그 칸의 난수) */
  function cells(C, R, seed, fn) {
    const i0 = Math.floor((P.hx - R) / C), i1 = Math.floor((P.hx + R) / C), j0 = Math.floor((P.hz - R) / C), j1 = Math.floor((P.hz + R) / C);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const x = (i + hr(i, j + seed)) * C, z = (j + hr(j, i + seed + 9)) * C; if ((x - P.hx) * (x - P.hx) + (z - P.hz) * (z - P.hz) < R * R) fn(x, z, hr(i + seed, j * 3 + 1), hr(j + seed, i * 5 + 2)); }
  }
  const fresh = (x, z) => G.biome(x, z) === 'marsh' || (G.riverD && G.riverD(x, z) < 12) || Math.hypot((x - 212) / 98, (z - 118) / 80) < 1;
  function refill() {
    px = P.hx; pz = P.hz; n = 0; fish.length = 0;
    const W = A.W, wet = W.rain > 0.25, dark = W.night > 0.5, eve = dark || W.dusk > 0.5, day = !dark && !wet && W.storm < 0.4; let k = 0;
    if (day) {
      k = 0; cells(9, Q ? 17 : 27, 700, (x, z, h, g) => { const y = G.heightAt(x, z); if (k >= (Q ? 7 : 16) || y < 1 || h > (FLOW[G.biome(x, z)] || 0) || G.floorAt(x, z) > y + 0.1 || G.under && G.under(x, z, 1)) return; const m = 1 + (g * 2.4 | 0); for (let i = 0; i < m; i++) { add(x + i * 0.7, y, z - i * 0.5, 0, (h * 7 + i * 0.37) % 1, 0.062 + 0.03 * g, 0, 0, WING[(g * 61 + i) % 6 | 0]); k++; } });
      k = 0; cells(11, Q ? 16 : 26, 720, (x, z, h, g) => { const y = G.heightAt(x, z); if (k >= (Q ? 4 : 9) || y < -1.5 || y > 2.2 || h > 0.55 || !fresh(x, z)) return; add(x, Math.max(y, 0) + 0.65, z, 1, g, 0.09, 0, 0, DRAG[(g * 37) % 3 | 0]); k++; });
    }
    if (eve && !wet) { k = 0; cells(38, Q ? 45 : 70, 740, (x, z, h, g) => { const y = G.heightAt(x, z); if (k >= (Q ? 3 : 7) || y < 0.6 || h > 0.62) return; for (let i = 0; i < 1 + (g > 0.5); i++) { add(x + i * 3, y + 6.2 + g * 2.6, z, 2, (h + i * 0.41) % 1, 0.24, 0, 0, BAT); k++; } }); }
    k = 0; cells(13, Q ? 18 : 30, 760, (x, z, h, g) => {
      const y = G.heightAt(x, z); if (k >= (Q ? 6 : 14) || y < 0.9 || G.floorAt(x, z) > y + 0.3) return; const bi = G.biome(x, z), town = G.flatW(x, z) > 0.3, ash = bi === 'ash';
      if (h > (town ? 0.5 : ash ? 0.5 : bi === 'pine' ? 0.6 : bi === 'beach' ? 0.1 : 0.32)) return;
      const sx = (G.heightAt(x + 4, z) - G.heightAt(x - 4, z)) / 8, sz = (G.heightAt(x, z + 4) - G.heightAt(x, z - 4)) / 8; if (Math.abs(sx) + Math.abs(sz) > 0.5) return;
      const L = town && g < 0.55 ? PAPER : ash ? CIN : LEAF; add(x, y, z, 3, (h * 9 + g) % 1, town && g < 0.55 ? 0.085 : 0.045 + 0.02 * g, sx, sz, L[(g * 91 | 0) % L.length]); k++;
    });
    k = 0; cells(34, Q ? 45 : 75, 780, (x, z, h, g) => { const y = G.heightAt(x, z); if (k >= (Q ? 3 : 5) || y > -1.1 || y < -9 || h > 0.5 || !A.free(x - 1.5, x + 1.5, z - 1.5, z + 1.5, -0.5, 2)) return; const t = h * 12.6; add(x, 0, z, 4, g, 0.17 + 0.1 * h, Math.sin(t), Math.cos(t), FISH[k % 2]); fish.push({ x: x, z: z, g: g, dx: Math.sin(t), dz: Math.cos(t), i: -1, up: 0 }); k++; });
    mesh.geometry.instanceCount = n; mesh.visible = n >= (Q ? 3 : 1); a.needsUpdate = b.needsUpdate = c.needsUpdate = true;
  }
  /* 뛰어오를 때와 떨어질 때의 물 튐과 소리: 셰이더와 같은 식으로 시각을 잰다 */
  function splash(f, dt) {
    const T = 24 + 40 * f.g, u = A.W.t / T + f.g * 5, i = Math.floor(u), e = (u - i) * T; void dt;
    if (f.i < 0) { f.i = i; f.up = 2; return; }
    if (i !== f.i) { f.i = i; f.up = 0; }
    if (f.up === 0) { f.up = 1; if (G.splash) G.splash(f.x, f.z, 0.35); }
    else if (f.up === 1 && e > 0.79) { f.up = 2; const x = f.x + f.dx * 1.35, z = f.z + f.dz * 1.35, d = Math.hypot(x - P.hx, z - P.hz); if (G.splash) G.splash(x, z, 0.5); G.aliveLog('fish', x, z); if (d < 60 && G.audio.play) G.audio.play('plop', 0.5, 7, 60, d, { x: x, y: 0, z: z }, 3, 'beast', 3); }
  }
  G.on('init', function () { mesh = new THREE.Mesh(geometry(), material()); mesh.frustumCulled = false; mesh.visible = false; mesh.name = 'alive:flutter'; G.scene.add(mesh); F.mesh = mesh; });
  G.on('match', function () { px = 1e9; });
  G.on('tick', function (dt) {
    if (!mesh) return;
    for (let i = 0; i < fish.length; i++) splash(fish[i], dt);
    if ((wait -= dt) > 0) return; wait = 0.5;
    const W = A.W, m = (W.rain > 0.25 ? 1 : 0) + (W.night > 0.5 ? 2 : 0) + (W.dusk > 0.5 ? 4 : 0) + (W.storm > 0.4 ? 8 : 0);
    if (m !== mode || Math.abs(P.hx - px) + Math.abs(P.hz - pz) > (Q ? 8 : 12)) { mode = m; refill(); }
  });
  F.stats = () => { const o = {}; for (let i = 0; i < n; i++) { const k = ['나비', '잠자리', '박쥐', '낙엽', '물고기'][a.array[i * 4 + 3]]; o[k] = (o[k] || 0) + 1; } return { calls: mesh && mesh.visible ? 1 : 0, tris: n * 11, n: n, kinds: o }; };
  F.refill = refill;
})();
