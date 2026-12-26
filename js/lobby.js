/* 잿빛 고리 · lobby — 개인 대기실: 비행선 상갑판에 선 내 캐릭터와 분대원, 그것을 비추는 카메라와 인물 조명
   G.LB.view('group' | 'body' | 'face')  화면을 바꾼다: 분대 단체 사진, 옷을 고를 때의 전신, 얼굴·머리를 고를 때의 얼굴 가까이(lobbyui.js가 부른다)
   G.LB.pose(av, 이름, dt)  두 손의 자리를 정해 주는 서 있는 자세: strap 배낭끈을 쥔다, hip 한 손을 허리에, clasp 두 손을 앞에 모은다, one 한 손만 끈에 */
(function () {
  'use strict';
  const G = window.G, S = G.SHIP, P = G.player, RIG = G.RIG;
  const CHEER = { speed: 0, crouch: false, air: false, aim: false, pitch: 0, low: -1, cheer: true, smile: true, look: 'cam' };       // low: 총을 든 각(음수면 머리 위로 치켜든다)
  /* 카메라 자리(캐릭터 기준): 거리, 옆으로 비낀 각(해는 왼쪽 앞에서 비춘다), 눈높이, 바라보는 점 높이, 시야각. 인물 렌즈답게 멀리서 좁은 화각으로 담는다 */
  const VIEW = { group: { dist: 6, ang: 0.02, h: 1.48, look: 0.96, fov: 25 }, body: { dist: 5.4, ang: 0.06, h: 1.4, look: 0.91, fov: 25 }, face: { dist: 1.22, ang: 0.08, h: 0, look: 0, fov: 22 } };
  const LB = (G.LB = { dist: 5.7, ang: 0.02, h: 1.5, look: 0.97, fov: 27.5, yaw: 0, at: 'group', x: 0 });
  const HX = -1.35, HZ = -15.35;                                   // 상갑판 가운데, 뱃머리 난간 앞(뒤로 바다와 하늘이 열린다). VR은 예전처럼 도약대 들머리에 선다
  let av = null, sig = '', yawUser = 0, t = 0, vw = 0, vh = 0, viewOn = false, gaze = 0, cut = true;
  const ME = { hold: 0, speed: 0, crouch: false, air: false, aim: false, pitch: 0, headYaw: 0 }, CP = new THREE.Vector3();      // 내 캐릭터의 자세(고개는 나를 본다)
  LB.view = function (k) { if (!VIEW[k] || LB.at === k) return; LB.at = k; if (k !== 'group') yawUser = 0; };

  /* ───── 인물 조명 ───── 사람들의 재질(pmhook.js)에만: 해의 세기를 조금 낮추고, 반대쪽에서 부드러운 채움빛을, 뒤에서 머리카락과 어깨 끝에 밝은 선을 준다 */
  G.portraitLight = function (k) { const U = G.PP && G.PP.keyU; if (U) U.value.set(0.05 * k, 1 - 0.02 * k, 1.15 * k, 0); };

  /* ───── 사진관 ───── 얼굴이 사진 같은 그림에서 왔으므로 빛도 사진관처럼: 카메라 조금 위의 크고 부드러운 주광, 둘레에서 오는 고른 채움빛, 뒤에서 머리카락 끝을 가르는 선.
     새 빛을 더하지 않고 있던 해와 하늘빛의 자리·세기를 대기실에 있는 동안만 바꾼다(빛의 수가 그대로라 셰이더를 다시 만들지 않고, 헤드셋에서도 값이 들지 않는다). 하늘의 해와 바다는 그대로다 */
  const LIT = (LB.lit = { k: 0, yaw: 0, gain: 1, key: 0.92, sky: 0.6 }), DIR = new THREE.Vector3(), COL = {}; let sun = null, hemi = null, own = false;
  const KEYC = [1, 0.965, 0.93], SKYC = [0.95, 0.97, 1], GNDC = [0.86, 0.79, 0.73];
  function lights() { if (!sun) for (const o of G.scene.children) { if (o.isDirectionalLight && o.castShadow !== false && !sun) sun = o; if (o.isHemisphereLight && !hemi) hemi = o; } return sun && hemi; }
  function unlight() { if (!own) return; own = false; sun.color.copy(COL.s); hemi.color.copy(COL.h); hemi.groundColor.copy(COL.g); }      // 자리와 세기는 render.js가 프레임마다 다시 적는다. 빛깔만 되돌린다
  function light() {
    const k = LIT.k; if (k <= 0 || !lights()) return; if (!COL.s) { COL.s = new THREE.Color(); COL.h = new THREE.Color(); COL.g = new THREE.Color(); }
    COL.s.copy(sun.color); COL.h.copy(hemi.color); COL.g.copy(hemi.groundColor); own = true;
    const e = LIT.gain * 0.85 / (G.renderer.toneMappingExposure || 0.85), l = sun.position.distanceTo(sun.target.position), mix = (c, t) => { c.r += (t[0] - c.r) * k; c.g += (t[1] - c.g) * k; c.b += (t[2] - c.b) * k; };
    if (!LIT.soft) {                                                // soft(훈련장·대기실): 해의 자리는 두고 세기만 하늘빛으로 옮긴다
      const a = (G.inVR && LIT.room && av ? Math.atan2(P.hx - av.root.position.x, P.hz - av.root.position.z) : LIT.yaw) - 0.36; DIR.subVectors(sun.position, sun.target.position).normalize().multiplyScalar(1 - k); DIR.x += Math.sin(a) * 0.86 * k; DIR.y += 0.5 * k; DIR.z += Math.cos(a) * 0.86 * k; DIR.normalize();
      sun.position.copy(sun.target.position).addScaledVector(DIR, l);
    }
    mix(sun.color, KEYC); mix(hemi.color, SKYC); mix(hemi.groundColor, GNDC); sun.intensity += (LIT.key * e - sun.intensity) * k; hemi.intensity += (LIT.sky * e - hemi.intensity) * k;
  }
  /* 흐린 배경(PC): 사람 뒤 1 m 남짓에 세운 막에, 사람을 빼고 찍어 둔 풍경을 흐리게 비춘다(긴 렌즈의 얕은 초점처럼). 풍경은 화면을 바꿀 때 한 번만 찍는다.
     veil이면 막을 사람 앞에도 한 번 더 그려, 다 준비된 사람이 흐린 풍경에서 부드럽게 떠오르게 한다 */
  const BG = { rt: null, cam: null, m: null, f: null, u: null, at: '', t: 9, veil: 1, on: 0 };
  function backdrop() {
    BG.rt = new THREE.WebGLRenderTarget(768, 432, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, encoding: THREE.sRGBEncoding }); BG.rt.isXRRenderTarget = true; BG.rt.texture.internalFormat = 'RGBA8'; BG.cam = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 1200);
    BG.u = { tB: { value: BG.rt.texture }, vp: { value: new THREE.Matrix4() }, k: { value: new THREE.Vector4(1, 0, 0, 0.8) }, k2: { value: new THREE.Vector2(0.4, 0.56) }, k3: { value: new THREE.Vector2(1, 1) } };
    const mk = (front) => { const u = Object.assign({}, BG.u, { a: { value: 1 } }), M = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: !front, depthTest: !front, fog: false, toneMapped: false, uniforms: u,
      vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform sampler2D tB; uniform mat4 vp; uniform vec4 k; uniform float a; uniform vec2 k2, k3; varying vec3 vP; void main() { vec4 q = vp * vec4(normalize(vP - cameraPosition), 0.0); vec2 u = q.xy / q.w * 0.5 + 0.5; vec3 c = vec3(0.0);'
        + ' for (int i = 0; i < 12; i++) { float r = sqrt((float(i) + 0.5) / 12.0), t = float(i) * 2.39996; c += texture2D(tB, clamp(u + vec2(cos(t), sin(t) * 1.78) * r * 0.017 * k.x, 0.004, 0.996), 2.4 * k.x).rgb; } c /= 12.0;'
        + ' float y = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(y), c, 0.92) * k.w * (1.16 - 0.5 * min(1.0, dot(k2 - gl_FragCoord.xy / k3, k2 - gl_FragCoord.xy / k3) * 2.4)); gl_FragColor = vec4(c, a * smoothstep(k.y, k.z, vP.y)); }' })); M.frustumCulled = false; M.renderOrder = front ? 990 : -60; M.visible = false; M.matrixAutoUpdate = true; G.scene.add(M); return M; };
    BG.m = mk(false); BG.f = mk(true);
  }
  function shoot() {                                             // 사람을 빼고 풍경만 찍는다
    const R = G.renderer, C = BG.cam, c = G.camera, H = [], hide = (o) => { if (o && o.visible) { o.visible = false; H.push(o); } }, au = R.shadowMap.autoUpdate, rt = R.getRenderTarget(); for (const a of G.AV.all) hide(a.root); hide(BG.m); hide(BG.f);
    c.updateWorldMatrix(true, false); c.getWorldPosition(C.position); c.getWorldQuaternion(C.quaternion); C.far = c.far; C.updateProjectionMatrix(); C.updateMatrixWorld(true); R.shadowMap.autoUpdate = false;
    try { R.setRenderTarget(BG.rt); R.clear(); R.render(G.scene, C); } finally { R.setRenderTarget(rt); R.shadowMap.autoUpdate = au; for (const o of H) o.visible = true; }
    BG.u.vp.value.extractRotation(C.matrixWorldInverse).premultiply(C.projectionMatrix); BG.on = 1;
  }
  const FW = new THREE.Vector3();
  function curtain(dt, at, hy) {
    if (!BG.m) backdrop(); BG.t += dt; const key = at + (G.skyIdx || 0); if (key !== BG.at) { BG.at = key; BG.t = 0; if (!BG.on) shoot(); } else if (BG.t < 8 && BG.t > 0.9) { BG.t = 9; shoot(); }      // 화면을 바꾸고 카메라가 자리를 잡으면 한 번 더
    const c = G.camera; c.updateWorldMatrix(true, false); c.getWorldDirection(FW); c.getWorldPosition(CP); const t = 2 * Math.tan(c.fov * 0.0087266);
    for (const [M, d] of [[BG.m, LB.dist + (at === 'group' ? 0.72 : 0.6)], [BG.f, 0.4]]) { M.position.copy(CP).addScaledVector(FW, d); c.getWorldQuaternion(M.quaternion); M.scale.set(t * d * c.aspect * 1.7, t * d * 1.5, 1); }
    BG.u.k.value.set(at === 'face' ? 0.8 : at === 'body' ? 0.6 : 0.45, at === 'face' ? -99 : hy + 0.02, at === 'face' ? -98 : hy + 0.5, at === 'group' ? 0.88 : 0.8); G.renderer.getDrawingBufferSize(BG.u.k3.value); BG.m.visible = !!BG.on; BG.f.visible = !!BG.on && BG.veil > 0.004; BG.f.material.uniforms.a.value = BG.veil * BG.veil * (3 - 2 * BG.veil);
  }
  const studioOff = () => { unlight(); LIT.k = 0; if (BG.m) { BG.m.visible = BG.f.visible = false; BG.at = ''; } };
  G.on('tick', (dt, now, s) => { if (s === 'room') { unlight(); LIT.k = 0.45; LIT.gain = 1.35; LIT.soft = true; } else if (LIT.soft) { studioOff(); LIT.soft = false; } if (LIT.k <= 0) return; light(); if (LIT.room && s === 'title' && !G.inVR && !G.isQuest) curtain(dt, LB.at, S.home[1]); else if (BG.m) BG.m.visible = BG.f.visible = false; if (LB.after) LB.after(dt); });

  /* 대기실의 웃음은 입술을 다문 옅은 웃음이다(판에서는 그대로) */
  const SMILE = [0.2, 0.42, 0, 0, 0.05, 0, 0]; let smile0 = null; const softSmile = (on) => { const X = G.PFR && G.PFR.EX; if (!X || !!smile0 === on) return; if (on) { smile0 = X.smile; X.smile = SMILE; } else { X.smile = smile0; smile0 = null; } };

  /* ───── 다 갖춘 얼굴만 보인다 ───── 사진 살갗과 머리카락 그림이 풀리기 전에는 눈썹·입술이 없다. 준비되면 참. 머리카락은 1.5초까지만 기다리고, 눈썹·입술이 있는 살갗 그림은 올 때까지 기다린다(그동안 앞사람이나 흐린 풍경이 보인다) */
  const whoOf = (L) => { const F = G.PFR; return F && F.real && F.ready && F.who && F.load ? F.who(L) : null; };
  const early = (L) => { const w = whoOf(L); if (w && w.n < 2 && !w.job) G.PFR.load(w, 256).then(() => G.PFR.load(w)); };      // 작은 그림이 먼저(1/16의 일), 곧이어 큰 그림
  function whole(a) {
    const V = a.lv && a.lv[G.isQuest ? 1 : 0], w = V && V.ok && V.head && V.head.w; if (!V || !V.ok) return false; if (!w || !G.PFR.real) return true; a.wt = a.wt || performance.now();
    if (a.hw === undefined) { a.hw = 0; Promise.resolve(G.PFR.photoWait && G.PFR.photoWait(w.no)).then(() => { a.hw = 1; }); } const u = performance.now() - a.wt, ok = (w.n > 1 && (a.hw === 1 || u > 1500)) || u > 15000; G.PFR.sync = !ok && u > 250; return ok;      // 오래 걸리면 쉬지 않고 푼다
  }

  /* ───── 서 있는 자세 ───── 걸음 켜가 만든 숨 쉬는 몸(무게를 옮겨 싣는 다리와 고개)은 그대로 두고 두 팔만 다시 놓는다 */
  const V = () => new THREE.Vector3(), W1 = V(), F1 = V(), B1 = V(), L1 = V(), W0 = V(), L0 = V(), Q0 = new THREE.Quaternion();
  /* i 손(1 왼손), 틀(che 가슴, pel 골반), 손목 자리, 손가락 쪽, 손등 쪽, 팔꿈치 쪽: x는 바깥이 + */
  const ARMS = {
    strap: ['che', [0.142, 0.075, 0.148], [-0.42, 0.86, 0.02], [0.35, 0.2, 0.9], [0.55, -0.8, -0.35], 'fist'],
    hip: ['pel', [0.222, 0.115, -0.005], [-0.42, -0.5, 0.75], [0.82, 0.3, 0.45], [0.9, 0.05, -0.55], 'flat'],
    front: ['pel', [-0.005, 0.02, 0.178], [-0.72, -0.62, 0.12], [0.12, 0.2, 0.97], [0.75, -0.3, -0.5], 'open'],
    over: ['pel', [0.035, 0.03, 0.205], [-0.8, -0.5, 0.1], [0.1, 0.3, 0.95], [0.75, -0.3, -0.5], 'open']
  };
  const SET = { strap: ['strap', 'strap'], hip: ['hip', ''], one: ['', 'strap'], clasp: ['front', 'over'] };
  function place(T, i, k, sex) {
    const A = ARMS[k], s = i ? 1 : -1, che = A[0] === 'che', at = che ? T.che : T.pel, q = che ? T.cq : T.pq, on = (o, v) => o.set(s * v[0], v[1], v[2]).applyQuaternion(q), w = sex ? 1 : 0.94;
    T.W[i].copy(on(W1, [A[1][0] * w, A[1][1], A[1][2]])).add(at); RIG.handQ(T.hdq[i], on(F1, A[2]), on(B1, A[3])); RIG.arm(T, i, on(L1, A[4]), sex);
  }
  LB.pose = function (a, name) {
    const K = a.em && a.em.w > 0.98 ? null : SET[name], u = a.em ? 1 - a.em.w * a.em.w * (3 - 2 * a.em.w) : 1;      // 몸짓(emote.js)에 드나드는 동안에는 두 팔을 이어 준다
    if (!a.hand0) { a.hand0 = a.hand; a.hand = (i, k) => a.hand0(i, (a.wantH && a.wantH[i]) || k); }
    a.wantH = K && u > 0.5 ? K.map((k) => (k ? ARMS[k][5] : '')) : null; if (!K || !a.T || !a.posed) return;
    for (let i = 0; i < 2; i++) if (K[i]) { const T = a.T; if (u < 1) { W0.copy(T.W[i]); Q0.copy(T.hdq[i]); L0.subVectors(T.E[i], T.S[i]).normalize(); } place(T, i, K[i], a.sex); if (u < 1) { T.W[i].lerp(W0, 1 - u); T.hdq[i].slerp(Q0, 1 - u); L1.normalize().lerp(L0, 1 - u); RIG.arm(T, i, L1, a.sex); } if (a.hand && a.wantH) a.hand(i, a.wantH[i]); } RIG.write(a.rig, a.T);
  };
  /* 대기실의 한 사람: st { kind 자세 이름이나 'gun', hold 총 드는 버릇 0~2, gun 총 } */
  function stand(a, s, st, dt) {
    s.weapon = st.kind === 'gun' ? st.gun || 'rifle' : null; s.hold = st.hold || 0; a.pin = false;      // pin이면 총 드는 버릇이 하나뿐이다(pmarms.js)
    if (a.heldId !== (st.gun || 'rifle') && G.holdWeapon) G.holdWeapon(a, st.gun || 'rifle');
    if (st.kind !== 'gun') LB.pose(a, ''); G.poseAvatar(a, s, dt); a.pin = true; LB.pose(a, st.kind);
  }

  let prev = null;
  function rebuild() {
    const s = G.profile.look.join();
    if (s === sig && av) return;
    sig = s;
    const was = av ? av.root.visible : false, L = G.lookOf(G.profile.look); early(L);
    if (prev) { if (av && !whole(av)) { G.dropAvatar(av); av = null; } else { G.dropAvatar(prev); prev = null; } }      // 빠르게 넘기면 아직 덜 된 사람은 건너뛴다
    if (av && was && G.state === 'title' && !G.inVR) prev = av; else if (av) G.dropAvatar(av);
    av = G.meAv = G.makeAvatar(L.jacket, L);
    av.root.position.set(S.home[0], S.home[1], S.home[2]); av.root.visible = was;
    G.scene.add(av.root);
    if (G.squadTones && G.state !== 'play') G.squadTones(false);      // 내 분대는 내가 고른 강조색과 배낭 색을 함께 쓴다
  }
  G.initLobby = function () { if (G.profile.fresh && G.starterLook) G.starterLook(); rebuild(); G.onProfile(rebuild); const go = () => { if (!G.PFR || !G.PFR.who) return; if (G.PFR.ready) early(G.lookOf(G.profile.look)); else setTimeout(go, 30); }; go(); };      // 내 얼굴의 그림을 누구보다 먼저 푼다
  /* 분대원(분대전을 골랐을 때 대기실에서 내 곁에 선다): 판이 시작되면 함께 뛰어내릴 바로 그 봇들의 모습이다 */
  const mates = [], MS = [], IDLES = [{}, {}, {}].map(() => ({ speed: 0, crouch: false, air: false, aim: false, pitch: 0 }));
  const ME_ST = { kind: 'gun', gun: 'rifle', hold: 0 }, ST = [{ kind: 'strap', gun: 'rifle' }, { kind: 'gun', gun: 'smg', hold: 2 }, { kind: 'hip', gun: 'shotgun' }];
  const DUO = [[-0.86, -0.12, 0.16]], TRIO = [[-0.84, -0.3, 0.24], [0.82, -0.38, -0.26]], QUAD = [[-0.8, -0.34, 0.2], [0.8, -0.4, -0.24], [-1.58, 0.0, 0.36]];      // 분대원이 설 자리 [옆, 앞뒤, 몸을 돌린 각]: 어깨가 서로 가리지 않게 엇갈려 선다
  /* 가까운 몸이 아직 없는 사람은 한 프레임에 한 명씩만 짓는다: 셋이 한꺼번에 나타나며 화면이 멈칫하지 않게 */
  const has = (a) => { const V = a.lv && a.lv[G.isQuest ? 1 : 0]; return !!(V && V.ok); };
  const vrOK = () => !LIT.room;
  function showMates(n, dt, place, low) {
    let made = !av || !has(av);
    for (let i = 0; i < 3; i++) {
      if (i >= n) { if (mates[i]) mates[i].root.visible = false; continue; }
      const me = G.lookOf(G.profile.look), b = G.bots && G.bots[i], L = Object.assign({}, (b && b.av && b.av.look) || G.randomLook(i), { helm: me.helm, pack: me.pack }), k = JSON.stringify(L);
      if (MS[i] !== k) { if (mates[i]) G.dropAvatar(mates[i]); mates[i] = G.makeAvatar(L.jacket, L); MS[i] = k; G.scene.add(mates[i].root); }
      const a = mates[i];
      if (!has(a)) { if (made) { a.root.visible = false; continue; } made = true; }
      G.lodAvatar(a, false); G.markAvatar(a, false); a.root.visible = vrOK() || whole(a);
      place(a, i);
      if (low) { CHEER.low = low(i); G.poseAvatar(a, CHEER, dt); continue; }
      /* 저마다 다른 때에 나를 보거나 곁의 사람을 보거나 바다를 본다 */
      const s = IDLES[i], u = t * 0.23 + i * 2.1, w = Math.sin(t * (0.19 + i * 0.043) + i * 2.4), eye = eyeTo(a); s.headYaw = w > -0.15 ? eye : w > -0.6 ? 0.5 * Math.sin(u) - Math.sign(a.root.position.x - av.root.position.x) * 0.3 : eye * 0.3;
      s.headPitch = 0.04 * Math.sin(u * 1.7); s.look = w > -0.15 ? 'cam' : null; s.smile = w > 0.86; converse(i, a, s); stand(a, s, ST[i], dt);
    }
  }
  /* 기다리는 동안: 몇 초마다 두 사람이 마주 보고 한마디 나눈다(-1 나). 듣는 사람은 고개를 끄덕이고, 이따금 빈손인 사람이 몸을 푼다 */
  const TALK = { a: -2, b: -2, t: 3, len: 0, idle: 9, n: 0 };
  function chat(dt, n) {
    if ((TALK.t -= dt) < 0) { if (TALK.a > -2 || n < 1) { TALK.a = TALK.b = -2; TALK.t = 2.5 + Math.random() * 4; } else { TALK.a = ((Math.random() * (n + 1)) | 0) - 1; do TALK.b = ((Math.random() * (n + 1)) | 0) - 1; while (TALK.b === TALK.a); TALK.t = TALK.len = 2.6 + Math.random() * 2.4; } }
    if (n > 0 && (TALK.idle -= dt) < 0) { TALK.idle = 11 + Math.random() * 10; const i = (Math.random() * n) | 0, a = mates[i], id = ['stretch', 'dust', 'think', 'warm', 'ok', 'laugh'][TALK.n++ % 6]; if (a && a.posed && !a.em && ST[i].kind !== 'gun' && i !== TALK.a && G.emoteStart) G.emoteStart(a, id, id === 'warm' ? {} : null); }
    if (n > 0) for (const a of mates) if (a && a.em && a.em.id === 'warm' && a.em.t > 5) a.em.out = true;
  }
  const other = (i) => (TALK.a === i ? TALK.b : TALK.b === i ? TALK.a : -2), body = (i) => (i < 0 ? av : mates[i]);
  /* 이야기하는 사람이면 상대를 보는 고개를 s에 적는다 → 이야기하는 중인가 */
  function converse(i, a, s) {
    const j = other(i), o = j > -2 && body(j), F = a.face; if (F && !a.em) F.talk = 0; if (!o || !o.root.visible || a.em) return false; const p = a.root.position, q = o.root.position, u = TALK.len - TALK.t;
    s.headYaw = G.clamp(G.angDiff(a.root.rotation.y, Math.atan2(q.x - p.x, q.z - p.z)), -1.15, 1.15) * 0.92; s.look = null; const sp = TALK.a === i;
    if (sp) { if (F) F.talk = u > 0.5 && TALK.t > 0.5 ? 0.6 : 0; s.headPitch = 0.05 * Math.sin(u * 4.3) * Math.sin(u * 1.9); s.smile = u > 1.6; } else { s.headPitch = u > 1.1 ? 0.085 * Math.sin((u - 1.1) * 7) * Math.max(0, Math.sin((u - 1.1) * 1.7)) : 0; s.smile = u > 1.9; }
    return true;
  }
  G.lobbyTurn = function (d) { yawUser += d; };
  const eyeTo = (a) => G.clamp(G.angDiff(a.root.rotation.y, Math.atan2(CP.x - a.root.position.x, CP.z - a.root.position.z)), -0.8, 0.8);

  /* 화면 가운데를 옮긴다: 넓은 화면은 오른쪽 패널을 피해 왼쪽으로, 좁은 화면은 아래 패널을 피해 위로 */
  function view(on) {
    const cam = G.camera, cv = G.renderer.domElement, w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
    if (!on) { if (viewOn) { viewOn = false; cam.clearViewOffset(); } return; }
    if (viewOn && w === vw && h === vh) return;
    viewOn = true; vw = w; vh = h;
    if (w >= 860 || w > h * 1.6) cam.setViewOffset(w, h, Math.round(Math.min(w * 0.19, 260)), 0, w, h);
    else cam.setViewOffset(w, h, 0, Math.round(h * 0.11), w, h);
  }

  G.updateLobby = function (dt) {
    const rig = G.rig, cam = G.camera, vr = G.inVR, hx = vr ? S.home[0] : HX, hy = S.home[1], hz = vr ? S.home[2] : HZ, size = G.mode ? G.mode().size : G.opt.squad ? 3 : 1, at = vr ? 'group' : LB.at;
    t += dt; unlight(); softSmile(true); LIT.k = vr ? 0.8 : 1; LIT.room = true; LIT.yaw = vr ? Math.atan2(P.hx, P.hz + 17.7) : 0; LIT.key = vr ? 1.12 : 0.92; LIT.sky = vr ? 0.5 : 0.6; LIT.gain = vr ? 1.12 : LB.at === 'group' ? 1.18 : 1.08;
    G.lodAvatar(av, false); G.portraitLight(1); const ok = whole(av); av.root.visible = ok; if (prev) { prev.root.visible = !ok; if (ok) { G.dropAvatar(prev); prev = null; BG.veil = 0.8; } } BG.veil += ((ok || prev ? 0 : 1) - BG.veil) * (1 - Math.exp(-dt * 7));
    if (vr) {                                                                         // VR: 도약대 들머리에 서서 나를 마주 본다(거울 삼아)
      av.root.position.set(0, hy, -17.7); av.root.rotation.y = Math.atan2(P.hx, P.hz + 17.7) + yawUser;
    } else {
      view(true);
      const n = at === 'group' ? size : 1, x0 = n > 3 ? 0.4 : n === 2 ? 0.43 : 0;                      // 단체 사진의 가운데가 늘 화면 가운데에 온다
      av.root.position.set(hx + x0, hy, hz);
      /* 바라는 자리로 부드럽게 다가간다. 얼굴은 그 사람의 눈높이에서, 좁은 화면에서는 어깨가 잘리지 않게 물러선다 */
      const Z = VIEW[at], k = cut ? 1 : 1 - Math.exp(-5.5 * dt), eye = (RIG ? RIG.BUILD[av.sex ? 1 : 0].HIP + RIG.BUILD[av.sex ? 1 : 0].EYE - 0.01 : 1.68) * (av.root.scale.x || 1), as = (cam.aspect || 1.6) * (vw >= 860 || vw > vh * 1.6 ? 0.74 : 1), wide = (at === 'face' ? 0.42 : 1.0 + (n - 1) * 0.72) / (2 * Math.tan(Z.fov * 0.0087266) * as);
      const go = (p, v) => { LB[p] += (v - LB[p]) * k; }; go('dist', Math.max(Z.dist, wide)); go('ang', Z.ang); go('h', at === 'face' ? eye - 0.01 : Z.h); go('look', at === 'face' ? eye - 0.05 : Z.look); go('fov', Z.fov);
      let ox = 0; if (at === 'face' && av.T) { const y = av.root.rotation.y, s = av.root.scale.x || 1; ox = (Math.cos(y) * av.T.hed.x + Math.sin(y) * av.T.hed.z) * s; } LB.x += (ox - LB.x) * (cut ? 1 : 1 - Math.exp(-2.2 * dt)); cut = false;      // 무게를 옮겨 실으며 머리가 옆으로 가도 얼굴이 화면 가운데에 온다
      const a = LB.ang + Math.sin(t * 0.17) * 0.03;                                   // 아주 느리게 좌우로 흔들린다
      rig.rotation.y = 0; rig.position.set(hx + LB.x + Math.sin(a) * LB.dist, hy, hz + Math.cos(a) * LB.dist);
      cam.position.set(0, LB.h + Math.sin(t * 0.33) * 0.012, 0); cam.lookAt(hx + LB.x, hy + LB.look, hz);
      av.root.rotation.y = LB.yaw + yawUser + (at === 'face' ? 0.2 : at === 'body' ? 0.12 : -0.1);
      P.air = false;
      G.syncPlayer();
    }
    G.camera.getWorldPosition(CP);
    const n = (vr && G.vrLook) || at !== 'group' ? 0 : size - 1; chat(dt, Math.min(3, n));      // 꾸미기에서는 나만 보인다(VR 꾸미기 거울은 xrmenu.js)
    showMates(n, dt, (a, i) => {
      if (vr) {                                                                    // 메뉴 판(총 든 손 쪽)과 거울 삼은 나에게서 25도 넘게 비켜, 난간 안쪽 갑판에 부채꼴로 선다(왼손잡이는 거울처럼 바뀐다)
        const an = Math.atan2(-0.9, -4.1) + (G.opt.lefty ? -1 : 1) * (0.46 + i * 0.3); a.root.position.set(0.9 + Math.sin(an) * 3, hy, -13.6 + Math.cos(an) * 3); a.root.rotation.y = Math.atan2(P.hx - a.root.position.x, P.hz - a.root.position.z);
      }
      else { const q = (n > 2 ? QUAD : n > 1 ? TRIO : DUO)[i], p = av.root.position; a.root.position.set(p.x + q[0], hy, p.z + q[1]); a.root.rotation.y = LB.yaw + yawUser + q[2]; }
    });
    /* 내 캐릭터가 나(카메라)와 눈을 맞춘다. 가끔(여섯 번에 한 번쯤) 둘레를 살피다가 다시 돌아본다 */
    const eye = eyeTo(av), away = at !== 'face' && Math.sin(t * 0.31 + 1) > 0.84;
    gaze += ((away ? Math.sin(t * 0.8) * 0.55 : eye) - gaze) * (1 - Math.exp(-2.6 * dt));
    ME.headYaw = gaze; ME.look = away ? null : 'cam'; ME.smile = !away && Math.sin(t * 0.52 + 2) > (at === 'face' ? 0.72 : 0.93);      // 눈을 맞추다가 가끔(12초에 한 번쯤) 눈웃음
    ME.headPitch = undefined; if (n > 0 && converse(-1, av, ME)) { gaze += (ME.headYaw - gaze) * (1 - Math.exp(-4 * dt)); ME.headYaw = gaze; }
    ME_ST.kind = at === 'group' ? 'gun' : ''; if (n < 1 && av.face) av.face.talk = 0; stand(av, ME, ME_ST, dt); if (prev) { prev.root.position.copy(av.root.position); prev.root.rotation.y = av.root.rotation.y; } if (at !== 'group') for (const g of [av.held, av.back]) if (g) g.visible = false;               // 총을 내려 들고 숨 쉬며, 무게를 이쪽저쪽 다리로 옮겨 싣는다. 꾸밀 때는 총을 메고 두 손을 내린다
  };
  G.hideLobby = function () { studioOff(); softSmile(false); LIT.room = false; if (prev) { G.dropAvatar(prev); prev = null; } view(false); G.portraitLight(0); cut = true; if (av) { av.root.visible = false; LB.pose(av, ''); } G.winCam = false; for (const m of mates) if (m) m.root.visible = false; };

  /* 우승 장면(PC): 마지막에 서 있던 자리에 내 캐릭터가 총을 치켜들고, 카메라가 그 앞을 좌우로 35°씩 천천히 오간다(등이 아니라 얼굴이 보이게). 색종이 대신 불티가 날린다 */
  const WIN_ST = [{ kind: 'gun', hold: 2 }, { kind: 'hip' }, { kind: 'one' }];
  const WR = 5.4;                                            // 카메라가 물러서는 가장 먼 거리: 좁은 화각의 인물 렌즈로 담는다(가까이 다가서면 화각이 넓어져 사람 크기는 그대로다)
  let winA = 0, winT = 0, puffT = 0, winR = WR;
  /* 우승한 자리의 가슴께에서 a 쪽으로 카메라까지 트인 거리(벽·천장·비탈에 막히면 그 앞까지) */
  function winRoom(R, a) {
    const s = Math.sin(a), c = Math.cos(a), l = Math.hypot(WR, 0.4);
    return Math.max(0.9, Math.min(WR, (G.rayWorld(R.wx, R.wy + 1.35, R.wz, (s * WR) / l || 1e-6, 0.4 / l, (c * WR) / l || 1e-6, l + 0.35) - 0.35) * (WR / l)));
  }
  /* 분대원이 설 자리: 내 곁에서 벽에 막히지 않고 바닥 높이가 같은 곳을 차례로 고른다 */
  const STAND = [[-0.98, 0.12], [1.0, 0.2], [0.48, 0.95], [-0.5, 1.0], [-1.45, 0], [1.45, 0], [1.1, -1], [-1.1, -1], [0, 1.6], [-0.95, 0.45], [0.95, 0.45]];
  function standBy(R) {
    const used = [];
    return R.wm.map(() => {
      for (const s of STAND) {
        const dx = Math.cos(R.wa) * s[0] - Math.sin(R.wa) * s[1], dz = -Math.sin(R.wa) * s[0] - Math.cos(R.wa) * s[1], l = Math.hypot(dx, dz), x = R.wx + dx, z = R.wz + dz, y = G.standAt(x, z, R.wy + 0.2);
        if (used.some((u) => Math.hypot(u[0] - x, u[2] - z) < 0.75) || Math.abs(y - R.wy) > 0.6 || G.rayWorld(R.wx, R.wy + 0.9, R.wz, dx / l || 1e-6, 1e-6, dz / l || 1e-6, l + 0.35) < l + 0.33) continue;
        used.push([x, y, z]); return used[used.length - 1];
      }
      return null;
    });
  }
  G.updateWinCam = function (dt) {
    const R = G.result;
    G.winCam = G.state === 'over' && !!R && R.win && !G.inVR && !G.spec;
    if (!G.winCam) { if (LB.win) { LB.win = 0; G.portraitLight(0); studioOff(); } return; }
    if (R.wx === undefined) { R.wx = P.hx; R.wy = P.y; R.wz = P.hz; R.wa = Math.atan2(P.fx, P.fz) + Math.PI; winA = R.wa; winT = 0; winR = WR; R.gun = P.weapons[P.cur];
      /* 집 안처럼 둘레가 막혔으면 가장 트인 쪽에서 비추고(캐릭터도 그쪽을 본다), 더 좁게 오간다 */
      let best = winA, bd = 0, min = 9;
      for (let i = 0; i < 16; i++) { const a = R.wa + (i / 16) * 6.2832, r = Math.min(winRoom(R, a - 0.35), winRoom(R, a), winRoom(R, a + 0.35)) - 0.02 * Math.abs(((i + 8) % 16) - 8); if (r > bd) { bd = r; best = a; } min = Math.min(min, r); }
      if (min < 2.2) { R.tight = R.wa = best; winA = best; winR = Math.max(0.9, bd); }
    }
    winT += dt; t += dt;
    if (R.tight === undefined) winA = R.wa + Math.sin(winT * 0.24) * 0.6; else winA = R.tight + Math.sin(winT * 0.45) * 0.45;
    view(true);
    G.lodAvatar(av, false); if (!R.ph) { R.ph = 1; av.wt = 0; av.hw = undefined; early(av.look); } av.root.visible = winT > 1.5 || whole(av);
    av.root.position.set(R.wx, R.wy, R.wz); av.root.rotation.y = R.wa;
    G.portraitLight(1); unlight(); LIT.k = 0.72; LIT.yaw = R.wa; LIT.gain = 1.1; CP.set(R.wx + Math.sin(winA) * winR, R.wy + 1.7, R.wz + Math.cos(winA) * winR);
    if (winT < 6.5) { CHEER.low = -1.05 + Math.sin(t * 5) * 0.06; CHEER.cheerKind = 'gun'; CHEER.weapon = R.gun; CHEER.smile = true; G.poseAvatar(av, CHEER, dt); }                  // 이긴 순간에 들고 있던 것을 머리 위로 치켜든다
    else { ME.headYaw = eyeTo(av); ME.look = 'cam'; ME.smile = true; ME.hold = 0; ME.weapon = R.gun; G.poseAvatar(av, ME, dt); }      // 그 뒤로는 숨을 고르며 카메라를 보고 웃는다
    if (R.wm === undefined) R.wm = R.sq ? G.sqMates().filter((m) => m.alive && m.isBot).slice(0, 3) : [], R.wp = standBy(R);      // 살아남은 분대원 봇: 함께 싸운 그 모습 그대로 양옆에 서서 환호한다(예전에는 대기실의 다른 캐릭터로 바꿔 세웠다)
    showMates(0, dt); if (!R.bare) { R.bare = true; for (const m of R.wm) { G.markAvatar(m.av, false); m.av.wt = 0; m.av.hw = undefined; early(m.av.look); } }      // 기념 사진에는 우리 편 표시를 떼고 선다
    R.wm.forEach((m, i) => {
      const w = R.wp[i], x = w ? w[0] : m.x, z = w ? w[2] : m.z;      // 설 자리가 없는 좁은 방이면 싸우던 곳에 그대로 선다
      m.x = x; m.z = z; if (w) m.y = w[1];
      m.g.visible = winT > 1.5 || whole(m.av); m.g.position.set(x, m.y, z); m.g.rotation.set(0, R.wa + (i ? -0.25 : 0.25), 0);
      if (has(m.av) || (R.fr = (R.fr | 0) + 1) > 150) G.lodAvatar(m.av, false); else G.lodDist(m.av, 3 + i);      // 가까운 몸이 아직 없으면 판이 돌 때처럼 여러 프레임에 나눠 짓는다(화면이 멈칫하지 않게)
      /* 저마다 다르게 기뻐한다: 주먹을 쥐거나, 손뼉을 치거나, 두 팔을 든다. 한숨 돌리면 나를 보고 웃는다 */
      if (winT < 8 + i * 1.7) { CHEER.low = undefined; CHEER.cheerKind = ['fist', 'clap', 'arms'][i]; CHEER.weapon = i ? null : m.weapon; G.poseAvatar(m.av, CHEER, dt); }
      else { const s = IDLES[i]; s.headYaw = Math.sin(t * 0.3 + i * 2) > -0.2 ? eyeTo(m.av) : 0.5; s.headPitch = 0; s.look = 'cam'; s.smile = true; stand(m.av, s, WIN_ST[i], dt); }
    });
    CHEER.weapon = CHEER.cheerKind = undefined;
    /* 벽 앞에서는 다가서고(곧 지날 쪽까지 미리 본다), 트이면 천천히 물러난다 */
    const wr = Math.min(winRoom(R, winA), R.tight === undefined ? Math.min(winRoom(R, winA + 0.12), winRoom(R, winA + 0.25)) : WR);
    winR += (wr - winR) * (1 - Math.exp(-(wr < winR ? 9 : 1.6) * dt)); winR = Math.min(winR, winRoom(R, winA));
    G.rig.rotation.y = 0; G.rig.position.set(R.wx + Math.sin(winA) * winR, R.wy, R.wz + Math.cos(winA) * winR);
    G.camera.position.set(0, 1.75 + Math.sin(t * 0.4) * 0.1, 0); G.camera.lookAt(R.wx, R.wy + 1.1, R.wz); LB.win = G.clamp(2 * Math.atan(1.32 / winR) * 57.2958, 26, 62);
    if (winT < 5 && (puffT -= dt) <= 0) {
      puffT = 0.16;
      G.puff(R.wx + (Math.random() - 0.5) * 3, R.wy + 2.6 + Math.random(), R.wz + (Math.random() - 0.5) * 3, 1, Math.random() < 0.5 ? 0.62 : 0.33, 0.2, 7, 2.6);
    }
  };
})();
