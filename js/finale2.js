/* 잿빛 고리 · finale2 — 판의 끝으로 가는 길. ① 마지막 원들의 긴장: 바람이 커지고 색이 빠지며 불티가 날리고, 다섯 명이 남으면 북이 심장처럼 뛴다. ② 몇 번뿐인 큰 알림: 10·5·3명, 홀로 남음, 1 대 2, 마지막 상대.
   ③ 쓰러졌을 때의 한 줄(무엇에, 어디서, 무엇으로)과 세 갈래 선택: 동료, 상대, 결과. 되돌려 보는 동안에도 고를 수 있고, 고르지 않으면 5초 뒤 알맞은 쪽으로 간다(recap.js가 부른다).
   G.tense 0~1 · G.fallCard(on, 다음으로 넘기는 함수) */
(function () {
  'use strict';
  const G = window.G, P = G.player, SQ = G.sq, mk = (t, c, p, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; if (p) p.appendChild(n); return n; };
  G.tense = 0;

  /* ── ① 긴장 ── */
  let left = 99, foes = 99, mine = 1, scan = 0, beat = 0, embers = null, off = [0, 0, 0], sat0 = null;
  function count() {
    let m = 0, n = 0; const one = (x) => { if (!x.alive || x.team === -2 || x.room || x.left) return; if (x === P || (SQ.on && x.team === P.team)) m++; else n++; };
    one(P); for (const b of G.bots) one(b); if (!G.solo) for (const o of G.others) one(o); mine = m; foes = n; left = m + n;
  }
  function goal() {
    const Z = G.zone, N = G.ZONE_PHASES ? G.ZONE_PHASES.length : 8; if (!Z || Z.phase < 2 || P.ride) return 0;
    const z = G.clamp((Z.phase + (Z.state === 'shrink' ? 0.5 : 0) - (N - 4)) / 3.5, 0, 1), c = left <= 2 ? 1 : left <= 3 ? 0.85 : left <= 5 ? 0.65 : left <= 10 ? 0.35 : 0; return Math.max(z * 0.8, c);
  }
  function sparks() {                                          // 바람에 날리는 불티: 카메라 둘레 26 m 상자 안에서 돌고 돈다(그리기 한 번)
    const n = G.isQuest ? 70 : 170, p = new Float32Array(n * 3), r = G.mulberry(909); for (let i = 0; i < n * 3; i++) p[i] = r();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    embers = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { o: { value: new THREE.Vector3() }, k: { value: 0 }, t: { value: 0 }, s: { value: 700 } },
      vertexShader: 'uniform vec3 o; uniform float k, t, s; varying float a; void main() { vec3 b = vec3(26.0, 9.0, 26.0), q = position * b + o + vec3(sin(t * 0.9 + position.y * 40.0), sin(t * 1.7 + position.x * 50.0) * 0.4, cos(t * 0.8 + position.z * 40.0)) * 0.5; q = mod(q - cameraPosition + b * 0.5, b) - b * 0.5; float d = length(q); a = smoothstep(13.0, 7.0, d) * smoothstep(0.7, 2.0, d) * step(position.x * 0.98, k) * (0.45 + 0.55 * sin(t * (5.0 + 7.0 * position.z) + position.y * 70.0)); vec4 m = viewMatrix * vec4(q + cameraPosition, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = clamp(s * (0.018 + 0.03 * position.z) / -m.z, 1.5, 12.0); }',
      fragmentShader: 'varying float a; void main() { float g = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5)); if (g * a < 0.02) discard; gl_FragColor = vec4(mix(vec3(0.9, 0.26, 0.04), vec3(1.0, 0.8, 0.42), g * g), g * a); }' }));
    embers.frustumCulled = false; embers.renderOrder = 6; embers.visible = false; G.scene.add(embers);
  }
  const mayDrum = () => { const A = G.audio, m = A.opt ? A.opt('musFight') : 0; return (m === 1 || (m === 2 && !G.inVR)) && (!A.opt || A.opt('volMusic') > 0.01); };
  function feel(dt, on) {
    const g = on ? goal() : 0; G.tense += (g - G.tense) * (1 - Math.exp(-(on ? 0.5 : 2.5) * dt)); if (!on && G.tense < 0.01) G.tense = 0; const k = G.tense, po = G.post;
    if (po && po.on && !(G.scoped > 0)) { const quiet = G.finale && G.finale.owns() ? 0 : k; if (quiet > 0 || sat0) { sat0 = quiet > 0; po.sat = 1 - 0.2 * quiet; po.vig = 1 + 0.8 * quiet; } }
    if (embers) { embers.visible = k > 0.12 && !(G.scoped > 0.5); if (embers.visible) { const W = G.weather, w = 1.2 + (W ? W.wind * 2 + W.gust * 2 : 1) + k * 2.5, a = W ? W.windA : 0.5, u = embers.material.uniforms; off[0] = (off[0] + Math.cos(a) * w * dt) % 26; off[1] = (off[1] + 0.5 * dt) % 9; off[2] = (off[2] + Math.sin(a) * w * dt) % 26; u.o.value.set(off[0], off[1], off[2]); u.k.value = 0.25 + 0.75 * k; u.t.value = (u.t.value + dt) % 600; u.s.value = (G.renderer.domElement.height || 720) / (2 * Math.tan((G.camera.fov * Math.PI) / 360)); } }
    /* 북의 심장 소리: 둘씩 짝지어 뛴다. 남은 사람이 적을수록 빨라진다. 총성보다 늘 작다 */
    if (on && left <= 5 && k > 0.5 && mayDrum() && G.audio.flat) { if ((beat -= dt) <= 0) { beat = 60 / (left <= 2 ? 84 : left <= 3 ? 72 : 60); G.audio.flat('n.drum', 0.1 + 0.07 * k); second = 0.19; } if (second > 0 && (second -= dt) <= 0) G.audio.flat('n.drum', 0.06 + 0.04 * k); }
  }
  let second = 0;

  /* ── ② 큰 알림 ── */
  let big = null, bigT = 0, lastT = -9, want = null; const said = {};
  function shout(id, num, unit, sub) {
    if (said[id]) return; said[id] = 1; if (G.inVR) { if (unit !== '명 남음') G.feed(num + unit + (sub ? ' · ' + sub : ''), 'zone'); return; } want = [num, unit, sub];
  }
  let numB = null;
  function draw(now) {
    if (numB && big && !big.hidden && numB.textContent !== String(left)) numB.textContent = left;      // 떠 있는 동안에도 남은 사람 수와 어긋나지 않는다
    if (want && now - lastT > 2.2 && big) { lastT = now; bigT = 2.4; big.firstChild.textContent = ''; const b = mk('b', '', big.firstChild, want[1] === '명 남음' ? String(left) : want[0]); numB = want[1] === '명 남음' ? b : null; if (want[1]) mk('span', '', big.firstChild, want[1]); big.lastChild.textContent = want[2] || ''; big.lastChild.hidden = !want[2]; want = null; big.hidden = false; big.className = ''; void big.offsetWidth; big.className = 'go'; }
  }
  function watch() {
    const f = foes, u = SQ.on ? G.teamWord() : '', sl = SQ.on ? G.squadsAlive() : 0; if (P.ride || G.matchT < 40) { lastL = left; return; }
    if (lastL < 99 && left < lastL && !(G.mode && G.mode().room)) {
      if (SQ.on && mine === 1 && lastM > 1) { shout('lone' + left, '홀로', ' 남았다', f <= 3 ? '1 대 ' + f : '상대 ' + f + '명이 남아 있다'); }
      else if (mine === 1 && f === 1) shout('duel', '1 대 1', '', '마지막 상대다');
      else if (mine === 1 && f === 2) shout('two', '1 대 2', '', SQ.on && sl === 2 ? '마지막 ' + u + '다' : '둘만 넘으면 끝이다');
      else if (SQ.on && sl === 2 && f > 0) shout('lastsq', mine + ' 대 ' + f, '', '마지막 상대 ' + u + '다');
      else for (const k of [3, 5, 10]) if (left <= k && lastL > k) { shout('n' + k, String(left), '명 남음', ''); break; }
    }
    lastL = left; lastM = mine;
  }
  let lastL = 99, lastM = 1;

  /* ── ③ 쓰러진 뒤 ── */
  let age = 0, tip = null, D = null, card = null, wait = 0, done = null, el = {}, killer = null, body = null;
  const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'], Z = { head: '머리', body: '몸통', limb: '팔다리', blast: '폭발' };
  const mates = () => (SQ.on ? G.sqMates().filter((m) => m.alive && !m.room && !m.left) : []), mayFoe = () => !(G.result && G.result.pending && !G.solo);      // 여럿이 하는 판에서 우리 분대가 싸우는 동안에는 상대의 눈을 빌리지 못한다
  function css() {
    const s = mk('style'); s.textContent = '#fcount{position:fixed;left:50%;top:21%;transform:translateX(-50%);z-index:9;color:var(--hud);display:grid;justify-items:center;text-align:center;pointer-events:none;text-shadow:0 2px 12px rgba(0,0,0,.65),0 0 2px rgba(0,0,0,.8);opacity:0;white-space:nowrap}#fcount[hidden]{display:none}#fcount p{margin:0;font-family:var(--display);font-size:clamp(1.5rem,3vw,2.2rem);line-height:1}#fcount p b{font-weight:400;font-size:clamp(3.4rem,8.4vw,6rem)}#fcount p span{margin-left:.18em}#fcount small{display:block;margin-top:.5em;font-size:clamp(.95rem,1.5vw,1.15rem);font-weight:800}#fcount.go{animation:fcnt 2.3s cubic-bezier(.2,.8,.2,1) both}@keyframes fcnt{0%{opacity:0;transform:translateX(-50%) scale(1.5)}12%{opacity:1;transform:translateX(-50%) scale(1)}78%{opacity:1;transform:translateX(-50%) scale(1)}100%{opacity:0;transform:translateX(-50%) scale(.94)}}@media (prefers-reduced-motion:reduce){#fcount.go{animation-name:fcns}@keyframes fcns{0%,100%{opacity:0;transform:translateX(-50%)}8%,85%{opacity:1;transform:translateX(-50%)}}}' +
      'body.falling #over,body.falling #hud,body.falling #spec{visibility:hidden!important}body.falling #rcplay .b,body.falling #rcplay.say{display:none}body.falling #rcplay i{bottom:auto;top:calc(8% - 5px)}#fch{position:fixed;left:50%;bottom:max(22px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:36;box-sizing:border-box;width:min(54rem,calc(100vw - 28px));display:grid;grid-template-columns:4rem minmax(0,1fr) auto;gap:4px 16px;align-items:center;padding:14px 18px 16px;background:rgba(10,18,22,.88);border-top:4px solid #ffd23f;color:var(--hud)}#fch[hidden]{display:none}#fch svg{width:4rem;height:4rem}#fch h3{margin:0;font-family:var(--display);font-weight:400;font-size:clamp(1.25rem,2.4vw,1.7rem);line-height:1.15}#fch .w{margin:.3em 0 0;font-size:.98rem;font-weight:700}#fch .h{margin:.25em 0 0;font-size:.86rem;line-height:1.45;opacity:.85}#fch .g{display:grid;gap:7px;min-width:13.5rem}' +
      '#fch button{display:flex;align-items:center;gap:.7em;border:1px solid rgba(238,243,241,.5);background:transparent;color:var(--hud);font:inherit;font-weight:800;font-size:.96rem;padding:.55em .8em;cursor:pointer;text-align:left;white-space:nowrap}#fch button b{margin-left:auto;font-family:var(--data);font-size:.86rem;opacity:.75;min-width:1.2em;text-align:right}#fch button i{font-style:normal;font-family:var(--data);font-size:.74rem;padding:.15em .45em;border:1px solid currentColor}#fch button:hover,#fch button:focus-visible{background:rgba(238,243,241,.16)}#fch button.def{background:var(--hud);color:#14222b;border-color:var(--hud)}#fch u{position:absolute;left:0;bottom:0;height:4px;width:0;background:#ffd23f}@media (max-width:720px){#fch{grid-template-columns:3.2rem minmax(0,1fr);padding:12px 12px 14px}#fch svg{width:3.2rem;height:3.2rem}#fch .g{grid-column:1/-1;grid-auto-flow:row;margin-top:8px}#fch button{padding:.7em .8em}#fch button i{display:none}#fch .h{display:none}}@media (max-height:480px){#fch .h{display:none}#fch{padding:8px 14px}}';
    document.head.appendChild(s);
  }
  function build() {
    if (big) return; css(); big = mk('div', '', document.body); big.id = 'fcount'; big.hidden = true; big.setAttribute('role', 'status'); mk('p', '', big); mk('small', '', big);
    card = mk('section', '', document.body); card.id = 'fch'; card.hidden = true; card.setAttribute('aria-label', '쓰러진 까닭과 다음에 할 일'); el.pic = mk('div', '', card); const t = mk('div', '', card); el.h = mk('h3', '', t); el.w = mk('p', 'w', t); el.t = mk('p', 'h', t); el.g = mk('div', 'g', card); el.bar = mk('u', '', card);
    window.addEventListener('keydown', (e) => {
      if (card.hidden || G.inVR || e.repeat) return; const L = el.g.children, i = /^(Digit|Numpad)([1-3])$/.exec(e.code), n = i ? +i[2] - 1 : /^(Space|Escape|Enter|NumpadEnter)$/.test(e.code) ? -2 : -1; if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (n !== -1 && age < 0.9) { e.preventDefault(); e.stopImmediatePropagation(); return; }      // 싸우다 누르던 글쇠가 고르기로 새지 않게
      if (n >= 0 && L[n]) { e.preventDefault(); e.stopImmediatePropagation(); L[n].click(); } else if (n === -2) { e.preventDefault(); e.stopImmediatePropagation(); const d = el.g.querySelector('.def'); if (G.recap && G.recap.busy) { if (!G.recap.rolling || G.recap.rolling()) G.recap.skip(); } else if (d) d.click(); }
    }, true);
  }
  const live = (x) => !!(x && x.alive && x.g && !x.isStorm);
  function choose(k) {
    const f = done; hide(); if (G.recap && G.recap.busy) G.recap.close(true);
    if (G.state !== 'over') return; if (k === 'mate') { const m = mates()[0]; G.startSpec(m); } else if (k === 'foe') G.startSpec(live(killer) ? killer : null, !live(killer)); else { if (G.spec) G.stopSpec(); G.refreshUI(); }
    if (f) f(k);
  }
  function hide() { if (!card || card.hidden) return; card.hidden = true; sink(false); wait = 0; done = null; tip = null; document.body.classList.remove('falling'); if (G.post && G.post.on) G.post.sat = 1; }
  G.fallHide = () => { hide(); sink(false); if (D) { D = null; if (G.AV && G.AV.unfall) G.AV.unfall(G.meAv); G.meAv.root.visible = false; } };
  /* 내 배낭이 쓰러진 몸 위에 겹쳐 보이지 않게, 내려다보는 동안만 감춘다(혼자 하는 판) */
  const sunk = [];
  function sink(on) { if (on && G.solo && !sunk.length) { const q = tip ? { x: P.hx, z: P.hz } : body; for (const it of G.items || []) if (it.kind === 'bag' && Math.abs(it.x - q.x) < 1.2 && Math.abs(it.z - q.z) < 1.2) { sunk.push(it, it.y); it.y -= 80; } } else if (!on) { for (let i = 0; i < sunk.length; i += 2) sunk[i].y = sunk[i + 1]; sunk.length = 0; } }
  /* 되돌려 보기 전에 뜬다. I: recap.js가 굳힌 기록 */
  G.fallCard = function (I) {
    build(); if (G.inVR || !I) return; const k = I.k, foe = k && !k.thing && k.x, L = G.log && G.log.last, a = foe ? Math.atan2((foe.isPlayer ? foe.hx : foe.x) - I.at.x, (foe.isPlayer ? foe.hz : foe.z) - I.at.z) : 0; killer = foe || null;
    el.h.textContent = I.storm ? '재 폭풍에 쓰러졌다' : k ? k.name + (k.thing ? '에 쓰러졌다' : '에게 쓰러졌다') : '쓰러졌다';
    const W = k && G.WEAPONS[k.w], dir = DIRS[Math.round(((Math.PI - a + 6.2832) % 6.2832) / 0.7854) % 8], zn = L && Z[L.zone]; el.w.textContent = I.storm ? '폭풍 속에서 받은 피해 ' + Math.round(I.stormDmg || 0) : foe ? [W ? W.name : k.how || '', dir + '쪽 ' + (k.dist || Math.round(Math.hypot(foe.x - I.at.x, foe.z - I.at.z))) + ' m' + (k.back ? ', 등 뒤' : k.up > 4 ? ', 위에서' : ''), zn ? zn + '에 맞음' : '', '상대 체력 ' + Math.ceil(k.hp) + ' 남음'].filter(Boolean).join(' · ') : ''; el.w.hidden = !el.w.textContent; el.t.textContent = I.tip[1];
    /* 나를 가운데 둔 방향 그림: 위가 내가 보던 쪽 */
    const v = foe ? G.angDiff(Math.atan2(P.fx, P.fz), a) : 0, deg = (-v * 57.3).toFixed(0);
    el.pic.innerHTML = foe ? '<svg viewBox="0 0 64 64" role="img" aria-label="' + dir + '쪽에서 맞았다"><circle cx="32" cy="32" r="29" fill="none" stroke="rgba(238,243,241,.45)" stroke-width="2"/><path d="M32 3v6M61 32h-6M32 61v-6M3 32h6" stroke="rgba(238,243,241,.6)" stroke-width="2"/><path d="M32 23l7 17-7-4-7 4z" fill="#eef3f1"/><g transform="rotate(' + deg + ' 32 32)"><path d="M32 17L24.500 3h15z" fill="#ffd23f" stroke="#0a1216" stroke-width="1.500"/></g></svg>' : '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="rgba(238,243,241,.45)" stroke-width="2"/><path d="M20 20l24 24M44 20L20 44" stroke="#ffd23f" stroke-width="6"/></svg>';
    el.g.textContent = ''; const M = mates(), pend = G.result && G.result.pending, B = []; if (M.length) B.push(['mate', '동료 지켜보기', M.length > 1 ? M.length + '명' : M[0].name]);
    if (mayFoe() && G.bots.some((b) => b.alive && !b.hide)) B.push(['foe', live(killer) ? '상대 지켜보기' : '남은 싸움 보기', '']); B.push(['end', '결과 보기', '']); const def = pend ? 'mate' : 'end';
    B.forEach((b, i) => { const n = mk('button', b[0] === def ? 'def' : '', el.g); n.type = 'button'; mk('i', '', n, String(i + 1)); mk('span', '', n, b[1] + (b[2] ? ' · ' + b[2] : '')); if (b[0] === def) el.n = mk('b', '', n); n.addEventListener('click', () => choose(b[0])); });
    el.bar.style.width = '0'; wait = 0; card.hidden = false; age = 0; D = null; document.body.classList.add('falling');
    const c = G.camera, r = G.rig, gy = Math.max(G.standAt(P.hx, P.hz, P.y + 0.3), G.heightAt(P.hx, P.hz), -0.4) + 0.24; tip = P.vehicle ? null : { y: c.position.y, d: Math.min(0, gy - r.position.y - c.position.y), q: c.quaternion.clone(), s: v > 0 ? -1 : 1 };
  };
  /* 되돌려 보기가 끝났다: 쓰러진 자리를 내려다보며 5초 기다린다. 고르지 않으면 알맞은 쪽으로 간다. 떠 있지 않으면 거짓 */
  G.fallWait = function () { if (!card || card.hidden || G.inVR || G.state !== 'over') return false; wait = 5; body = { x: P.hx, y: G.standAt(P.hx, P.hz, P.y + 0.3), z: P.hz, a: Math.atan2(P.fx, P.fz) + 2.5, t: 0, r: 0 }; if (G.recap.info) Object.assign(body, { x: G.recap.info.at.x, z: G.recap.info.at.z, y: Math.max(G.recap.info.at.y, -0.5) });
    /* 몸은 맞은 반대쪽으로 1 m쯤 넘어간다: 그 자리가 보이는 쪽을 찾는다 */
    const kx = killer ? (killer.isPlayer ? killer.hx : killer.x) - body.x : 0, kz = killer ? (killer.isPlayer ? killer.hz : killer.z) - body.z : 0, kl = Math.hypot(kx, kz) || 1, fx = body.x - (kx / kl) * 0.8, fz = body.z - (kz / kl) * 0.8;
    let bv = -1; const a0 = body.a; for (let i = 0; i < 10; i++) { const a = a0 + i * 0.6283, sx = Math.sin(a), sz = Math.cos(a), l = Math.hypot(3.6, 1.5); let v = 0; for (const h of [0.25, 0.6]) for (const o of [0, 0.5]) { const u = a + 0.3 + (o - 0.25) * 0.5, ax = fx + sz * (o - 0.25) * 2, az = fz - sx * (o - 0.25) * 2, tx = body.x + Math.sin(u) * 3.6 - ax, tz = body.z + Math.cos(u) * 3.6 - az, ty = 2 - h, m = Math.hypot(tx, ty, tz), d = G.rayWorld(ax, body.y + h, az, tx / m, ty / m, tz / m, m); v += Math.min(1, d / m); } v -= i * 0.01; if (v > bv) { bv = v; body.a = a; } }      // 몸이 수레나 담에 가리지 않는 쪽에서 내려다본다
    body.f = a0 - 2.5; sink(true); return true; };
  function rest(dt) {
    const q = body; q.t += dt; wait -= dt; el.bar.style.width = (1 - Math.max(0, wait) / 5) * 100 + '%'; const n = String(Math.max(1, Math.ceil(wait))); if (el.n && el.n.textContent !== n) el.n.textContent = n;
    if (G.meAv) { G.meAv.root.visible = true; G.meAv.root.position.set(q.x, q.y, q.z); G.meAv.root.rotation.set(0, q.f, 0); if (G.lodAvatar) G.lodAvatar(G.meAv, false); if (!G.dropBody) G.poseAvatar(G.meAv, { speed: 0, crouch: true, down: true, weapon: null }, dt); else { if (!D) { if (G.AV && G.AV.unfall) G.AV.unfall(G.meAv); D = { av: G.meAv, g: G.meAv.root, x: q.x, y: q.y, z: q.z, yaw: q.f, deadT: 0, crouch: false, air: false, hitBy: killer, hitZ: G.log && G.log.last ? G.log.last.zone : 'body' }; } G.dropBody(D, dt); } }
    const a = q.a + q.t * 0.07, sx = Math.sin(a), sz = Math.cos(a), w = 3.4 + q.t * 0.12, l = Math.hypot(w, 1.5), r = Math.max(0.8, Math.min(w, (G.rayWorld(q.x, q.y + 0.5, q.z, (sx * w) / l || 1e-6, 1.5 / l, (sz * w) / l || 1e-6, l + 0.3) - 0.3) * (w / l))); q.r = q.r ? q.r + (r - q.r) * Math.min(1, dt * 4) : r;
    const c = G.camera; G.rig.rotation.y = 0; G.rig.position.set(q.x + sx * q.r, q.y + 0.5 + 1.5 * (q.r / w), q.z + sz * q.r); c.position.set(0, 0, 0); G.rig.updateMatrixWorld(true); c.lookAt(q.x, q.y + 0.45, q.z); if (G.gun) G.gun.visible = false;
    if (wait <= 0) { const d = el.g.querySelector('.def'); if (d) d.click(); else hide(); }
  }

  /* 쓰러지는 순간: 총을 놓치고 눈높이가 바닥까지 기울며 떨어진다(0.7초). 색이 빠진다 */
  const Q = new THREE.Quaternion(), ZA = new THREE.Vector3(0, 0, 1), XA = new THREE.Vector3(1, 0, 0);
  function topple(dt) {
    const roll = !!(G.recap && G.recap.rolling && G.recap.rolling()); if (G.post && G.post.on) G.post.sat = roll ? 1 : Math.max(0.45, 1 - age * 0.9);
    if (roll || wait > 0) tip = null; if (!tip) return;
    sink(true); const k = Math.min(1, age / 0.72), e = k * k * (1.9 - 0.9 * k), c = G.camera; if (G.gun) G.gun.visible = false;
    c.position.y = tip.y + tip.d * e; c.quaternion.copy(tip.q).multiply(Q.setFromAxisAngle(ZA, tip.s * 1.12 * e)).multiply(Q.setFromAxisAngle(XA, 0.16 * Math.sin(e * 3.14))); G.rig.updateMatrixWorld(true);
  }

  G.on('init', () => { build(); if (!G.isQuest) sparks(); else G.on('landed', () => { if (!embers) sparks(); });
    const w0 = G.audio && G.audio.windLevel; if (w0) G.audio.windLevel = function (v) { w0.call(this, v + (G.state === 'play' ? 0.24 * G.tense : 0)); };
    const f0 = G.feed; G.feed = function (t, k, w) { if (!G.inVR && k === 'zone' && G.state === 'play' && /(명|하나만|상대만) 남았다$/.test(t)) return; f0.apply(this, arguments); };      // 큰 알림이 같은 말을 한다
  });
  G.on('match', () => { left = foes = lastL = 99; mine = lastM = 1; scan = beat = second = 0; G.tense = 0; want = null; lastT = -9; killer = body = null; if (D) { D = null; if (G.AV && G.AV.unfall) G.AV.unfall(G.meAv); if (G.meAv) G.meAv.root.visible = false; } for (const k in said) delete said[k]; if (big) big.hidden = true; hide(); if (embers) embers.visible = false; if (G.post) { G.post.sat = 1; G.post.vig = 1; } });
  G.on('title', () => { hide(); want = null; if (big) big.hidden = true; if (G.meAv && G.meAv.root && G.state !== 'title') G.meAv.root.visible = false; });
  G.on('back', (x) => { if (x && x !== P) return; G.fallHide(); });
  G.on('over', () => { if (big) big.hidden = true; want = null; });
  G.on('tick', (dt, now, st) => {
    const on = st === 'play' && P.alive; feel(dt, on); if (card && !card.hidden) { if (G.state !== 'over' || G.spec) hide(); else { age += dt; topple(dt); if (wait > 0) rest(dt); } }
    if (!on) return; if ((scan -= dt) <= 0) { scan = 0.3; count(); watch(); } draw(now); if (bigT > 0 && (bigT -= dt) <= 0) big.hidden = true;
  });
})();
