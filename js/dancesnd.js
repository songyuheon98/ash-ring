/* 잿빛 고리 · dancesnd — 춤 셋의 가락과 새로 얻은 순간의 소리. 뜯는 줄, 손북, 나무 두드림을 코드로 빚어 열여섯 박을 돌린다(가락은 이 게임을 위해 새로 지었다).
   춤추는 사람 자리에서 작게 들리고 22 m 밖에서는 들리지 않는다. 박자는 몸짓의 시계(em.t)에 맞춘다. 여럿이 추면 가장 가까운 사람의 가락 하나만 난다 */
(function () {
  'use strict';
  const G = window.G, E = G.EMOTE_DEF; if (!E) return;
  const SR = 22050, TAU = Math.PI * 2, hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  /* ───── 악기 ───── o에 더해 적는다. 끝을 넘으면 처음으로 돌아가 이어진다 */
  function pluck(o, at, f, v, sec, br) {                     // 줄을 뜯는 소리: 짧은 잡음을 줄 길이만큼 돌리며 깎는다
    const p = SR / f, n = Math.max(2, Math.floor(p - 0.5)), fr = p - 0.5 - n, b = new Float32Array(n + 1), r = G.mulberry((f * 100) | 0), L = Math.min((sec * SR) | 0, o.length), N = o.length; let lp = 0, last = 0, k = 0, m = 0;
    for (let i = 0; i <= n; i++) { lp += (r() * 2 - 1 - lp) * br; b[i] = lp; m += lp; } m /= n + 1; for (let i = 0; i <= n; i++) b[i] -= m;
    const dec = Math.pow(0.001, 1 / (f * sec * 1.1)); for (let i = 0; i < L; i++) { const x = b[k], k1 = (k + 1) % (n + 1), y = (x * (1 - fr) + b[k1] * fr); b[k] = (y + last) * 0.5 * dec; last = y; k = k1; o[(at + i) % N] += y * v * Math.min(1, i / 24) * Math.min(1, (L - i) / 900); }
  }
  function drum(o, at, f, v, sec) { const L = (sec * SR) | 0, N = o.length; let ph = 0; for (let i = 0; i < L; i++) { const t = i / SR; ph += (TAU * (f + f * 1.5 * Math.exp(-t * 34))) / SR; o[(at + i) % N] += Math.sin(ph) * v * Math.exp((-t * 5.2) / sec) * Math.min(1, i / 40) * Math.min(1, (L - i) / 300); } }
  function tap(o, at, f, v, sec, q) { const L = (sec * SR) | 0, N = o.length, r = G.mulberry(at + 7), w = (TAU * f) / SR, R = Math.exp((-Math.PI * f) / (q * SR)), c1 = 2 * R * Math.cos(w), c2 = -R * R; let y1 = 0, y2 = 0; for (let i = 0; i < L; i++) { const y = (r() * 2 - 1) * (1 - R) * Math.exp(-i / (SR * sec * 0.25)) + c1 * y1 + c2 * y2; y2 = y1; y1 = y; o[(at + i) % N] += y * v * 2.2 * Math.min(1, (L - i) / 200); } }

  /* ───── 가락 ───── 음: [박, 음높이(미디), 세기, 길이(박)] */
  const TUNE = {
    /* 돌담 스텝: 두 번 쌓고 한 번 두드리는 걸음. 낮은 줄이 앞서고 높은 줄이 대답한다 */
    step: { bass: [[0, 38, 1, 1.2], [1.5, 45, 0.7, 0.8], [2.5, 41, 0.8, 1], [4, 43, 1, 1.2], [5.5, 38, 0.7, 0.8], [6.5, 36, 0.8, 1.2], [8, 38, 1, 1.2], [9.5, 45, 0.7, 0.8], [10.5, 48, 0.8, 1], [12, 43, 1, 1.2], [13.5, 41, 0.7, 0.8], [14.5, 45, 0.8, 1.2]],
      lead: [[0.5, 62, 0.8, 0.9], [1, 65, 0.7, 0.8], [2, 69, 0.9, 1.4], [3.5, 67, 0.6, 0.7], [4.5, 65, 0.8, 0.8], [5, 62, 0.7, 0.8], [6, 60, 0.9, 1.6], [8.5, 62, 0.8, 0.9], [9, 65, 0.7, 0.8], [10, 72, 0.95, 1.2], [11, 69, 0.7, 0.8], [11.5, 67, 0.6, 0.7], [12.5, 65, 0.8, 0.8], [13, 67, 0.7, 0.8], [14, 62, 0.95, 2]],
      drum: [[0, 1], [2.5, 0.7], [4, 1], [6.5, 0.7], [8, 1], [10.5, 0.7], [12, 1], [13.5, 0.55], [14.5, 0.8]], tap: [1, 3, 3.5, 5, 7, 7.5, 9, 11, 11.5, 13, 15, 15.25, 15.5], tf: 1250 },
    /* 밀물 춤: 물이 차오르듯 올라가는 펼친 화음, 뒤쪽 여덟 박에서 한 번 크게 밀려온다 */
    tide: { bass: [[0, 45, 1, 3.6], [4, 41, 1, 3.6], [8, 43, 1, 3.6], [12, 40, 0.9, 2], [14, 45, 0.9, 2.4]],
      lead: [[0, 57, 0.5, 2], [0.5, 60, 0.5, 2], [1, 64, 0.6, 2], [1.5, 67, 0.7, 2.4], [3, 64, 0.5, 1.4], [4, 57, 0.5, 2], [4.5, 60, 0.5, 2], [5, 65, 0.6, 2], [5.5, 69, 0.75, 2.4], [7, 67, 0.5, 1.4], [8, 59, 0.55, 2], [8.5, 62, 0.6, 2], [9, 67, 0.7, 2], [9.5, 71, 0.8, 2], [10, 74, 0.9, 3], [11.5, 71, 0.6, 1.5], [12, 67, 0.6, 1.6], [12.5, 64, 0.55, 1.6], [13.5, 62, 0.55, 1.4], [14, 60, 0.6, 1.4], [14.5, 57, 0.7, 2.6]],
      drum: [[0, 0.7], [3.5, 0.35], [4, 0.6], [8, 0.8], [9.5, 0.4], [10, 0.7], [12, 0.6], [15, 0.4]], tap: [2, 6, 10, 14], tf: 2600, soft: 1 },
    /* 고리 돌기: 발차기의 엇박, 도는 동안 북이 잦아들고, 머리 위 박수(열둘·열셋째 박)에 손뼉이 겹친다 */
    whirl: { bass: [[0, 43, 1, 0.8], [0.75, 43, 0.6, 0.5], [1.5, 50, 0.8, 0.8], [2, 47, 0.9, 0.8], [2.75, 47, 0.6, 0.5], [3.5, 45, 0.8, 0.8], [4, 40, 1, 2.4], [8, 48, 1, 0.8], [8.75, 48, 0.6, 0.5], [9.5, 52, 0.8, 0.8], [10, 50, 0.9, 0.8], [11.5, 47, 0.8, 0.8], [12, 45, 1, 0.8], [13, 45, 1, 0.8], [14, 43, 1, 2.6]],
      lead: [[0, 67, 0.9, 0.7], [0.5, 71, 0.7, 0.6], [1, 74, 0.8, 0.9], [2, 71, 0.8, 0.7], [2.5, 74, 0.7, 0.6], [3, 76, 0.9, 1], [4, 79, 0.9, 1.2], [4.5, 76, 0.6, 0.8], [5, 74, 0.7, 0.8], [5.5, 71, 0.6, 0.8], [6, 74, 0.7, 0.8], [6.5, 71, 0.6, 0.8], [7, 69, 0.7, 1], [8, 67, 0.9, 0.7], [8.75, 69, 0.7, 0.6], [9.5, 71, 0.8, 0.8], [10, 76, 0.9, 0.9], [11, 74, 0.8, 0.9], [12, 69, 0.9, 0.6], [12.5, 74, 0.7, 0.6], [13, 71, 0.9, 0.6], [13.5, 69, 0.7, 0.6], [14, 67, 1, 2.4]],
      drum: [[0, 1], [1.5, 0.7], [2, 0.9], [3.5, 0.7], [4, 0.8], [8, 1], [9.5, 0.7], [10, 0.9], [11.5, 0.7], [12, 1], [13, 1], [14, 1]], tap: [1, 3, 5, 5.5, 6, 6.5, 7, 7.25, 7.5, 9, 11, 12, 13, 15, 15.5], tf: 1650 }
  };
  const BUF = {}, jobs = [];
  function* make(id) {
    const T = TUNE[id], per = 60 / E[id].bpm, N = Math.round(16 * per * SR), o = new Float32Array(N), at = (b) => Math.round(b * per * SR) % N; let n = 0;
    for (const q of T.bass) { pluck(o, at(q[0]), hz(q[1]), 0.5 * q[2], q[3] * per * 1.6, 0.35); if (++n % 3 === 0) yield; }
    for (const q of T.lead) { pluck(o, at(q[0]), hz(q[1]), 0.36 * q[2], q[3] * per * 1.5, T.soft ? 0.4 : 0.6); if (T.soft) pluck(o, at(q[0] + 0.02), hz(q[1] + 12), 0.07 * q[2], q[3] * per, 0.5); if (++n % 3 === 0) yield; }
    for (const q of T.drum) drum(o, at(q[0]), T.soft ? 62 : 74, 0.42 * q[1], T.soft ? 0.34 : 0.24); yield; for (const b of T.tap) tap(o, at(b), T.tf, T.soft ? 0.12 : 0.3, T.soft ? 0.16 : 0.07, T.soft ? 3 : 7); yield;
    let m = 0; for (let i = 0; i < N; i++) m += o[i] * o[i]; m = 0.115 / (Math.sqrt(m / N) || 1); for (let i = 0; i < N; i++) o[i] = Math.tanh(o[i] * m * 1.1) * 0.9; BUF[id] = o;      // 북의 뾰족한 머리를 눌러 고르게
  }
  function gain() { const o = new Float32Array((SR * 1.7) | 0); [[0, 62], [0.11, 69], [0.22, 74], [0.36, 78]].forEach((q, i) => { pluck(o, (q[0] * SR) | 0, hz(q[1]), 0.4 + i * 0.06, 1.2 - q[0], 0.5); }); drum(o, (0.36 * SR) | 0, 66, 0.22, 0.3); for (let i = 0; i < 1200; i++) o[o.length - 1 - i] *= i / 1200; return o; }

  /* ───── 틀기 ───── */
  let fake = null; const A = () => { if (fake) return fake; const a = G.audio, M = a && a.M; return M && !M.off && !G.mute && M.bus && M.ctx.state === 'running' ? M : null; }, CH = {}, AB = {};
  const buffer = (M, k, d) => { if (AB[k] && AB[k].cx === M.ctx) return AB[k].b; const b = M.ctx.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); AB[k] = { b: b, cx: M.ctx }; return b; };
  function hush(id) { const c = CH[id]; if (!c) return; delete CH[id]; const t = c.M.ctx.currentTime; try { c.g.gain.cancelScheduledValues(t); c.g.gain.setTargetAtTime(0, t, 0.07); c.s.stop(t + 0.45); c.s.onended = () => { c.g.disconnect(); if (c.p) c.p.disconnect(); }; } catch (e) { /* 이미 멎었다 */ } }
  const best = {}; for (const k in TUNE) best[k] = { d: 1e9, t: 0, pan: 0 };
  function hear(id, t, x, z) { const b = best[id]; if (!b) return; const m = G.camera.matrixWorld.elements, d = Math.hypot(x - m[12], z - m[14]); if (d < b.d) { b.d = d; b.t = t; b.pan = d > 0.8 && G.panTo ? G.panTo(x, z) : 0; } }
  const seeAv = (av) => { const e = av && av.em; if (e && !e.out && TUNE[e.id]) { const q = av.root.matrixWorld.elements; hear(e.id, e.t, q[12], q[14]); } };
  /* 음악(score.js)이 있으면: 판에서는 음악이 끝나길 기다리고, 대기실에서 춤을 미리 볼 때는 대기실 음악을 잠깐 낮춘다 */
  let low = null; function duck(M, on) { const b = M && M.bus.music; if (on && b && !low) { low = { g: b.gain, v: b.gain.value }; low.g.setTargetAtTime(low.v * 0.12, M.ctx.currentTime, 0.25); } else if (!on && low) { low.g.setTargetAtTime(low.v, G.audio.M ? G.audio.M.ctx.currentTime : 0, 0.6); low = null; } }
  let slow = 0;
  G.on('tick', (dt, now, state) => {
    if (jobs.length) { const j = jobs[0], t0 = performance.now(); let r; do r = j.next(); while (!r.done && performance.now() - t0 < 1.5); if (r.done) jobs.shift(); }
    if ((slow -= dt) > 0) return; slow = 0.12; const M = A(); const mu = G.audio.score, wait = state !== 'title' && ((mu && mu.now) || (state === 'over' && G.overT < 7)); if (!M || wait) { for (const k in CH) hush(k); duck(M, false); return; }
    for (const k in best) best[k].d = 1e9;
    if (state !== 'over' || !G.inVR) seeAv(G.meAv); const me = G.emoteMe; if (G.inVR && me && me.id && TUNE[me.id]) { const b = best[me.id]; b.d = 0; b.t = me.t; b.pan = 0; }
    if (state !== 'title') { for (let i = 0; i < G.bots.length; i++) if (G.bots[i].alive) seeAv(G.bots[i].av); if (!G.solo) for (let i = 0; i < G.others.length; i++) seeAv(G.others[i].av); }
    let one = null, od = 22; for (const id in best) { const d = best[id].d - (CH[id] ? 1.5 : 0); if (best[id].d <= 22 && d < od) { od = d; one = id; } } duck(M, state === 'title' && !!one);      // 두 가락이 겹치면 시끄럽다. 가장 가까운 춤 하나만
    for (const id in best) {
      const b = best[id]; if (id !== one) { if (CH[id]) hush(id); continue; }
      if (!BUF[id]) { if (!best[id].j) { best[id].j = true; jobs.push(make(id)); } continue; }
      const v = (0.2 / (1 + Math.pow(b.d / 6, 1.7))) * Math.min(1, (22 - b.d) / 5) * (state === 'title' ? 0.6 : 1), t = M.ctx.currentTime, len = BUF[id].length / SR; let c = CH[id];
      if (c && c.M !== M) { hush(id); c = null; }
      if (c) { let w = (((t - c.t0 - b.t) % len) + len) % len; if (w > len / 2) w -= len; if (Math.abs(w) > 0.14) { hush(id); c = null; } }      // 춤과 어긋났으면(다른 사람의 춤으로 바뀌었거나 멈췄다 이어졌으면) 다시 맞춘다
      if (!c) { const s = M.ctx.createBufferSource(), g = M.ctx.createGain(), p = M.ctx.createStereoPanner ? M.ctx.createStereoPanner() : null; s.buffer = buffer(M, id, BUF[id]); s.loop = true; s.connect(g); g.gain.value = 0; if (p) { g.connect(p); p.connect(M.bus.sfx || M.master); } else g.connect(M.bus.sfx || M.master); s.start(t, b.t % len); c = CH[id] = { s: s, g: g, p: p, M: M, t0: t - b.t }; }
      c.g.gain.setTargetAtTime(v, t, 0.09); if (c.p) c.p.pan.setTargetAtTime(b.pan * 0.8, t, 0.1);
    }
  });
  let ding = null;
  G.gotSnd = function () { const M = A(); if (!M) return; if (!ding) ding = gain(); const s = M.ctx.createBufferSource(), g = M.ctx.createGain(); s.buffer = buffer(M, 'got', ding); g.gain.value = 0.3; s.connect(g); g.connect(M.bus.ui || M.master); s.onended = () => g.disconnect(); s.start(); };
  G.danceSnd = { make: (id) => { for (const q of make(id)) { /* 끝까지 */ } return BUF[id]; }, got: gain, rate: SR, on: CH, probe: (m) => { fake = m; } };      // 시험용
})();
