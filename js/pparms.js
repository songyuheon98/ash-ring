/* 잿빛 고리 · pparms — 1인칭과 VR의 팔: arms.js·xrglove.js의 셈(총에 닿을 때까지 감아쥐기, 손목 자리)은 그대로 쓰고 겉모습만 새 몸의 손(pphand)과 입은 옷의 소매로 바꾼다.
   소매는 3인칭 몸이 입은 윗옷(PP.tpl)에서 그 팔만 오려 온다: 옷이 늘어도 여기는 고칠 것이 없다. 두 파일이 내보내던 이름은 모두 그대로 있다 */
(function () {
  'use strict';
  const G = window.G, PP = G.PP, A = G.arms, X = G.glove; if (!PP || !A || !PP.handKit) return;
  const K = PP.kit, HK = PP.handKit, RG = G.RIG, B = RG.B, LOW = !!G.isQuest, V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), st = K.st, H0 = K.H0;
  const look = () => G.lookOf(G.profile.look), sexOf = (L) => G.sexOf(L), HW = [0.95, 1];                      // 1인칭 손은 총에 맞춰 쥐므로 길이는 그대로 두고 너비만 조금 좁힌다
  /* ───── 재질 ───── 사람과 같은 식 + 총구 불꽃이 손을 비추는 빛 */
  let MT = null;
  function mat() {
    if (MT) { PP.getMats(); return MT; } const b = PP.getMats()[LOW ? 1 : 0], U = A.U; MT = LOW ? new THREE.MeshLambertMaterial({}) : new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    MT.onBeforeCompile = (s, r) => { b.onBeforeCompile.call(b, s, r); s.uniforms.uFl = U.fl; s.uniforms.uFk = U.fk; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFl; uniform float uFk;').replace('#include <output_fragment>', 'if (uFk > 0.001) { vec3 L = uFl + vViewPosition; float d2 = dot(L, L), w = dot(normal, L) / sqrt(d2) * 0.5 + 0.5; outgoingLight += (diffuseColor.rgb * 5.0 + 0.05) * vec3(1.0, 0.68, 0.34) * uFk * w * w / (1.0 + d2 * 9.0); }\n#include <output_fragment>'); };
    MT.customProgramCacheKey = () => b.customProgramCacheKey() + 'fp'; return MT;
  }
  const strip = (g) => { g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.boundingSphere = new THREE.Sphere(V(), 2); return g; };

  /* ───── 손 ───── */
  const HQ = LOW ? 0 : 2;
  function handGeo(L, side) { const t = HK.tpl(HQ, PP.gloveOf(L)), b = Object.assign({}, t.b, { pos: new Float32Array(t.b.n * 3), nor: new Float32Array(t.b.n * 3), idx: side ? t.b.idx : HK.flipI(t.b.idx) }), g = strip(PP.join([{ b: b, c: PP.handPal(L, PP.skinOf(L)) }], 0, sexOf(L))); g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.normal.setUsage(THREE.DynamicDrawUsage); return { g: g, t: t }; }
  /* 손 하나의 상태: 모양 v(숫자 25개)와 손목의 꺾임. 손목 끝(z < 0)은 아래팔 쪽으로 부드럽게 돌아가 소매 속으로 이어진다 */
  const qi = new THREE.Quaternion(), qa = new THREE.Quaternion(), vv = V(), I4 = new THREE.Quaternion();
  class Skin {
    constructor(mesh, side) { this.mesh = mesh; this.side = side; this.v = Float32Array.from(HK.vec('open')); this.r = new THREE.Quaternion(); this.g = null; }
    dress(L) { const o = handGeo(L, this.side), old = this.g; this.g = o.g; this.t = o.t; this.w = HW[sexOf(L)]; const P = o.t.P, c = o.t.b.cp, l = []; for (let i = 0; i < o.t.b.n; i++) { const z = P[c[i] * 3 + 2], w = st(0.014, -0.024, z); if (w > 0.001) l.push(i, w); } this.stub = l; this.sP = new Float32Array(l.length * 3); this.mesh.geometry = o.g; this.mesh.material = mat(); if (old) old.dispose(); this.write(); }
    write() { const a = this.g.attributes.position, n = this.g.attributes.normal, S = this.stub; HK.write(this.t, this.v, this.side, 1, a.array, n.array, this.w); for (let i = 0; i < S.length; i += 2) { const o = S[i] * 3, k = i * 3; for (let e = 0; e < 3; e++) { this.sP[k + e] = a.array[o + e]; this.sP[k + 3 + e] = n.array[o + e]; } } this.bend(this.r, true); }
    /* q: 손에서 본 아래팔의 돌아감 */
    bend(q, on) { if (!on && Math.abs(this.r.dot(q)) > 0.99996) return; this.r.copy(q); const a = this.g.attributes.position, n = this.g.attributes.normal, S = this.stub; for (let i = 0; i < S.length; i += 2) { const o = S[i] * 3, k = i * 3; qa.copy(I4).slerp(q, S[i + 1]); vv.fromArray(this.sP, k).applyQuaternion(qa).toArray(a.array, o); vv.fromArray(this.sP, k + 3).applyQuaternion(qa).toArray(n.array, o); } a.needsUpdate = n.needsUpdate = true; }
    wrist(hand, fore) { qi.copy(hand).invert().multiply(fore).multiply(Y180); this.bend(qi, false); }
  }
  const Y180 = new THREE.Quaternion(0, 1, 0, 0);

  /* ───── 소매와 맨팔 ───── 윗옷에서 팔 i(0 오른, 1 왼)의 s0~s1을 오려 손목을 원점으로, +z가 팔꿈치 쪽, +y 손등 쪽인 틀에 놓는다. scale: 위팔(팔꿈치 원점, 길이 1) */
  function armGeo(L, i, s0, s1, upper, dome) {
    const w = PP.wearing(L), sex = w.sex, b = PP.tpl('t', w.top, sex, LOW ? 1 : 0), J = { SHX: RG.BUILD[sex].SHX }, sg = i ? 1 : -1, keep = new Int32Array(b.n).fill(-1), S = new Float32Array(b.n), I = []; let n = 0;
    for (let v = 0; v < b.n; v++) { const arm = b.kind[v] === 1 && b.side[v] === i; if (!arm && !(upper && b.kind[v] !== 1 && b.pos[v * 3] * sg > 0.05)) { S[v] = -9; continue; } const l = K.armLocal(J, b.pos[v * 3] * sg, b.pos[v * 3 + 1] - H0, b.pos[v * 3 + 2]); S[v] = arm ? l[0] : l[0] > -0.1 && l[0] < 0.12 && Math.hypot(l[1], l[2]) < 0.15 ? Math.min(s0 - 0.001, l[0]) : -9; }
    const ok = (v) => S[v] >= s0 && S[v] <= s1, put = (v) => (keep[v] < 0 ? (keep[v] = n++) : keep[v]); for (let k = 0; k < b.idx.length; k += 3) { const x = b.idx[k], y = b.idx[k + 1], z = b.idx[k + 2]; if ((ok(x) && ok(y) && ok(z)) || (upper && S[x] > -0.2 && S[y] > -0.2 && S[z] > -0.2 && Math.max(S[x], S[y], S[z]) <= s1 && (ok(x) || ok(y) || ok(z)))) I.push(put(x), put(y), put(z)); }      // 위 토막의 어깨 끝은 몸판 쪽 점까지 데려와 아래에서 한 점으로 오므린다(톱니 같은 끝이 남지 않는다)
    const pick = (a, m) => { const o = new a.constructor(n * m); for (let v = 0; v < b.n; v++) if (keep[v] >= 0) for (let e = 0; e < m; e++) o[keep[v] * m + e] = a[v * m + e]; return o; };
    const g = strip(PP.join([{ b: { n: n, pos: pick(b.pos, 3), nor: pick(b.nor, 3), uv: pick(b.uv, 2), met: pick(b.met, 4), si: pick(b.si, 4), sw: pick(b.sw, 4), slot: pick(b.slot, 2), tint: pick(b.tint, 1), ao: pick(b.ao, 1), rough: pick(b.rough, 1), kind: pick(b.kind, 1), idx: Uint16Array.from(I) }, c: PP.palettes(L, w.S[0], w.S[1], w.S[2])[0] }], w.body, sex));
    const Z = RG.REST[sex], q = Z.q[B.hd[i]].clone().invert(), W = Z.p[B.hd[i]], P = g.attributes.position.array, N = g.attributes.normal.array, s = pick(S, 1), T = [0, 0, 0], el = V(), ew = V();
    if (upper) { K.armPoint(J, K.AL1, 0, 0, T); el.set(T[0] * sg, T[1] + H0, T[2]); K.armPoint(J, 0, 0, 0, T); ew.set(T[0] * sg, T[1] + H0, T[2]).sub(el); const up = ew.clone().normalize(), y = V(0, 1, 0).applyQuaternion(Z.q[B.hd[i]]); y.addScaledVector(up, -y.dot(up)).normalize(); q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, up), y, up)).invert(); }
    if (upper) {                                               // 겨드랑이 쪽은 몸판으로 이어지며 벌어져 있다: 팔만 떼어 내면 뾰족한 천 조각이 남으므로 소매의 굵기까지 모은다
      let r0 = 0, c0 = 0; for (let v = 0; v < n; v++) if (s[v] > 0.13 && s[v] < 0.22) { K.armPoint(J, s[v], 0, 0, T); r0 += Math.hypot(P[v * 3] - T[0] * sg, P[v * 3 + 1] - T[1] - H0, P[v * 3 + 2] - T[2]); c0++; } r0 = c0 ? (r0 / c0) * 1.18 : 0.08;
      for (let v = 0; v < n; v++) if (s[v] < 0.19) { K.armPoint(J, s[v], 0, 0, T); const x = T[0] * sg, y = T[1] + H0, z = T[2], r = Math.hypot(P[v * 3] - x, P[v * 3 + 1] - y, P[v * 3 + 2] - z), k = Math.min(1, r0 / r) * K.mix(0.92, 1, st(0.09, 0.13, s[v])); if (k < 1) { P[v * 3] = x + (P[v * 3] - x) * k; P[v * 3 + 1] = y + (P[v * 3 + 1] - y) * k; P[v * 3 + 2] = z + (P[v * 3 + 2] - z) * k; } }
    }
    if (dome !== undefined) {                                  // 팔꿈치 쪽 끝을 둥글게 오므린다: 두 토막이 공처럼 겹쳐 어느 각에서도 끊긴 자리가 보이지 않는다
      for (let v = 0; v < n; v++) { const t = (upper ? Math.max(s[v] - dome, 0.035 - s[v]) : dome - s[v]) / 0.05; if (t <= 0) continue; K.armPoint(J, s[v], 0, 0, T); const r = Math.sqrt(Math.max(0, 1 - t * t)), x = T[0] * sg, y = T[1] + H0, z = T[2]; ew.set(P[v * 3] - x, P[v * 3 + 1] - y, P[v * 3 + 2] - z).multiplyScalar(r); P[v * 3] = x + ew.x; P[v * 3 + 1] = y + ew.y; P[v * 3 + 2] = z + ew.z; }
    }
    for (let v = 0; v < n; v++) { vv.fromArray(P, v * 3).sub(upper ? el : W).applyQuaternion(q); if (upper) { vv.z /= 0.29; vv.toArray(P, v * 3); vv.fromArray(N, v * 3).applyQuaternion(q); vv.toArray(N, v * 3); } else { P[v * 3] = -vv.x; P[v * 3 + 1] = vv.y; P[v * 3 + 2] = -vv.z - 0.012; vv.fromArray(N, v * 3).applyQuaternion(q); N[v * 3] = -vv.x; N[v * 3 + 1] = vv.y; N[v * 3 + 2] = -vv.z; } }
    if (!upper) { const sl = pick(b.slot, 2), gl = PP.gloveOf(L); for (let v = 0; v < n; v++) { const z = P[v * 3 + 2]; if (sl[v * 2] !== 4 || z > 0.075) continue; const k = gl ? K.mix(sex ? 0.78 : 0.92, 1, st(0.02, 0.075, z)) : K.mix(sex ? 1.16 : 1.35, 1, st(0, 0.07, z)); P[v * 3] *= k; P[v * 3 + 1] *= k; } }      // 맨팔의 손목: 장갑을 꼈으면 장갑 목 속으로 넣고(살이 장갑을 톱니처럼 뚫지 않게), 맨손이면 손목 굵기에 맞춘다(손 끝이 팔 밖으로 들뜨지 않게)
    g.userData.s = s; return g;
  }
  /* 아래팔의 굵기(붕대가 감기는 자리): [z, 옆, 위아래] */
  function radii(g) { const P = g.attributes.position.array, o = []; for (let i = 0; i < 16; i++) { const z = i * 0.02; let x = 0, y = 0; for (let v = 0; v < P.length; v += 3) if (Math.abs(P[v + 2] - z) < 0.016) { x = Math.max(x, Math.abs(P[v])); y = Math.max(y, Math.abs(P[v + 1])); } if (x > 0) { const l = o[o.length - 1]; if (l) { x = Math.min(x, l[1] * 1.12); y = Math.min(y, l[2] * 1.12); } o.push([z, x, y]); } } return o.length > 1 ? o : null; }

  /* ───── 화면의 두 손 ───── arms.js의 Hand가 가진 이름(pose, has, blend, place, show, mesh, fore, cache, cur)은 그대로 둔다 */
  let vr = false; const init0 = A.init, build0 = A.build;
  A.build = (spec) => ({ v: Float32Array.from(HK.pack(spec)) }); A.build0 = build0;
  function convert(h) {
    const s = (h.skin = new Skin(h.mesh, h.side)); h.cache = {}; h.cur = 'open'; h.k = 1; h.fv = Float32Array.from(s.v); h.tv = s.v; h.fore.material = mat(); const place0 = h.place;
    h.pose = function (name, spec, t) { if (name === this.cur) return; const to = this.cache[name] || (this.cache[name] = A.build(spec || A.POSES[name] || PP.HANDPOSE[name] || PP.HANDPOSE.open)); this.cur = name; this.fv.set(s.v); this.tv = to.v; this.sp = t ? 1 / t : 1e9; this.k = 0; if (!t) this.blend(1); };
    h.blend = function (dt) { if (this.k >= 1) return; this.k = Math.min(1, this.k + dt * this.sp); const e = G.smooth(this.k), a = this.fv, b = this.tv; for (let i = 0; i < 25; i++) s.v[i] = a[i] + (b[i] - a[i]) * e; s.write(); };      // 숫자끼리 섞어 손가락이 마디를 따라 돈다
    h.place = function (p, q, el) { place0.call(this, p, q, el); s.wrist(q, this.fore.quaternion); };
  }
  A.dress = function () {
    if (!A.R || !A.R.skin) return; const L = look(); for (const h of [A.R, A.L]) { h.skin.dress(L); h.fore.geometry.dispose(); h.fore.geometry = armGeo(L, h.side, vr ? 0.222 : 0.05, 9, false, vr ? 0.272 : undefined); } A.fore = radii(A.L.fore.geometry) || A.fore; if (G.offGlove && G.offFist && ownOff) offHand();
  };
  A.setVR = function (on) { if (on === vr) return; vr = on; A.dress(); };
  A.init = function () { init0.apply(A, arguments); convert(A.R); convert(A.L); A.dress(); };

  /* ───── 지도 든 손(xrhud.js의 펼친 손과 주먹) ───── 손과 아래팔을 한 모델로 잇는다 */
  let ownOff = false;
  function merge(l) { const o = new THREE.BufferGeometry(), I = []; let n = 0; for (const g of l) { const ix = g.index.array; for (let i = 0; i < ix.length; i++) I.push(ix[i] + n); n += g.attributes.position.count; } for (const k of ['position', 'normal', 'ppU', 'ppM', 'ppA', 'ppB']) { const a = l[0].attributes[k], r = new a.array.constructor(n * a.itemSize); let p = 0; for (const g of l) { r.set(g.attributes[k].array, p); p += g.attributes[k].array.length; } o.setAttribute(k, new THREE.BufferAttribute(r, a.itemSize, a.normalized)); } o.setIndex(I); return o; }
  function offHand() {
    const L = look(), z = V(0, 0, -1), y = V(0, 1, 0), x = V().crossVectors(y, z), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)), at = V(0, -0.012, 0.062), f = V(0.02, -0.07, 0.24).normalize(), r = V().crossVectors(y, f).normalize(), u = V().crossVectors(f, r), arm = new THREE.Matrix4().makeBasis(r, u, f).setPosition(at.x, at.y, at.z + 0.012);
    for (const [m, name] of [[G.offGlove, 'open'], [G.offFist, 'fist']]) { const s = new Skin({}, 1); s.v.set(name === 'open' ? HK.pack(A.POSES.open) : HK.vec(name)); s.dress(L); qi.setFromRotationMatrix(arm); s.wrist(q, qi.clone()); const h = s.g.applyMatrix4(new THREE.Matrix4().compose(at, q, V(1, 1, 1))), a = armGeo(L, 1, 0.232, 9, false, 0.282).applyMatrix4(arm), old = m.geometry; m.geometry = merge([h, a]); m.material = mat(); old.dispose(); h.dispose(); a.dispose(); }
    ownOff = true;
  }
  G.on('init', () => { if (G.offGlove && G.offFist) offHand(); });

  /* ───── VR의 두 손 ───── 손 모양은 숫자 25개를 그대로 받는다(xrhands.js) */
  if (X && X.Hand) {
    const H1 = X.Hand;
    X.Hand = function (left) {
      const h = new H1(left), side = left ? 1 : 0, s = (h.skin = new Skin(h.mesh, side)); h.cur = s.v; h.mesh.material = h.fore.material = h.upper.material = mat(); let ow = null; const place0 = h.place;
      h.dress = function () { const L = look(); s.dress(L); this.dirty = true; const g = armGeo(L, side, -0.02, 0.36, true, 0.305); this.upper.geometry.dispose(); this.upper.geometry = g; this.own = !(G.arms && G.arms.R && G.arms.R.skin); if (this.own) { if (ow) ow.dispose(); ow = this.fore.geometry = armGeo(L, side, 0.222, 9, false, 0.272); } else { A.setVR(true); this.fore.geometry = (side ? A.L : A.R).fore.geometry; } };
      h.pose = function (to, k) { const c = s.v; let d = this.dirty ? 1 : 0; for (let i = 0; i < 25; i++) { const e = to[i] - c[i]; if (e > 0.003 || e < -0.003) { c[i] += e * k; d = 1; } } if (!d) return; this.dirty = false; s.write(); };
      h.place = function (p, q, el, sh) { place0.call(this, p, q, el, sh); s.wrist(q, this.fore.quaternion); };
      h.dress(); return h;
    };
    X.Hand.prototype = H1.prototype;
  }
  /* 두 팔(아래팔 둘, 위팔 둘)을 그리기 한 번으로: arms.js의 A.sleeves와 같은 셈을 새 소매(무늬 배열)로 한다. 네 조각은 자리표로만 남고 그리기 직전에 그 자리를 조각마다의 행렬로 넘긴다 */
  const SL = { h: [null, null], m: null, sig: [], v: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) } }, src = (i) => { const h = SL.h[i >> 1]; return h ? (i & 1 ? h.upper : h.fore) : null; };
  function sleeveMat() {
    const b = mat(), m = LOW ? new THREE.MeshLambertMaterial({}) : new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    m.onBeforeCompile = (s, r) => { b.onBeforeCompile.call(b, s, r); s.uniforms.uP = SL.v; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uP[4]; attribute float aB;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmat4 gPm = uP[int(aB + 0.001)]; objectNormal = mat3(gPm) * objectNormal;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = (gPm * vec4(transformed, 1.0)).xyz;'); };
    m.customProgramCacheKey = () => b.customProgramCacheKey() + 'sl'; return m;
  }
  const seen = (o) => { while (o && o !== G.scene) { if (!o.visible) return false; o = o.parent; } return !!o; };
  function slMake() { const M = (SL.m = new THREE.Mesh(new THREE.BufferGeometry(), sleeveMat())); M.frustumCulled = false; M.name = 'vrsleeves'; if (!LOW) M.receiveShadow = true; G.scene.add(M); M.onBeforeRender = () => { for (let i = 0; i < 4; i++) { const m = src(i); if (m && m.userData.on) SL.v.value[i].copy(m.matrixWorld); else SL.v.value[i].makeScale(0, 0, 0); } }; }
  A.sleeves = function () {
    if (!SL.h[0] && !SL.h[1]) return; let on = false, dirty = !SL.m;
    for (let i = 0; i < 4; i++) { const m = src(i), v = !!m && G.inVR && seen(m); if (m) m.userData.on = v; on = on || v; if (m && m.geometry !== SL.sig[i]) dirty = true; }
    if (!on) { if (SL.m) SL.m.visible = false; return; }
    if (!SL.m) slMake();
    if (dirty) { const l = [], b = []; for (let i = 0; i < 4; i++) { const m = src(i), g = m && m.geometry; SL.sig[i] = g; if (!g || !g.attributes.ppA) continue; l.push(g); for (let k = g.attributes.position.count; k > 0; k--) b.push(i); } if (l.length) { SL.m.geometry.dispose(); SL.m.geometry = merge(l); SL.m.geometry.setAttribute('aB', new THREE.Float32BufferAttribute(b, 1)); } }
    SL.m.visible = true;
  };
  /* arms.js도 init에서 Hand를 감싸지만(옛 소매용) 그것은 새 손을 부르지 못한다: 우리 것을 다시 놓는다 */
  const mine = X && X.Hand; if (mine) G.on('init', () => { X.Hand = function (left) { const h = new mine(left); SL.h[left ? 1 : 0] = h; h.fore.layers.mask = h.upper.layers.mask = 0; return h; }; X.Hand.prototype = mine.prototype; });
  if (LOW) G.on('init', () => { if (!SL.m) { slMake(); SL.m.visible = false; } });      // 소매의 셰이더도 켤 때 함께 만든다(VR로 들어가는 순간 끊기지 않게)
  PP.arms = { mat: mat, Skin: Skin, armGeo: armGeo, handGeo: handGeo };
})();
