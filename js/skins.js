/* 잿빛 고리 · skins — 총 마감: 총 모델의 자리(물체 좌표)로 무늬를 입히는 작은 셰이더. 총마다 펼친 그림이 따로 없어도 어느 총에나 고르게 앉는다.
   칠은 몸통과 나무에만 앉고 고무·총열·황동·빨간 표시는 그대로 둔다. 모서리와 흠집에서는 칠이 벗겨져 쇠가 드러난다.
   G.skinPatch(재질) 셰이더를 덧댄다 · G.skinSet(재질, 마감 id, 총 id) 마감을 고른다(''면 맨 총) · G.skinOf(누구, 총 id) → 마감 id 또는 ''
   그리기 호출은 늘지 않고, 그림은 무늬마다 256×256 한 장뿐이다(skinart.js) */
(function () {
  'use strict';
  const G = window.G, LOW = G.isQuest, AR = G.skinArt, CO = G.COL;
  const IDX = Object.create(null); for (const s of G.SKINS) IDX[s.id] = s;
  /* 함께 쓰는 값: 하늘빛(반사), 끝점의 빛이 숨 쉬는 정도 */
  const U = { sky: { value: new THREE.Color(0.5, 0.56, 0.62) }, low: { value: new THREE.Color(0.16, 0.14, 0.12) }, t0: { value: 0 } };
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 128, 0]), 1, 1); blank.needsUpdate = true;
  const TEX = {};                                            // 무늬 → {t 그림, wait 그림을 기다리는 uniform}
  function tex(m, u) {
    let e = TEX[m];
    if (!e) {
      e = TEX[m] = { t: null, wait: [], used: 0 };
      AR.get(m, (D) => {
        const t = new THREE.DataTexture(D, AR.W, AR.W); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = LOW ? 2 : 6; t.needsUpdate = true;
        e.t = t; for (const q of e.wait) if (q.m === m) q.skT.value = t; e.wait.length = 0;
      });
    }
    u.m = m; e.used = G.now;
    if (e.t) u.skT.value = e.t; else { u.skT.value = blank; e.wait.push(u); }
  }

  const VC = '#include <common>\nvarying vec3 vSk;', VB = '#include <begin_vertex>\nvSk = position;';
  const FC = '#include <common>\nvarying vec3 vSk; uniform sampler2D skT; uniform vec3 skC1, skC2, skC3, skSky, skLow; uniform vec4 skP, skQ; uniform vec4 skR; uniform float skT0; float skM = 0.0, skN = 0.0, skH = 0.0; vec3 skG = vec3(0.0);';
  /* 무늬: 면이 향한 쪽으로 눕혀 한 번만 읽는다. 총의 왼쪽과 오른쪽에서 그림이 뒤집혀 보이지 않게 면의 앞뒤도 본다 */
  const FA = [
    '#ifdef USE_COLOR',
    'if (skP.w > 0.5) {',
    '  vec3 p = vSk, px = dFdx(p), py = dFdy(p), fn = normalize(cross(px, py)), n = abs(fn); vec2 a, ax, ay;',
    '  if (n.x * 1.25 >= n.y && n.x * 1.25 >= n.z) { float s = fn.x < 0.0 ? 1.0 : -1.0; a = vec2(p.z * s, p.y); ax = vec2(px.z * s, px.y); ay = vec2(py.z * s, py.y); }',
    '  else if (n.y * 1.2 >= n.z) { a = vec2(p.z, p.x + 0.31); ax = px.zx; ay = py.zx; }',
    '  else { a = vec2(p.x + 0.17, p.y); ax = px.xy; ay = py.xy; }',
    '  mat2 rt = mat2(skR.x, skR.y, -skR.y, skR.x) * skP.x; vec4 t = textureGrad(skT, rt * a + skQ.zw, rt * ax, rt * ay);',
    '  float lum = dot(vColor.rgb, vec3(0.3, 0.59, 0.11)), hi = max(vColor.r, max(vColor.g, vColor.b)), lo = min(vColor.r, min(vColor.g, vColor.b)), sat = (hi - lo) / (hi + 0.001);',
    '  float metal = (1.0 - smoothstep(0.17, 0.24, sat)) * smoothstep(0.052, 0.07, lum);',
    '  float can = smoothstep(0.0085, 0.0118, lum) * (1.0 - smoothstep(0.24, 0.3, hi)) * (1.0 - 0.97 * metal * step(skP.w, 1.5));',
    '  float ed = 1.0 - smoothstep(0.82, 0.95, max(n.x, max(n.y, n.z)));',
    '  float w = smoothstep(0.0, 0.1, t.a + ed * 0.17 - (0.8 - skP.y * 0.48));',
    '  float cl = 0.5 + 0.5 * sin(p.z * 9.0 + p.y * 21.0 + sin(p.y * 34.0 + p.z * 6.0) * 1.6), r1 = smoothstep(0.28, 0.72, t.r), r2 = smoothstep(0.28, 0.72, t.g);',                       // 길이를 따라 구름처럼 번지는 빛깔(skR.w가 음수면 셋째 색으로)
    '  vec3 c0 = mix(skC1, skR.w < 0.0 ? skC3 * 0.55 : skC2, abs(skR.w) * cl * cl), c = mix(mix(c0, skC2, r1), skC3, r2);',
    '  c *= (0.36 + 1.28 * t.b) * mix(0.62, 1.14, smoothstep(0.008, 0.1, lum));',
    '  skM = can * (1.0 - w); skN = t.b; skH = (t.b * 0.6 + r1 * 0.22 + r2 * 0.4) * skM; skG = skC3 * smoothstep(0.4, 0.9, t.g) * skQ.y * skM;',
    '  diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(0.19, 0.195, 0.2), can * w * 0.75), c, skM);',
    '}',
    '#endif', '#include <alphamap_fragment>'].join('\n');                       // 바탕 셰이더가 color_fragment를 제 것으로 바꿔 두기도 해서(살갗 셰이더) 그다음 자리에 넣는다
  /* 새김: 무늬의 높낮이를 겉면의 기울기로 바꾼다(그림 한 장으로). 멀어서 무늬가 뭉개지면 스스로 사라진다 */
  const FN = [
    '#include <normal_fragment_maps>', 'if (skR.z > 0.0) {',
    '  vec3 sx = -dFdx(vViewPosition), sy = -dFdy(vViewPosition), q1 = cross(sy, normal), q2 = cross(normal, sx); float sd = dot(sx, q1);',
    '  vec2 dh = vec2(dFdx(skH), dFdy(skH)) * skR.z * 0.0013 * (1.0 - smoothstep(0.0006, 0.0024, length(sx)));',
    '  normal = normalize(abs(sd) * normal - sign(sd) * (dh.x * q1 + dh.y * q2));',
    '}'].join('\n');
  /* 윤과 자개빛: 하늘을 비추는 넓은 윤, 가장자리의 밝은 테, 보는 각도에 따라 도는 빛깔 */
  const FO = [
    'if (skM > 0.002) {',
    '  vec3 vd = normalize(vViewPosition), rf = reflect(-vd, normal); float nv = saturate(dot(normal, vd)), up = dot(rf, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), fr = pow(1.0 - nv, 4.0);',
    '  vec3 env = mix(skLow, skSky, smoothstep(-0.15, 0.5, up)), tn = mix(vec3(1.0), diffuseColor.rgb / (max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) + 0.05), 0.6);',
    '  float sh = skP.z * skM * (0.55 + 0.9 * skN);',
    '  outgoingLight += env * sh * (tn * (0.05 + 0.3 * smoothstep(0.55, 0.98, up)) + 0.55 * fr);',
    '  if (skQ.x > 0.01) { vec3 ir = 0.5 + 0.5 * cos(6.2832 * (nv * 1.7 + skN * 1.1 + vSk.z * 2.2 + vec3(0.0, 0.33, 0.67))); outgoingLight = mix(outgoingLight, outgoingLight * (0.5 + ir), skQ.x * skM) + ir * env * skQ.x * skM * (0.035 + 0.16 * fr); }',
    '  outgoingLight += skG * (0.72 + 0.42 * sin(skT0 * 1.7 - vSk.z * 11.0 + skN * 7.0));',                       // 빛이 총을 따라 천천히 흐른다
    '}',
    '#include <output_fragment>'].join('\n');

  G.skinPatch = function (mat) {
    if (mat.userData.sk) return mat;
    const u = { m: '', skT: { value: blank }, skC1: { value: new THREE.Color() }, skC2: { value: new THREE.Color() }, skC3: { value: new THREE.Color() }, skP: { value: new THREE.Vector4(6, 0.4, 0.4, 0) }, skQ: { value: new THREE.Vector4() }, skR: { value: new THREE.Vector4(1, 0, 0, 0) } };
    Object.defineProperty(mat.userData, 'sk', { value: u, enumerable: false, configurable: true });      // 재질을 베낄 때 함께 베껴지지 않게 숨긴다
    const f0 = mat.onBeforeCompile, k0 = mat.customProgramCacheKey;
    mat.onBeforeCompile = function (s, r) {
      if (f0) f0.call(mat, s, r);
      for (const k of ['skT', 'skC1', 'skC2', 'skC3', 'skP', 'skQ', 'skR']) s.uniforms[k] = u[k];
      s.uniforms.skSky = U.sky; s.uniforms.skLow = U.low; s.uniforms.skT0 = U.t0;
      s.vertexShader = s.vertexShader.replace('#include <common>', VC).replace('#include <begin_vertex>', VB);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', FC).replace('#include <alphamap_fragment>', FA).replace('#include <normal_fragment_maps>', FN).replace('#include <output_fragment>', FO);
    };
    const own = Object.prototype.hasOwnProperty.call(mat, 'customProgramCacheKey');
    const base = own ? () => k0.call(mat) : () => (f0 ? f0.toString() : '');
    mat.customProgramCacheKey = () => base() + '|skin2';
    mat.needsUpdate = true; return mat;
  };
  const EMB = [0, 0.25, 0.45, 0.8, 1.15];                    // 등급이 높을수록 무늬를 깊이 새긴다
  const gunN = (id) => { let h = 0; for (let i = 0; id && i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) & 255; return h / 255; };
  G.skinSet = function (mat, id, gun) {
    if (!mat.userData.sk) G.skinPatch(mat);
    const u = mat.userData.sk, s = IDX[id]; if (u.id === (s ? id : '') && u.gun === gun) return mat;
    u.id = s ? id : ''; u.gun = gun;
    if (!s) { u.skP.value.w = 0; u.m = ''; u.skT.value = blank; return mat; }
    u.skC1.value.setHex(s.c[0]); u.skC2.value.setHex(s.c[1]); u.skC3.value.setHex(s.c[2]);
    const small = gun && G.WEAPONS[gun] && G.WEAPONS[gun].slot !== 'long' ? 1.25 : 1, o = gunN(gun);
    u.skP.value.set(s.s * small, s.w, s.sh * (LOW ? 0.8 : 1), gun === 'revolver' ? 2 : 1);      // 회전식 권총은 몸통이 거의 다 맨쇠라 쇠에도 바른다
    u.skQ.value.set(s.pe, s.gl, s.m === 'hull' ? 0 : o, s.m === 'hull' ? 0.42 : (o * 7) % 1); u.skR.value.set(Math.cos(s.r), Math.sin(s.r), s.em === undefined ? EMB[s.g] : s.em, s.gd || 0);
    tex(s.m, u); return mat;
  };
  G.skinOf = function (who, gun) {
    const P = G.player; if (!who || who === P) { const a = CO.skinFor(gun); return a || (P && P.wskin && IDX[P.wskin[gun]] ? P.wskin[gun] : ''); }
    const c = CO.of(who), a = c.sk[gun]; return a === '-' ? '' : a || c.sk['*'] || (who.wskin && who.wskin[gun]) || '';
  };
  G.skinName = (id) => (IDX[id] ? IDX[id].name : '');

  /* ───── 처음 켤 때 기다리지 않게, 셰이더는 켠 다음 뒤에서 만들기 ─────
     마감을 입힌 남의 총·바닥의 총, 벽 그림의 셰이더는 하나에 1초쯤 걸리기도 한다. 켜는 동안 기다리게 하지 않고, 첫 화면이 뜬 뒤 warm.js의 방법으로
     (맡겨 놓고 그리기는 멈추지 않는다) 하나씩 만든다. 다 되기 전(몇 초)에는 남의 총이 바탕 마감으로 보인다 */
  const LATE = [], KEEP = [], canLate = () => !!G.warm && G.warm.length > 2; let ready = true, busy = 0, idle = 0;
  G.shadeLate = function (mesh) { if (canLate()) { LATE.push(mesh); ready = false; } else { mesh.visible = false; G.scene.add(mesh); } };
  function part(o) {                                         // 조각 하나와 섬의 빛만 담은 작은 장면: 셰이더의 갈래는 빛의 수로 갈린다
    const s = new THREE.Scene(), L = [o]; s.fog = G.scene.fog; s.environment = G.scene.environment; G.scene.traverseVisible((q) => { if (q.isLight) L.push(q); }); s.children = L; return s;
  }
  function bake() {
    if (!LATE.length || ++idle < 12) return; idle = 9; const o = LATE.shift(); busy++; KEEP.push(o);      // 들고 있어야 셰이더가 지워지지 않는다
    G.warm(() => {
      if (--busy || LATE.length || ready) return; ready = true;
      const all = [G.meAv]; for (const b of G.bots) all.push(b.av); for (const id in G.others || {}) all.push(G.others[id].av); for (const a of all) if (a && a.cos) dress(a);
    }, null, part(o));
  }
  const bare = (src) => { const m = src.clone(); m.onBeforeCompile = src.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(src, 'customProgramCacheKey')) m.customProgramCacheKey = src.customProgramCacheKey; m.userData = {}; return G.skinPatch(m); };

  /* ───── 다른 재질에서 마감 재질 빚기 ───── 같은 바탕 재질과 같은 마감이면 하나를 나눠 쓴다 */
  const DV = new Map();
  G.skinDerive = function (src, id, gun) {
    if (!id || !IDX[id]) return src;
    let m0 = DV.get(src); if (!m0) DV.set(src, (m0 = {}));
    const key = id + (gun && G.WEAPONS[gun] && G.WEAPONS[gun].slot !== 'long' ? (gun === 'revolver' ? '|r' : '|s') : ''); if (m0[key]) return m0[key];
    const m = bare(src); G.skinSet(m, id, gun); m.userData.base = src; return (m0[key] = m);
  };
  /* 캐릭터가 든 총과 등에 멘 총 */
  function put(mesh, id, gun) { if (!mesh) return; const m = mesh.material.userData.base || mesh.material; mesh.material = id && ready ? G.skinDerive(m, id, gun) : m; }
  const shown = new Set();                                   // 이번 판에 남의 총에 쓴 마감(그림이 끝없이 늘지 않게 수를 막는다)
  const MAXS = LOW ? 7 : 14;
  function skinFor(av, gun) {
    const c = av.cos; if (!c || !gun) return '';
    let id = c.sk[gun]; id = id === '-' ? '' : id || c.sk['*'] || '';
    if (id && !av.cosMe && !shown.has(id)) { if (shown.size >= MAXS) return ''; shown.add(id); }
    return id;
  }
  function dress(av) { if (!av) return; if (av.held) put(av.held, skinFor(av, av.heldId), av.heldId); if (av.back) put(av.back, skinFor(av, av.backId), av.backId); }
  G.dressAvatar = function (av, cos, me) { av.cos = cos || null; av.cosMe = !!me; dress(av); };

  G.on('init', () => {
    const wrap = (o, k) => { const f = o[k]; if (f) o[k] = function (av) { const r = f.apply(this, arguments); if (av && av.cos) dress(av); return r; }; };
    wrap(G, 'holdWeapon'); wrap(G, 'backWeapon'); wrap(G, 'rimAvatar'); if (G.AV) { wrap(G.AV, 'settle'); G.AV.onGun = (av) => { if (av.cos) dress(av); }; }      // 새 사람(pmavatar.js)은 총을 첫 자세를 잡을 때 만든다
    for (const b of G.bots) b.av.cos = CO.of(b);
    owners(); firstGun();
    /* 뒤에서 만들 셰이더: 손에 든 총 둘(여느 때, 테두리 빛), 바닥에 놓인 총 하나 */
    try {
      const av = G.meAv, g = new THREE.BufferGeometry(); for (const q of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) g.setAttribute(q[0], new THREE.BufferAttribute(new Float32Array(3 * q[1]), q[1]));
      const seen = [], add = (m, inst) => { m = m.userData.base || m; if (seen.indexOf(m) >= 0) return; seen.push(m); const o = inst ? new THREE.InstancedMesh(g, bare(m), 1) : new THREE.Mesh(g, bare(m)); o.receiveShadow = true; G.shadeLate(o); };
      if (av && av.held) { add(av.held.material); G.rimAvatar(av, true); add(av.held.material); G.rimAvatar(av, false); } else if (G.AV && G.AV.gunMat) add(G.AV.gunMat());      // 새 사람의 총은 첫 자세에서 생긴다: 재질만 먼저 받아 준비한다
      if (LD && LD.rawMat) add(LD.rawMat(), true);           // 바닥에 놓인 총(lootlod.js)
    } catch (e) { /* 못 해도 처음 보일 때 만들어진다 */ }
    for (const id of new Set([CO.skinFor('rifle'), CO.skinFor('pistol')])) if (id) AR.get(IDX[id].m);
  });
  /* 내 캐릭터(대기실)와 다른 사람의 캐릭터는 차림이 바뀌면 새로 만들어진다. 0.3초마다 주인을 다시 이어 준다 */
  function owners() {
    if (G.meAv && !(G.skinTry && G.skinTry()) && (G.meAv.cos !== G.COL.of(null) || !G.meAv.cosMe)) G.dressAvatar(G.meAv, G.COL.of(null), true);
    for (const id in G.others || {}) { const p = G.others[id]; if (p && p.av && p.av.cos !== CO.of(p)) G.dressAvatar(p.av, p.cos); }
  }
  G.skinOwners = owners;

  /* ───── 1인칭 총 ───── gun.js가 스스로 부르지 않으면(예전 판) 여기서 총 몸통에만 마감 재질을 끼운다. 받침 손의 소품은 그대로 둔다 */
  let FG = null;
  function firstGun() {
    if (!G.gun) return; let own = false; const L = [];
    G.gun.traverse((o) => { if (!o.isMesh) return; if (o.material.userData && o.material.userData.sk) own = o.material; else if (o.material.isMeshPhongMaterial && o.material.vertexColors) L.push(o); });
    if (own) { FG = { m: own, L: [], gun: '' }; return; }
    const src = L.length ? L[0].material : null; if (!src) return;
    const m = src.clone(); m.onBeforeCompile = src.onBeforeCompile; m.customProgramCacheKey = src.customProgramCacheKey; m.userData = {}; G.skinPatch(m);
    FG = { m: m, src: src, L: L.filter((o) => o.material === src && o.parent === G.gun).slice(0, 5), gun: '' };
    for (const o of FG.L) o.material = m;
  }
  G.on('cosmetic', () => { owners(); if (FG) FG.gun = ''; });
  G.on('match', () => {
    shown.clear(); const mine = CO.of(null); for (const k in mine.sk) if (mine.sk[k] !== '-') shown.add(mine.sk[k]);
    for (const b of G.bots) { b.av.cos = CO.of(b); dress(b.av); }
  });

  let slow = 0;
  G.on('tick', (dt, now, state) => {
    bake(); U.t0.value = now % 739.2;                       // 739.2 = 200바퀴(1.7 × 739.2 ≈ 200 × 2π): 되감을 때 튀지 않는다
    AR.work(state === 'title' || state === 'room' ? (LOW ? 3 : 5) : LOW ? 1.2 : 2.2);
    if (FG) { const P = G.player, id = P.weapons && P.weapons[P.cur], s = id ? G.skinOf(P, id) : ''; if (id && (FG.gun !== id || FG.m.userData.sk.id !== s)) { FG.gun = id; G.skinSet(FG.m, s, id); } }
    slow -= dt; if (slow > 0) return; slow = 0.3;
    const z = G.arms && G.arms.U; if (z) { U.sky.value.copy(z.zn.value).lerp(z.hz.value, 0.35); U.low.value.copy(z.hz.value).multiplyScalar(0.22); }
    owners();
  });
  /* ───── 바닥에 놓인 총 ───── 내려놓거나 남이 떨군 총은 바르고 있던 마감 그대로 놓인다(it.skin). 물자는 lootlod.js가 묶어서 그리는데, 마감을 바른 총이 가까이 있을 때만 여기(D.fin)에 맡긴다.
     총과 마감의 짝마다 인스턴스 메시 하나를 쓰므로 한꺼번에 보이는 가짓수를 막고, 안 쓰는 것은 다른 총으로 돌려 쓴다. 자리가 없으면 false를 돌려주고 그 총은 맨 칠로 그려진다 */
  const POOL = [], MAXP = LOW ? 3 : 8, NP = 6, LD = G.lootDraw, mm = new THREE.Matrix4();
  if (LD && LD.rawMat && G.lootInst) {
    LD.finBegin = () => { for (const q of POOL) { q.was = q.n; q.n = 0; } };
    LD.fin = function (it) {
      if (!ready || !IDX[it.skin] || !G.WEAPONS[it.kind]) return false;
      const o = G.lootInst(it); let r = null; for (const q of POOL) if (q.kind === it.kind && q.skin === it.skin) r = q;
      if (!r) {
        const mat = G.skinDerive(LD.rawMat(), it.skin, it.kind);
        if (POOL.length < MAXP) { const m = new THREE.InstancedMesh(o.geometry, mat, NP); m.count = 0; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; G.scene.add(m); POOL.push((r = { m: m, n: 0, was: 0 })); }
        else { r = POOL.find((q) => !q.n && !q.was); if (!r) return false; r.m.geometry = o.geometry; r.m.material = mat; }
        r.kind = it.kind; r.skin = it.skin;
      }
      if (r.n >= NP) return false;
      o.getMatrixAt(0, mm); r.m.setMatrixAt(r.n++, mm); return true;
    };
    LD.finEnd = () => { for (const q of POOL) { q.m.count = q.n; q.m.visible = q.n > 0; if (q.n) q.m.instanceMatrix.needsUpdate = true; } };
  }
  G.skinPool = POOL;
  const last = { kind: '', skin: '', t: -9 }, had = [];
  G.on('init', () => {
    const sp = G.spawnItem, pk = G.packItem, un = G.unpackItem, hi = G.hideItem, dr = G.dropItem; if (!sp || !hi) return;
    G.spawnItem = function (kind, x, z, e) { const it = sp.apply(this, arguments); if (it && e && e.skin && G.WEAPONS[kind] && IDX[e.skin]) it.skin = e.skin; return it; };
    if (pk) G.packItem = function (it) { const e = pk.apply(this, arguments); if (it.skin) e.s = it.skin; return e; };
    if (un) G.unpackItem = function (e) { const o = un.apply(this, arguments); if (o && e && typeof e.s === 'string' && IDX[e.s]) o.skin = e.s; return o; };
    G.hideItem = function (id) { const it = G.items.find((q) => q.id === id); if (it && G.WEAPONS[it.kind]) { last.kind = it.kind; last.skin = it.skin || ''; last.t = G.now; } return hi.apply(this, arguments); };
    if (dr) G.dropItem = function (kind, x, z, e) {
      if (G.WEAPONS[kind] && !(e && e.skin)) {
        let s = '';
        if (e && e.hold) s = last.kind === kind && last.t === G.now ? last.skin : G.skinOf(G.player, kind);      // 바닥의 총을 옮겨 놓는 것이면 그 총의 마감, 아니면 내 마감
        else { let b0 = null, d0 = 1.7; for (const b of G.bots) { if (b.drop) continue; const d = Math.hypot(b.x - x, b.z - z); if (d < d0) { d0 = d; b0 = b; } } if (b0) s = G.skinOf(b0, kind); }
        if (s) e = Object.assign({}, e, { skin: s });
      }
      return dr.call(this, kind, x, z, e);
    };
  });
  /* 주운 총은 내가 따로 고른 마감이 없을 때 원래 마감 그대로 든다 */
  G.on('match', () => { G.player.wskin = {}; had.length = 0; last.t = -9; });
  G.on('tick', () => {
    const W = G.player.weapons; if (!W) return; let same = W.length === had.length; for (let i = 0; same && i < W.length; i++) same = W[i] === had[i]; if (same) return;
    const S = G.player.wskin || (G.player.wskin = {}); for (const w of W) if (had.indexOf(w) < 0) { if (last.kind === w && G.now - last.t < 0.6 && last.skin) S[w] = last.skin; else delete S[w]; }
    had.length = 0; for (const w of W) had.push(w); if (FG) FG.gun = '';
  });
  G.skinU = U; G.skinTex = TEX;
})();
