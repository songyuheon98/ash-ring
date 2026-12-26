/* 잿빛 고리 · score — 음악. 악기 몇 개(foley3.js의 n.*)로 그 자리에서 이어 붙인다. 모두 이 게임을 위해 지은 가락이고 조용하고 짧다.
   대기실: 레 도리안의 느린 가락 네 토막을 매번 다른 차례·악기로, 사이사이 길게 쉰다 · 비행선: 낮은 줄과 북이 차츰 두터워지다 뛰어내리면 걷힌다 · 첫 착지: 3초
   마지막 두 원(또는 다섯 명 남았을 때): 둘레의 위험(총성, 가까운 상대, 폭풍)에 따라 겹이 늘고 준다 · 이겼을 때, 졌을 때
   싸우는 동안의 음악은 설정 musFight가 정한다: 0 끔, 1 켬, 2 자동(VR에서는 끈다: 발소리가 먼저다). 적의 발소리가 나면 음악이 스스로 낮아진다(audio.js)
   A.score = { play(이름), stop(걸리는 시간), now, heat } */
(function () {
  'use strict';
  const G = window.G, A = G.audio, Q = G.isQuest, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  const S = (A.score = { now: '', heat: 0, notes: 0 });
  /* 악기: [재료, 그 재료의 음(미디 번호), 크기, 잦아드는 시간(0이면 끝까지), 고리인가] */
  const INS = { str: ['n.str', 57, 0.34, 0, 0], key: ['n.key', 69, 0.2, 0, 0], low: ['n.low', 38, 0.42, 0, 0], pad: ['n.pad', 50, 0.17, 1.6, 1], bow: ['n.bow', 38, 0.2, 1.2, 1], brass: ['n.brass', 57, 0.24, 0, 0], drum: ['n.drum', 0, 0.42, 0, 0], wood: ['n.wood', 0, 0.12, 0, 0], rim: ['n.rim', 0, 0.08, 0, 0], rise: ['n.rise', 0, 0.2, 0, 0] };
  const MAX = Q ? 7 : 12, voices = [];
  let out = null, wet = null;
  function wire(M) {                                         // 음악의 출구와 짧은 메아리(한 줄을 되돌린다)
    if (out && out.context === M.ctx) return;
    voices.length = 0; S.now = ''; M.bus.music.gain.value = 1.15; out = M.g(1, M.bus.music); wet = M.g(0.3);
    const d = M.ctx.createDelay(1), f = M.bq('lowpass', 1500, 0.5), b = M.g(0.34); d.delayTime.value = 0.37; wet.connect(d); d.connect(f); f.connect(b); b.connect(d); f.connect(out);
  }
  /* 음 하나. at 시각, m 미디 번호(북·나무는 빠르기 배율 100이 1), len 길이(초, 고리일 때), v 세기, pan 좌우 */
  function note(ins, at, m, len, v, pan) {
    const M = A.M, I = INS[ins], b = G.foley.get(I[0]); if (!b) return;
    const t = M.ctx.currentTime; if (at < t) at = t;
    for (let i = voices.length - 1; i >= 0; i--) if (voices[i].end < t) { const o = voices[i]; o.g.disconnect(); if (o.p) o.p.disconnect(); voices.splice(i, 1); }
    let nw = 0; for (let i = 0; i < voices.length; i++) if (voices[i].at < at + 0.01 && voices[i].end > at) nw++;      // 그 순간에 함께 울리는 음만 센다(앞으로 적어 둔 음은 세지 않는다)
    if (nw >= MAX) return;
    const c = M.ctx, s = c.createBufferSource(), g = c.createGain(), p = pan && c.createStereoPanner ? c.createStereoPanner() : null, k = I[1] ? Math.pow(2, (m - I[1]) / 12) : (m || 100) / 100, vol = I[2] * v;
    s.buffer = b; s.loop = !!I[4]; s.playbackRate.value = k; s.connect(g);
    if (p) { p.pan.value = pan; g.connect(p); p.connect(out); p.connect(wet); } else { g.connect(out); g.connect(wet); }
    let end;
    if (I[4]) { const a = Math.min(1.4, len * 0.35); g.gain.value = 0; g.gain.setValueAtTime(0, at);      /* 처음 값이 1로 남아 있으면 시작하는 한 표본이 '틱' 하고 튄다 */ g.gain.linearRampToValueAtTime(vol, at + a); g.gain.setValueAtTime(vol, at + Math.max(a, len - 0.1)); g.gain.linearRampToValueAtTime(0, at + len + I[3]); end = at + len + I[3]; s.start(at, Math.random() * b.duration); }
    else { g.gain.value = vol; end = at + b.duration / k; if (len && at + len + 0.35 < end) { end = at + len + 0.4; g.gain.setValueAtTime(vol, at + len); g.gain.setTargetAtTime(0, at + len, 0.09); } s.start(at); }
    s.stop(end + 0.02); voices.push({ s: s, g: g, p: p, at: at, end: end + 0.05 }); S.notes++;
  }

  /* ==== 악보 ==== 화음은 미디 번호의 묶음, 가락은 [박, 음, 길이(박)]을 여덟 마디(32박) 안에 적는다 */
  const CH = { Dm: [38, 57, 60, 64], F: [41, 57, 60, 67], G: [43, 55, 59, 62], C: [36, 55, 62, 64], Bb: [34, 57, 62, 65], Am: [33, 57, 60, 64], Gm: [31, 58, 62, 65], Em: [40, 55, 59, 62], A4: [33, 57, 62, 64], D: [38, 57, 62, 66] };
  const PART = {
    a: { ch: ['Dm', 'C', 'F', 'G', 'Dm', 'Am', 'Bb', 'C'], mel: [[0.5, 69, 1], [1.5, 71, 0.5], [2, 74, 2], [5, 72, 1], [6, 67, 2], [8.5, 69, 0.5], [9, 72, 1.5], [10.5, 77, 1.5], [13, 74, 3], [17, 76, 1], [18, 74, 0.5], [18.5, 71, 1.5], [21, 72, 1], [22, 69, 2], [24.5, 65, 1], [25.5, 67, 0.5], [26, 69, 2], [29, 67, 3]] },
    b: { ch: ['Bb', 'F', 'Gm', 'A4', 'Bb', 'C', 'Dm', 'Dm'], mel: [[0, 65, 1.5], [1.5, 70, 0.5], [2, 74, 2], [4.5, 72, 1.5], [6, 69, 2], [9, 70, 1], [10, 67, 1], [11, 65, 1], [12, 64, 3], [16, 65, 1.5], [17.5, 74, 1.5], [19, 77, 1], [20.5, 76, 1], [21.5, 72, 2], [24, 74, 1], [25, 71, 1], [26, 69, 4]] },
    c: { ch: ['Dm', 'Em', 'F', 'Em', 'Dm', 'G', 'C', 'C'], mel: [[2, 81, 0.5], [2.5, 79, 0.5], [3, 76, 1.5], [7, 74, 1], [10, 77, 0.5], [10.5, 76, 0.5], [11, 72, 1.5], [15, 71, 1], [18, 74, 0.5], [18.5, 76, 0.5], [19, 69, 2], [23, 71, 1], [24.5, 72, 3]] },
    d: { ch: ['Gm', 'Dm', 'Bb', 'F', 'Gm', 'Dm', 'A4', 'Dm'], mel: [[1, 67, 1], [2, 70, 1], [3, 69, 2], [6, 65, 2], [9, 62, 1], [10, 65, 1], [11, 72, 2], [14, 69, 2], [17, 74, 1], [18, 70, 1], [19, 67, 1], [20.5, 69, 2.5], [25, 64, 1], [26, 67, 1], [27, 62, 4]] }
  };
  const BASE = [7, 0, 4, 2, 6, 1, 5, 3];
  /* 대기실: 한 토막마다 차례·가락을 맡는 악기·뜯는 무늬를 바꾼다. 토막이 둘 지나면 9~20초 쉰다 */
  const lob = { part: 'a', bar: 0, lead: 'key', arp: 0, thin: 0, up: 0 };
  function lobbyNext() { const L = 'abcd'; let n; do { n = L[(Math.random() * 4) | 0]; } while (n === lob.part); lob.part = n; lob.bar = 0; lob.lead = Math.random() < 0.55 ? 'key' : 'str'; lob.arp = (Math.random() * 3) | 0; lob.thin = Math.random() < 0.3 ? 1 : 0; lob.up = lob.lead === 'str' ? -12 : 0; }
  const human = () => (Math.random() - 0.5) * 0.024;
  function lobby(t, b) {                                      // 한 마디(4박)를 적어 넣고, 다음 마디까지의 시간을 돌려준다
    const P = PART[lob.part], i = lob.bar, c = CH[P.ch[i]];
    if (!lob.thin || i > 1) { note('pad', t, c[1], b * 4, 0.8, -0.2); note('pad', t, c[3] - 12, b * 4, 0.55, 0.25); }
    note('low', t + human(), c[0] < 36 ? c[0] + 12 : c[0], b * 3.6, 0.62, 0);
    const pat = lob.arp === 0 ? [1, 2, 3, 2] : lob.arp === 1 ? [3, 1, 2] : [1, 3], st = 4 / (pat.length + (lob.arp === 0 ? 0 : 1));
    if (!(lob.thin && i % 2)) for (let k = 0; k < pat.length; k++) note('str', t + b * (0.5 + k * st) + human(), c[pat[k]], b * 1.8, 0.26 + 0.1 * Math.random(), 0.32 - 0.2 * k);
    for (const m of P.mel) if (m[0] >= i * 4 && m[0] < i * 4 + 4) note(lob.lead, t + b * (m[0] - i * 4) + human() * 1.4, m[1] + lob.up, lob.lead === 'str' ? b * m[2] * 1.3 : 0, 0.62 + 0.16 * Math.random(), -0.12);
    if (++lob.bar < 8) return b * 4;
    const rest = ++S.done % 2 ? b * 4 : 9 + Math.random() * 11; lobbyNext(); return b * 4 + rest;
  }
  /* 비행선: 8분음표로 두드리는 낮은 줄, 두 마디마다 겹이 는다 */
  const AIR = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'F', 'G', 'A4'];
  function air(t, b) {
    const i = S.bar++, c = CH[AIR[i % 8]], w = cl(i / 6, 0, 1);
    note('bow', t, c[0] < 36 ? c[0] + 12 : c[0], b * 4, 0.5 + 0.3 * w, 0);
    for (let k = 0; k < 8; k++) if (BASE[k] / 8 < 0.45 + 0.5 * w) note('low', t + b * k * 0.5, (c[0] < 36 ? c[0] + 12 : c[0]) + (k === 3 || k === 6 ? 7 : 0), b * 0.45, 0.3 + 0.2 * w, k & 1 ? 0.15 : -0.15);
    if (i > 1) { note('drum', t, 100, 0, 0.42 + 0.2 * w, 0); if (i & 1) note('drum', t + b * 2.5, 112, 0, 0.26, 0.1); }
    if (i > 2) for (let k = 0; k < 4; k++) note('rim', t + b * (k + 0.5), 100, 0, 0.5, k & 1 ? 0.35 : -0.35);
    if (i > 3 && i % 2 === 0) { note('brass', t, c[1], b * 2.4, 0.42, -0.2); note('brass', t + b * 2, c[2], b * 1.8, 0.34, 0.2); }
    return b * 4;
  }
  /* 마지막 원: heat 0~1에 따라 겹이 는다. 낮은 줄 → 나무 → 북 → 뜯는 줄 → 관 */
  const END = ['Dm', 'Bb', 'Gm', 'A4', 'Dm', 'C', 'Bb', 'A4'];
  function last(t, b) {
    const i = S.bar++, c = CH[END[(i >> 1) % 8]], h = S.heat, r = c[0] < 36 ? c[0] + 12 : c[0];
    if (!(i & 1)) note('bow', t, r, b * 8, 0.55 + 0.3 * h, 0);
    for (let k = 0; k < 4; k++) if (k !== 2 || h > 0.4) note('wood', t + b * k, 82 + 14 * (k & 1), 0, 0.35 + 0.4 * h, k & 1 ? 0.3 : -0.3);
    if (h > 0.22) { note('drum', t, 92, 0, 0.35 + 0.4 * h, 0); if (h > 0.5) note('drum', t + b * 1.5, 104, 0, 0.3 * h + 0.1, 0.1); if (h > 0.7) note('drum', t + b * 3, 98, 0, 0.45 * h, -0.1); }
    if (h > 0.42) for (let k = 0; k < 8; k++) if (BASE[k] / 8 < h) note('str', t + b * k * 0.5, c[1 + (k * 2 + (i & 1)) % 3] - 12, b * 0.7, 0.2 + 0.16 * h, k & 1 ? 0.3 : -0.3);
    if (h > 0.72 && !(i & 1)) note('brass', t, c[1] - 12, b * 3, 0.42, 0.15);
    return b * 4;
  }

  /* ==== 한 번 울리는 가락 ==== */
  const ONE = {
    land: (t) => { note('low', t, 38, 2.6, 0.7, 0); note('pad', t, 57, 1.6, 0.6, 0); note('key', t + 0.12, 69, 0, 0.6, -0.1); note('key', t + 0.52, 74, 0, 0.55, 0.05); note('key', t + 1.1, 71, 0, 0.5, 0.15); return 4; },
    win: (t) => {
      const b = 0.44; note('rise', t, 160, 0, 0.5, 0); t += 0.5;
      [['Dm', 0], ['Bb', 3], ['C', 6], ['D', 9]].forEach((q, i) => { const c = CH[q[0]], x = t + q[1] * b, n = i === 3; note('low', x, c[0] < 36 ? c[0] + 12 : c[0], n ? 3 : b * 2.8, 0.85, 0); note('brass', x, c[1], n ? 0 : b * 2.7, 0.62, -0.25); note('brass', x, c[2], n ? 0 : b * 2.7, 0.5, 0.25); note('drum', x, 95, 0, 0.75, 0); if (!n) note('drum', x + b * 2.5, 108, 0, 0.4, 0.1); else note('pad', x, 57, 2.6, 0.9, 0); });
      [[0, 69], [1, 72], [2, 74], [3, 77], [4.5, 74], [5.5, 72], [6, 76], [7.5, 79], [8.25, 76], [9, 78], [10, 81]].forEach((m) => note('key', t + m[0] * b, m[1], 0, 0.72, 0.06)); return 9.5;
    },
    lose: (t) => { note('bow', t, 38, 4.4, 0.8, 0); note('pad', t, 53, 3.6, 0.7, 0); [[0.2, 69], [1.2, 65], [2.2, 64], [3.3, 57]].forEach((m) => note('str', t + m[0], m[1], 2.2, 0.62, -0.05)); note('low', t + 3.3, 33 + 12, 2.6, 0.6, 0); note('drum', t, 78, 0, 0.5, 0); return 7; }
  };
  const LOOP = { lobby: [lobby, 0.93, 1], air: [air, 0.64, 0.8], last: [last, 0.72, 0.62] };

  /* ==== 진행 ==== 0.35초 앞까지만 적어 넣는다. 멈출 때는 출구를 줄이고 남은 음을 끈다 */
  let next = 0, holdT = 0, fading = 0, landed = false, scan = 0;
  S.done = 0; S.bar = 0;
  function clear(t) { for (const o of voices) { try { o.s.stop(t); } catch (e) { /* 이미 끝났다 */ } o.end = Math.min(o.end, t); } }
  S.stop = function (sec) { if (!S.now || !A.M || !out) { S.now = ''; return; } S.now = ''; const t = A.M.ctx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, (sec || 1) / 4); fading = t + (sec || 1); };
  S.play = function (k) {
    if (!A.live() || !A.M || !G.foley.ready('n.low')) return false;
    wire(A.M); const t = A.M.ctx.currentTime;
    if (S.now === k) return true;
    clear(t + 0.02); fading = 0; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(LOOP[k] ? LOOP[k][2] : 1, t + 0.03);
    S.now = k; S.bar = 0; next = t + 0.06;
    if (ONE[k]) holdT = next + ONE[k](next); else { holdT = 0; if (k === 'lobby') { S.done = 0; lobbyNext(); next += 1.2; } }
    return true;
  };
  const mayFight = () => { const m = A.opt('musFight'); return m === 1 || (m === 2 && !G.inVR); };
  /* 둘레의 위험 0~1: 가까운 총성, 나를 노리는 가까운 상대, 다친 몸, 다가온 폭풍 */
  function danger() {
    const P = G.player, Z = G.zone; let h = 0.12;
    if (G.pings) for (let i = G.pings.length - 1, n = 0; i >= 0 && n < 14; i--, n++) { const p = G.pings[i]; if (G.now - p.t > 5) break; if (p.m) { h += 0.05; continue; } const d = Math.hypot(p.x - P.hx, p.z - P.hz); if (d < 130) h += 0.16 * (1 - d / 150); }
    if (G.now - (P.sndHurt || -99) < 8) h += 0.3;
    h += 0.16 * (1 - cl((P.hp || 0) / 100, 0, 1)); if (Z && Math.hypot(P.hx - Z.cx, P.hz - Z.cz) > Z.r - 8) h += 0.15;
    if (G.aliveCount && G.aliveCount() <= 3) h += 0.14;
    return cl(h, 0, 1);
  }
  function wants() {
    const st = G.state, P = G.player;
    if (A.testEar) return A.testMusic;
    if (S.now === 'win' || S.now === 'lose' || S.now === 'land') return S.now;
    if (st === 'title') return 'lobby';
    if (st !== 'play' || !P || !mayFight() || (G.paused && G.solo)) return '';
    if (P.ride) return 'air';
    const Z = G.zone, n = G.ZONE_PHASES ? G.ZONE_PHASES.length : 8;
    if (P.alive && landed && Z && (Z.phase >= n - 2 || (Z.phase >= n - 4 && G.aliveCount && G.aliveCount() <= 5))) return 'last';
    return '';
  }
  A.each.push((dt, t, on) => {
    if (!on || (A.testEar && !A.testMusic)) return;           // 소리를 재는 동안에는 음악을 켜 달라고 할 때만
    if (fading && t > fading) { fading = 0; clear(t); }
    if ((scan -= dt) <= 0) {
      scan = 0.25; if (holdT && t > holdT) { holdT = 0; S.now = ''; }
      const w = A.opt('volMusic') > 0.01 ? wants() : ''; if (w !== S.now) { if (w) S.play(w); else S.stop(S.now === 'air' ? 2.2 : 1.6); }
      if (S.now === 'last') { const h = A.testEar ? A.testHeat || 0.2 : danger(); S.heat += (h - S.heat) * (h > S.heat ? 0.3 : 0.05); } else S.heat = 0.15;
    }
    const l = LOOP[S.now]; if (l) while (next < t + 0.35) { if (next < t - 1) next = t + 0.05; next += l[0](next, l[1]); }
  });
  const sting = (k) => { if (A.opt('volMusic') > 0.01) S.play(k); };
  A.win = () => sting('win'); A.lose = () => sting('lose');
  if (G.on) {
    G.on('match', () => { landed = false; if (S.now) S.stop(1.2); });
    G.on('landed', () => { if (landed) return; landed = true; if (mayFight() && !G.inVR) sting('land'); });
    G.on('hurt', () => { if (G.player) G.player.sndHurt = G.now; });
    G.on('title', () => { if (S.now === 'win' || S.now === 'lose') S.stop(1.5); });
  }
})();
