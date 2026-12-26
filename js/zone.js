/* 잿빛 고리 · zone — 재 폭풍: 안전 구역이 여덟 번 줄어든다 */
(function () {
  'use strict';
  const G = window.G;
  /* wait: 수축 전 대기(초), shrink: 줄어드는 시간(초), r: 줄어든 뒤 반지름(m), dps: 폭풍 속 초당 피해 */
  /* 처음 원은 섬 전체(반지름 1,250 m). 첫 수축은 초속 5.5 m쯤이라 뛰면 겨우 따돌리고, 차를 타면 넉넉하다. 한 판은 길어야 14분 남짓 */
  const R0 = 1250;
  const PH = [
    { wait: 150, shrink: 110, r: 640, dps: 0.8 }, { wait: 90, shrink: 80, r: 360, dps: 1.4 }, { wait: 70, shrink: 60, r: 200, dps: 2.2 }, { wait: 50, shrink: 45, r: 110, dps: 3.5 },
    { wait: 40, shrink: 35, r: 58, dps: 5 }, { wait: 30, shrink: 28, r: 28, dps: 7 }, { wait: 22, shrink: 22, r: 11, dps: 9 }, { wait: 15, shrink: 18, r: 1, dps: 12 }
  ];
  G.ZONE_PHASES = PH;
  const Z = (G.zone = { cx: 0, cz: 0, r: R0, r0: R0, ncx: 0, ncz: 0, nr: PH[0].r, phase: 0, state: 'wait', t: PH[0].wait, dps: PH[0].dps, fx: 0, fz: 0, fr: R0, acc: 0 });
  const ashCol = new THREE.Color(0x826450);                    // 폭풍 속 공기의 색(밤에는 그만큼 어두워진다)
  let wall, sigP = 0, sigS = 'wait';

  /* 그 원 안에서 걸어 다닐 수 있는 땅의 비율(바다·호수·절벽을 뺀다) */
  function landK(x, z, r) {
    let n = 0;
    for (let i = 0; i < 24; i++) {
      const a = i * 2.39996, d = r * Math.sqrt((i + 0.5) / 24), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, h = G.heightAt(px, pz);
      if (h > 0.6 && Math.abs(G.heightAt(px + 4, pz) - h) + Math.abs(G.heightAt(px, pz + 4) - h) < 4.4) n++;
    }
    return n / 24;
  }
  /* 다음 구역: 지금 원 안에 완전히 들어가고, 싸울 땅이 넉넉한 곳(뒤로 갈수록 까다롭게 고른다: 마지막 원이 바다나 절벽에 걸리지 않게) */
  function pickNext() {
    const nr = PH[Z.phase].r, want = [0.72, 0.8, 0.86, 0.9, 0.95, 0.98, 1, 1][Z.phase];
    let best = -1;
    Z.nr = nr; Z.ncx = Z.cx; Z.ncz = Z.cz;
    for (let i = 0; i < 48; i++) {
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * Math.min(Z.phase ? 1e9 : 460, Math.max(0, Z.r - nr) * 0.92);
      const x = Z.cx + Math.cos(a) * d, z = Z.cz + Math.sin(a) * d;
      if (G.heightAt(x, z) < 1.5) continue;
      const k = landK(x, z, Math.max(nr, 14));
      if (k > best) { best = k; Z.ncx = x; Z.ncz = z; }
      if (k >= want) return;
    }
  }
  G.resetZone = function () {
    Z.cx = 0; Z.cz = 0; Z.r = R0; Z.phase = 0; Z.state = 'wait'; Z.t = Z.total = PH[0].wait; Z.dps = PH[0].dps; Z.acc = 0;
    sigP = 0; sigS = 'wait';
    pickNext();
  };
  G.outsideZone = function (x, z) { const dx = x - Z.cx, dz = z - Z.cz; return dx * dx + dz * dz > Z.r * Z.r; };
  G.zoneText = function () {
    const s = Math.max(0, Math.ceil(Z.t)), mm = (s / 60) | 0, ss = ('0' + (s % 60)).slice(-2);
    if (Z.state === 'done') return '마지막 구역';
    const d = G.state === 'play' && G.player.alive ? G.nextZoneDist() : 0;      // 다음 구역 밖에 있으면 얼마나 가야 하는지도 적는다
    return (Z.state === 'wait' ? '수축까지 ' : '수축 중 ') + mm + ':' + ss + (d > 0 ? ' · 다음 원 ' + Math.ceil(d) + ' m' : '');
  };
  /* 내 자리에서 다음 안전 구역 가장자리까지(m). 이미 그 안이면 0 */
  G.nextZoneDist = function () {
    const P = G.player;
    return Z.state === 'done' ? 0 : Math.max(0, Math.hypot(P.hx - Z.ncx, P.hz - Z.ncz) - Z.nr);
  };
  /* 마지막 단계가 시작될 때까지 남은 시간(초). 화산탄 낙하가 마지막 구역에 걸치지 않게 할 때 쓴다 */
  G.zoneLeft = function () {
    const L = PH.length - 1;
    if (Z.phase >= L) return 0;
    let s = Math.max(0, Z.t) + (Z.state === 'wait' ? PH[Z.phase].shrink : 0);
    for (let i = Z.phase + 1; i < L; i++) s += PH[i].wait + PH[i].shrink;
    return s;
  };

  /* ── 폭풍의 벽 ── 하늘까지 솟은 재 구름 앞머리. 원통 두 겹(헤드셋은 한 겹)에 셰이더로 뭉게뭉게 말려 오르는 재, 울퉁불퉁한 꼭대기, 땅을 훑는 흙먼지, 속에서 번쩍이는 번개를 그린다.
     무늬는 세계 자리에 박혀 있어서 벽이 좁혀 와도 늘어지거나 튀지 않는다. 안개에 다 묻히지는 않아서 섬 반대쪽에서도 벽이 어디인지 보인다.
     가까운 벽의 아랫부분은 사람이 비쳐 보일 만큼 옅다(경계에서 싸울 때 한쪽만 안 보이는 일이 없게). 폭풍 속에서 돌아보면 안전한 쪽이 환한 장막으로 보인다.
     색 구분 보정을 켜면 벽 아래쪽에 흰 빗금이 비친다(지도에서도 폭풍은 빗금이다) */
  const Q = !!G.isQuest;
  let wallB, W, streak, SU, veil, DU, sv = 0, wk = 0, ltT = 4, ltA = 0, thT = 0, duT = 0, ftT = 0;
  const LT = new THREE.Vector4(0, 0, 0, 0), off = new THREE.Vector3(), clearC = new THREE.Color(), tmpC = new THREE.Color();
  function wallMat(back) {
    const E = G.env, two = !Q;
    const un = E.uni(Object.assign({}, W, { gap: { value: back ? 1 : 0 } }));
    return new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, uniforms: un,
      vertexShader: (two ? '' : 'uniform sampler2D eMap, eNse; uniform vec4 eW; varying vec4 vB;\n') + 'uniform vec4 eZ; uniform vec3 wP; uniform float gap; varying vec3 vW; varying vec2 vR;\nvoid main() { float r = eZ.z + gap * (16.0 + eZ.z * 0.035), h = wP.y * (1.0 + gap * 0.16); vR = position.xz; vW = vec3(eZ.x + position.x * r, position.y * h - 6.0, eZ.y + position.z * r); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999);'
        + (two ? '' : '\n  vec2 u = vW.xz * 0.0013 + vec2(0.0, vW.y * 0.0013); vB = vec4(texture2D(eNse, u + eW.y * 0.0004).rgb, max(texture2D(eMap, vW.xz / ' + E.size.toFixed(1) + ' + 0.5).x, 0.0));') + ' }',      // 헤드셋은 큰 모양과 땅 높이를 꼭짓점에서 읽어 점마다 하는 일을 줄인다
      fragmentShader: [
        (two ? '' : 'varying vec4 vB; ') + 'uniform sampler2D eMap, eNse; uniform vec4 eZ, eW, lt; uniform vec3 wP, eL, eSun, clearC; uniform float gap; varying vec3 vW; varying vec2 vR;', E.fog(),
        /* 헤드셋: 두 방향 가운데 보이는 쪽만 읽고, 바뀌는 좁은 띠에서만 둘을 섞는다 */
        two ? '' : 'vec4 bi(vec2 a, vec2 b, float w, float s, vec2 o, vec2 gx, vec2 gy) { gx *= s; gy *= s; vec4 r = vec4(0.0); if (w < 0.99) r = textureGrad(eNse, b * s + o, gx, gy) * (w < 0.01 ? 1.0 : 1.0 - w); if (w > 0.01) r += textureGrad(eNse, a * s + o, gx, gy) * (w > 0.99 ? 1.0 : w); return r; }',
        'void main() {',
        '  vec3 v = vW - cameraPosition, L = mix(vec3(dot(eL, vec3(0.3, 0.59, 0.11))), eL, 0.45); float dist = length(v), up = clamp(vW.y / wP.y, 0.0, 1.2), t = eW.y; vec2 nn = normalize(vR), tn = vec2(-nn.y, nn.x);',
        two ? '  float ab = vW.y - max(texture2D(eMap, vW.xz / ' + E.size.toFixed(1) + ' + 0.5).x, 0.0);' : '  float ab = vW.y - vB.w; if (up > (0.5 + 0.5 * vB.r) * 1.68) discard;',
        /* 무늬 자리: 벽이 향한 쪽에 따라 동서면이나 남북면에서 입힌다. 큰 뭉치(80 m)와 잔 뭉치(20 m)가 서로 다른 빠르기로 말려 오르며 옆으로 흐른다 */
        '  vec2 ua = vec2(vW.z + t * 6.0, vW.y) + gap * 137.0, ub = vec2(vW.x - t * 6.0, vW.y) + gap * 137.0, u1 = vec2(0.0, -t * 0.011), u2 = vec2(t * 0.013, -t * 0.045), li = vec2(0.012 * dot(tn, eSun.xz), 0.03); float bx = nn.x * nn.x;',
        two ? ['  float bw = smoothstep(0.4, 0.6, bx); vec4 w0 = mix(texture2D(eNse, ub * 0.0013), texture2D(eNse, ua * 0.0013), bw); vec2 wp = (w0.rb - 0.5) * 0.12, la = vec2(li.x * sign(tn.y), li.y), lb = vec2(li.x * sign(tn.x), li.y);',
          '  vec4 a0 = mix(texture2D(eNse, ub * 0.0027 + wp + u1), texture2D(eNse, ua * 0.0027 + wp + u1), bw), a1 = mix(texture2D(eNse, ub * 0.0027 + wp + u1 + lb), texture2D(eNse, ua * 0.0027 + wp + u1 + la), bw); vec2 w2 = (a0.rb - 0.5) * 0.085;',
          '  vec4 a2 = mix(texture2D(eNse, ub * 0.0105 + w2 + u2), texture2D(eNse, ua * 0.0105 + w2 + u2), bw), a3 = mix(texture2D(eNse, ub * 0.0105 + w2 + u2 + vec2(0.0, 0.035)), texture2D(eNse, ua * 0.0105 + w2 + u2 + vec2(0.0, 0.035)), bw);'].join('\n')
          : ['  float bw = smoothstep(0.44, 0.56, bx); vec2 gx = vec2(length(dFdx(vW.xz)), abs(dFdx(vW.y))), gy = vec2(length(dFdy(vW.xz)), abs(dFdy(vW.y))); vec4 w0 = vB; vec2 wp = (w0.rb - 0.5) * 0.12;',
          '  vec4 a0 = bi(ua, ub, bw, 0.0027, wp + u1, gx, gy), a1 = bi(ua, ub, bw, 0.0027, wp + u1 + vec2(0.0, 0.03), gx, gy), a2 = bi(ua, ub, bw, 0.0105, (a0.rb - 0.5) * 0.085 + u2, gx, gy), a3 = mix(vec4(0.56), a2, 0.45);'].join('\n'),
        /* 가까이 서면 큰 뭉치가 흐릿하게 늘어져 보인다: 3~8 m짜리 잔 덩이를 더한다 */
        two ? '  float fine = 0.0; if (dist < 170.0) { vec2 u3 = vec2(t * 0.05, -t * 0.13) + (a2.rb - 0.5) * 0.16; vec4 a4 = mix(texture2D(eNse, ub * 0.036 + u3), texture2D(eNse, ua * 0.036 + u3), bw); fine = ((a4.g - 0.56) * 0.75 + (a4.b - 0.5) * 0.3) * (1.0 - smoothstep(60.0, 170.0, dist)); }' : '  float fine = 0.0; if (dist < 80.0) fine = (bi(ua, ub, bw, 0.036, vec2(t * 0.05, -t * 0.13) + (a2.rb - 0.5) * 0.16, gx, gy).g - 0.56) * 0.85 * (1.0 - smoothstep(35.0, 80.0, dist));',
        '  float n = a0.g * 0.6 + a2.g * 0.3 + w0.r * 0.2 + fine * 0.35, lit = clamp(0.3 + (a0.g - a1.g) * 1.9 + (a2.g - a3.g) * 0.9 + fine * 0.9 + (n - 0.55) * 0.7 + up * 0.25, 0.0, 1.0);',
        /* 짙기: 꼭대기는 구름처럼 들쭉날쭉하고, 땅에 닿는 곳에는 흙먼지가 깔린다 */
        '  float top = 0.5 + 0.5 * w0.r, a = smoothstep(1.0, 0.6, up / top + (0.6 - n) * 1.1) * (0.9 + 0.15 * n);',
        '  float dust = exp(-max(ab, 0.0) / 7.0) * smoothstep(0.25, 0.8, a2.g * 0.7 + a0.r * 0.5), low = smoothstep(16.0, 3.0, ab), nearK = smoothstep(30.0, 230.0, dist);',
        '  a = max(a, dust); a *= mix(0.97, mix(0.46, 0.9, nearK), low); a *= smoothstep(1.5, 16.0, dist) * wP.x; a = max(a, smoothstep(1.5, 0.25, ab) * (0.45 + 0.5 * a2.g) * smoothstep(1.0, 6.0, dist) * wP.x * (1.0 - gap)); if (gap > 0.5) a *= 0.8;',
        /* 색: 위는 잿빛, 아래는 흙빛. 뭉치의 윗면이 밝고 밑은 어둡다. 발치는 불씨 빛으로 은은하게 밝다 */
        '  vec3 c = mix(vec3(0.058, 0.047, 0.043), mix(vec3(0.4, 0.29, 0.21), vec3(0.4, 0.365, 0.335), smoothstep(0.08, 0.7, up)), lit) * L; c = mix(c, vec3(0.42, 0.31, 0.215) * L * (0.6 + 0.7 * a2.g), dust * 0.75);',
        '  c += vec3(0.95, 0.34, 0.09) * exp(-max(ab, 0.0) / 3.2) * (0.16 + 0.5 * a2.g * a2.g) * (0.75 + 0.25 * sin(t * 2.3 + a0.r * 30.0)) * (1.0 - gap);',
        /* 번개: 구름 속이 환해지고 벽을 타고 갈라진 빛줄기가 내려온다 */
        '  if (lt.w > 0.0) { vec3 q = vW - lt.xyz; float du = dot(vW.xz - lt.xz, tn), g = exp(-dot(q, q) / 5200.0); c += vec3(0.62, 0.78, 1.25) * g * lt.w * (0.25 + 1.1 * n * n) * 2.2; a = max(a, g * lt.w * 0.7);',
        '    if (g > 0.02 && gap < 0.5) { float o = (texture2D(eNse, vec2(lt.x * 0.017, vW.y * 0.0042)).r - 0.5) * 70.0 + (texture2D(eNse, vec2(lt.z * 0.013, vW.y * 0.021)).b - 0.5) * 17.0, bw2 = 0.35 + dist * 0.0011, bo = smoothstep(bw2 * 2.4, bw2 * 0.4, abs(du - o)) * step(vW.y, lt.y + 40.0); c += vec3(3.2, 3.8, 5.0) * bo * lt.w; a = max(a, bo * lt.w); } }',
        '  if (wP.z > 0.0 && gap < 0.5) { float al = bx > 0.5 ? vW.z * sign(nn.x) : -vW.x * sign(nn.y), h = abs(fract((al + vW.y * 1.2) / 34.0) - 0.5), hw = 0.02 + dist * 0.00002; float st = smoothstep(hw * 1.7, hw, h) * smoothstep(26.0, 6.0, ab) * wP.z * smoothstep(0.35, 0.75, n) * smoothstep(25.0, 120.0, dist); c = mix(c, vec3(0.78, 0.88, 1.0) * max(eL, vec3(0.22)), st * 0.17); }',
        '  bool out1 = distance(cameraPosition.xz, eZ.xy) > eZ.z; gl_FragColor = vec4(c, a);',
        '  #include <tonemapping_fragment>', '  #include <encodings_fragment>',
        '  vec4 fg = envFog(v); gl_FragColor.rgb = mix(gl_FragColor.rgb, fg.rgb, min(fg.a, mix(' + (Q ? '0.8' : '0.86') + ', 1.0, eW.w)));',
        /* 폭풍 속에서 본 벽: 안전한 쪽의 빛이 새어 들어온다. 멀수록 재에 묻힌다. 비스듬히 보이는 벽(원기둥의 가장자리)에서는 서서히 스러져 곧은 금이 서지 않는다(ed) */
        '  if (out1) { float ed = smoothstep(0.0, 0.72, abs(dot(normalize(v.xz), nn))), g = exp(-dist / 62.0) * (0.45 + 0.75 * n) * exp(-max(ab, 0.0) / 34.0); gl_FragColor = vec4(mix(clearC, vec3(1.0, 0.97, 0.9) * max(clearC.g, 0.35), 0.35), clamp(g, 0.0, 0.62) * ed * smoothstep(1.5, 12.0, dist) * (1.0 - gap)); }',
        '  if (gl_FragColor.a < 0.004) discard;',
        '}'].join('\n')
    });
  }
  /* 폭풍 속에 휘날리는 재와 불티: 내 둘레 상자 안에서 돌고 도는 가는 줄. 자리는 모두 그래픽 칩이 셈한다 */
  function streaks() {
    const n = Q ? 130 : 420, g = new THREE.InstancedBufferGeometry(), sd = new Float32Array(n * 4), r = G.mulberry(77);
    for (let i = 0; i < n * 4; i++) sd[i] = r();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
    g.setAttribute('sd', new THREE.InstancedBufferAttribute(sd, 4)); g.instanceCount = n;
    SU = { cen: { value: new THREE.Vector3() }, off: { value: off }, k: { value: 0 } };
    streak = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, uniforms: G.env.uni(SU),
      vertexShader: ['attribute vec4 sd; uniform vec3 cen, off, eL; uniform float k; varying vec2 vU; varying vec4 vC;',
        'void main() { vec3 B = vec3(26.0, 12.0, 26.0), p = mod(sd.xyz * B + off * (0.75 + 0.5 * sd.w), B) - B * 0.5; p.y += 1.0; vec3 w = cen + p, vv = cameraPosition - w; float ds = length(vv);',
        '  vec3 d = normalize(vec3(1.0, -0.16 + 0.3 * sin(sd.w * 40.0 + off.x * 0.3), 0.36 + 0.3 * sin(sd.x * 50.0 + off.x * 0.2))), sx = normalize(cross(d, vv)); float hot = step(0.86, sd.w), L = mix(0.42, 0.06, hot) * (0.4 + 1.2 * sd.y), T = mix(0.007, 0.012, hot) * (0.6 + 1.1 * sd.z);',
        '  w += d * position.x * L + sx * position.y * max(T, ds * 0.0014); vU = position.xy; float ed = smoothstep(13.0, 8.0, length(p.xz)) * smoothstep(0.9, 2.6, ds);',
        '  vC = vec4(mix(mix(vec3(0.03, 0.025, 0.022), vec3(0.62, 0.55, 0.47) * max(eL, vec3(0.16)), step(0.38, sd.x)), vec3(3.4, 1.15, 0.25), hot), k * ed * mix(0.75, 1.0, hot)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }'].join('\n'),
      fragmentShader: ['varying vec2 vU; varying vec4 vC;', 'void main() { float a = vC.a * (1.0 - vU.x * vU.x) * (1.0 - vU.y * vU.y); if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, a);', '  #include <tonemapping_fragment>', '  #include <encodings_fragment>', '}'].join('\n') }));
    streak.frustumCulled = false; streak.renderOrder = 4; streak.visible = false; G.scene.add(streak);
  }

  /* 폭풍 속에서 눈이 닿는 끝을 두른 재의 장막: 멀리 있는 산이 하늘에 검은 판처럼 비치지 않게 가리고, 그 위로 재 구름이 빠르게 휘돈다. 수평선 쪽은 안개 색 그대로라 땅과 이음매가 없다 */
  function dome() {
    const g = new THREE.SphereGeometry(1, 28, 10, 0, 6.2832, 0, 1.75);
    DU = { k: { value: 0 }, lt: { value: LT } };
    veil = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, depthWrite: false, fog: false, uniforms: G.env.uni(DU),
      vertexShader: 'varying vec3 vD;\nvoid main() { vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: ['uniform sampler2D eNse; uniform vec4 eW, lt; uniform float k; varying vec3 vD;', G.env.fog(),
        'void main() { vec3 d = normalize(vD); float h = max(d.y, 0.0), t = eW.y; vec2 q = d.xz / (h + 0.42);',
        '  vec4 a = texture2D(eNse, q * 0.11 + vec2(-t * 0.021, -t * 0.008)), b = texture2D(eNse, q * 0.31 + vec2(-t * 0.055, -t * 0.02) + a.rb * 0.16); float m = smoothstep(0.3, 0.82, a.r * 0.45 + b.g * 0.55);',
        '  vec3 c = envFog(d * 1e4).rgb * mix(1.0, mix(0.55, 1.38, m), smoothstep(0.03, 0.42, h)) * (1.0 + lt.w * (0.35 + 0.9 * m)); gl_FragColor = vec4(c, k); }'].join('\n') }));
    veil.frustumCulled = false; veil.renderOrder = 1.5; veil.visible = false; G.scene.add(veil);
  }

  G.initZone = function () {
    const E = G.env, g = new THREE.CylinderGeometry(1, 1, 1, Q ? 256 : 144, Q ? 5 : 1, true); g.translate(0, 0.5, 0);
    W = { wP: { value: new THREE.Vector3(1, 200, G.opt.cvd ? 1 : 0) }, lt: { value: LT }, clearC: { value: clearC } };      // 세기, 높이, 빗금
    G.onOpt((k) => { if (k === 'cvd') W.wP.value.z = G.opt.cvd ? 1 : 0; });
    if (!Q) { wallB = new THREE.Mesh(g, wallMat(true)); wallB.renderOrder = 1.9; wallB.frustumCulled = false; G.scene.add(wallB); }
    wall = new THREE.Mesh(g, wallMat(false)); wall.renderOrder = 2; wall.frustumCulled = false;
    G.scene.add(wall); G.stormWall = wall;
    streaks(); dome();
    E.U.eZ.value.set(0, 0, R0, 0);
  };

  /* 번개: 벽 어딘가(대개 내가 있는 쪽)의 구름 속이 두세 번 번쩍인다. 가까우면 조금 뒤에 우르릉 소리가 온다 */
  function lightning(dt, calm, k) {
    const P = G.player;
    if (ltA > 0) { ltA -= dt; const q = 0.55 - ltA; LT.w = ltA <= 0 ? 0 : (q < 0.07 ? 1 : q < 0.13 ? 0.18 : q < 0.24 ? 0.85 : Math.max(0, 0.6 - (q - 0.24) * 2)) * k; }
    thT -= dt;
    if ((ltT -= dt) > 0) return;
    ltT = 5 + Math.random() * 10 - 2.5 * Math.min(1, Z.phase / 4);
    const h = W.wP.value.y, a = (Math.random() < 0.75 ? Math.atan2(P.hz - Z.cz, P.hx - Z.cx) + (Math.random() - 0.5) * 2.2 : Math.random() * 6.283);
    LT.set(Z.cx + Math.cos(a) * Z.r, h * (0.35 + Math.random() * 0.3), Z.cz + Math.sin(a) * Z.r, 0); ltA = 0.55;
    const d = Math.hypot(LT.x - P.hx, LT.z - P.hz);
    if (!calm && G.state === 'play' && d < 520 && thT <= 0) { thT = 16; G.audio.thunder(d / 340); }
  }

  G.updateZone = function (dt) {
    const P = G.player;
    if (G.simLive() && !G.decided) {                           // 우승이 정해지면 폭풍도 멈춘다
      if (!G.puppet()) {                                    // 멀티에서는 방장만 구역을 줄이고, 나머지는 받아 쓴다
      const ph = PH[Z.phase];
      Z.t -= dt;
      if (Z.state === 'wait' && Z.t <= 0) {
        Z.state = 'shrink'; Z.t = Z.total = ph.shrink; Z.fx = Z.cx; Z.fz = Z.cz; Z.fr = Z.r;
        G.feed('재 폭풍이 좁혀 온다', 'zone'); G.audio.horn();
      } else if (Z.state === 'shrink') {
        const k = G.clamp(1 - Z.t / ph.shrink, 0, 1);
        Z.r = G.lerp(Z.fr, Z.nr, k); Z.cx = G.lerp(Z.fx, Z.ncx, k); Z.cz = G.lerp(Z.fz, Z.ncz, k);
        if (Z.t <= 0) {
          if (Z.phase < PH.length - 1) {
            Z.phase++; Z.state = 'wait'; Z.t = Z.total = PH[Z.phase].wait; Z.dps = PH[Z.phase].dps;
            pickNext(); G.feed('다음 안전 구역이 지도에 표시됐다', 'zone');
          } else { Z.state = 'done'; Z.t = 0; }
        }
      }
      }
      if (sigP !== Z.phase || sigS !== Z.state) {               // 바뀐 때를 알린다(방장이 아닌 쪽도 받아 쓴 값이 바뀌면 똑같이 알린다)
        sigP = Z.phase; sigS = Z.state;
        if (sigS !== 'done') G.emit('zone', sigP, sigS);
      }
      if (G.state === 'play' && P.alive && G.outsideZone(P.hx, P.hz)) {
        Z.acc += Z.dps * dt;
        if (Z.acc >= 1) { G.hurtPlayer(Z.acc, G.STORM); Z.acc = 0; }
      }
    }
    /* 벽과, 폭풍에 가까울수록 짙어지는 안개·재·소리 */
    const calm = G.state === 'title' || G.state === 'room', E = G.env, U = E.U;      // 비행선 위에서는 폭풍이 닿지 않는다
    U.eZ.value.set(Z.cx, Z.cz, Z.r, calm ? 0 : 1); U.eN.value.set(Z.ncx, Z.ncz, Z.nr, calm || Z.state === 'done' ? 0 : 1);
    const want = calm ? 0.25 : Z.phase === 0 && Z.state === 'wait' ? 0.3 + 0.5 * G.clamp(1 - Z.t / PH[0].wait, 0, 1) : 1;      // 첫 수축 전에는 먼바다에 낮게 깔려 있다가 점점 솟아오른다
    wk += (want - wk) * (wk ? Math.min(1, dt * 0.8) : 1);
    W.wP.value.x = 0.72 + 0.28 * wk; W.wP.value.y = (90 + 200 * Math.pow(G.clamp(Z.r / R0, 0, 1), 0.7)) * (0.15 + 0.85 * wk);
    const d = Math.hypot(P.hx - Z.cx, P.hz - Z.cz) - Z.r;        // 0보다 크면 폭풍 속
    const near = calm ? 0 : G.clamp((d + 60) / 60, 0, 1), s = calm ? 0 : G.clamp(d / 6, 0, 1), fog = G.scene.fog, fb = G.fogBase;
    /* 보이는 폭풍 sv: 벽 10 m 앞에서 옅게 시작해 8 m 안에서 다 짙어진다(한 발만 나가도 폭풍 속인 줄 안다). 차로 뚫고 들어가도 뚝 바뀌지 않게 0.3초쯤 뒤따라간다 */
    const aim = calm ? 0 : G.smooth(G.clamp((d + 10) / 18, 0, 1));
    sv += (aim - sv) * Math.min(1, dt * 4); if (Math.abs(aim - sv) < 0.002) sv = aim;
    G.stormV = sv;
    const gust = 1 + sv * (0.13 * Math.sin(G.now * 0.9) + 0.09 * Math.sin(G.now * 2.3 + 1.7)), lum = G.clamp((fb.color.r * 0.3 + fb.color.g * 0.59 + fb.color.b * 0.11) * 1.3, 0.34, 1);
    fog.near = G.lerp(fb.near, -13, Math.pow(sv, 0.6)); fog.far = fb.far * Math.pow((70 * gust) / fb.far, sv);      // 거리는 곱으로 줄여야 고르게 짙어지는 것처럼 보인다
    fog.color.copy(fb.color).lerp(tmpC.copy(ashCol).multiplyScalar(lum), sv * 0.86);
    G.scene.background.copy(fog.color); clearC.copy(fb.color);
    G.skyStorm(sv * 1.06);                                      // 하늘 셰이더는 맑은 하늘을 8% 남긴다: 수평선에 금이 가지 않게 조금 더 준다
    G.audio.stormLevel(G.state === 'play' ? near * near * 0.22 + s * 0.3 : 0);
    G.stormK = s;
    wall.visible = d < 190; if (wallB) wallB.visible = d < 20;      // 폭풍 깊숙이에서는 벽이 재에 묻혀 보이지 않는다
    lightning(dt, calm, 0.45 + 0.55 * wk);
    veil.visible = sv > 0.55; if (veil.visible) { G.camera.getWorldPosition(veil.position); veil.scale.setScalar(fog.far * 1.02); DU.k.value = G.smooth((sv - 0.55) / 0.4 > 1 ? 1 : (sv - 0.55) / 0.4); }
    /* 벽의 발치를 구르는 흙먼지: 가까운 벽을 따라 덩이로 솟아 안쪽으로 밀려든다(어디부터 폭풍인지 땅에서 바로 보인다) */
    if (!calm && G.state === 'play' && d > -130 && d < 8 && (ftT -= dt) <= 0) {
      ftT = Q ? 0.34 : 0.11;
      const a = Math.atan2(P.hz - Z.cz, P.hx - Z.cx) + ((Math.random() - 0.5) * Math.min(6.2, (50 - d * 0.9) * 2 / Math.max(8, Z.r))), c = Math.cos(a), n = Math.sin(a), x = Z.cx + c * (Z.r + 1.5), z = Z.cz + n * (Z.r + 1.5), y = Math.max(0, G.heightAt(x, z)), lt = 0.75 + Math.random() * 0.5, v = 1.6 + Math.random() * 1.6, w = 2 + Math.random() * 3;
      E.plume(x, y + 0.5, z, -c * v - n * w, 0.7 + Math.random() * 1.4, -n * v + c * w, 2.8 + Math.random() * 1.2, 1, 3.6 + Math.random() * 2, 0.5, 0.3 * lt, 0.225 * lt, 0.17 * lt, Math.random() < 0.25 ? 0.25 : 0);
    }
    /* 바람에 날리는 재 */
    const ak = calm ? 0 : G.clamp((d + 22) / 26, 0, 1);
    off.x = (off.x + dt * (7 + 8 * sv)) % 5200; off.y = (off.y - dt * (0.5 + 0.5 * Math.sin(G.now * 0.7))) % 2400; off.z = (off.z + dt * (2.4 + 2.6 * sv)) % 5200;
    streak.visible = ak > 0.01;
    if (streak.visible) { SU.k.value = ak; SU.cen.value.set(P.hx, P.hy, P.hz); }
    if (sv > 0.35 && G.state === 'play' && (duT -= dt) <= 0) {     // 옆으로 휩쓸려 가는 큰 재 구름 덩이
      duT = Q ? 0.5 : 0.2;
      const a = Math.random() * 6.283, q = 10 + Math.random() * 26, x = P.hx + Math.cos(a) * q - 14, z = P.hz + Math.sin(a) * q - 5;
      const lt = Math.random() < 0.5 ? 1.25 : 0.7;                 // 밝은 덩이와 어두운 덩이가 번갈아 지나가야 바람결이 보인다
      E.plume(x, Math.max(0, G.heightAt(x, z)) + 1 + Math.random() * 4, z, 9 + Math.random() * 4, 0.3, 3 + Math.random() * 2, 3.4, 3, 7.5, 0.42 * sv, 0.27 * lt, 0.205 * lt, 0.165 * lt, 0);
    }
  };
})();
