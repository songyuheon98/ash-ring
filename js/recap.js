/* 잿빛 고리 · recap — 어떻게 쓰러졌나: 마지막 5초를 상대의 눈으로 되돌려 보고, 30초 동안 주고받은 피해를 몸 그림과 시간줄로 짚는다. spec.js 다음에 읽는다
   G.recap { info 마지막으로 쓰러진 기록, busy 되돌려 보는 중, play(), skip(), show(on), draw(g) } */
(function () {
  'use strict';
  const G = window.G, P = G.player, N = G.net, SPAN = 30, HZ = 10, SN = HZ * 5 + 4, SL = 80, F = 7, NEAR = 150;
  const RC = (G.recap = { info: null, busy: false, auto: true });
  const px = (t) => (t.isPlayer ? t.hx : t.x), pz = (t) => (t.isPlayer ? t.hz : t.z);
  let T = 0;                                                   // 판이 굴러간 시각(초)

  /* ── 피해 기록 ── 30초치. {t, in 받은 것인가, x 상대, dmg, cut 방탄이 막은 양, zone, broke, w 무기, dist, end 'knock'|'kill'|''} */
  const log = [];
  let cutP = 0, cutO = 0, foe = null, foeT = -99;
  const add = (e) => { log.push(e); while (log.length > 160 || (!kn && log.length && T - log[0].t > SPAN + 2)) log.shift(); };
  /* 분대전: 기절한 때. 피가 다 빠져 쓰러지면 승부는 이미 기절할 때 났다: 그때까지의 30초와 그때의 5초를 보인다 {t, film} */
  let kn = null;
  /* 남은 체력보다 크게 깎인 몫은 뺀다(결과 창의 기록과 같은 셈) */
  const real = (d, hp) => Math.max(0, d + Math.min(0, hp || 0));
  /* 사람이 아닌 까닭: 차에 치임, 차량 폭발, 내 수류탄, 추락, 화산탄. 사람(봇도)은 몸(g)이 있다 */
  const thing = (x) => !!x && x !== G.STORM && !x.g;
  G.on('hurt', (e) => {
    const s = e.by && e.by.isStorm, last = log[log.length - 1], dmg = real(e.dmg, P.hp);
    if (s && last && last.in && last.x === e.by && T - last.t < 1.2) { last.dmg += dmg; last.t = T; return; }       // 폭풍은 1초 남짓씩 묶는다
    add({ t: T, in: true, x: e.by, dmg: dmg, cut: s ? 0 : cutP, zone: e.zone, broke: e.broke, w: P.lastW, how: P.lastHow, dist: P.lastDist, end: P.hp <= 0 ? 'kill' : '' });
    if (e.by && !s && e.by.name) { foe = e.by; foeT = T; snap(); }
  });
  G.on('hit', (e) => add({ t: T, in: false, x: e.t, dmg: real(e.dmg, e.t && e.t.hp), cut: cutO, zone: e.zone, broke: e.broke, w: P.weapons[P.cur], dist: e.dist, end: e.kill ? 'kill' : e.t && e.t.down ? 'knock' : '' }));
  /* 쓰러뜨린 상대의 그 순간: 체력, 방탄, 총과 단 부품 */
  let shot = null;
  function parts(x) {
    const a = [], at = x.att && (x.att[x.weapon] || (typeof x.att === 'object' && x.att.sight !== undefined ? x.att : null));
    if (at) for (const k in at) { const A = G.ATT[at[k]]; if (A) a.push(A.name); }
    if (!a.length) { if (x.sight && G.ATT[x.sight]) a.push(G.ATT[x.sight].name); if (x.quiet < 1) a.push('소음기'); }
    return a;
  }
  function snap() {
    if (thing(foe)) { shot = { x: foe, name: foe.name, thing: true, w: '', how: '', dist: 0, hp: 0, armor: 0, parts: [], sure: true, back: false, up: 0 }; return; }
    shot = { x: foe, name: foe.name, bot: !!foe.isBot, w: P.lastW, how: P.lastHow, dist: P.lastDist, hp: G.clamp(foe.hp === undefined ? 100 : foe.hp, 0, 100), armor: Math.round(foe.armor || 0), parts: parts(foe), sure: !foe.isRemote,
      back: Math.abs(G.angDiff(Math.atan2(P.fx, P.fz), Math.atan2(px(foe) - P.hx, pz(foe) - P.hz))) > 1.9, up: (foe.y || 0) - P.y };
  }

  /* ── 자리 기록 ── 1초에 열 번, 150 m 안의 사람만. 미리 잡아 둔 배열 하나를 돌려 쓴다 */
  const buf = new Float32Array(SN * SL * F), times = new Float32Array(SN), slots = new Map(), who = [], trace = [];
  let head = 0, count = 0, sampT = 0, ghost = false;
  for (let i = 0; i < 90; i++) trace.push({ t: -99, a: [0, 0, 0, 0, 0, 0], c: 0 });
  let traceI = 0;
  const slot = (x) => { let s = slots.get(x); if (s === undefined) { if (who.length >= SL) return -1; s = who.length; who.push(x); slots.set(x, s); } return s; };
  function put(x, y, yaw, pitch, crouch) {
    const s = slot(x);
    if (s < 0) return;
    const o = (head * SL + s) * F;
    buf[o] = px(x); buf[o + 1] = y; buf[o + 2] = pz(x); buf[o + 3] = yaw; buf[o + 4] = pitch || 0; buf[o + 5] = 1 + (crouch ? 2 : 0) + (x.down ? 4 : 0) + (x.air || x.glide ? 8 : 0) + (x.aim || x.mode === 'fight' || x.isPlayer ? 16 : 0); buf[o + 6] = x.speed || 0;
  }
  function sample() {
    head = (head + 1) % SN; count = Math.min(SN, count + 1); times[head] = T;
    for (let s = 0; s < SL; s++) buf[(head * SL + s) * F + 5] = 0;
    put(P, P.y, Math.atan2(P.fx, P.fz), Math.asin(G.clamp(G.lookY || 0, -1, 1)), P.crouch);
    for (const b of G.bots) if (b.alive && b.team !== -2 && !b.hide && Math.abs(b.x - P.hx) < NEAR && Math.abs(b.z - P.hz) < NEAR) put(b, b.y, b.yaw, b.pitch, b.crouch);
    if (!G.solo) for (const o of G.others) if (o.alive && Math.abs(o.x - P.hx) < NEAR && Math.abs(o.z - P.hz) < NEAR) put(o, o.y, o.yaw, o.pitch, o.crouch);
  }

  /* ── 쓰러졌다: 기록을 굳힌다 ── */
  const was = { reload: false, heal: false, air: false };          // 쓰러지기 바로 앞에 무엇을 하고 있었나(장전·치료·공중): 매 프레임 적어 둔다
  function freeze() {
    const t1 = kn ? kn.t : T, L = log.filter((e) => t1 - e.t <= SPAN && e.t <= t1 + 0.1), end = L[L.length - 1], cx = end && end.in && end.x && end.x.isStorm && !(P.lastBy && foe && P.lastBy === foe.name) ? end.x : null, storm = cx === G.STORM;
    if (!kn && cx && !storm) { foe = cx; foeT = T; snap(); }      // 추락
    const k = storm ? null : kn ? kn.shot : foe && T - foeT < 60 ? shot : null;
    const Z = { head: [0, 0, 0], body: [0, 0, 0], limb: [0, 0, 0], blast: [0, 0, 0] }, I = (RC.info = { t: t1, knock: !!kn, at: kn ? kn.at : { x: P.hx, y: P.y, z: P.hz }, L: L, k: k, storm: storm, zones: Z, got: 0, cut: 0, gave: 0, foes: 0, tip: '', armorLeft: Math.round(P.armor || 0), rank: 0 }), seen = [];
    for (const e of L) {
      if (e.in) { const z = Z[e.zone] || Z.body; if (e.x && e.x.isStorm) I.stormDmg = (I.stormDmg || 0) + e.dmg; else { z[0] += e.dmg; z[1]++; z[2] += e.cut || 0; } I.got += e.dmg; I.cut += e.cut || 0; if (e.x && e.x.g && seen.indexOf(e.x) < 0) seen.push(e.x); }
      else I.gave += e.dmg;
    }
    I.foes = seen.length; I.st = Object.assign({}, was); I.tip = tip(I);
    return I;
  }
  const THING = { '차량 폭발': ['차가 터졌다', '불이 붙은 차는 몇 초 뒤에 터진다. 연기가 나면 바로 내려 10 m 넘게 떨어지자'], '차량': ['차에 부딪혔다', '엔진 소리가 가까워지면 길에서 비켜 나무나 벽 뒤로 붙자. 차를 몰 때는 비탈과 담을 피하자'],
    '추락': ['높은 데서 떨어졌다', '내려갈 때는 추진 배낭을 짧게 켜서 속도를 줄이거나, 한 층씩 나누어 내려가자'], '자기 수류탄': ['내 수류탄에 휘말렸다', '던진 뒤에는 바로 벽 뒤로 물러나자. 가까운 벽에 던지면 되돌아온다'], '자기 화염병': ['내 불길에 휘말렸다', '화염병은 발밑에서 멀리, 물러날 길을 등지고 던지자'], '화산탄': ['화산탄에 맞았다', '지도에 빗금 친 원이 뜨면 바로 원 밖이나 지붕 밑으로 옮기자'] };
  /* 까닭에 맞는 조언 하나. 앞에 있을수록 뚜렷한 까닭이다 */
  function tip(I) {
    const k = I.k, Z = I.zones, W = k && G.WEAPONS[k.w], n = I.L.filter((e) => e.in && !(e.x && e.x.isStorm)).length, meds = (P.meds || 0) + (P.bandages || 0), first = I.L.find((e) => e.in && e.x === (k && k.x));
    if (I.storm) return ['폭풍이 삼켰다', meds ? '남은 회복 물품은 폭풍 안에서도 쓸 수 있다. 좁혀 오기 전에 흰 선 안쪽으로 먼저 움직이자' : '지도의 흰 원까지 거리를 보고, 좁혀 오기 30초 전에는 떠나자'];
    if (!k) return ['', '쓰러진 자리와 때를 되새겨 보자'];
    if (k.thing) return THING[k.name] || ['', '주변을 먼저 살피고 움직이자'];
    if (k.how === '수류탄' || Z.blast[0] > I.got * 0.5) return ['폭발에 당했다', '수류탄 소리가 나면 바로 옆으로 달려 5 m 넘게 벗어나자. 좁은 방에는 오래 머물지 말자'];
    if (I.st && I.st.reload) return ['장전하다 맞았다', '다 비우기 전에 엄폐물 뒤에서 갈아 끼우자. 급하면 다른 총으로 바꾸는 편이 빠르다'];
    if (I.st && I.st.heal) return ['치료하다 맞았다', '치료는 벽을 사이에 두고, 상대가 다가올 길을 등지지 않고 시작하자'];
    if (I.st && I.st.air) return ['공중에서 맞았다', '내려앉을 때는 방향을 자주 바꾸고, 사람 없는 지붕을 고르자'];
    if (I.foes > 1) return [I.foes + '명에게 동시에 맞았다', G.sq.on ? '여럿이 보이면 먼저 쏘지 말고 동료 곁으로 물러나 한 명씩 끊자' : '여럿이 보이면 벽 하나로 한쪽을 막고, 한 명씩만 마주 보자'];
    if (k.back) return ['등 뒤에서 맞았다', '한자리에 오래 서지 말고, 멈출 때는 등을 벽에 붙이자. 발소리가 나는 쪽을 먼저 보자'];
    if (Z.head[0] > I.got * 0.45 && !(Z.head[2] > 0)) return ['머리를 맞았다', '방탄모가 없었다. 방탄모 하나면 머리 한 발을 더 버틴다'];
    if (k.dist > 130) return ['멀리서 맞았다', '트인 곳에서는 곧게 뛰지 말고 바위에서 바위로, 갈지자로 건너자'];
    if (W && k.w === 'shotgun' && k.dist < 14) return ['산탄총에 붙잡혔다', '산탄총은 15 m만 떨어져도 약하다. 문에서 한 걸음 물러나 거리를 벌리자'];
    if (I.cut < 1 && I.got > 60) return ['방탄조끼 없이 싸웠다', '조끼 1단계만 입어도 몸통 피해가 크게 준다. 총보다 조끼를 먼저 찾자'];
    if (first && I.t - first.t < 1.6 && n >= 3) return [Math.max(0.1, I.t - first.t).toFixed(1) + '초 만에 쓰러졌다', '맞는 순간 쏘려 들지 말고 옆으로 미끄러져 엄폐부터 하자'];
    if (k.up > 4) return ['높은 곳에서 내려다보며 쏘았다', '높은 자리를 잡은 상대와는 맞서지 말고 건물 그늘로 돌아가자'];
    if (I.gave < 15) return ['먼저 보지 못했다', '움직이기 전에 창과 지붕을 한 번 훑자. 웅크려 걸으면 발소리가 작아진다'];
    if (k.hp < 40) return ['아까운 싸움이었다', '상대 체력은 ' + Math.ceil(k.hp) + ' 남았다. 첫 발을 몸통에 맞추고 반동을 눌러 이어 쏘자'];
    return ['맞교환에서 밀렸다', '쏘고 숨고 다시 쏘자. 같은 자리로 두 번 내밀지 말고 높이나 쪽을 바꾸자'];
  }

  /* ── 되돌려 보기 ── 있던 몸들을 그때의 자리로 옮겨 놓고 상대의 눈으로 본다. VR에서는 상대가 서 있던 곳에 가만히 서서 본다 */
  const R = { on: false, t: 0, from: 0, to: 0, wait: 0, k: -1, lt: 0, touched: [], pose: null, still: false };
  let film = null, el = null;
  const can = () => { const k = RC.info && RC.info.k; return !!(k && film && film.k >= 0 && film.to - film.from > 1.2); };
  function keep() {                                            // 마지막 5초를 따로 떠 둔다(그 뒤로도 판이 이어지며 기록이 덮어써진다)
    const I = RC.info, k = I.k ? slots.get(I.k.x) : undefined;
    if (kn) { film = kn.film; return; }
    film = k === undefined ? null : cut(k);
  }
  function cut(k) {
    if (count < 12) return null;
    const n = Math.min(count, HZ * 5 + 2), f = { n: n, buf: new Float32Array(n * who.length * F), w: who.length, who: who.slice(), times: new Float32Array(n), k: k, me: slots.get(P), tr: [], from: 0, to: 0 };
    for (let i = 0; i < n; i++) { const h = (head - (n - 1) + i + SN * 2) % SN; f.times[i] = times[h]; f.buf.set(buf.subarray(h * SL * F, (h * SL + f.w) * F), i * f.w * F); }
    f.to = T; f.from = Math.max(f.times[0], T - 5);
    let seen = 0; for (let i = 0; i < n; i++) if (f.buf[(i * f.w + k) * F + 5]) seen++;
    if (seen < 8) f.k = -1;                                    // 상대가 150 m 밖에 있었다
    for (const q of trace) if (q.t >= f.from - 0.1) f.tr.push({ t: q.t, a: q.a.slice(), c: q.c, done: false });
    f.tr.sort((a, b) => a.t - b.t);
    return f;
  }
  const PV = new THREE.Vector3(), S = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, f: 0, sp: 0 };
  function at(f, s, t) {                                       // 그 시각의 자리(두 기록 사이를 잇는다)
    let i = 0;
    while (i < f.n - 2 && f.times[i + 1] < t) i++;
    const a = (i * f.w + s) * F, b = ((i + 1) * f.w + s) * F, B = f.buf, k = G.clamp((t - f.times[i]) / Math.max(0.001, f.times[i + 1] - f.times[i]), 0, 1), fa = B[a + 5], fb = B[b + 5];
    if (!fa && !fb) return null;
    const o = !fa ? b : a, q = !fb ? a : b;
    S.x = B[o] + (B[q] - B[o]) * k; S.y = B[o + 1] + (B[q + 1] - B[o + 1]) * k; S.z = B[o + 2] + (B[q + 2] - B[o + 2]) * k;
    S.yaw = B[o + 3] + G.angDiff(B[o + 3], B[q + 3]) * k; S.pitch = B[o + 4] + (B[q + 4] - B[o + 4]) * k; S.f = B[(k < 0.5 ? o : q) + 5]; S.sp = B[q + 6];
    return S;
  }
  function overlay() {
    if (el) return;
    const s = document.createElement('style');
    s.textContent = 'body.replaying #over,body.replaying #hud,body.replaying #spec,body.replaying #scope{visibility:hidden!important}#rcplay{position:fixed;inset:0;z-index:33;color:var(--hud);cursor:pointer;background:linear-gradient(#0a1216 0 8%,transparent 8% 92%,#0a1216 92%)}#rcplay.say em,#rcplay.say i{display:none}#rcplay.say .a{top:22%;font-size:1.7rem}#rcplay.say .a small{font-size:1rem;margin-top:.2em}#rcplay p{position:absolute;left:0;right:0;margin:0;text-align:center}#rcplay .a{top:10%;font-weight:800;font-size:1.2rem;text-shadow:0 1px 5px rgba(0,0,0,.8)}' +
      '#rcplay em{position:absolute;left:0;top:0;font-style:normal;font-weight:800;font-size:.86rem;padding:.1em .55em;background:#ffd23f;color:#14222b;white-space:nowrap}#rcplay em::after{content:"";position:absolute;left:50%;top:100%;margin-left:-5px;border:5px solid transparent;border-top-color:#ffd23f}#rcplay .a small{display:block;font-size:.8rem;font-weight:700;opacity:.85}#rcplay .b{bottom:2.4%;font-size:.84rem;opacity:.85}#rcplay i{position:absolute;left:25%;right:25%;bottom:11%;height:5px;background:rgba(238,243,241,.28)}#rcplay i u{position:absolute;left:0;top:0;bottom:0;background:#eef3f1}#rcplay i b{position:absolute;top:-6px;width:3px;height:17px;background:#ffd23f}' +
      '#recap{position:fixed;inset:0;z-index:34;display:grid;place-items:center;background:rgba(10,18,22,.6)}#recap>div{position:relative;height:min(94vh,58rem);aspect-ratio:960/1120;max-width:96vw;box-shadow:0 10px 40px rgba(0,0,0,.45)}#recap canvas{width:100%;height:100%;display:block}#recap .go{position:absolute;right:3.4%;top:2.6%;gap:8px}#recap .btn{padding:.35em .85em;font-size:.82rem;color:#eef3f1;border-color:rgba(238,243,241,.6);background:#101c23}' +
      '#recap.in{position:relative;inset:auto;background:none;z-index:auto;place-self:center}#recap.in>div{height:min(88vh,45rem)}#over.rc #btnRecap{display:none}#over.rc{grid-template-columns:auto auto;justify-content:center;gap:22px}#over.rc>.result{max-width:min(38rem,48vw)}@media (max-width:1040px){#recap.in{display:none}#over.rc #btnRecap{display:inline-block}#over.rc{grid-template-columns:auto}#over.rc>.result{max-width:none}}';
    document.head.appendChild(s);
    el = {}; el.play = document.createElement('div'); el.play.id = 'rcplay'; el.play.hidden = true;
    el.play.innerHTML = '<p class="a"><b></b><small></small></p><em>나</em><i><u></u></i><p class="b">' + (window.matchMedia && window.matchMedia('(pointer:coarse)').matches ? '화면을' : '아무 키나') + ' 누르면 건너뛴다</p>'; document.body.appendChild(el.play);
    el.box = document.createElement('div'); el.box.id = 'recap'; el.box.hidden = true; el.box.innerHTML = '<div><canvas width="960" height="1120" role="img"></canvas><div class="go"><button type="button" class="btn">다시 보기</button><button type="button" class="btn">닫기</button></div></div>';
    document.body.appendChild(el.box); el.cv = el.box.querySelector('canvas'); const b = el.box.querySelectorAll('button'); el.re = b[0]; el.x = b[1];
    el.re.addEventListener('click', () => RC.play()); el.x.addEventListener('click', () => RC.show(false));
    el.play.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!G.fallCard || (R.on && R.t > R.t0 + 0.35)) RC.skip(); });
    window.addEventListener('keydown', (e) => {
      if (R.on || (RC.busy && R.wait > 0)) { if (e.repeat || (G.fallCard && /^(Digit|Numpad)[1-3]$/.test(e.code)) || (G.keyIs ? G.keyIs(e, 'board') : e.code === 'Tab')) return; e.stopImmediatePropagation(); e.preventDefault(); if (!G.fallCard || (R.on && R.t > R.t0 + 0.35 && /^(Space|Enter|NumpadEnter|Escape)$/.test(e.code))) RC.skip(); return; }      // 쓰러지는 순간 누르고 있던 걷기·장전 글쇠로는 넘어가지 않는다
      if (G.state !== 'over' || G.inVR || e.repeat || !RC.info) return;
      if (e.code === 'KeyR') { e.preventDefault(); RC.show(!full()); } else if (e.code === 'Escape' && full()) { e.stopImmediatePropagation(); RC.show(false); }
    }, true);
  }
  RC.play = function () {
    if (!can() || R.on || G.state !== 'over') return false;
    const c = G.camera, r = G.rig, I = RC.info;
    if (G.stopSpec && G.spec) G.stopSpec();
    if (!el) overlay();
    R.pose = { x: r.position.x, y: r.position.y, z: r.position.z, ry: r.rotation.y, cp: c.position.clone(), cq: c.quaternion.clone() }; R.fov = R.zf = 72;
    R.on = RC.busy = true; R.wait = 0; R.t = R.t0 = film.from; R.still = G.inVR; R.touched.length = 0; R.slow = 0;
    for (const q of film.tr) q.done = false;
    if (R.still) {                                             // VR: 상대가 마지막에 서 있던 곳
      const s = at(film, film.k, film.to - 1.5) || at(film, film.k, film.to);
      if (!s) { R.on = RC.busy = false; return false; }
      G.placePlayer(s.x, s.z, Math.atan2(I.at.x - s.x, I.at.z - s.z), s.y); G.hidePanel(); G.vrMenuFor('watch'); if (vr) vr.visible = false;
      G.vrToast(G.iga(I.k.name) + ' 서 있던 자리 · 방아쇠로 건너뛰기', 'pick');
    } else {
      document.body.classList.add('replaying'); el.box.hidden = true; el.play.hidden = false;
      el.play.querySelector('b').textContent = I.k.name + '의 눈으로'; el.play.querySelector('small').textContent = [G.WEAPONS[I.k.w] ? G.WEAPONS[I.k.w].name : I.k.how || '', I.k.dist + ' m', G.fallCard ? (window.matchMedia && window.matchMedia('(pointer:coarse)').matches ? '화면을 누르면 건너뛰기' : 'Space 건너뛰기') : ''].filter(Boolean).join(' · ');
      const bar = el.play.querySelector('i'); bar.querySelectorAll('b').forEach((b) => b.remove());
      for (const e of I.L) if (e.in && e.t >= film.from) { const b = document.createElement('b'); b.style.left = ((e.t - film.from) / (film.to - film.from)) * 100 + '%'; bar.appendChild(b); }
      if (G.WEAPONS[I.k.w] && G.gun) G.showGun(I.k.w);
    }
    return true;
  };
  const unsay = () => { document.body.classList.remove('replaying'); if (el) { el.play.hidden = true; el.play.classList.remove('say'); } };
  function end() {
    if (!R.on) { if (RC.busy) { RC.busy = false; R.wait = 0; unsay(); after(); } return; }
    R.on = RC.busy = false; if (flag) flag.visible = false;
    for (const x of R.touched) {                               // 몸들을 지금 자리로 돌려놓는다
      if (x === P) { G.meAv.root.visible = false; continue; }
      x.g.position.set(x.x, x.y, x.z); x.g.rotation.set(0, x.yaw || 0, 0); x.g.visible = !!x.vis0;
    }
    R.touched.length = 0;
    const r = G.rig, c = G.camera, q = R.pose;
    if (R.still) G.placePlayer(q.x, q.z, q.ry + Math.PI, q.y); else { r.position.set(q.x, q.y, q.z); r.rotation.y = q.ry; c.position.copy(q.cp); c.quaternion.copy(q.cq); }
    r.updateMatrixWorld(true);
    if (c.fov !== R.fov) { c.fov = R.fov; c.updateProjectionMatrix(); }
    document.body.classList.remove('replaying'); if (el) el.play.hidden = true;
    if (!R.still && G.gun) { const w = P.weapons[P.cur]; if (G.WEAPONS[w]) G.showGun(w); }
    after();
  }
  function after() {                                           // 다음 장면: 분대가 남았으면 관전, 아니면 결과
    if (G.state !== 'over') return;
    if (G.inVR) { G.showPanel('over'); G.vrMenuFor('over'); vrShow(); return; }
    if (G.fallWait && G.fallWait()) return;                    // 쓰러진 자리를 보여 주며 다음에 할 일을 고르게 한다(finale2.js)
    if (G.result && G.result.pending) { if (!G.spec) G.startSpec(); } else inline(true);
  }
  RC.skip = end; RC.rolling = () => R.on;
  RC.close = function (keep) { if (R.on || RC.busy) { const s = G.state; G.state = 'none'; end(); G.state = s; } if (keep) { RC.busy = false; return; } RC.busy = false; RC.show(false); inline(false); if (vr) vr.visible = false; };
  /* VR: 내 몸 머리 위의 '나' 표찰(거리에 맞춰 커져 늘 2도쯤으로 보인다) */
  let flag = null;
  function pin(m) {
    if (!m) { if (flag) flag.visible = false; return; }
    if (!flag) {
      const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 96;
      g.fillStyle = '#ffd23f'; g.fillRect(8, 6, 80, 62); g.beginPath(); g.moveTo(34, 68); g.lineTo(62, 68); g.lineTo(48, 90); g.fill(); g.fillStyle = '#14222b'; g.font = '800 50px ' + G.FB; g.textAlign = 'center'; g.fillText('나', 48, 55);
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
      flag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); flag.renderOrder = 30; flag.center.set(0.5, 0); G.scene.add(flag);
    }
    const k = 0.036 * Math.max(6, Math.hypot(m.x - P.hx, m.z - P.hz));
    flag.visible = true; flag.position.set(m.x, m.y + (m.f & 6 ? 1.3 : 1.95), m.z); flag.scale.set(k, k, 1);
  }
  function run(dt) {
    const f = film, me = f.me;
    R.t += dt;
    if (R.t >= f.to) { if ((R.slow += dt) > 0.7) { end(); return; } R.t = f.to; }
    for (let s = 0; s < f.w; s++) {
      const x = f.who[s], q = at(f, s, R.t);
      if (R.touched.indexOf(x) < 0) { if (x !== P) x.vis0 = x.g.visible; R.touched.push(x); }
      const root = x === P ? G.meAv.root : x.g, av = x === P ? G.meAv : x.av;
      if (!q || (s === f.k && (!R.still || (q.x - P.hx) * (q.x - P.hx) + (q.z - P.hz) * (q.z - P.hz) < 6))) { root.visible = false; continue; }      // VR: 내 눈앞을 가리는 상대의 몸은 감춘다
      root.visible = true; root.position.set(q.x, q.y, q.z); root.rotation.set(0, q.yaw, 0);
      const st = R.st || (R.st = {});
      st.speed = q.sp; st.crouch = !!(q.f & 2) || !!(q.f & 4); st.down = !!(q.f & 4); st.air = !!(q.f & 8); st.aim = !!(q.f & 16) && !st.down; st.pitch = q.pitch; st.weapon = x === P ? P.weapons[P.cur] : x.weapon;
      if (av) G.poseAvatar(av, st, dt);
    }
    if (me !== undefined && R.t >= f.to - 0.02 && G.meAv.root.visible) G.poseAvatar(G.meAv, { speed: 0, crouch: true, down: true, weapon: P.weapons[P.cur] }, dt);
    ghost = true;
    for (const q of f.tr) if (!q.done && q.t <= R.t) { q.done = true; G.tracer(q.a[0], q.a[1], q.a[2], q.a[3], q.a[4], q.a[5], q.c); }
    ghost = false;
    if (R.still) { pin(me !== undefined ? at(f, me, R.t) : null); const I = G.xrIn; if (I && I.hit('rt') && R.t > f.from + 0.4) end(); return; }
    const c = at(f, f.k, R.t);
    if (c) {
      const y = c.y + (c.f & 4 ? 0.55 : c.f & 2 ? 1.12 : 1.6), cp = Math.cos(c.pitch), rg = G.rig;
      rg.rotation.y = 0; rg.position.set(c.x + Math.sin(c.yaw) * 0.12, y, c.z + Math.cos(c.yaw) * 0.12); G.camera.position.set(0, 0, 0); rg.updateMatrixWorld(true);
      G.camera.lookAt(rg.position.x + Math.sin(c.yaw) * cp, y + Math.sin(c.pitch), rg.position.z + Math.cos(c.yaw) * cp);
      if (G.gun) G.gun.visible = !(c.f & 4);
      /* 멀리서 쏘았으면 화각을 좁혀 내가 보이게 하고, 내 머리 위에 이름표를 붙인다 */
      const m = me !== undefined ? at(f, me, R.t) : null, tag = el.play.querySelector('em');
      if (m) {
        const d = Math.hypot(m.x - rg.position.x, m.z - rg.position.z), want = R.fov / G.clamp(d / 22, 1, 3.4), cam = G.camera;
        R.zf += (want - R.zf) * (1 - Math.exp(-3 * dt)); cam.fov = R.zf; cam.updateProjectionMatrix(); if (G.gun && R.zf < R.fov * 0.8) G.gun.visible = false; cam.updateMatrixWorld(true);
        PV.set(m.x, m.y + (m.f & 6 ? 1.4 : 2.05), m.z).project(cam);
        tag.hidden = PV.z > 1 || Math.abs(PV.x) > 1.1; tag.style.transform = 'translate(' + ((PV.x * 0.5 + 0.5) * window.innerWidth).toFixed(1) + 'px,' + ((0.5 - PV.y * 0.5) * window.innerHeight).toFixed(1) + 'px) translate(-50%,-130%)';
      } else tag.hidden = true;
    }
    el.play.querySelector('i u').style.width = G.clamp((R.t - f.from) / (f.to - f.from), 0, 1) * 100 + '%';
  }

  /* ── 되짚기 그림 ── 960×1120. PC의 화면과 VR의 판이 같은 그림을 쓴다 */
  const INK = '#eef3f1', DIM = 'rgba(238,243,241,.66)', GOLD = '#ffd23f', BLUE = '#5cb4ff';
  function hatch(g, x, y, w, h, gap) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.beginPath(); for (let i = -h; i < w; i += gap) { g.moveTo(x + i, y + h); g.lineTo(x + i + h, y); } g.stroke(); g.restore(); }
  const BODY = {                                              // 몸 그림: 부위마다 도형 {경로}
    head: (g) => { g.beginPath(); g.ellipse(0, -217, 25, 34, 0, 0, 6.3); }, body: (g) => { g.beginPath(); g.moveTo(-14, -178); g.lineTo(-17, -164); g.quadraticCurveTo(-58, -158, -66, -138); g.quadraticCurveTo(-52, -90, -45, -56); g.quadraticCurveTo(-52, -20, -52, 12); g.quadraticCurveTo(0, 26, 52, 12); g.quadraticCurveTo(52, -20, 45, -56); g.quadraticCurveTo(52, -90, 66, -138); g.quadraticCurveTo(58, -158, 17, -164); g.lineTo(14, -178); g.closePath(); },
    limb: (g) => { g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * 70, -136); g.quadraticCurveTo(s * 88, -100, s * 91, -56); g.quadraticCurveTo(s * 100, -10, s * 98, 34); g.lineTo(s * 100, 58); g.lineTo(s * 86, 60); g.lineTo(s * 84, 34); g.quadraticCurveTo(s * 78, -10, s * 72, -56); g.quadraticCurveTo(s * 64, -84, s * 60, -104); g.closePath(); g.moveTo(s * 53, 24); g.quadraticCurveTo(s * 56, 80, s * 43, 126); g.quadraticCurveTo(s * 48, 166, s * 36, 218); g.lineTo(s * 46, 236); g.lineTo(s * 16, 236); g.lineTo(s * 17, 214); g.quadraticCurveTo(s * 10, 166, s * 13, 126); g.quadraticCurveTo(s * 4, 80, s * 4, 32); g.closePath(); } }
  };
  function draw(g) {
    const I = RC.info, FB = G.FB, t = (s, x, y, f, c, al, mw) => { g.font = f + ' ' + FB; g.fillStyle = c || INK; g.textAlign = al || 'left'; g.fillText(s, x, y, mw); };
    g.textBaseline = 'alphabetic'; g.fillStyle = '#101c23'; g.fillRect(0, 0, 960, 1120); g.fillStyle = '#f2542d'; g.fillRect(0, 0, 960, 8);
    if (!I) return;
    const k = I.k, W = k && G.WEAPONS[k.w];
    t('어떻게 쓰러졌나', 40, 62, '700 26px', DIM);
    t(I.storm ? '재 폭풍' : k ? k.name : '알 수 없음', 40, 128, '800 58px', INK, 'left', 560);
    if (k && k.thing) t('다른 사람이 쏜 것이 아니다', 40, 172, '700 27px', DIM);
    else if (k) {
      t(k.bot ? '봇' : '사람', 40, 168, '700 25px', DIM);
      t(W ? W.name : k.how || '', 118, 168, '800 27px', INK, 'left', 330); t(k.dist + ' m', 920, 168, '800 40px', INK, 'right');
      const p = k.parts.length ? k.parts.join(' · ') : '부품 없음'; t(p, 40, 206, '600 24px', DIM, 'left', 480);
      g.fillStyle = 'rgba(238,243,241,.18)'; g.fillRect(560, 186, 360, 14); g.fillStyle = INK; g.fillRect(560, 186, 3.6 * k.hp, 14);
      if (k.armor > 0) { g.fillStyle = BLUE; g.fillRect(560, 203, Math.min(360, 2.4 * k.armor), 6); }
      t('상대에게 남은 체력 ' + Math.ceil(k.hp) + (k.armor > 0 ? ' · 방탄 ' + k.armor : ''), 920, 238, '700 23px', DIM, 'right');
    } else if (I.storm) t('폭풍 안에서 받은 피해 ' + Math.round(I.stormDmg || 0), 40, 172, '700 27px', DIM);
    /* 몸 그림: 많이 맞은 곳일수록 촘촘한 빗금 */
    const cx = 236, cy = 500, Z = I.zones, max = Math.max(1, Z.head[0], Z.body[0], Z.limb[0]);
    g.save(); g.translate(cx, cy);
    for (const z of ['limb', 'body', 'head']) {
      const v = Z[z][0];
      BODY[z](g); g.fillStyle = 'rgba(238,243,241,.1)'; g.fill();
      if (v > 0) { g.save(); BODY[z](g); g.clip(); g.fillStyle = 'rgba(255,210,63,' + (0.18 + 0.5 * (v / max)) + ')'; g.fillRect(-130, -260, 260, 520); g.strokeStyle = GOLD; g.lineWidth = 4; hatch(g, -130, -260, 260, 520, 26 - 15 * (v / max)); g.restore(); }
      BODY[z](g); g.lineWidth = v > 0 ? 5 : 3; g.strokeStyle = v > 0 ? GOLD : 'rgba(238,243,241,.55)'; g.stroke();
    }
    g.restore();
    const LB = [['head', '머리', 293], ['body', '몸통', 440], ['limb', '팔다리', 610]];
    for (const l of LB) { const z = Z[l[0]]; g.strokeStyle = 'rgba(238,243,241,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + (l[0] === 'head' ? 34 : l[0] === 'body' ? 60 : 56), l[2] + (l[0] === 'limb' ? 40 : 0)); g.lineTo(404, l[2]); g.stroke();
      t(l[1], 414, l[2] - 6, '700 25px', DIM); t(z[1] ? Math.round(z[0]) : '-', 414, l[2] + 32, '800 38px', z[1] ? GOLD : DIM); if (z[1]) t(z[1] + '번' + (z[2] >= 1 ? ' · 막음 ' + Math.round(z[2]) : ''), 496, l[2] + 30, '700 23px', INK); }
    if (Z.blast[0] > 0) t('폭발 ' + Math.round(Z.blast[0]), cx, 786, '800 28px', GOLD, 'center');
    /* 주고받은 양 */
    const sum = Math.max(100, I.got, I.gave), bar = (y, n, v, c, h) => { t(n, 660, y, '700 25px', DIM); t(Math.round(v), 920, y, '800 36px', INK, 'right'); g.fillStyle = 'rgba(238,243,241,.14)'; g.fillRect(660, y + 14, 260, 20); g.fillStyle = c; g.fillRect(660, y + 14, 260 * (v / sum), 20); if (h) { g.strokeStyle = '#101c23'; g.lineWidth = 3; hatch(g, 660, y + 14, 260 * (v / sum), 20, 11); } };
    t('마지막 30초', 660, 300, '800 28px', INK); bar(352, '받은 피해', I.got, GOLD, true); bar(440, '방탄이 막음', I.cut, INK, false); bar(528, '준 피해', I.gave, BLUE, false);
    t(I.foes ? '나를 맞힌 사람 ' + I.foes + '명' : '나를 맞힌 사람은 없다', 660, 622, '700 25px', DIM); t((I.knock ? '기절할' : '쓰러질') + ' 때 방탄 ' + I.armorLeft, 660, 658, '700 25px', DIM);
    /* 시간줄: 위는 받은 것(빗금), 아래는 준 것 */
    const x0 = 116, x1 = 920, yb = 874, X = (e) => x1 - (Math.max(0, I.t - e.t) / SPAN) * (x1 - x0), Hh = (d) => Math.min(66, 7 + d * 0.85);
    g.fillStyle = 'rgba(238,243,241,.06)'; g.fillRect(x0, yb - 72, x1 - x0, 144); g.strokeStyle = 'rgba(238,243,241,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, yb); g.lineTo(x1, yb); g.stroke();
    t('받음', 40, yb - 26, '700 24px', GOLD); t('줌', 40, yb + 40, '700 24px', BLUE);
    for (let s = 0; s <= 30; s += 10) { const x = x1 - (s / SPAN) * (x1 - x0); g.fillStyle = 'rgba(238,243,241,.3)'; g.fillRect(x - 1, yb - 72, 1.5, 144); t(s ? '-' + s + '초' : I.knock ? '기절' : '쓰러짐', x, yb + 100, '600 21px', DIM, s === 30 ? 'left' : s ? 'center' : 'right'); }
    for (const e of I.L) {
      const x = X(e), h = Hh(e.dmg);
      g.fillStyle = e.in ? GOLD : BLUE; g.fillRect(x - 4, e.in ? yb - h - 2 : yb + 2, 8, h);
      const ty = e.in ? yb - h - 13 : yb + h + 13;
      if (e.zone === 'head') { g.beginPath(); g.arc(x, ty, 6.5, 0, 6.3); g.fillStyle = INK; g.fill(); }      // 머리: 동그라미
      if (e.broke) { g.strokeStyle = INK; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x - 6, ty - 20); g.lineTo(x + 6, ty - 8); g.moveTo(x + 6, ty - 20); g.lineTo(x - 6, ty - 8); g.stroke(); }      // 방탄 파손: 가위표
      if (!e.in && e.end) { g.fillStyle = INK; g.beginPath(); g.moveTo(x - 9, yb + 2); g.lineTo(x + 9, yb + 2); g.lineTo(x, yb + 17); g.fill(); }      // 쓰러뜨림: 세모
    }
    t('● 머리   × 방탄 파손   ▼ 쓰러뜨림', 920, yb - 112, '600 20px', DIM, 'right');
    /* 조언 */
    g.fillStyle = 'rgba(255,210,63,.13)'; g.fillRect(40, 996, 880, 100); g.fillStyle = GOLD; g.fillRect(40, 996, 8, 100);
    t(I.tip[0], 66, 1033, '800 28px', INK, 'left', 840);
    const w = I.tip[1].split(' '), lines = ['']; g.font = '600 23px ' + FB;
    for (const s of w) { const l = lines[lines.length - 1]; if (g.measureText(l + ' ' + s).width > 838 && lines.length < 2) lines.push(s); else lines[lines.length - 1] = l ? l + ' ' + s : s; }
    lines.forEach((l, i) => t(l, 66, (lines.length > 1 ? 1062 : 1071) + i * 26, '600 23px', DIM, 'left', 840));
  }
  RC.draw = draw; RC.can = can; RC.dev = () => [T, count, film && [film.k, film.n, film.from, film.to, film.w], slots.size];
  const full = () => !!el && !el.box.hidden && !el.box.classList.contains('in');
  RC.show = function (on) {
    if (!el) overlay();
    if (on && !RC.info) return false;
    if (on) { document.body.appendChild(el.box); el.box.classList.remove('in'); $over(false); draw(el.cv.getContext('2d')); el.x.hidden = false; el.re.hidden = !can(); }
    el.box.hidden = !on;
    if (!on && G.state === 'over' && G.result && !G.result.pending && !G.spec) inline(true);
    return true;
  };
  const $over = (on) => { const o = document.getElementById('over'); o.classList.toggle('rc', on); return o; };
  /* 결과 창 곁에 나란히 세운다(기본 결과 창일 때만. 다른 결과 창에서는 단추로 연다) */
  function inline(on) {
    if (!el) overlay();
    const o = document.getElementById('over'), r = o.querySelector(':scope > .result');
    if (!on || !r || !RC.info || (G.result && G.result.win)) { $over(false); if (el.box.classList.contains('in')) el.box.hidden = true; return; }
    $over(true); o.appendChild(el.box); el.box.classList.add('in'); el.box.hidden = false; el.x.hidden = true; el.re.hidden = !can(); draw(el.cv.getContext('2d'));
  }

  /* VR: 결과판 곁에 되짚기 판을 세운다. 한 번만 그리고 움직이지 않는다 */
  let vr = null;
  function hint(g) {                                           // 오른쪽 위: 단추 그림과 함께 되돌려 보기 안내(PC의 단추 자리)
    if (!can()) return;
    g.fillStyle = 'rgba(238,243,241,.12)'; g.fillRect(604, 30, 316, 76); g.fillStyle = INK; g.beginPath(); g.arc(648, 68, 25, 0, 6.3); g.fill();
    g.textAlign = 'center'; g.fillStyle = '#101c23'; g.font = '800 34px ' + G.FB; g.fillText(G.opt.lefty ? 'X' : 'A', 648, 80); g.textAlign = 'left'; g.fillStyle = INK; g.font = '800 32px ' + G.FB; g.fillText('되돌려 보기', 690, 79, 220);
  }
  function vrShow() {
    if (!RC.info || (G.result && G.result.win)) return;
    if (!vr) { vr = G.sheet(960, 1120, 1.32, 1.54); G.scene.add(vr); }
    const U = G.XU, M = U && U.menu && U.menu.open && U.menu.yaw !== undefined ? U.menu.yaw : Math.atan2(P.fx, P.fz), a = M + (G.vrWheel ? (G.opt.lefty ? 0.84 : -0.84) : 0.82), d = 1.8;      // 새 VR 판(xrwheel.js)이 있으면 지도 든 손에 가리지 않게 총 든 손 쪽에
    draw(vr.userData.g); hint(vr.userData.g); vr.userData.tex.needsUpdate = true;
    if (U && U.stand) U.stand(vr, 1.32, 1.54, d, a, -0.05);
    else { vr.position.set(P.hx + Math.sin(a) * d, P.hy - 0.05, P.hz + Math.cos(a) * d); vr.lookAt(P.hx, P.hy, P.hz); }
    vr.visible = true;
  }
  RC.vrShow = vrShow;                                          // 지켜보다 결과로 돌아오면 xrmenu.js가 새 자리에 다시 세운다

  /* ── 이어 붙이기 ── */
  G.on('ready', () => {
    const a0 = G.armorCut, t0 = G.tracer;
    G.armorCut = function (t, dmg, zone) { const r = a0(t, dmg, zone); if (t === P) cutP = dmg - r; else cutO = dmg - r; return r; };
    G.tracer = function (ax, ay, az, bx, by, bz, c) {
      if (!ghost && Math.abs(ax - P.hx) < NEAR && Math.abs(az - P.hz) < NEAR) { const q = trace[traceI++ % trace.length], a = q.a; q.t = T; q.c = c || 0; a[0] = ax; a[1] = ay; a[2] = az; a[3] = bx; a[4] = by; a[5] = bz; }
      t0(ax, ay, az, bx, by, bz, c);
    };
    const f0 = G.finishMatch;                                  // 지켜보는 사이에 분대가 끝났다: 결과 창 곁에 되짚기를 세운다
    const ur = G.updateRemotes; if (ur) G.updateRemotes = function (dt) { if (!R.on) ur(dt); };      // 되돌려 보는 동안에는 남의 아바타를 지금 자리로 되돌리지 않는다(함께 하는 판의 상대 대역이 제자리에 선다)
    G.finishMatch = function (win) { const w = G.result && G.result.pending; f0(win); if (w && G.state === 'over' && !G.inVR && !R.on && !RC.busy) inline(true); };
    overlay();
    const go = document.querySelector('#over .go'), foot = document.querySelector('#spec .sp-foot');
    if (go && !document.getElementById('btnRecap')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.id = 'btnRecap'; b.textContent = '되짚기'; b.addEventListener('click', () => RC.show(true)); go.appendChild(b); RC.btn = b; }
    if (foot) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = matchMedia('(pointer:coarse)').matches ? '되짚기' : '되짚기 R'; b.addEventListener('click', () => RC.show(true)); foot.insertBefore(b, foot.lastChild); }
  });
  function wipe() { log.length = 0; slots.clear(); who.length = 0; count = 0; T = 0; foe = shot = kn = null; foeT = -99; film = null; for (const q of trace) q.t = -99; }
  G.on('match', () => { RC.close(); RC.info = null; wipe(); });
  G.on('title', () => RC.close());
  G.on('back', (x) => { if (x === P) { log.length = 0; foe = shot = kn = null; } });
  G.on('over', (R0) => {
    if (RC.btn) RC.btn.hidden = !!R0.win;
    if (R0.win || RC.busy) return;
    freeze(); keep();
    if (G.inVR) { setTimeout(() => { if (G.state === 'over' && G.inVR && !R.on && !G.spec) vrShow(); }, 60); return; }
    if (!el) overlay();
    if (RC.auto && !G.noReplay && G.fallCard) G.fallCard(RC.info);      // 무엇에, 어디서, 무엇으로: 되돌려 보는 동안에도 다음에 할 일을 고를 수 있다
    if (RC.auto && can() && !G.noReplay) { RC.busy = true; R.wait = 0.95; document.body.classList.add('replaying'); }
    else if (RC.auto && !G.noReplay && RC.info) {               // 되돌려 볼 상대가 없다(사고, 폭풍, 멀리서 맞음): 무엇에 쓰러졌는지 먼저 한 줄로 보이고 결과로 넘어간다
      const I = RC.info;
      RC.busy = true; R.wait = 1.5; document.body.classList.add('replaying'); el.play.classList.add('say'); el.play.hidden = false;
      el.play.querySelector('b').textContent = I.storm ? '재 폭풍에 쓰러졌다' : I.k ? I.k.name + (I.k.thing ? '에 쓰러졌다' : '에게 쓰러졌다') : '쓰러졌다'; el.play.querySelector('small').textContent = I.tip[0];
    } else setTimeout(() => { if (G.state === 'over' && !R.on && G.result && !G.result.pending) inline(true); }, 0);
  });
  G.on('tick', (dt) => {
    if (R.on) { run(dt); return; }
    if (R.wait > 0 && RC.busy) { R.wait -= dt; if (R.wait <= 0) { unsay(); if (!RC.play()) { RC.busy = false; after(); } } return; }
    if (vr && vr.visible && (G.state !== 'over' || !G.inVR || G.spec)) vr.visible = false;
    if (vr && vr.visible && !RC.busy && G.xrIn && G.xrIn.hit('a') && can()) { RC.play(); return; }      // 되짚기 판이 서 있는 동안 총 든 손의 A(왼손잡이는 X)
    if (!G.simLive() || G.state === 'room' || G.state === 'title') return;
    T += dt;
    if (G.state !== 'play' || !P.alive) return;
    if (P.down) { if (!kn) { const k = foe && T - foeT < 3 ? slots.get(foe) : undefined; kn = { t: T, shot: foe && T - foeT < 3 ? shot : null, at: { x: P.hx, y: P.y, z: P.hz }, film: k === undefined ? null : cut(k) }; } return; }
    kn = null;
    was.reload = P.reloadT > 0; was.heal = P.healT > 0; was.air = P.air && P.y > G.heightAt(P.hx, P.hz) + 5;
    if ((sampT -= dt) <= 0) { sampT = 1 / HZ; sample(); }
  });
  /* 사람에게 쓰러졌으면 그 사람이 자기 형편을 알려 온다 */
  N.handlers.kinfo = (d) => { const k = RC.info && RC.info.k; if (!k || !k.x.isRemote || k.x.id !== d.id) return; k.hp = G.clamp(d.hp, 0, 100); k.armor = d.ar | 0; if (!k.w && G.WEAPONS[d.w]) k.w = d.w; k.parts = (d.a || []).slice(0, 5).map(String); k.sure = true; if (el && !el.box.hidden) draw(el.cv.getContext('2d')); if (vr && vr.visible) { draw(vr.userData.g); hint(vr.userData.g); vr.userData.tex.needsUpdate = true; } };
  G.on('ready', () => {
    const d0 = N.handlers.dead;
    N.handlers.dead = function (d, p) { if (d0) d0(d, p); if (p && d.byId === N.id && N.inMatch) { const w = P.weapons[P.cur], at = P.att && P.att[w], a = []; if (at) for (const s in at) if (G.ATT[at[s]]) a.push(G.ATT[at[s]].name); N.send({ t: 'kinfo', to: p.id, id: N.id, hp: Math.ceil(P.hp), ar: Math.round(P.armor || 0), w: w, a: a }); } };
  });
})();
