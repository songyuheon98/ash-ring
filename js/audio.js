/* 잿빛 고리 · audio — 소리 믹서와, 다른 파일이 부르는 소리 함수(G.audio.*). 재료는 foley.js·foley2.js·foley3.js가 계산해 만들고, 공간(벽·방·메아리)은 acou.js, 이어지는 전투의 소리는 acou2.js가 맡는다.
   흐름: 소리 하나(줄) → 버스 → 갈래 크기(효과·주변·알림·음악) → 귀 먹먹함 → 전체 크기 → 한계기 → 스피커
     총성·폭발·메아리는 부드럽게 눌러 겹치고(찌그러지지 않고 울렁이지도 않는다), 발소리는 그 길을 거치지 않아 총성 뒤에도 또렷하다
   방향은 pan으로 준다: -1 왼쪽 ~ 1 오른쪽의 수, 또는 { x, y, z } 자리. 수를 주어도 방금 G.panTo로 구한 값이면 그 자리를 알아내서 앞뒤와 거리까지 살린다.
     자리를 아는 소리는 나는 동안에도 고개와 상대의 움직임을 따라간다. 중요한 몇 개는 HRTF(사람 귀의 모양까지 셈한 입체 음향), 나머지는 가벼운 머리 모형으로 들려준다
   G.audio.vol(갈래, 0~1) 'master' 'fx' 'amb' 'ui' 'music' · G.audio.at(x, y, z) → { dist, pan, muffle } · G.audio.play(이름, 크기, 절반이 되는 거리, 들리는 거리, 거리, 방향, 중요도, 묶음, 묶음에서 한꺼번에 몇 개, 버스) */
(function () {
  'use strict';
  const G = window.G;
  const A = (G.audio = { ctx: null, master: null, noise: null, M: null, room: 0, town: 0, roof: 0, wood: 0, env: 'open', under: 0, loops: 0 });
  /* 한꺼번에 나는 소리는 이어지는 소리까지 합쳐 40개(헤드셋 24개)까지. NP 자리가 있는 줄, NF 자리가 없는 줄(HRTF도 여기에 붙인다), NH 한꺼번에 HRTF로 들려줄 수 */
  const Q = G.isQuest, CAP = (A.CAP = Q ? 24 : 40), NP = Q ? 16 : 28, NF = Q ? 16 : 28, C = (A.C = 343);
  A.NH = Q ? 4 : 9;
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ---- 설정 ---- 갈래별 크기와 듣는 방법. 설정 화면(menu.js)은 vol로 시작하는 것을 스스로 보여 준다 */
  const OPT = (A.OPT = { volFx: 1, volAmb: 1, volUi: 1, volMusic: 1, musFight: 2, sndHead: true, sndRing: 0 });
  /* musFight 싸우는 동안의 음악: 0 끔, 1 켬, 2 자동(VR에서는 끈다), sndHead 헤드폰용 입체 음향, sndRing 소리 고리: 0 끔, 1 적의 소리만, 2 모두 */
  if (G.OPTDEF && G.opt) {
    let sv0 = {}; try { sv0 = JSON.parse(window.localStorage.getItem('ash-ring-options') || '{}') || {}; } catch (e) { sv0 = {}; }
    for (const k in OPT) if (!(k in G.OPTDEF)) {
      G.OPTDEF[k] = OPT[k]; if (G.OPTRANGE && typeof OPT[k] === 'number') G.OPTRANGE[k] = /^vol/.test(k) ? [0, 1] : [0, 2];
      const s = sv0[k], R = G.OPTRANGE && G.OPTRANGE[k]; G.opt[k] = typeof s === typeof OPT[k] && s === s ? (R ? cl(s, R[0], R[1]) : s) : OPT[k];
    }
  }
  const op = (k) => (G.opt && G.opt[k] !== undefined ? G.opt[k] : OPT[k]);
  A.opt = op;
  const VO = { fx: 'volFx', amb: 'volAmb', ui: 'volUi', music: 'volMusic' }, loud = (v) => v * v * (3 - 2 * v) * 0.5 + v * 0.5;      // 막대를 반으로 내리면 귀에도 절반쯤으로 들리게
  A.vol = function (bus, v) {
    v = cl(+v || 0, 0, 1);
    if (bus === 'master') { if (G.setOpt) G.setOpt('volume', v); if (A.master) A.master.gain.value = G.mute && !A.M.off ? 0 : v * 0.62; return; }
    if (!VO[bus]) return;
    if (G.setOpt && op(VO[bus]) !== v) G.setOpt(VO[bus], v);
    if (A.M) for (const n of A.M.vol[bus]) n.gain.setTargetAtTime(loud(v), A.M.ctx.currentTime, 0.03);
  };
  if (G.onOpt) G.onOpt((k, v) => { for (const b in VO) if (VO[b] === k) A.vol(b, v); });

  /* ---- 믹서 ---- off는 시험용(화면 밖에서 계산만 하는 소리판) */
  A.build = function (ctx, off) {
    const M = { ctx: ctx, off: !!off, ps: [], fs: [], beds: {}, bus: {}, stock: [], vol: { fx: [], amb: [], ui: [], music: [] }, hn: 0 };
    const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    const bq = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to); return n; };
    M.g = g; M.bq = bq;
    const mute = G.mute && !off, curve = (at, top) => { const c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x) * 2; c[i] = Math.sign(x) * (a < at ? a : at + (top - at) * Math.tanh((a - at) / (top - at))); } return c; };      // 들어온 값의 절반(-6 dB)을 넣는 자리에 쓴다: 2까지 눌러 담는다
    const shaper = (at, top, to) => { const w = ctx.createWaveShaper(); w.curve = curve(at, top); w.connect(to); return g(0.5, w); };
    M.out = g(mute ? 0 : 1, ctx.destination);
    M.lim = ctx.createDynamicsCompressor();                   // 마지막 한계기: 아주 큰 순간만 짧게 누른다. 평소에는 건드리지 않으므로 소리가 울렁이지 않는다
    M.lim.threshold.value = -5; M.lim.knee.value = 3; M.lim.ratio.value = 14; M.lim.attack.value = 0.002; M.lim.release.value = 0.07;
    M.lim.connect(g(0.72, shaper(0.72, 0.98, M.out)));
    M.master = g(mute ? 0 : (G.opt ? G.opt.volume : 0.8) * 0.62, M.lim);
    M.world = g(1, M.master); M.ear = bq('lowpass', 19500, 0.5, M.world);
    const V = (k, to) => { const n = g(loud(cl(+op(VO[k]), 0, 1)), to); M.vol[k].push(n); return n; };
    const press = shaper(0.45, 0.95, M.ear), fxL = V('fx', press), fxS = V('fx', M.ear), amb = V('amb', M.ear), ui = V('ui', M.master);
    /* 버스: gun 총성, tail 메아리, blast 폭발, sfx 둘레의 짧은 소리, step 발소리와 몸소리, eng 탈것, amb 주변, ui 메뉴, game 알림, music 음악 */
    M.duckT = g(1, fxL); M.duckS = g(1, fxS); M.duckA = g(1, amb); M.duckM = g(1, V('music', M.master));
    M.bus.gun = g(1, fxL); M.bus.tail = g(1, M.duckT); M.bus.blast = g(1, fxL); M.bus.sfx = g(1, M.duckS); M.bus.step = g(1, fxS); M.bus.eng = g(1, M.duckS); M.bus.amb = g(1, M.duckA); M.bus.ui = g(1, ui); M.bus.game = g(1, ui); M.bus.music = g(1, M.duckM);
    M.send = g(1); M.wet = g(1, fxS);                         // 되울림으로 보내는 길과 돌아오는 길(acou.js가 사이에 방을 넣는다)
    const strip = (pos) => { const s = { pos: pos, end: 0, start: 0, prio: 0, key: '', rel: false, src: null, bus: '', vol: 0, gn: 0, pn: null, trk: false, who: null, x: 0, y: 0, z: 0, wy: 0, d: 0, rx: 9, ry: 0, rf: 0, ut: 0, ot: 0, ox: 0, oy: 0, oz: 0, og: 1, kk: 1, lpv: 0, ref: 0 }; s.lp = bq('lowpass', 19000, 0.5); s.g = g(0); s.sd = g(0); return s; };     // 스피커 쪽으로는 소리를 틀 때만 잇는다(쉬는 줄은 계산하지 않는다)
    for (let i = 0; i < NP; i++) { const s = strip(true); s.lp.channelCount = 1; s.lp.channelCountMode = 'explicit'; A.twoEars(M, s, s.lp, s.g); M.ps.push(s); }
    for (let i = 0; i < NF; i++) { const s = strip(false); s.lp.connect(s.g); s.tail = s.g; M.fs.push(s); }
    if (A.space) A.space(M);
    return M;
  };
  /* 가벼운 머리 모형: 두 귀에 저마다 늦음(귀 사이의 시간 차)과 머리 그늘(먼 쪽 귀는 높은 소리가 죽는다)을 두고, 앞뒤에 따라 달라지는 귓바퀴의 색을 입힌다.
     두 귀가 늘 이어져 있어 소리가 나는 동안 방향을 바꾸어도 틱 소리가 나지 않는다 */
  A.twoEars = function (M, s, from, gain) {
    const c = M.ctx;
    s.pin = M.bq('peaking', 4200, 0.7); from.connect(s.pin); s.pin.connect(gain);
    s.mg = c.createChannelMerger(2); s.sh = []; s.dl = [];
    for (let i = 0; i < 2; i++) { const f = M.bq('highshelf', 850, 0.7), d = c.createDelay(0.004); gain.connect(f); f.connect(d); d.connect(s.mg, 0, i); s.sh.push(f); s.dl.push(d); }
    s.tail = s.mg;
  };
  A.init = function () {
    if (G.foley) G.foley.bake();
    if (A.ctx) { if (A.ctx.state !== 'running' && A.ctx.resume) A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = (A.ctx = A.pre || new AC()); A.pre = null; if (ctx.state !== 'running' && ctx.resume) ctx.resume();
      A.M = A.build(ctx); A.master = A.M.master;
      try { const p = ctx.createPanner(); p.panningModel = 'HRTF'; } catch (e) { A.NH = 0; }      // 귀 모양의 자료를 미리 읽혀 둔다(처음 쓸 때 소리가 비지 않게)
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      A.noise = buf;
      document.addEventListener('visibilitychange', () => {                  // 창을 가리면 게임도 멈추므로 소리도 쉰다
        const xr = G.renderer && G.renderer.xr && G.renderer.xr.isPresenting;
        if (document.hidden && !xr) ctx.suspend(); else ctx.resume();
      });
    } catch (e) { A.ctx = null; A.M = null; }
  };

  /* 브라우저가 소리 장치를 처음 여는 데 1초까지 걸린다. 출격 단추를 누른 순간 멈추지 않게 불러오는 화면에서 미리 열어 둔다(누르기 전에는 소리가 나지 않는 잠든 상태다).
     A.ctx에는 넣지 않는다: 대기실의 소리가 잠든 채 쌓였다가 한꺼번에 나지 않게 */
  G.on('init', () => { const AC = window.AudioContext || window.webkitAudioContext; if (AC && !A.ctx && !A.pre) try { A.pre = new AC(); } catch (e) { A.pre = null; } });

  /* ---- 방향과 거리 ---- E: 듣는 사람의 귀(자리와 머리의 오른쪽·위·앞). L: 마지막으로 셈한 자리(다시 쓰는 물건).
     rx·ry·rf 머리에서 본 방향(오른쪽·위·앞, 길이 1), real 실제 거리, known 자리를 아는가, who 거기 선 사람, hid 가린 정도(0 트임 1 돌아 들어옴 2 벽 3 다른 층), og·olp 가려서 줄어드는 크기와 높은 소리,
     ox·oy·oz 문이나 창으로 돌아 들어올 때 소리가 들리는 자리의 차이 */
  const E = (A.E = { x: 0, y: 0, z: 0, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: -1 });
  const L = (A.L = { rx: 0, ry: 0, rf: 1, real: 0, known: false, x: 0, y: 0, z: 0, who: null, hid: 0, og: 1, olp: 20000, ox: 0, oy: 0, oz: 0 }), mem = { v: 9, x: 0, z: 0, t: -1 };
  A.note = function (x, z, v) { mem.x = x; mem.z = z; mem.v = v; mem.t = G.now; };      // ambient.js가 G.panTo를 감싸 알려 준다
  A.ears = function () {
    const P = G.player, c = G.camera;
    if (!P) return;
    E.x = P.hx; E.y = P.hy; E.z = P.hz;
    if (c && c.matrixWorld && G.state !== 'title' && !A.testEar) {
      const e = c.matrixWorld.elements; let l = Math.hypot(e[0], e[1], e[2]) || 1;
      E.rx = e[0] / l; E.ry = e[1] / l; E.rz = e[2] / l; l = Math.hypot(e[4], e[5], e[6]) || 1; E.ux = e[4] / l; E.uy = e[5] / l; E.uz = e[6] / l; l = Math.hypot(e[8], e[9], e[10]) || 1; E.fx = -e[8] / l; E.fy = -e[9] / l; E.fz = -e[10] / l;
    } else { const l = Math.hypot(P.fx, P.fz) || 1; E.fx = P.fx / l; E.fy = 0; E.fz = P.fz / l; if (!P.fx && !P.fz) E.fz = -1; E.rx = -E.fz; E.ry = 0; E.rz = E.fx; E.ux = E.uz = 0; E.uy = 1; }
  };
  /* 자리 (x, y, z)를 머리에서 본 방향으로. L에 적는다 */
  function face(x, y, z) {
    const dx = x - E.x, dy = y - E.y, dz = z - E.z, l = Math.hypot(dx, dy, dz), k = l > 0.01 ? 1 / l : 0;
    L.rx = (dx * E.rx + dy * E.ry + dz * E.rz) * k; L.ry = (dx * E.ux + dy * E.uy + dz * E.uz) * k; L.rf = k ? (dx * E.fx + dy * E.fy + dz * E.fz) * k : 1; L.real = l;
  }
  A.face = face;
  const clear = () => { L.hid = 0; L.og = 1; L.olp = 20000; L.ox = L.oy = L.oz = 0; };
  /* 방향만 알려 준 부름은 높이를 모른다. 그 자리에 서 있는 상대가 있으면 그 키 높이로 본다(탑이나 2층에서 쏘는 총이 바닥에 가린 것으로 들리지 않게) */
  function tall(x, z, any) {
    for (let k = 0; k < 2; k++) { const l = k ? G.others : G.bots; if (l) for (let i = 0; i < l.length; i++) { const b = l[i]; if (b.x === x && b.z === z && b.y !== undefined) { L.who = b; return b.y + 1.35; } } }
    return any ? 0 : Math.max(0, G.heightAt ? G.heightAt(x, z) : 0) + 1.3;
  }
  function locate(pan, dist) {
    const P = G.player, o = pan && typeof pan === 'object' ? pan : null;
    L.who = null; clear();
    if (P && (o || (pan === mem.v && mem.t === G.now && dist > 0))) {
      L.x = o ? o.x : mem.x; L.z = o ? o.z : mem.z;
      if (o && o.y !== undefined) { L.y = o.y; tall(L.x, L.z, true); } else L.y = G.state === 'room' || !G.heightAt ? P.hy : tall(L.x, L.z);
      face(L.x, L.y, L.z); L.known = true;
    } else { const p = cl(+pan || 0, -1, 1); L.known = false; L.real = dist || 0; L.rx = p; L.ry = 0; L.rf = Math.sqrt(1 - p * p); }
    return L;
  }
  A.locate = locate;
  const air = (A.air = (d) => Math.max(480, 19000 / (1 + Math.pow(d / 55, 1.12))));      // 멀수록 높은 소리가 공기에 먹힌다
  /* 벽·언덕·다른 층에 가렸는가(acou.js가 광선 몇 개로 재고 잠깐 기억한다) */
  A.game = () => G.state === 'play' || (G.state === 'over' && (!!G.spec || !!(G.inVR && G.simLive && G.simLive())));      // 싸움의 소리를 들려줄 때: 경기 중이거나, 쓰러진 뒤 남의 싸움을 지켜볼 때
  const shade = () => { if (L.known && A.occlude && A.game()) A.occlude(L); return L.hid; };
  A.shade = shade;
  const AT = { dist: 0, pan: 0, muffle: 0, x: 0, y: 0, z: 0 };
  A.at = function (x, y, z) { AT.x = x; AT.y = y; AT.z = z; locate(AT, 1); shade(); AT.dist = L.real; AT.pan = L.rx; AT.muffle = L.hid ? 1 - L.og * 0.5 - Math.min(0.5, L.olp / 9000) : 0; return AT; };

  /* ---- 소리 하나 틀기 ---- 설정 물건 하나를 돌려쓴다. see: 소리 고리에 보일 갈래('' 보이지 않는다) */
  const O = (A.O = { vol: 1, rate: 1, lp: 19500, when: 0, bus: 'sfx', prio: 3, key: '', max: 9, fade: 0.05, send: 0, pos: false, dur: 0, see: '', ref: 0 });
  function opt(vol, bus, prio, key, max) { O.vol = vol; O.rate = 1; O.lp = 19500; O.when = 0; O.bus = bus || 'sfx'; O.prio = prio || 3; O.key = key || ''; O.max = max || 9; O.fade = 0.05; O.send = 0; O.pos = false; O.dur = 0; O.see = ''; O.ref = 0; return O; }
  A.set = opt;
  const jit = (A.jit = (k) => 1 + (Math.random() * 2 - 1) * k);
  const sv = (p, v, t) => { p.cancelScheduledValues(0); p.setValueAtTime(v, t); };
  function release(s, fade) {
    const M = A.M, t = M.ctx.currentTime;
    if (s.end <= t || s.rel) return;
    if (s.start > t) { s.g.gain.cancelScheduledValues(0); s.g.gain.setValueAtTime(0, t); fade = 0.01; } else { s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, fade / 5); }
    try { s.src.stop(t + fade); } catch (e) { /* 이미 끝났다 */ }
    s.rel = true; s.end = t + fade;
  }
  /* 줄을 버스와 되울림에 잇고 끊는다. 끊어 둔 줄은 소리판이 셈하지 않으므로, 조용할 때 거의 공짜다. HRTF 마디는 앞 소리의 방향이 묻어나지 않게 소리마다 새로 만든다 */
  function unplug(s) { s.tail.disconnect(); if (s.pn) { s.pn.disconnect(); s.pn = null; } s.sd.disconnect(); if (!s.pos) s.g.disconnect(); else s.g.disconnect(s.sd); s.bus = ''; }
  /* HRTF 마디 하나를 만드는 데 0.2 ms쯤 든다. 총격이 몰리는 장면에 겹치지 않게 한가할 때 하나씩 미리 만들어 둔다(M.stock) */
  function panner(c) { const p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'linear'; p.rolloffFactor = 0; return p; }
  function plug(s, bus, hr) {
    const M = A.M; if (s.bus) unplug(s);
    if (hr) { const p = M.stock.pop() || panner(M.ctx); s.pn = p; s.g.connect(p); p.connect(M.bus[bus]); } else s.tail.connect(M.bus[bus]);
    s.g.connect(s.sd); s.sd.connect(M.send); s.bus = bus;
  }
  function rest(l, t) { for (let i = 0; i < l.length; i++) { const s = l[i]; if (s.bus && s.end + 0.06 < t) { unplug(s); if (s.src) { s.src.disconnect(); s.src = null; } s.who = null; } } }
  A.stop = function (key, fade) { const M = A.M; if (M) { for (const s of M.ps) if (s.key === key) release(s, fade || 0.08); for (const s of M.fs) if (s.key === key) release(s, fade || 0.08); } for (const q of wait) if (q.key === key) q.on = false; };
  A.busy = function (key) { const M = A.M; let n = 0; if (M) { const t = M.ctx.currentTime; for (const s of M.ps) if (s.end > t && !s.rel && (!key || s.key === key)) n++; for (const s of M.fs) if (s.end > t && !s.rel && (!key || s.key === key)) n++; } return n; };
  const live = (A.live = () => { const M = A.M; return !!M && (M.off || M.ctx.state === 'running'); });
  /* 방향을 줄에 적는다. tc 0이면 바로(t0에), 아니면 그 빠르기로 옮겨 간다 */
  function aim(s, rx, ry, rf, d, t, tc) {
    const nr = cl(d / 0.7, 0, 1);
    if (s.pn) { const x = rx * nr, y = ry * nr, z = -(rf * nr + (1 - nr)); if (s.pn.positionX) { s.pn.positionX.value = x; s.pn.positionY.value = y; s.pn.positionZ.value = z; } else s.pn.setPosition(x, y, z); return; }
    const sn = rx * nr, a = Math.abs(sn), itd = 0.000255 * (Math.asin(cl(a, 0, 1)) + a), ear = sn > 0 ? 0 : 1, pg = rf > 0 ? 2.5 * rf : 8 * rf, pf = 4200 * (1 + 0.45 * ry);
    for (let i = 0; i < 2; i++) { const far = i === ear, dv = far ? itd : 0, sg = far ? -15 * a : 1.2 * a; if (tc) { s.dl[i].delayTime.setTargetAtTime(dv, t, tc); s.sh[i].gain.setTargetAtTime(sg, t, tc); } else { sv(s.dl[i].delayTime, dv, t); sv(s.sh[i].gain, sg, t); } }
    if (tc) { s.pin.gain.setTargetAtTime(pg, t, tc); s.pin.frequency.setTargetAtTime(pf, t, tc); } else { sv(s.pin.gain, pg, t); sv(s.pin.frequency, pf, t); }
  }
  A.aim = aim;
  const HG = 0.92;                                             // HRTF로 들려줄 때의 크기 맞춤(가벼운 모형과 같은 크기로 들리게 잰 값)
  /* 늦게 닿는 소리(먼 총성): 줄을 미리 잡아 두지 않고 여기서 기다린다. 닿는 순간의 고개 방향으로 들린다 */
  const wait = []; for (let i = 0; i < 28; i++) wait.push({ on: false, t: 0, name: '', vol: 0, rate: 1, lp: 0, bus: '', prio: 0, key: '', max: 0, fade: 0, send: 0, dur: 0, see: '', ref: 0, known: false, x: 0, y: 0, z: 0, rx: 0, ry: 0, rf: 0, real: 0, hid: 0, og: 1, ox: 0, oy: 0, oz: 0, who: null });
  function later(name) {
    let q = null; const M = A.M, t = M.ctx.currentTime;
    for (let i = 0; i < wait.length; i++) { if (!wait[i].on) { q = wait[i]; break; } if (!q || wait[i].prio < q.prio) q = wait[i]; }
    if (q.on && q.prio > O.prio) return null;
    q.on = true; q.t = t + O.when; q.name = name; q.vol = O.vol; q.rate = O.rate; q.lp = O.lp; q.bus = O.bus; q.prio = O.prio; q.key = O.key; q.max = O.max; q.fade = O.fade; q.send = O.send; q.dur = O.dur; q.see = O.see; q.ref = O.ref;
    q.known = L.known; q.x = L.x; q.y = L.y; q.z = L.z; q.rx = L.rx; q.ry = L.ry; q.rf = L.rf; q.real = L.real; q.hid = L.hid; q.og = L.og; q.ox = L.ox; q.oy = L.oy; q.oz = L.oz; q.who = L.who;
    return null;
  }
  function arrive(t) {
    for (let i = 0; i < wait.length; i++) {
      const q = wait[i]; if (!q.on || q.t > t + 0.012) continue;
      q.on = false; if (t - q.t > 0.6) continue;
      opt(q.vol, q.bus, q.prio, q.key, q.max); O.rate = q.rate; O.lp = q.lp; O.fade = q.fade; O.send = q.send; O.dur = q.dur; O.see = q.see; O.ref = q.ref; O.pos = true; O.when = 0;
      L.known = q.known; L.x = q.x; L.y = q.y; L.z = q.z; L.hid = q.hid; L.og = q.og; L.ox = q.ox; L.oy = q.oy; L.oz = q.oz; L.who = q.who; q.who = null; if (q.known) { face(q.x, q.y, q.z); const r = L.real; if (q.hid === 1) { face(q.x + q.ox, q.y + q.oy, q.z + q.oz); L.real = r; } } else { L.rx = q.rx; L.ry = q.ry; L.rf = q.rf; L.real = q.real; }
      go(q.name);
    }
  }
  function go(name) {
    const o = O;
    if (!(o.vol > 0.0012)) return null;
    if (o.pos && o.when > 0.12 && live()) return later(name);
    if (o.see && A.onHear && !live()) A.onHear(o.see, L, o.vol, o.lp);      // 소리판이 없거나 멈춰 있어도 소리 고리는 보인다
    if (!live()) return null;                                // 소리판이 멈춰 있는 동안의 소리는 버린다(깨어날 때 한꺼번에 터지지 않게)
    const M = A.M, F = G.foley, buf = F && F.get(name);
    if (!buf) return null;
    const t = M.ctx.currentTime;
    let hr = false;
    if (o.pos && o.prio >= 6 && buf.numberOfChannels === 1 && A.NH > 0 && op('sndHead')) { let h = 0; for (let i = 0; i < M.fs.length; i++) if (M.fs[i].pn && M.fs[i].end > t) h++; hr = h < A.NH; }
    const inP = o.pos && !hr;                                 // 어느 묶음의 줄을 쓰는가
    let n = A.loops, kn = 0, old = null, low = null, s = null, pl = null;
    for (let k = 0; k < 2; k++) {
      const pool = k ? M.fs : M.ps, mine = inP === !k;
      for (let i = 0; i < pool.length; i++) {
        const v = pool[i];
        if (v.end <= t) { if (mine && !s) s = v; continue; }
        if (v.rel) { n++; continue; }
        n++;
        if (o.key && v.key === o.key) { kn++; if (!old || v.start < old.start) old = v; }
        if (!low || v.prio < low.prio || (v.prio === low.prio && v.start < low.start)) low = v;
        if (mine && (!pl || v.prio < pl.prio || (v.prio === pl.prio && v.start < pl.start))) pl = v;
      }
    }
    if (kn >= o.max && old) { release(old, o.fade); }
    if (n >= CAP) { if (!low || low.prio > o.prio) return null; if (low !== old || !low.rel) release(low, 0.02); if (n >= CAP + 2) { try { low.src.stop(t); } catch (e) { /* 이미 끝났다 */ } low.end = t; if (!s && low.pos === inP) s = low; } }
    let t0 = t;
    if (!s) {                                                // 줄이 모자라면 가장 덜 중요한 것을 6 ms 만에 끄고 그 줄을 쓴다
      if (!pl || pl.prio > o.prio || pl.pn || hr) return null;
      s = pl; if (s.start <= t) { s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, 0.0012); }
      try { s.src.stop(t + 0.006); } catch (e) { /* 이미 끝났다 */ }
      t0 = t + 0.006;
    }
    const src = M.ctx.createBufferSource(), st = t0 + o.when + (t0 > t ? 0.0002 : 0), len = buf.duration / o.rate, gv = hr ? o.vol * HG : o.vol;
    src.buffer = buf; src.playbackRate.value = o.rate; src.connect(s.lp);
    if (s.bus !== o.bus || hr || s.pn) plug(s, o.bus, hr);
    if (t0 > t) { s.g.gain.setValueAtTime(gv, t0); s.lp.frequency.setValueAtTime(o.lp, t0); s.sd.gain.setValueAtTime(o.send, t0); }
    else { sv(s.g.gain, gv, t); sv(s.lp.frequency, o.lp, t); sv(s.sd.gain, o.send, t); }
    s.trk = o.pos && L.known; s.who = L.who; s.x = L.x; s.y = L.y; s.z = L.z; s.wy = L.who ? L.y - L.who.y : 0; s.d = L.real; s.ref = o.ref; s.gn = gv; s.lpv = o.lp; s.kk = 1; s.og = L.og; s.ox = L.ox; s.oy = L.oy; s.oz = L.oz; s.ut = t; s.ot = t;
    if (o.pos) {
      s.rx = L.rx; s.ry = L.ry; s.rf = L.rf; aim(s, L.rx, L.ry, L.rf, L.real, t0, 0);
      if (L.rf < 0 && !hr) s.lp.frequency.setValueAtTime(o.lp * (1 + 0.42 * L.rf), t0);      // 뒤에서 나는 소리는 조금 어둡다
    }
    src.start(st); if (o.dur) src.stop(st + o.dur);
    s.src = src; s.start = st; s.end = st + (o.dur || len) + 0.02; s.prio = o.prio; s.key = o.key; s.rel = false; s.vol = o.vol;
    if (o.see && A.onHear) A.onHear(o.see, L, o.vol, o.lp);
    return s;
  }
  A.go = go;
  /* 나는 동안 따라가기: 고개를 돌리거나 상대가 움직이면 방향을, 긴 소리는 거리와 벽도 다시 셈한다 */
  function track(l, t) {
    for (let i = 0; i < l.length; i++) {
      const s = l[i]; if (!s.trk || s.end <= t || s.rel || t - s.ut < 0.012) continue;
      if (s.who && s.who.alive !== false) { s.x = s.who.x; s.y = s.who.y + s.wy; s.z = s.who.z; }
      face(s.x + s.ox, s.y + s.oy, s.z + s.oz);
      const e = Math.abs(L.rx - s.rx) + Math.abs(L.ry - s.ry) + Math.abs(L.rf - s.rf);
      if (e > 0.02) { s.rx = L.rx; s.ry = L.ry; s.rf = L.rf; aim(s, L.rx, L.ry, L.rf, L.real, t, 0.014); }
      s.ut = t;
      if (s.end - t > 0.18 && t - s.ot > 0.1 && s.ref > 0) {
        s.ot = t; L.known = true; L.x = s.x; L.y = s.y; L.z = s.z; L.who = s.who; clear(); face(s.x, s.y, s.z); const d = L.real; shade(); s.ox = L.ox; s.oy = L.oy; s.oz = L.oz;
        const k = (1 + Math.pow(s.d / s.ref, 1.3)) / (1 + Math.pow(d / s.ref, 1.3)) * (L.og / (s.og || 1)), f = Math.min(air(d), L.olp);
        if (Math.abs(k - s.kk) > 0.04) { s.kk = k; s.g.gain.setTargetAtTime(s.gn * k, t, 0.05); s.lp.frequency.setTargetAtTime(f, t, 0.05); }
      }
    }
  }
  /* 흔한 꼴: 거리에 따라 작아지는 소리. ref 이 거리에서 절반이 된다, cut 이보다 멀면 내지 않는다 */
  const SEE = { stp: 'step', bln: 'step', bvt: 'step', brl: 'act', bheal: 'act', bsw: 'act', bpin: 'act', vox: 'act', mel: 'act', clk: 'act', gls: 'act', bk: 'act', dr: 'act', smk: 'act', spl: 'act', vop: 'act', met: 'boom', flr: 'boom', vcrash: 'veh', vland: 'veh', vdoor: 'veh', vskid: 'veh', vflat: 'veh', vhorn: 'veh' };
  function at(name, vol, ref, cut, dist, pan, prio, key, max, bus) {
    const o = pan && typeof pan === 'object';
    dist = dist || 0;
    if (o || dist > 0.6) {
      locate(pan, dist); if (o && !(dist > 0)) dist = L.real;
      if (dist > cut) return null;
      const h = shade();
      opt((vol / (1 + Math.pow(dist / ref, 1.3))) * L.og, bus, prio, key, max); O.pos = true; O.lp = Math.min(air(dist), L.olp); O.send = h ? 0.3 : 0.5; O.when = dist > 12 ? Math.min(3, dist / C) : 0; O.ref = ref; O.see = SEE[key] || '';
      if (h && dist * (2 - L.og) > cut) return null;
    } else { opt(vol, bus, prio, key, max); O.send = 0.4; }
    O.rate = jit(0.05);
    return go(name);
  }
  const flat = (name, vol, bus, prio, key, max) => { opt(vol, bus, prio, key, max); return go(name); };
  A.play = at; A.flat = flat;                                  // 다른 파일이 창고의 소리를 이름으로 틀 때

  /* 큰 소리 뒤에는 나머지가 잠깐 눌린다. k 누르는 정도 0~1, rec 돌아오는 시간 */
  function duck(p, k, rec) { const t = A.M.ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(1 - k, t, 0.01); p.setTargetAtTime(1, t + 0.08, rec); }
  A.duck = duck;
  /* 귀가 먹먹해진다(가까운 폭발·섬광탄). 물속에서는 늘 먹먹하다(earF: 평소의 높은 소리 끝) */
  let deafT = 0, earF = 19500;
  A.deaf = function (k, sec) { if (!live()) return; const p = A.M.ear.frequency, t = A.M.ctx.currentTime; if (t < deafT && k < 0.5) return; deafT = t + sec * 0.5; p.cancelScheduledValues(t); p.setTargetAtTime(Math.max(420, earF * Math.pow(1 - k, 2.4)), t, 0.012); p.setTargetAtTime(earF, t + sec * 0.35, sec * 0.28); };
  A.earTo = function (f, tc) { if (f === earF) return; earF = f; if (!A.M) return; const p = A.M.ear.frequency, t = A.M.ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(f, t, tc || 0.12); };

  /* ==== 총성 ====
     dist: 듣는 사람까지 거리(m). 멀수록 작고 먹먹하고 늦게 들린다(소리는 1초에 343 m).
     quiet: 총성이 들리는 거리 배율(소음기는 1보다 작다). 예전 방식(소음기를 단 내 총은 거리 9, 상대는 거리를 부풀려 부름)도 알아듣는다 */
  A.shot = function (id, dist, pan, quiet) {
    const F = G.foley, k = F && F.gunOf(id);
    if (k === undefined) return;
    if (!k) { A.melee(false, dist, pan); return; }
    const g = F.GUN[k], q9 = dist === 9 && !pan, sup = quiet === true || (quiet > 0 && quiet < 1) || q9;
    if (!(dist >= 3) || q9) { if (live()) mineShot(k, g, sup); return; }
    locate(pan, dist); theirs(k, g, dist, sup || (L.known && dist > L.real * 1.5 + 5));
  };
  /* 내 총: 몸통 + 기계 + 몸에 닿는 넓은 겹 + 그곳의 메아리. 방 안에서는 메아리 대신 방의 울림(보내는 양)이 커진다 */
  function mineShot(k, g, sup) {
    const r = A.room, M = A.M, rate = jit(0.022);
    opt(0.3 * (g.mech[3] / 0.17) * (sup ? 1.25 : 1), 'gun', 7, 'meM', 3); O.rate = jit(0.05); O.send = 0.3; go('m.' + k);
    if (sup) { opt(0.42 * g.vol, 'gun', 9, 'me', 3); O.rate = rate; O.send = 0.4; go('q.' + k); duck(M.duckA.gain, 0.15, 0.1); return; }
    opt(g.vol, 'gun', 9, 'me', 3); O.rate = rate; O.lp = 17500 + Math.random() * 2000; O.send = 0.45; go('g.' + k);
    opt(g.wide * 0.8, 'gun', 8, 'meW', 2); O.rate = jit(0.04); O.send = 0.2; go('w.' + k);
    opt(g.vol * 0.34 * (1 - 0.82 * r), 'tail', 6, 'meT', 2); O.rate = jit(0.05); O.fade = 0.3; O.when = 0.02; go('t.' + A.env + '.' + g.tail);
    if (A.echo && g.tail !== 'S') A.echo(k, g.vol * (1 - 0.85 * r));
    duck(M.duckA.gain, 0.4, 0.22); duck(M.duckM.gain, 0.55, 0.5); duck(M.duckT.gain, 0.3, 0.12);
  }
  /* 남의 총: 가까우면 몸통, 멀면 뭉툭한 소리로 넘어간다. 14 m 안에서는 노리쇠 소리까지 들린다 */
  function theirs(k, g, d, sup) {
    if (sup && L.known) d = L.real;
    const when = Math.min(4, (L.known ? L.real : d) / C), pr = d < 60 ? 7 : d < 160 ? 6 : 5, hid = shade(), og = L.og, olp = L.olp;
    if (sup) { if (d > 90) return; opt((0.5 * g.vol / (1 + Math.pow(d / 9, 1.3))) * og, 'gun', pr, 'sh', 8); O.pos = true; O.see = 'shot'; O.lp = Math.min(air(d) * 0.8, olp); O.when = when; O.send = 0.5; O.rate = jit(0.04); go('q.' + k); return; }
    const att = 1.05 * g.vol / (1 + Math.pow(d / 24, 1.18)) * og, lp = Math.min(air(d), olp), w = cl((d - 22) / 90, 0, 1), rate = jit(0.03);
    if (w < 1) { opt(att * Math.sqrt(1 - w), 'gun', pr, 'sh', 8); O.pos = true; O.see = 'shot'; O.lp = lp; O.when = when; O.rate = rate; O.send = hid ? 0.3 : 0.55; go('g.' + k); }
    if (d < 14 && !hid) { opt(0.16 / (1 + d / 5), 'gun', 4, 'shM', 3); O.pos = true; O.when = when; O.rate = jit(0.05); go('m.' + k); }
    if (w > 0) { opt(att * 1.15 * Math.sqrt(w), 'gun', pr, 'shf', 8); O.pos = true; O.see = w >= 1 ? 'shot' : ''; O.lp = lp; O.when = when; O.rate = rate; O.send = 0.2; go('f.' + k); }
    if (d > 9) { const near = d < 70; opt(att * (0.28 + 0.5 * w) * (1 - 0.6 * A.room) * (near ? 0.8 : 1), 'tail', near ? 4 : 3, 'shT', Q ? 3 : 5); O.pos = !near; O.lp = Math.min(3800, lp); O.when = near ? Math.min(0.12, when) + 0.03 : when + 0.03; O.rate = jit(0.07); O.fade = 0.25; go('t.' + A.env + '.' + g.tail); }
  }
  /* 스치는 총알: '딱' 하고 지나간 뒤에야 총성이 온다. dist·pan은 지나간 자리(모르면 방금 자리에서 셈한다) */
  let crT = -9;
  A.crack = function (dist, pan) {
    if (!live() || Math.abs(G.now - crT) < 0.03) return;      // 한 발을 궤적과 상대가 따로 알려 와도 한 번만
    crT = G.now; locate(pan, dist || 1);
    const d = L.known ? L.real : dist || 20, w = Math.min(0.5, d / 820), c = L.known && d < 5 ? cl(1.2 - d * 0.2, 0.55, 1.1) : 1;      // 지나간 자리를 알면 귀에 가까울수록 날카롭다
    L.real = Math.max(L.real, 1.5);
    opt(0.62 * c * jit(0.12), 'gun', 8, 'crk', 4); O.pos = true; O.when = w; O.rate = jit(0.09); O.send = 0.5; go('crack');
    opt(0.2 * c, 'sfx', 6, 'zip', 3); O.pos = true; O.when = w; O.rate = jit(0.14); go('zip');
  };
  A.whiz = (pan) => A.crack(0.001, pan);
  /* 총에 맞은 자리의 소리. surface: grass dirt sand stone wood metal glass water cloth flesh plate */
  A.impact = function (surface, dist, pan) {
    const F = G.foley, n = F && F.has('i.' + surface) ? surface : 'dirt';
    at('i.' + n, 0.5, 7, 70, dist, pan, 4, 'imp', 6);
    if ((n === 'stone' || n === 'metal') && dist < 40 && Math.random() < 0.16) at('ric', 0.2, 9, 40, dist, pan, 3, 'ric', 2);
  };
  /* 근접 무기: 휘두르는 소리, hit면 맞은 소리 */
  let meleeT = -9;
  A.melee = function (hit, dist, pan) { if (hit) { meleeT = G.now; at('chop', 0.6, 5, 40, dist, pan, 6, 'mel', 3); } else at('swing', 0.34, 4, 25, dist, pan, 5, 'mel', 3); };
  /* 내 총알이 상대에게 박히는 소리: 방탄구가 막으면 단단하고, 아니면 무디다 */
  if (G.on) G.on('hit', (e) => {
    const t = e && e.t; if (!t || t.x === undefined || G.now - meleeT < 0.12) return;
    const head = e.zone === 'head', pl = !e.broke && (head ? t.helm : e.zone !== 'limb' && t.armor) > 0;
    const s = at(pl ? 'i.plate' : 'i.flesh', pl ? 0.42 : 0.5, 11, 110, e.dist || 1, G.panTo(t.x, t.z), 4, 'fl', 3); if (s && head) s.src.playbackRate.value = 1.2;
  });

  /* ==== 폭발 ==== 가까우면 귀가 먹먹해지고, 멀면 늦게 우르릉거린다 */
  A.boom = function (dist, pan) {
    dist = dist || 0; locate(pan, dist);
    const d = dist, w = cl((d - 28) / 90, 0, 1), when = Math.min(4, d / C), hid = d > 8 ? shade() : 0, att = 1.35 / (1 + Math.pow(d / 34, 1.15)) * Math.sqrt(L.og), lp = Math.min(air(d * 0.8), L.olp * 2);
    if (w < 1) { opt(att * Math.sqrt(1 - w), 'blast', 9, 'bm', 4); O.pos = d > 5; O.see = d > 5 ? 'boom' : ''; O.lp = lp; O.when = when; O.rate = jit(0.07); O.send = hid ? 0.3 : 0.5; go('boomN'); }
    if (d > 14) { opt(att * (0.35 + 0.75 * w), 'blast', 7, 'bf', 4); O.pos = true; O.see = w >= 1 ? 'boom' : ''; O.lp = Math.min(lp, 5200); O.when = when; O.rate = jit(0.1); O.fade = 0.3; go('boomF'); }
    if (!live()) return;
    if (d < 60) { opt(att * 0.4 * (1 - 0.7 * A.room), 'tail', 6, 'bT', 2); O.when = 0.04 + Math.min(0.1, when); O.fade = 0.3; O.rate = 0.86; go('t.' + A.env + '.L'); if (A.echo) A.echo('', att * 0.5); }
    if (d < 45) { const k = 0.75 * (1 - d / 45); duck(A.M.duckS.gain, k * 0.8, 0.35); duck(A.M.duckA.gain, k, 0.6); duck(A.M.duckM.gain, k, 0.8); }
    if (d < 13) A.deaf(0.8 * (1 - d / 13), 1.6 * (1 - d / 18));
  };
  A.meteor = (dist, pan) => at('meteor', 0.75, 40, 260, dist, pan, 7, 'met', 4, 'blast');
  A.splash = (dist, pan) => { at('i.water', 0.8, 16, 160, dist, pan, 4, 'spl', 3); at('swim', 0.4, 14, 90, dist, pan, 2, 'spl', 3); };
  A.smokePop = (dist, pan) => at('smoke', 0.5, 10, 80, dist, pan, 5, 'smk', 3);
  A.flashBang = function (k) {                                // 귀울림: k 0~1
    if (!(k > 0.02) || !live()) return;
    k = Math.min(1, k); opt(0.085 * k, 'ui', 8, 'ring', 1); O.dur = 0.8 + 2.8 * k; O.fade = 0.2; go('ring');
    A.deaf(0.86 * k, 1 + 2.6 * k); duck(A.M.duckS.gain, 0.6 * k, 0.9 * k + 0.1); duck(A.M.duckA.gain, 0.8 * k, 1.2 * k + 0.1);
  };
  A.clink = (dist, pan) => at('clink', 0.26, 5, 45, dist, pan, 3, 'clk', 4);
  A.glass = (dist, pan) => at('pane', 0.5, 9, 90, dist, pan, 5, 'gls', 4);
  A.pop = (pan) => at('pop', 0.6, 8, 80, 6, pan, 4, 'pop', 4);
  A.armorBreak = (dist, pan) => at(G.armorBroke === 'helm' ? 'armor.helm' : 'armor.vest', 0.6, 8, 60, dist, pan, 7, 'arm', 2);
  /* 천둥. when 몇 초 뒤, d 번개까지 거리(모르면 1.2 km): 가까우면 갈라지는 소리까지, 멀면 낮게 구르기만 한다 */
  A.thunder = function (when, d, pan) {
    d = d || 1200; opt(0.9 / (1 + d / 900), 'amb', 5, 'thu', 2); O.when = when || 0; O.rate = jit(0.12) * (d < 500 ? 1.12 : 0.95); O.lp = cl(5200 / (1 + d / 900), 700, 5200) * (A.roof ? 0.6 : 1); O.fade = 0.5; go('thunder');
  };
  if (G.on) G.on('thunder', (d, pan) => A.thunder(0, d, pan));

  /* ==== 몸의 소리 ==== */
  /* 이 사람의 버릇: 이름으로 정하는 걸음의 높낮이(0.93~1.07). 두 사람이 함께 걸으면 구분된다 */
  const trait = (A.trait = (w) => { if (!w) return 0.5; if (w.sndN === undefined) { let h = 7; const s = String(w.name || w.id || ''); for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0; w.sndN = ((h ^ (h >>> 9)) % 1000) / 1000; } return w.sndN; });
  /* 짐의 무게 0~1: 방탄조끼와 방탄모의 단계, 멘 총 */
  const load = (A.load = (w) => (w ? cl((w.armor > 0 ? 0.18 + 0.14 * (w.vestLv || 1) : 0) + (w.helm > 0 ? 0.05 * (w.helmLv || 1) : 0) + (w.weapons ? 0.08 * Math.max(0, w.weapons.length - 1) : 0.1), 0, 1) : 0));
  /* 바닥마다 작은 스피커에서 들리는 크기를 고르게 맞춘 값(잰 것) */
  const EVEN = { grass: 1.25, dirt: 1.05, sand: 1.2, stone: 1.45, wood: 0.8, metal: 0.95, water: 1.15, glass: 1.35, cloth: 1 }, SOAK = { grass: 1, dirt: 1, sand: 1, stone: 1, wood: 0.6 };
  let dkT = -9;
  /* 발소리. surface 바닥 재질, run 뛰는가, dist·pan은 남의 발소리일 때, soft 조심하는 정도. 상대의 발소리는 내 것보다 또렷하게 들린다.
     뛰면 s.*, 걸으면 w.*(뒤꿈치와 앞꿈치가 나뉘어 닿는다). 위층에서 걸으면 마루가 쿵쿵 울린다. 비가 온 땅에서는 질척인다 */
  A.stepSnd = function (surface, run, dist, pan, soft) {
    const F = G.foley, P = G.player, n = F && F.has('s.' + surface) ? surface : 'grass', me = !(dist > 0), S = run ? 's.' : 'w.', wet = G.weather && !A.roof && SOAK[n] ? cl((G.weather.wet || 0) * SOAK[n], 0, 1) : 0;
    if (me) {
      if (!live()) return;
      if (P && P.prone) { opt(0.13, 'step', 4, 'my', 3); O.rate = jit(0.12); go('rustle'); return; }
      const k = (run ? 0.19 : 0.125) * EVEN[n] * (soft || 1) * (P && P.crouch ? 0.5 : 1), ld = load(P);
      opt(k * jit(0.12), 'step', 5, 'my', 4); O.rate = jit(0.06) * (1.03 - 0.07 * ld); O.lp = run ? 15000 : 9500; O.send = 0.5; go(S + n);
      if (wet > 0.3) { opt(k * 0.5 * wet, 'step', 2, 'myw', 2); O.rate = jit(0.1); go('s.wet'); }
      if (run) { opt(0.045, 'step', 2, 'gear', 2); O.rate = jit(0.1); O.when = 0.02; go('gear'); if (ld > 0.3) { opt(0.07 * ld, 'step', 2, 'kit', 2); O.rate = jit(0.08); O.when = 0.01; go('kit'); } }
      return;
    }
    const s = at(S + n, (run ? 0.84 : 0.5) * EVEN[n] * (soft || 1), run ? 6 : 4, run ? 42 : 20, dist, pan, 6, 'stp', Q ? 6 : 9, 'step');
    if (!s) return;
    const who = s.who, up = L.hid === 3, tr = 0.93 + 0.14 * trait(who), ld = load(who), t = A.M.ctx.currentTime;
    s.src.playbackRate.value *= tr * (1.03 - 0.07 * ld);
    if (up && L.y > E.y) at('s.up', (run ? 0.6 : 0.3) * (soft || 1), 5, 14, dist, pan, 5, 'stU', 3, 'step');
    if (wet > 0.3 && dist < 20) at('s.wet', (run ? 0.3 : 0.18) * wet, 5, 20, dist, pan, 3, 'stW', 3, 'step');
    if (run && dist < 12) { at('gear', 0.13, 5, 12, dist, pan, 2, 'gear', 3, 'step'); if (ld > 0.3) at('kit', 0.24 * ld, 5, 14, dist, pan, 2, 'kit', 3, 'step'); }
    /* 가까운 상대의 발소리가 메아리·바람·음악에 묻히지 않게 그것들을 잠깐 낮춘다 */
    if (dist < 26 && (soft || 1) > 0.55 && t - dkT > 0.09 && !(who && G.mate && G.mate(who, P))) { dkT = t; const q = 1 - dist / 30; duck(A.M.duckT.gain, 0.55 * q, 0.4); duck(A.M.duckA.gain, 0.4 * q, 0.5); duck(A.M.duckS.gain, 0.22 * q, 0.3); duck(A.M.duckM.gain, 0.6 * q, 0.9); }
  };
  A.step = function (surface, run, dist, pan) { if (!(dist > 0)) A.extStep = true; A.stepSnd(surface, run, dist, pan); };      // extStep: 내 발소리를 다른 파일(player.js)이 맡았다
  A.foot = function (metal, dist, pan) { A.stepSnd(metal ? 'metal' : dist > 0 || !A.mySurf ? 'grass' : A.mySurf(), true, dist, pan); };
  A.land = function (k) { A.extLand = true; A.landSnd(k); };
  A.landSnd = function (k) {
    if (!live()) return;
    k = cl(+k || 0.4, 0.15, 1); opt(0.1 + 0.26 * k, 'step', 6, 'lnd', 2); O.rate = 1.12 - 0.2 * k; O.send = 0.5; go('land'); A.stepSnd(A.mySurf ? A.mySurf() : 'grass', true, 0, 0, 0.7 + k * 0.5);
    if (load(G.player) > 0.3) { opt(0.05 + 0.08 * k, 'step', 2, 'kit', 2); O.rate = jit(0.08); O.when = 0.02; go('kit'); }
    if (k > 0.45 && A.say) A.say('puff', 0.05 + 0.08 * k);
  };
  A.mantle = () => { opt(0.3, 'step', 5, 'mnt', 2); O.rate = jit(0.06); go('vault'); if (A.say) A.say('work', 0.07); };
  A.slide = () => { opt(0.36, 'step', 5, 'sld', 1); O.rate = jit(0.06); go('slide'); };
  A.swim = () => { opt(0.26, 'step', 5, 'swm', 2); O.rate = jit(0.1); go('swim'); };
  A.rustle = (dist, pan) => at('rustle', 0.24, 3, 9, dist, pan, 4, 'rst', 3, 'step');
  A.hurt = () => { opt(0.4, 'sfx', 8, 'hrt', 3); O.rate = jit(0.06); go('hurt'); };
  let hb = 0, hbT = 0;
  A.heartbeat = (level) => { hb = level > 0 ? Math.min(1, level) : 0; };      // 0이면 멎는다. 박자는 update가 센다

  /* ==== 총 다루기 ==== 갈래마다 소리가 다르고, 같은 갈래 안에서도 총의 크기에 따라 높낮이가 다르다 */
  const CLS = { pistol: 'pistol', revolver: 'rev', smg: 'smg', pdw: 'smg', rifle: 'rifle', burst: 'rifle', dmr: 'rifle', lmg: 'lmg', sniper: 'bolt', shotgun: 'shell', autoshot: 'rifle' };
  const SIZE = { pdw: 1.13, burst: 1.08, dmr: 0.9, autoshot: 0.82, smg: 0.98 };
  const cur = () => { const P = G.player; return P && P.weapons ? P.weapons[P.cur] : 'pistol'; };
  const partOf = (id, part) => { const k = G.foley ? G.foley.gunOf(id) : id; O.rate = jit(0.035) * (SIZE[k] || 1); return 'r.' + (CLS[k] || 'rifle') + '.' + (part === 'out' || part === 'in' ? part : 'bolt'); };
  A.reloadPart = function (id, part) {
    A.extRl = true;                                          // 총 모델이 동작마다 소리를 부른다: 아래 옛 방식은 쉰다
    if (!live()) return;
    opt(part === 'out' ? 0.2 : part === 'in' ? 0.26 : 0.3, 'sfx', 6, 'rl', 3); O.send = 0.3; go(partOf(id, part));
  };
  /* 장전 사이사이의 동작. 단추(sel)는 A.mode가 막 울렸으면 겹치지 않는다 */
  const PART = { cover: 0.24, cyl: 0.2, belt: 0.24, rack: 0.28, rattle: 0.1, sel: 0.15, fit: 0.24, pin: 0.24 };
  let modeT = -9;
  A.gunPart = function (id, part) {
    if (part === 'out' || part === 'in' || part === 'bolt') { A.reloadPart(id, part); return; }
    if (!live() || !PART[part] || (part === 'sel' && Math.abs(G.now - modeT) < 0.4)) return;
    const k = G.foley.gunOf(id); opt(PART[part], 'sfx', 5, part === 'rattle' ? 'rtl' : 'rl', part === 'rattle' ? 2 : 3); O.rate = jit(0.04) * (SIZE[k] || 1); O.send = 0.3; go('k.' + part);
  };
  A.reload = function (end) {                                 // 옛 방식: false 시작, true 끝(또는 총을 바꿔 든 때)
    if (!live()) return;
    const P = G.player, id = cur(), W = G.WEAPONS && G.WEAPONS[id], side = id === 'pistol' || (W && W.slot === 'side'), rl = P && P.reloadT > 0;
    if (!rl && !end) { flat('ready', 0.16, 'sfx', 4, 'rl', 3); return; }
    if (end && P && P.fireCd > 0.2) { flat(side ? 'eq.s' : 'eq.l', 0.2, 'sfx', 5, 'rl', 2); return; }      // 무기를 꺼내 들었다
    if (A.extRl) { flat('ready', 0.12, 'sfx', 4, 'rl', 3); return; }
    A.reloadPart(id, end ? 'in' : 'out'); A.extRl = false;
    if (end) { opt(0.28, 'sfx', 6, 'rl', 3); O.when = 0.16; go(partOf(id, 'bolt')); }
  };
  A.mode = () => { modeT = G.now; flat('mode', 0.18, 'sfx', 5, 'mod', 2); };
  /* 던지기: 팔이 바람을 가르고 옷이 쓸린다. soft 살짝 던지기 */
  A.throwIt = (soft) => { opt(soft ? 0.13 : 0.26, 'sfx', 5, 'thr', 2); O.rate = (soft ? 0.82 : 0.95) * jit(0.05); go('swing'); opt(0.07, 'sfx', 3, 'gear', 2); O.rate = jit(0.1); go('gear'); if (!soft && A.say) A.say('work', 0.06); };
  A.dry = () => flat('dry', 0.22, 'sfx', 5, 'dry', 2);
  /* 줍기: 종류를 알려 주면 그 물건다운 소리를 낸다 */
  A.pickup = function (kind) {
    let n = 'any';
    if (kind) n = G.WEAPONS && G.WEAPONS[kind] ? 'gun' : /^am[SMBHmo]/.test(kind) ? 'ammo' : /^(armor|vest|helm)/.test(kind) ? 'armor' : /^(med|bandage|drink)$/.test(kind) ? 'med' : /^(nade|smoke|flash|fire)$/.test(kind) ? 'nade' : G.ATT && G.ATT[kind] ? 'att' : 'any';
    opt(0.24, 'sfx', 5, 'pk', 3); O.rate = jit(0.05); go('p.' + n);
  };
  /* 회복: 쓰는 동안 이어지고, 그만두면 멎는다(update) */
  const HEAL = { bandage: 'bandage', drink: 'drink', med: 'medkit' };
  const heal = (k) => { flat(HEAL[k], 0.26, 'sfx', 5, 'heal', 1); };
  const mine = () => { const P = G.player; return !!P && P.healT > 0; };      // 곁의 상대가 붕대를 감을 때도 자리 없이 불러 온다: 그 소리는 ambient.js가 그 상대의 자리에서 낸다
  A.bandage = () => { if (mine()) heal('bandage'); }; A.drink = () => { if (mine()) heal('drink'); };
  A.botHeal = (k, dist, pan) => at(HEAL[k] || 'bandage', 0.34, 4, 15, dist, pan, 4, 'bheal', 2, 'step');
  A.botReload = function (id, part, dist, pan) {
    const F = G.foley, k = F ? F.gunOf(id) : id; if (!CLS[k]) return;
    const n = partOf(id, part), r = O.rate, s = at(n, 0.4, 5, 24, dist, pan, 5, 'brl', 4, 'step'); if (s) s.src.playbackRate.value = r;
  };
  A.botLand = (k, dist, pan) => { at('land', 0.25 + 0.5 * k, 7, 34, dist, pan, 5, 'bln', 3, 'step'); };
  A.heal = () => { const P = G.player; if (P && P.healT > 0) heal(HEAL[P.healKind] ? P.healKind : 'med'); else { flat('p.med', 0.24, 'sfx', 5, 'heal', 1); flat('ui.open', 0.12, 'game', 5, 'hup', 1); } };

  /* ==== 알림과 메뉴 ==== 이기고 진 가락(A.win·A.lose)은 score.js가 맡는다 */
  A.tick = () => { opt(0.24, 'game', 8, 'tk', 3); O.rate = jit(0.02); go('tick'); };
  A.head = () => { opt(0.26, 'game', 8, 'hd', 2); O.rate = jit(0.015); go('head'); };
  A.kill = () => flat('kill', 0.3, 'game', 9, 'kl', 2);
  A.horn = () => { opt(0.34, 'game', 9, 'hrn', 1); O.fade = 0.3; go('horn'); };
  A.win = A.win || function () {}; A.lose = A.lose || function () {};
  const uiV = { hover: 0.045, click: 0.11, open: 0.13, close: 0.11 };
  let uiT = 0, uiK = '';
  A.ui = function (k) { const t = performance.now(); if (!uiV[k] || (k === uiK && t - uiT < 45)) return; uiT = t; uiK = k; flat('ui.' + k, uiV[k], 'ui', 6, 'ui', 3); };

  /* ==== 짐승 ==== */
  const BP = { x: 0, y: 0, z: 0 };
  /* 새소리: 둘레 어딘가의 나무에서. sort를 주지 않으면 여러 새 가운데 하나 */
  A.chirp = function (sort) {
    const P = G.player; if (!live() || !P) return;
    const a = Math.random() * 6.2832, r = 12 + Math.random() * 34;
    BP.x = P.hx + Math.cos(a) * r; BP.z = P.hz + Math.sin(a) * r; BP.y = P.hy + 2 + Math.random() * 7;
    at(sort || 'bird' + ((Math.random() * 5) | 0), sort === 'gull' ? 0.2 : 0.13, 26, 90, r, BP, 1, 'bird', 3, 'amb');
  };
  A.flush = function (dist, pan) { if (dist > 110) return; at('wing', 0.4, 14, 110, dist, pan, 4, 'wing', 2); at('crow', 0.3, 20, 110, dist, pan, 4, 'crow', 2); };

  /* ==== 이어지는 소리 ==== 처음 필요할 때 켜고, 조용해지면 몇 초 뒤에 끈다. 값이 바뀔 때만 손대므로 프레임마다 불러도 쓰레기가 생기지 않는다 */
  const BUF = { wind: 'L.wind', leaf: 'L.leaf', air: 'L.air', storm: 'L.storm', rain: 'L.rain', roof: 'L.roof', sea: 'L.sea', bug: 'L.bug', fire: 'L.fire', road: 'L.road', plane: 'L.plane', ship: 'L.ship', under: 'L.under' };
  const SFXB = { fire: 1, road: 1, plane: 1, ship: 1 };
  /* 소리를 잇거나 바꾸고, 크기·빠르기·높은 소리 끝을 옮긴다(b: 자리 없는 고리 또는 자리 있는 고리) */
  function run(b, want, lvl, tc, rate, lp, t) {
    if (lvl > 0.0008) {
      if (!b.src || b.buf !== want) {
        const d = G.foley && G.foley.get(want); if (!d) return false;
        if (b.src) try { b.src.stop(t + 0.02); } catch (e) { /* 이미 끝났다 */ }
        b.src = A.M.ctx.createBufferSource(); b.src.buffer = d; b.src.loop = true; b.src.playbackRate.value = rate || 1; b.rate = rate || 1; b.src.connect(b.f); b.src.start(t, Math.random() * d.duration); b.buf = want;
        if (!b.on) { b.on = true; b.end.connect(A.M.bus[b.bus]); }
      }
      b.off = 0;
    } else { lvl = 0; if (!b.off) b.off = t + tc * 7 + 0.5; }
    if (Math.abs(lvl - b.lvl) > 0.02 * b.lvl + 0.0006 || (lvl === 0 && b.lvl !== 0)) { b.lvl = lvl; b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(lvl, t, tc); }
    if (rate && b.src && Math.abs(rate - b.rate) > 0.004) { b.rate = rate; b.src.playbackRate.cancelScheduledValues(t); b.src.playbackRate.setTargetAtTime(rate, t, 0.05); }
    if (lp && Math.abs(lp - b.lp) > b.lp * 0.03) { b.lp = lp; b.f.frequency.cancelScheduledValues(t); b.f.frequency.setTargetAtTime(lp, t, 0.08); }
    return true;
  }
  function bed(name, lvl, tc, rate, lp, pan, buf) {
    const M = A.M;
    if (!M || !live()) return;
    let b = M.beds[name];
    if (!b) {
      if (!(lvl > 0.0008)) return;
      const c = M.ctx, g = M.g(0), f = M.bq('lowpass', lp || 19500, 0.5), p = c.createStereoPanner ? c.createStereoPanner() : null;
      f.connect(g); if (p) g.connect(p);
      b = M.beds[name] = { g: g, f: f, p: p, end: p || g, bus: SFXB[name] ? 'eng' : 'amb', on: false, src: null, buf: '', lvl: 0, rate: 1, lp: lp || 19500, pan: 0, off: 0 };
    }
    const t = M.ctx.currentTime;
    if (!run(b, buf || b.buf || BUF[name] || name, lvl, tc, rate, lp, t)) return;
    if (pan !== undefined && b.p && Math.abs(pan - b.pan) > 0.02) { b.pan = pan; b.p.pan.cancelScheduledValues(t); b.p.pan.setTargetAtTime(pan, t, 0.06); }
  }
  A.bed = bed;
  /* 자리가 있는 이어지는 소리(엔진·비행선·폭풍의 벽·불). 부를 때마다 자리·크기를 새로 알려 준다. here: 내가 타고 있는 것(머리 한가운데)
     거리에 따른 크기와 벽은 부르는 쪽이 셈해서 vol과 lp로 준다 */
  A.lane = function (key, buf, vol, rate, lp, x, y, z, bus, here) {
    const M = A.M; if (!M || !live()) return;
    let b = M.beds[key];
    if (!b) {
      if (!(vol > 0.0008)) return;
      const g = M.g(0), f = M.bq('lowpass', lp || 19500, 0.5); f.channelCount = 1; f.channelCountMode = 'explicit';
      b = M.beds[key] = { g: g, f: f, p: null, end: null, bus: bus || 'eng', on: false, src: null, buf: '', lvl: 0, rate: 1, lp: lp || 19500, pan: 0, off: 0, pn: null, ut: -1 };
      A.twoEars(M, b, f, g); b.end = b.mg; aim(b, 0, 0, 1, 0, M.ctx.currentTime, 0);
    }
    const t = M.ctx.currentTime;
    if (!run(b, buf, vol, 0.06, rate, lp, t) || t - b.ut < 0.016) return;
    if (here) { L.rx = L.ry = 0; L.rf = 1; L.real = 0; } else face(x, y, z);
    aim(b, L.rx, L.ry, L.rf, L.real, t, b.ut < 0 || t - b.ut > 0.5 ? 0 : 0.018); b.ut = t;
  };
  A.stormLevel = (v) => bed('storm', v * 1.5, 0.4, 1, 1200 + v * 22000);
  /* 떨어지거나 활강할 때 귀를 스치는 바람. main.js가 프레임마다(멈춤 메뉴에서도) 부르므로, 혼자 하는 판을 멈추면 세상 소리를 줄이는 일도 여기서 한다 */
  let hushed = false;
  A.windLevel = function (v) {
    bed('air', v * 0.62, 0.25, 0.72 + v * 0.75, 900 + v * 15000);
    const h = !!(G.paused && (G.solo || !G.net || !G.net.on));
    if (h !== hushed && A.M) { hushed = h; A.M.world.gain.setTargetAtTime(h ? 0.05 : 1, A.M.ctx.currentTime, 0.12); }
  };
  A.wind = (v) => bed('wind', v * 0.3, 0.7, 0.85 + v * 0.35, 1400 + v * 5000);      // 땅 위의 바람
  A.rainLevel = (v, roof) => { bed('rain', v * 2.1, 0.8); bed('roof', (roof || 0) * 0.42, 0.5); };
  A.seaLevel = (v) => bed('sea', v * 1.7, 0.6);
  A.bugs = (v) => bed('bug', v * 0.16, 1.2);
  A.leaves = (v) => bed('leaf', v * 0.09, 0.9);
  let plV = 0, plSeen = false;
  A.plane = (v) => { plSeen = true; if (v > plV) plV = v; };       // 수송기와 비행선이 같은 프레임에 함께 부르면 큰 쪽을 쓴다
  A.ship = (v) => { if (!(G.flight && G.flight.vis)) bed('ship', v, 0.4); };      // 대기실·격납고의 낮은 발동기 소리. 날아가는 비행선은 acou2.js가 그 자리에서 낸다
  /* 불: 불붙은 자리마다 0.5초에 한 번쯤 부른다. 가장 큰 것 하나를 이어서 튼다 */
  const fi = { v: 0, t: -9, k: false, x: 0, y: 0, z: 0 };
  A.fire = function (dist, pan) { if (!live()) return; const v = 0.5 / (1 + Math.pow((dist || 0) / 7, 1.4)), t = A.M.ctx.currentTime; if (v >= fi.v || t - fi.t > 0.7) { locate(pan, dist || 0.1); fi.v = v; fi.k = L.known; fi.x = L.x; fi.y = L.y - 0.9; fi.z = L.z; fi.t = t; } };

  /* 탈것의 짧은 소리: crash land door skid flat horn hit fire. 이어지는 엔진 소리는 acou2.js가 차마다 낸다(A.vehicle·A.engine은 예전 이름) */
  A.vehicle = A.engine = function () {};
  const VX = { crash: ['v.crash', 0.75, 16, 7], land: ['v.land', 0.55, 10, 5], door: ['v.door', 0.4, 7, 4], skid: ['v.skid', 0.24, 12, 3], flat: ['v.flat', 0.6, 15, 6], horn: ['v.horn', 0.26, 34, 6], hit: ['i.metal', 0.45, 10, 5], fire: ['smoke', 0.4, 10, 5] };
  A.vehSound = function (type, dist, pan, k) { const e = VX[type]; if (e) at(e[0], e[1] * (k === undefined ? 1 : cl(k, 0, 1.5)), e[2], 260, dist, pan, e[3], 'v' + type, type === 'skid' ? 3 : 2); };

  /* ==== 프레임마다(ambient.js가 부른다) ==== */
  let probe = 0, healing = false;
  /* 곧 쓸 소리를 미리 펴 둔다(foley.js의 F.soon): 처음엔 어느 판에서나 나는 것들, 총을 바꾸면 그 총의 소리들, 숲이나 마을로 들어서면 그곳의 메아리. 한 장면에 하나씩만 편다 */
  const OFTEN = 'boomN pane slide swim i.sand i.wood i.metal armor.vest hurt s.metal s.sand w.stone w.dirt boomF t.town.M t.open.M E.fourby E.fourby.c E.truck E.truck.c E.bike E.bike.c E.buggy E.buggy.c land gear i.flesh i.plate head kill tick i.stone i.dirt i.grass s.wood s.stone s.dirt s.grass w.grass w.wood zip crack f.pistol f.shotgun f.sniper f.lmg f.dmr f.burst f.pdw f.smg f.rifle L.leaf L.sea L.wind L.air L.ship'.split(' ');
  let warm = 0, warmGun = '', warmEnv = '';
  function ahead(P) {
    const F = G.foley; if (!F || !F.soon) return;
    if (!warm) { warm = 1; for (const n of OFTEN) F.soon(n); }
    const id = P && P.weapons && G.state !== 'title' ? P.weapons[P.cur] : '';
    if (id && id !== warmGun) { warmGun = id; const k = F.gunOf(id), c = CLS[k]; if (c) { F.soon('r.' + c + '.out', true); F.soon('r.' + c + '.in', true); F.soon('r.' + c + '.bolt', true); F.soon('t.' + A.env + '.' + F.GUN[k].tail, true); F.soon('w.' + k, true); F.soon('m.' + k, true); F.soon('g.' + k, true); } }
    if (A.env !== warmEnv) { warmEnv = A.env; const k = id && F.gunOf(id); if (k && F.GUN[k]) F.soon('t.' + A.env + '.' + F.GUN[k].tail, true); }
  }
  A.each = [];                                               // 다른 소리 파일이 끼워 넣는, 프레임마다 할 일(dt, 소리판의 시각)
  A.update = function (dt) {
    if (A.rays) A.rays();
    A.ears();
    const on = live(), M = A.M, t = on ? M.ctx.currentTime : G.now, P = G.player;
    if (A.sense) A.sense(dt);
    for (let i = 0; i < A.each.length; i++) A.each[i](dt, t, on);
    if (!warm) ahead(P); if (G.foley && G.foley.tick) G.foley.tick();      // 소리판이 열리기 전(첫 화면)부터 조금씩 펴 둔다
    if (!on) return;
    if (G.state === 'title' && M.beds.storm) bed('storm', 0, 0.4);      // 대기실로 돌아오면 폭풍 소리를 남기지 않는다
    arrive(t); track(M.ps, t); track(M.fs, t);
    if ((probe += dt) > 0.09) {
      probe = 0; if (A.NH && M.stock.length < A.NH && op('sndHead')) M.stock.push(panner(M.ctx)); ahead(P); rest(M.ps, t); rest(M.fs, t); let n = 0;
      for (const k in M.beds) { const b = M.beds[k]; if (b.src) n++; if (b.off && t > b.off && b.src) { try { b.src.stop(); } catch (e) { /* 이미 끝났다 */ } b.src.disconnect(); b.src = null; b.off = 0; b.on = false; b.end.disconnect(); if (b.ut) b.ut = -1; } }      // 조용해진 지 오래면 끈다
      A.loops = n;
    }
    if (plSeen) { bed('plane', G.flight && G.flight.vis ? 0 : plV, 0.3); plV = 0; plSeen = false; }
    if (t - fi.t > 1) fi.v = 0;
    if (fi.v || M.beds.fire) A.lane('fire', 'L.fire', fi.v * 1.3, 1, 9000, fi.x, fi.y, fi.z, 'eng', !fi.k);
    if (hb > 0.02) { if ((hbT -= dt) <= 0) { hbT = 1.02 - 0.44 * hb; opt(0.1 + 0.22 * hb, 'game', 7, 'hb', 2); O.rate = 0.96 + 0.12 * hb; go('heart'); } } else hbT = 0;
    if (P) {                                                 // 회복 소리: 쓰는 동안 이어지고 끝나거나 그만두면 멎는다
      if (P.healT > 0) { healing = true; if (P.healT > 0.9 && !A.busy('heal')) heal(HEAL[P.healKind] ? P.healKind : 'med'); }
      else if (healing) { healing = false; A.stop('heal', 0.15); }
    }
  };
  if (G.on) G.on('title', () => { hb = 0; });
  if (typeof document !== 'undefined') setTimeout(() => { if (G.foley) G.foley.bake(); }, 1500);     // 대기실에 있는 동안 재료를 조금씩 만들어 둔다
})();
