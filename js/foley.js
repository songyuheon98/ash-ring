/* 잿빛 고리 · foley(1/3) — 소리 재료를 만드는 작은 작업대와 총성·폭발. 파일은 하나도 쓰지 않는다:
   잡음·울림·떨림을 겹쳐 짧은 소리를 미리 계산해 두고(한 번만), 틀 때는 그 버퍼만 재생한다.
   그래서 총성 한 발이 열 겹이어도 재생할 때는 소리 하나 값이다. 만드는 때: 대기실에 있는 동안 뒷방(Worker)에서 하나씩 */
(function () {
  'use strict';
  const G = window.G, F = (G.foley = {}), BANK = F.bank = {}, ORDER = [];
  const HQ = F.hq = G.isQuest ? 32000 : 44100;                // 재료의 표본율(헤드셋은 조금 낮춰 만드는 시간과 기억 장소를 아낀다)
  let SR = HQ, seed = 1, chan = 0;

  /* ---- 난수와 잡음 ---- 이름으로 씨앗을 정해 늘 같은 소리가 나온다(왼쪽·오른쪽을 따로 계산해도 구조가 같다) */
  const rr = (a, b) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return a + (b - a) * (seed / 4294967296); };
  const NT = 1 << 17, tab = new Float32Array(NT);
  { let s = 20261; for (let i = 0; i < NT; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; tab[i] = (s | 0) / 2147483648; } }

  /* ---- 재료 함수 ---- o 받을 배열, t 시작(초), vol 크기, atk 올라오는 시간, tau 잦아드는 시간(1/e) */
  /* 거른 잡음. type 0 낮은 소리만, 1 한 대역만, 2 높은 소리만. 주파수는 f0에서 f1로 옮겨 간다(tf: 옮겨 가는 빠르기) */
  function nz(o, t, dur, vol, atk, tau, type, f0, f1, q, tf) {
    const i0 = Math.max(0, (t * SR) | 0), n = Math.min(o.length - i0, (dur * SR) | 0), aN = Math.max(1, atk * SR), dk = Math.exp(-1 / (tau * SR)), fe = Math.min(n, (0.004 * SR) | 0);
    const a = (rr(0, NT) | 0), b = (rr(0, NT) | 0) + chan * 40961, k = 1 / (q || 0.8), kf = Math.exp(-16 / ((tf || dur * 0.3) * SR));
    let env = 1, r = f0 / f1, s1 = 0, s2 = 0, g = 0, a1 = 0, a2 = 0, a3 = 0;
    for (let i = 0; i < n; i++) {
      if ((i & 15) === 0) {
        const f = Math.min(SR * 0.45, f1 * r); r = Math.pow(r, kf);
        g = Math.tan(Math.PI * f / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
      }
      const x = tab[(a + i) & (NT - 1)] * 0.8 + tab[(b + i) & (NT - 1)] * 0.6, v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
      s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
      let e = env * vol; env *= dk;
      if (i < aN) e *= i / aN;
      if (i > n - fe) e *= (n - i) / fe;
      o[i0 + i] += (type === 0 ? v2 : type === 1 ? k * v1 * 1.6 : x - k * v1 - v2) * e;
    }
  }
  /* 떨림(사인·세모·톱니). 높이는 f0에서 f1로 tf초의 빠르기로 옮겨 간다 */
  function tn(o, t, dur, vol, atk, tau, f0, f1, tf, shape, ph) {
    const i0 = Math.max(0, (t * SR) | 0), n = Math.min(o.length - i0, (dur * SR) | 0), aN = Math.max(1, atk * SR), dk = Math.exp(-1 / (tau * SR)), kf = Math.exp(-1 / ((tf || 0.05) * SR)), fe = Math.min(n, (0.004 * SR) | 0);
    let env = 1, d = f0 - f1, p = ph || 0;
    for (let i = 0; i < n; i++) {
      p += (f1 + d) / SR; d *= kf; if (p >= 1) p -= 1;
      let e = env * vol; env *= dk;
      if (i < aN) e *= i / aN;
      if (i > n - fe) e *= (n - i) / fe;
      o[i0 + i] += (shape === 1 ? 4 * Math.abs(p - 0.5) - 1 : shape === 2 ? 2 * p - 1 : Math.sin(6.283185 * p)) * e;
    }
  }
  /* 두드린 물체의 울림: [주파수, 크기, 잦아드는 시간]의 묶음(쇠·나무·유리) */
  function md(o, t, vol, list) {
    const i0 = Math.max(0, (t * SR) | 0);
    for (const m of list) {
      const w = 6.283185 * m[0] / SR; if (w > 2.9) continue;
      const r = Math.exp(-1 / (m[2] * SR)), c = 2 * r * Math.cos(w), q = r * r, n = Math.min(o.length - i0, (m[2] * SR * 7) | 0);
      let y1 = 0, y2 = -Math.sin(w) * vol * m[1] / q;
      for (let i = 0; i < n; i++) { const y = c * y1 - q * y2; y2 = y1; y1 = y; o[i0 + i] += y; }
    }
  }
  /* 압력파: 아주 짧게 솟았다가 꺼지는 한 번의 충격(총구 앞의 '딱') */
  function nw(o, t, ms, vol) { const i0 = (t * SR) | 0, n = Math.max(3, (ms * 0.001 * SR) | 0); for (let i = 0; i < n && i0 + i < o.length; i++) o[i0 + i] += vol * (1 - 2 * i / n) * Math.min(1, i / 2); }
  /* 알갱이: 작은 잡음 조각을 흩뿌린다(풀잎, 모래, 파편) */
  function gr(o, t0, t1, n, vol, f0, f1, tau, q) { for (let i = 0; i < n; i++) { const u = rr(0, 1), t = t0 + (t1 - t0) * u; nz(o, t, tau * 6, vol * rr(0.25, 1) * (1 - 0.6 * u), 0.0006, tau * rr(0.6, 1.5), 1, rr(f0, f1), rr(f0, f1), q || 1.6); } }
  function sat(o, d) { const k = 1 / Math.tanh(d); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * d) * k; }
  /* 전체에 거르개 하나. type 0·1·2는 위와 같고 3은 한 대역을 gain배로 */
  function eq(o, type, f, q, gain) {
    const g = Math.tan(Math.PI * Math.min(f, SR * 0.45) / SR), k = 1 / (q || 0.707), a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
    let s1 = 0, s2 = 0;
    for (let i = 0; i < o.length; i++) {
      const x = o[i], v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
      s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
      o[i] = type === 0 ? v2 : type === 1 ? k * v1 : type === 2 ? x - k * v1 - v2 : x + (gain - 1) * k * v1;
    }
  }
  /* 가까운 벽과 땅에서 되돌아온 소리: [늦은 시간(초), 크기] */
  function er(o, taps) { const c = o.slice(); for (const p of taps) { const d = (p[0] * SR) | 0; let l = 0; for (let i = d; i < o.length; i++) { l += (c[i - d] - l) * 0.42; o[i] += l * p[1]; } } }
  /* 작은 스피커(헤드셋·노트북·휴대폰)는 낮은 소리를 거의 내지 못한다. 낮은 울림에서 배음(200~900 Hz)을 만들어 얹으면 귀가 없는 저음까지 채워 듣는다 */
  function ex(o, amt, f) {
    const b = o.slice(); eq(b, 0, f || 160, 0.7);
    let p = 0; for (let i = 0; i < b.length; i++) { const a = Math.abs(b[i]); if (a > p) p = a; }
    if (!p) return;
    for (let i = 0; i < b.length; i++) { const x = b[i] / p; b[i] = Math.tanh(3.5 * x) * 0.7 + Math.abs(x) * 0.6; }
    eq(b, 2, 190, 0.8); eq(b, 0, 850, 0.7);
    for (let i = 0; i < b.length; i++) o[i] += b[i] * p * amt;
  }
  Object.assign(F, { ex: ex, rr: rr, nz: nz, tn: tn, md: md, nw: nw, gr: gr, sat: sat, eq: eq, er: er, sr: () => SR, ch: () => chan, reseed: (v) => { seed = v >>> 0; } });

  /* ---- 소리 창고 ----
     def(이름, 설정, 만드는 함수(o, 몇 번째 변주)). n 변주 수, ch 1 한 줄·2 좌우, dur 길이(초), sr 표본율, loop 이음매 없이 도는 소리.
     만든 소리는 16비트로 접어 두고(cold), 틀 때 펴서 쓴다(hot). 편 것은 정한 크기까지만 두고 오래 안 쓴 것부터 버린다: 종류가 갑절로 늘어도 기억 장소는 줄었다 */
  F.def = function (name, c, fn) { BANK[name] = { name: name, n: c.n || 1, ch: c.ch || 1, dur: c.dur, sr: c.sr || HQ, loop: !!c.loop, raw: !!c.raw, lin: !!c.lin, peak: c.peak || 0.98, fn: fn, cold: [], buf: [], used: [], last: -1 }; ORDER.push(name); };
  F.ms = 0; F.hot = 0; F.cold = 0; F.miss = 0; F.cap = (G.isQuest ? 12 : 16) * 1048576; F.sync = false;      // ms 만드는 데 쓴 시간, hot·cold 펴 둔·접어 둔 크기(바이트). sync는 시험용(없으면 언제나 그 자리에서 만든다)
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  /* 계산만 한다(소리판이 없는 뒷방에서도 돈다). 돌려주는 것: 줄마다의 16비트 표본 */
  function calc(e, v) {
    const t0 = performance.now(), sr = Math.min(e.sr, HQ), n = Math.round(e.dur * sr), xf = e.loop && !e.raw ? Math.round(sr * Math.min(0.5, e.dur * 0.2)) : 0, out = [];
    let pk = 0;
    SR = sr;
    for (chan = 0; chan < e.ch; chan++) {
      seed = (hash(e.name) + v * 7919) >>> 0;
      let o = new Float32Array(n + xf);
      const q = e.fn(o, v, n); if (q) o = q;
      if (xf) { for (let i = 0; i < xf; i++) { const k = i / xf; o[i] = e.lin ? o[i] * k + o[n + i] * (1 - k) : o[i] * Math.sqrt(k) + o[n + i] * Math.sqrt(1 - k); } o = o.subarray(0, n); }   // 끝을 처음에 겹쳐 이음매를 없앤다
      if (!e.loop) {                                          // 직류를 빼고 양 끝을 0으로(틱 소리가 나지 않게)
        eq(o, 2, 24, 0.707);
        const a = Math.min(12, n), z = Math.min((0.012 * sr) | 0, n);
        for (let i = 0; i < a; i++) o[i] *= i / a;
        for (let i = 0; i < z; i++) o[n - 1 - i] *= i / z;
      }
      for (let i = 0; i < n; i++) { const x = o[i] < 0 ? -o[i] : o[i]; if (x > pk) pk = x; }
      out.push(o);
    }
    SR = HQ; chan = 0;
    const k = pk > 0 ? (e.peak / pk) * 32767 : 0;
    for (let c = 0; c < e.ch; c++) { const s = out[c], q = new Int16Array(n); for (let i = 0; i < n; i++) q[i] = Math.round(s[i] * k); out[c] = q; }
    F.ms += performance.now() - t0;
    return out;
  }
  const keep = (e, v, out) => { if (!e.cold[v]) { e.cold[v] = out; F.cold += out[0].length * 2 * out.length; } };
  const make = (e, v) => keep(e, v, calc(e, v));
  /* 접어 둔 것을 편다. rate를 주면 그 표본율로 바꿔서(울림을 겹치는 마디는 소리판과 표본율이 같아야 받아 준다) */
  function unfold(e, v, rate) {
    const src = e.cold[v], m = src[0].length, sr = Math.min(e.sr, HQ), r = rate ? sr / rate : 1, n = rate ? Math.floor((m - 1) / r) : m;
    let b = null;
    try { b = new AudioBuffer({ length: n, numberOfChannels: e.ch, sampleRate: rate || sr }); } catch (err) { if (!G.audio.ctx) return null; b = G.audio.ctx.createBuffer(e.ch, n, rate || sr); }
    for (let c = 0; c < e.ch; c++) {
      const s = src[c], d = b.getChannelData(c), k = 1 / 32767;
      if (rate) for (let i = 0; i < n; i++) { const u = i * r, j = u | 0, f = u - j; d[i] = (s[j] * (1 - f) + s[j + 1] * f) * k; } else for (let i = 0; i < n; i++) d[i] = s[i] * k;
    }
    return b;
  }
  /* 펴 둔 것이 정한 크기를 넘으면 가장 오래 안 쓴 것부터 버린다(지금 나는 소리는 재생기가 붙들고 있어 끊기지 않는다) */
  function trim() {
    while (F.hot > F.cap) {
      let be = null, bv = 0, bt = Infinity;
      for (const k of ORDER) { const e = BANK[k]; for (let v = 0; v < e.n; v++) if (e.buf[v] && e.used[v] < bt) { bt = e.used[v]; be = e; bv = v; } }
      if (!be || performance.now() - bt < 3000) return;
      F.hot -= be.buf[bv].length * 4 * be.ch; be.buf[bv] = undefined;
    }
  }
  /* 이름의 소리 하나(변주가 여럿이면 방금 쓴 것은 피한다). 급한데 아직 못 만들었으면 있는 변주를 쓰고, 하나도 없으면 짧은 것만 그 자리에서 만든다 */
  F.get = function (name) {
    const e = BANK[name];
    if (!e) return null;
    let v = 0;
    if (e.n > 1) { v = (Math.random() * e.n) | 0; if (v === e.last) v = (v + 1) % e.n; if (!e.cold[v]) for (let i = 0; i < e.n; i++) if (e.cold[i]) { v = i; break; } }
    if (!e.cold[v]) { if (!F.sync && e.dur * e.ch > 1.3 && G.state === 'play') return null; make(e, v); }
    e.last = v; e.used[v] = performance.now();
    if (e.buf[v]) return e.buf[v];
    const b = unfold(e, v); if (!b) return null;
    F.miss++; e.buf[v] = b; F.hot += b.length * 4 * e.ch; if (F.hot > F.cap) trim();
    return b;
  };
  /* 미리 펴 두기: 처음 트는 순간에 펴면 그 장면이 멈칫한다(헤드셋에서 특히). 곧 쓸 이름을 적어 두면 F.tick이 한 장면에 하나씩 편다. 나중에 적은 것이 먼저이고,
     hard가 아니면(어쩌면 쓸 소리) 정한 크기의 8할까지만 채운다 */
  const SOON = [];
  F.soon = function (name, hard) { const e = BANK[name]; if (e) for (let v = 0; v < e.n; v++) if (!e.buf[v]) SOON.push(e, v, !!hard); };
  F.tick = function () {
    if (!SOON.length) return false;
    const hard = SOON.pop(), v = SOON.pop(), e = SOON.pop();
    if (!e.cold[v]) { SOON.unshift(e, v, hard); return false; }
    if (e.buf[v] || (!hard && F.hot > F.cap * 0.8)) return true;
    const b = unfold(e, v); if (!b) return true;
    e.used[v] = performance.now(); e.buf[v] = b; F.hot += b.length * 4 * e.ch; if (F.hot > F.cap) trim();
    return true;
  };
  F.waiting = () => SOON.length / 3;
  F.at = function (name, rate) { const e = BANK[name]; if (!e) return null; if (!e.cold[0]) { if (!F.sync) return null; make(e, 0); } return unfold(e, 0, rate); };      // 표본율을 맞춘 것(울림). 아직이면 null
  F.has = (name) => !!BANK[name];
  F.ready = (name) => { const e = BANK[name]; return !!e && !!e.cold[0]; };
  /* 미리 만들기: 틈날 때 하나씩. 싸우는 중에는 드물게 해서 화면이 끊기지 않게 한다 */
  let oi = 0, vi = 0, timer = 0;
  F.left = () => { let n = 0; for (const k of ORDER) for (let i = 0; i < BANK[k].n; i++) if (!BANK[k].cold[i]) n++; return n; };
  F.bakeOne = function () {
    while (oi < ORDER.length) {
      const e = BANK[ORDER[oi]];
      if (vi >= e.n) { oi++; vi = 0; continue; }
      if (e.cold[vi]) { vi++; continue; }
      make(e, vi++); return true;
    }
    return false;
  };
  /* 뒷방(Worker)에서 만들기: foley 파일들을 그대로 불러 계산만 시키고 결과를 하나씩 건네받는다. 그래서 헤드셋에서도 화면이 멈칫하지 않는다.
     뒷방을 열 수 없는 곳(막힌 페이지, 오래된 브라우저)이거나 답이 없으면 아래의 옛 방식으로 돌아간다 */
  const PART = [], here = (typeof document !== 'undefined' && document.currentScript) || null;
  F.part = (s) => { if (s) PART.push(s.src ? 'importScripts(' + JSON.stringify(s.src) + ');' : (s.textContent || '').length < 120000 ? s.textContent || '' : 'throw 0;'); };
  F.part(here);
  F.how = '';
  function backroom(fail) {
    if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || PART.length < 2) return false;
    let w = null, url = '', done = false, dog = 0;
    const end = (bad) => { if (done) return; done = true; clearTimeout(dog); w.terminate(); URL.revokeObjectURL(url); if (bad) fail(); };
    const feed = () => { clearTimeout(dog); dog = setTimeout(() => end(true), 12000); };
    try {
      url = URL.createObjectURL(new Blob(['self.window = self; self.G = { isQuest: ' + !!G.isQuest + ', audio: {} };\n' + PART.join('\n') + '\nG.foley.serve();'], { type: 'text/javascript' }));
      w = new Worker(url);
    } catch (e) { if (url) URL.revokeObjectURL(url); return false; }
    w.onerror = (e) => { if (e.preventDefault) e.preventDefault(); end(true); };
    w.onmessage = (m) => {
      const d = m.data;
      if (!d.name) { F.how = 'worker'; F.ms += d.ms || 0; end(false); return; }
      const e = BANK[d.name]; feed();
      if (e) keep(e, d.v, d.out);
      w.postMessage(1);                                       // 받은 뒤에 다음 것을 시킨다(한꺼번에 몰려오지 않게)
    };
    feed();
    return true;
  }
  /* 뒷방 쪽: 만든 것을 하나 건네고, 받았다는 답이 올 때마다 다음 것을 만든다(두 개를 앞서 둔다). 처음에는 저마다 하나씩만, 그다음에 변주를 채운다: 급한 때에 없는 소리가 없게 */
  F.serve = function () {
    let i = 0, v = 0, top = 1;
    for (const k of ORDER) top = Math.max(top, BANK[k].n);
    const next = () => {
      while (v < top) { while (i < ORDER.length && v >= BANK[ORDER[i]].n) i++; if (i < ORDER.length) break; i = 0; v++; }
      if (v >= top) { if (v++ === top) self.postMessage({ ms: F.ms }); return; }
      const out = calc(BANK[ORDER[i]], v); self.postMessage({ name: ORDER[i++], v: v, out: out }, out.map((a) => a.buffer));
    };
    self.onmessage = next; next(); next();
  };
  let began = false;
  F.bake = function () {
    if (began) return;
    began = true;
    if (!backroom(slow)) slow();
  };
  function slow() {
    if (timer) return;
    F.how = 'page';
    const go = () => { timer = 0; if (F.bakeOne()) timer = setTimeout(go, G.state === 'play' ? 220 : G.isQuest ? 90 : 45); };
    timer = setTimeout(go, 600);
  }

  /* ==== 총성 ==== 세 겹이다. 겹마다 따로 변주를 두어 섞으므로 같은 총성이 되풀이되지 않는다(4 × 4 × 2가지에 높낮이와 세기까지 조금씩 다르다)
     g.총  몸통: 압력파와 총구 폭풍, 총마다 다른 '소리의 색', 가슴을 치는 낮은 소리
     m.총  기계: 노리쇠·슬라이드·탄띠·공이치기
     w.총  내가 쏠 때만 얹는 좌우로 넓은 겹: 몸에 닿는 낮은 압력과 바로 옆 땅·몸에서 되돌아온 소리
     f.총  멀리서 들은 한 발, q.총  소음기, t.곳.크기  메아리(open 들판과 골짜기, wood 숲, town 건물 사이)
     body 총구 폭풍(처음·끝 주파수, 잦아드는 시간, 크기), mid 총의 색(주파수, 폭, 시간, 크기), low 낮은 타격, ring 총몸의 울림(주파수, 크기, 시간),
     mech 기계(갈래, 시각들, 높이, 크기), tail 메아리의 크기(S 작은 탄, M 소총탄, L 큰 탄), vol 크기, len 길이, wide 내 총에 얹는 겹의 크기 */
  const GUN = (F.GUN = {
    pistol:   { body: [7600, 620, 0.021, 1], mid: [1250, 1.2, 0.03, 0.75], low: [195, 78, 0.042, 0.7], ring: [[1870, 0.5, 0.016], [3320, 0.3, 0.01]], mech: ['slide', [0.03, 0.066], 2700, 0.17], tail: 'S', vol: 0.74, len: 0.34, drive: 2.1, wide: 0.42 },
    revolver: { body: [8200, 400, 0.036, 1], mid: [820, 0.9, 0.05, 0.9], low: [158, 48, 0.085, 1.05], ring: [[1120, 0.55, 0.026], [2060, 0.4, 0.018], [4100, 0.2, 0.01]], mech: ['wheel', [0, 0.12], 1900, 0.09], tail: 'M', vol: 0.92, len: 0.5, drive: 2.5, wide: 0.6 },
    smg:      { body: [6800, 720, 0.016, 0.95], mid: [1650, 1.3, 0.021, 0.8], low: [172, 82, 0.034, 0.6], ring: [[960, 0.4, 0.014], [2480, 0.35, 0.009]], mech: ['bolt', [0.022, 0.05], 3200, 0.22], tail: 'S', vol: 0.62, len: 0.26, drive: 1.9, wide: 0.38 },
    pdw:      { body: [8600, 980, 0.0125, 0.95], mid: [2250, 1.5, 0.016, 0.75], low: [215, 100, 0.026, 0.48], ring: [[1540, 0.45, 0.01], [3900, 0.3, 0.007]], mech: ['bolt', [0.018, 0.04], 3900, 0.24], tail: 'S', vol: 0.56, len: 0.22, drive: 1.8, wide: 0.3 },
    rifle:    { body: [8800, 430, 0.033, 1], mid: [920, 0.9, 0.044, 0.85], low: [150, 52, 0.072, 0.92], ring: [[640, 0.5, 0.03], [1480, 0.35, 0.018], [2900, 0.2, 0.01]], mech: ['gas', [0.038, 0.078], 2350, 0.16], tail: 'M', vol: 0.9, len: 0.44, drive: 2.5, wide: 0.55 },
    burst:    { body: [9300, 540, 0.027, 1], mid: [1180, 1.1, 0.036, 0.85], low: [168, 62, 0.056, 0.8], ring: [[790, 0.4, 0.02], [1910, 0.4, 0.014], [3560, 0.25, 0.008]], mech: ['gas', [0.028, 0.056], 2900, 0.18], tail: 'M', vol: 0.86, len: 0.38, drive: 2.3, wide: 0.5 },
    lmg:      { body: [7000, 340, 0.039, 1], mid: [690, 0.8, 0.055, 1], low: [128, 46, 0.088, 1.05], ring: [[430, 0.6, 0.034], [1050, 0.35, 0.022]], mech: ['belt', [0.026, 0.055, 0.084], 1750, 0.24], tail: 'M', vol: 0.95, len: 0.48, drive: 2.8, wide: 0.62 },
    dmr:      { body: [8600, 360, 0.046, 1], mid: [740, 0.8, 0.062, 0.9], low: [138, 43, 0.1, 1.05], ring: [[520, 0.5, 0.04], [1330, 0.4, 0.024], [2720, 0.2, 0.012]], mech: ['gas', [0.056, 0.108], 1950, 0.17], tail: 'L', vol: 1.06, len: 0.58, drive: 2.7, wide: 0.65 },
    sniper:   { body: [9800, 250, 0.066, 1], mid: [540, 0.7, 0.085, 0.95], low: [118, 36, 0.145, 1.15], ring: [[372, 0.6, 0.06], [905, 0.35, 0.04], [2210, 0.18, 0.02]], mech: ['pin', [0], 2100, 0.1], tail: 'L', vol: 1.25, len: 0.85, drive: 3.1, wide: 0.85 },
    shotgun:  { body: [5400, 260, 0.055, 1], mid: [430, 0.6, 0.074, 1.1], low: [112, 41, 0.112, 1.15], ring: [[305, 0.6, 0.045], [720, 0.35, 0.028]], mech: ['pin', [0], 1500, 0.1], tail: 'L', vol: 1.16, len: 0.68, drive: 3, wide: 0.8 },
    autoshot: { body: [5900, 320, 0.041, 1], mid: [560, 0.7, 0.055, 1.05], low: [126, 47, 0.085, 1.05], ring: [[350, 0.55, 0.036], [980, 0.35, 0.02]], mech: ['drum', [0.05, 0.1], 1500, 0.26], tail: 'M', vol: 0.95, len: 0.5, drive: 2.7, wide: 0.66 }
  });
  /* 모르는 총은 칸과 탄으로 비슷한 총을 고른다. 모드가 넣는 새 총도 그대로 소리가 난다 */
  F.gunOf = function (id) {
    if (GUN[id]) return id;
    const W = G.WEAPONS && G.WEAPONS[id];
    if (!W) return 'rifle';
    if (W.slot === 'melee') return '';
    if (W.slot === 'side') return W.ammo === 'big' ? 'revolver' : 'pistol';
    if (W.ammo === 'shell' || W.pellets > 1) return W.auto ? 'autoshot' : 'shotgun';
    if (W.ammo === 'big') return W.rpm < 100 ? 'sniper' : 'dmr';
    if (W.ammo === 'small') return W.rpm > 850 ? 'pdw' : 'smg';
    return W.mag >= 60 ? 'lmg' : 'rifle';
  };
  const steel = (f) => [[f, 1, 0.011], [f * 1.53, 0.7, 0.008], [f * 2.31, 0.45, 0.006], [f * 0.46, 0.5, 0.014]];
  const clack = (o, t, f, v) => { nw(o, t, 0.25, v * 0.4); nz(o, t, 0.02, v, 0.0004, 0.0038, 1, f * 1.4, f, 1.2); md(o, t, v * 0.55, steel(f * rr(0.93, 1.07))); };
  const dull = (o, t, f, v) => { tn(o, t, 0.06, v, 0.0008, 0.012, f * 1.7, f, 0.01, 0); nz(o, t, 0.04, v * 0.6, 0.0006, 0.007, 0, 1500, 420, 0.8); };
  /* 기계 소리. 갈래마다 부품이 다르다 */
  function shotMech(o, g) {
    const m = g.mech, T = m[1], f = m[2] * rr(0.95, 1.05), jt = rr(0.9, 1.12);
    if (m[0] === 'slide') { clack(o, T[0] * jt, f, 0.8); clack(o, T[1] * jt, f * 1.14, 1); dull(o, T[1] * jt, 260, 0.35); }
    else if (m[0] === 'bolt') { clack(o, T[0] * jt, f, 0.8); clack(o, T[1] * jt, f * 0.88, 1); md(o, T[0] * jt, 0.22, [[1130 * rr(0.95, 1.05), 1, 0.03], [1710, 0.5, 0.02]]); gr(o, 0.02, 0.14, 5, 0.22, 2600, 5200, 0.002); }
    else if (m[0] === 'gas') { dull(o, T[0] * jt, 330, 0.7); clack(o, T[0] * jt, f * 0.8, 0.7); clack(o, T[1] * jt, f * 1.1, 1); md(o, T[0] * jt + 0.004, 0.2, [[705 * rr(0.96, 1.04), 1, 0.045], [1190, 0.5, 0.03]]); }
    else if (m[0] === 'belt') { for (const t of T) clack(o, t * jt, f * rr(0.9, 1.1), 0.75); dull(o, T[0] * jt, 240, 0.9); for (let i = 0; i < 6; i++) md(o, rr(0.02, 0.17), rr(0.12, 0.3), [[rr(2900, 4300), 1, 0.014], [rr(4800, 6400), 0.6, 0.009]]); }
    else if (m[0] === 'drum') { dull(o, T[0] * jt, 200, 1); clack(o, T[0] * jt, f, 0.8); clack(o, T[1] * jt, f * 1.18, 0.9); dull(o, T[1] * jt, 170, 0.8); md(o, T[1] * jt, 0.2, [[610, 1, 0.03]]); }
    else if (m[0] === 'wheel') { clack(o, 0, f * 1.5, 0.7); dull(o, 0.002, 300, 0.5); clack(o, T[1] * jt, f, 0.55); clack(o, T[1] * jt + 0.024, f * 1.3, 0.35); }
    else { clack(o, 0, f * 1.4, 0.9); dull(o, 0.001, 210, 0.9); md(o, 0.002, 0.4, [[f * 0.14, 1, 0.05], [f * 0.29, 0.6, 0.035]]); gr(o, 0.03, 0.16, 4, 0.2, 1500, 3600, 0.003); }
  }
  /* 가까이서 들은 한 발: 충격 → 총구 폭풍 → 총의 색 → 낮은 타격 → 총몸의 울림 → 땅에서 되돌아온 소리 */
  function shotNear(o, g) {
    const j = rr(0.93, 1.07), jb = rr(0.88, 1.14), jm = rr(0.82, 1.2), jl = rr(0.86, 1.16);
    nw(o, 0, 0.55 * rr(0.85, 1.2), 0.9); nz(o, 0, 0.012, 0.95, 0.0002, 0.0022 * jb, 2, 4200 * j, 3000, 0.8);
    nz(o, 0.0004, g.len * 0.8, g.body[3] * 1.3, 0.0004, g.body[2] * jb, 0, g.body[0], g.body[1] * j, 0.9, g.body[2] * 1.1);
    nz(o, 0.0008, g.len * 0.8, g.mid[3] * 1.1 * jm, 0.001, g.mid[2] * rr(0.9, 1.12), 1, g.mid[0] * 1.5 * j, g.mid[0] * 0.8, g.mid[1], g.mid[2]);
    tn(o, 0.0006, g.len * 0.8, g.low[3] * 0.72 * jl, 0.0015, g.low[2], g.low[0] * 1.6 * j, g.low[1], 0.022, 0);
    sat(o, g.drive * rr(0.92, 1.1));
    for (const r of g.ring) md(o, rr(0.0008, 0.002), 0.26 * r[1] * jm, [[r[0] * j, 1, r[2]]]);
    nz(o, 0.018, g.len * 0.9 - 0.02, 0.09, 0.02, g.len * 0.17, 0, 2600, 500, 0.7);
    er(o, [[0.0083 * j, 0.2 * jb], [0.0171 * jm, 0.13], [0.031 * j, 0.085]]);
    eq(o, 3, 1500, 0.55, 1.75); eq(o, 2, 38, 0.7);          // 작은 스피커(헤드셋·노트북)에서도 총의 색이 들리게 가운데 소리를 살린다
  }
  /* 내 총에만 얹는 겹: 어깨와 가슴에 닿는 낮은 압력, 좌우가 다른 가까운 되울림 */
  function shotWide(o, g) {
    const f = g.low[0], T = g.low[2];
    nz(o, 0.0005, g.len, 1, 0.002, T * 1.1, 0, f * 4.5, f * 0.9, 0.7, T); tn(o, 0.0005, g.len, 0.8, 0.002, T * 1.3, f * 1.35, g.low[1] * 1.1, 0.03, 0, chan ? 0.04 : 0);
    nz(o, 0.004, 0.16, 0.45, 0.002, 0.03, 1, g.mid[0] * 0.9, g.mid[0] * 0.5, 0.7, 0.05);
    for (let i = 0; i < 7; i++) { const t = 0.007 + 0.012 * i + rr(0, 0.008) + (chan ? 0.0037 : 0) * (i & 1 ? 1 : -1); nz(o, t, 0.07, 0.5 * Math.exp(-i * 0.32) * rr(0.6, 1), 0.0008, 0.008 + i * 0.002, 1, rr(700, 2300), rr(500, 1100), 0.8, 0.02); }
    ex(o, 0.5); sat(o, 1.5); eq(o, 2, 45, 0.7);
  }
  /* 멀리서 들은 한 발: 높은 소리는 공기에 먹히고, 땅과 나무에 부딪혀 여러 번 겹쳐 뭉툭하게 '퍽—' 하고 온다 */
  function shotFar(o, g) {
    const n = 4 + ((rr(0, 3)) | 0), j = rr(0.92, 1.08);
    for (let i = 0; i < n; i++) { const t = i ? rr(0.008, 0.085) : 0, k = i ? rr(0.25, 0.6) : 1; nz(o, t, 0.4, 0.9 * k, 0.0015, g.body[2] * 1.7, 0, g.body[0] * 0.34, g.body[1] * 0.8, 0.8, 0.05); nz(o, t, 0.4, 0.7 * k * g.mid[3], 0.002, g.mid[2] * 1.6, 1, g.mid[0] * j, g.mid[0] * 0.6, g.mid[1], 0.06); }
    tn(o, 0.001, 0.5, g.low[3] * 0.5, 0.004, g.low[2] * 1.5, g.low[0] * 1.2 * j, g.low[1], 0.03, 0);
    sat(o, 1.6);
    nz(o, 0.03, 0.6, 0.12, 0.03, 0.12, 0, 900, 260, 0.7); eq(o, 3, 850, 0.6, 2.2); eq(o, 2, 45, 0.7);
  }
  /* 소음기: 폭풍은 거의 사라지고 '슙' 하는 바람과 노리쇠 소리가 남는다. 총마다 바람의 높이와 길이가 다르다 */
  function shotSup(o, g) {
    const c = Math.sqrt(g.mid[0] / 900), j = rr(0.93, 1.08), k = g.body[2] / 0.033;
    nz(o, 0, 0.12, 0.75, 0.0008, 0.0115 * Math.sqrt(k), 1, 2300 * c * j, 850 * c, 0.8, 0.02); nz(o, 0, 0.18, 0.35, 0.002, 0.026 * Math.sqrt(k), 0, 1100 * c, 260, 0.8);
    tn(o, 0, 0.16, 0.36, 0.002, 0.03, g.low[0] * 1.25 * j, g.low[1] * 1.3, 0.02, 0);
    nz(o, 0.002, 0.1, 0.14, 0.001, 0.018, 2, 5200, 4200, 0.7); er(o, [[0.011 * j, 0.12]]);
  }
  const N4 = 4;
  for (const id in GUN) {
    const g = GUN[id];
    F.def('g.' + id, { n: N4, dur: g.len }, (o) => shotNear(o, g));
    F.def('m.' + id, { n: N4, dur: g.mech[0] === 'wheel' || g.mech[0] === 'belt' ? 0.22 : g.mech[0] === 'gas' && g.mech[1][1] > 0.1 ? 0.2 : 0.17 }, (o) => shotMech(o, g));
    F.def('w.' + id, { n: 2, ch: 2, dur: Math.min(0.6, g.len), sr: 24000 }, (o) => shotWide(o, g));
    F.def('f.' + id, { n: G.isQuest ? 3 : N4, dur: 0.6, sr: 16000 }, (o) => shotFar(o, g));
    F.def('q.' + id, { n: N4, dur: 0.2 }, (o) => shotSup(o, g));
  }
  /* 메아리. 들판과 골짜기: 언덕에 차례로 부딪혀 돌아오며 굴러간다. 숲: 줄기마다 흩어져 뽀얗게 금방 잦아든다. 건물 사이: 벽을 때린 소리가 또렷하게 두세 번 되돌아온다 */
  function roll(o, len, bright, low) {
    nz(o, 0, len, 0.5, 0.03, len * 0.17, 0, 1700 * bright, 230, 0.7, len * 0.2); nz(o, 0.02, len, low, 0.06, len * 0.24, 0, 190, 75, 0.8);
    for (let i = 0; i < 15; i++) {
      const u = rr(0, 1), t = 0.05 + len * 0.62 * Math.pow(u, 1.25), side = rr(0.25, 1), k = (chan ? 1.25 - side : side) * Math.exp(-t / (len * 0.3));
      nz(o, t, 0.6, 0.62 * k, rr(0.006, 0.03), rr(0.05, 0.16), 1, rr(700, 1500) * bright * (1 - u * 0.5), rr(220, 420), 0.7, 0.12);
    }
  }
  function woods(o, len, bright, low) {
    nz(o, 0.004, len, 0.42, 0.02, len * 0.14, 0, 2300 * bright, 380, 0.7, len * 0.16); nz(o, 0.01, len, low * 0.8, 0.03, len * 0.15, 0, 210, 90, 0.8);
    for (let i = 0; i < 46; i++) { const u = rr(0, 1), t = 0.012 + len * 0.55 * Math.pow(u, 1.5), side = rr(0.2, 1), k = (chan ? 1.2 - side : side) * Math.exp(-t / (len * 0.17)); nz(o, t, 0.12, 0.6 * k, rr(0.001, 0.005), rr(0.008, 0.03), 1, rr(900, 2900) * bright * (1 - u * 0.55), rr(500, 1100), 1.1, 0.04); }
  }
  function streets(o, len, bright, low) {
    nz(o, 0.01, len, 0.34, 0.03, len * 0.16, 0, 2100 * bright, 320, 0.7, len * 0.2); nz(o, 0.01, len, low * 0.9, 0.04, len * 0.17, 0, 230, 85, 0.8);
    const base = rr(0.045, 0.06);
    for (let i = 0; i < 9; i++) { const t = base * (1 + i * rr(0.8, 1.15)) + (chan ? rr(0.002, 0.011) : 0), side = i & 1 ? 0.45 : 1, k = (chan ? 1.45 - side : side) * Math.exp(-t / (len * 0.16)); nw(o, t, 0.9, 0.25 * k); nz(o, t, 0.2, 0.95 * k, 0.001, rr(0.014, 0.034), 1, rr(1300, 2600) * bright, rr(500, 900), 0.8, 0.03); }
  }
  const TAIL = { open: [roll, [2, 2.6, 3.2]], wood: [woods, [0.9, 1.2, 1.5]], town: [streets, [1, 1.35, 1.7]] }, TS = { S: [0, 1.25, 0.4], M: [1, 1, 0.75], L: [2, 0.85, 1.05] };
  for (const e in TAIL) for (const s in TS) F.def('t.' + e + '.' + s, { n: G.isQuest ? 1 : 2, ch: 2, dur: TAIL[e][1][TS[s][0]], sr: 22050 }, (o) => TAIL[e][0](o, TAIL[e][1][TS[s][0]], TS[s][1], TS[s][2]));

  /* 스치는 총알: 소리보다 빠른 탄의 '딱' 하는 압력파와 지나가는 바람. 총성보다 먼저 들린다. 권총탄처럼 느린 탄은 바람 소리(zip)가 크다 */
  F.def('crack', { n: 4, dur: 0.16 }, (o) => {
    nw(o, 0, rr(0.26, 0.4), 1); nz(o, 0, 0.03, 0.9, 0.0002, rr(0.0026, 0.004), 2, 5200, 2600, 0.9); nz(o, 0.0006, 0.06, 0.55, 0.0004, 0.008, 1, rr(3000, 4300), 1500, 1.3);
    er(o, [[rr(0.005, 0.009), 0.3], [rr(0.014, 0.02), 0.16]]); nz(o, 0.004, 0.15, 0.1, 0.004, 0.035, 1, 2600, 900, 1.1);
  });
  F.def('zip', { n: 4, dur: 0.26 }, (o) => { const f = rr(3300, 5200); nz(o, 0, 0.24, 0.9, 0.035, 0.05, 1, f, f * 0.3, 5, 0.09); nz(o, 0, 0.2, 0.35, 0.03, 0.04, 2, 4500, 3000, 0.8); });
  F.def('ric', { n: 4, dur: 0.5 }, (o) => { const f = rr(2400, 4400); nz(o, 0, 0.03, 0.6, 0.0004, 0.004, 2, 5000, 3000, 0.8); tn(o, 0.002, 0.46, 0.5, 0.004, 0.1, f, f * rr(0.42, 0.6), 0.2, 0); tn(o, 0.002, 0.46, 0.2, 0.004, 0.08, f * 1.017, f * 0.5, 0.18, 0); nz(o, 0.002, 0.4, 0.4, 0.006, 0.07, 1, f * 1.3, f * 0.6, 6, 0.16); });

  /* ==== 폭발 ==== */
  F.def('boomN', { n: 3, ch: 2, dur: 1.8, sr: 32000 }, (o) => {
    const j = rr(0.88, 1.12);
    nw(o, 0, 1.6, 1.1); nz(o, 0, 0.05, 1, 0.0002, 0.007, 2, 3600, 1800, 0.7); nz(o, 0.001, 1.2, 1.5, 0.001, 0.12 * j, 0, 6200, 210, 0.8, 0.1); nz(o, 0.004, 1.4, 1, 0.006, 0.2, 1, 620 * j, 160, 0.6, 0.18);
    tn(o, 0.001, 1.4, 1.3, 0.003, 0.24, 130 * j, 29, 0.05, 0); tn(o, 0.03, 0.9, 0.5, 0.02, 0.16, 66, 40, 0.1, 0);
    sat(o, 3.2); er(o, [[0.013 * j, 0.24], [0.037, 0.2], [0.071 * j, 0.15]]);
    ex(o, 0.55); nz(o, 0.002, 1, 0.9, 0.003, 0.11, 1, 900, 330, 0.7, 0.14); gr(o, 0.16, 1.6, 46, 0.09, 900, 5200, 0.006); gr(o, 0.3, 1.7, 12, 0.13, 260, 700, 0.016, 2.2);     // 흙과 돌이 후드득 떨어진다
  });
  F.def('boomF', { n: 3, ch: 2, dur: 3, sr: 16000 }, (o) => {
    for (let i = 0; i < 6; i++) nz(o, i ? rr(0.02, 0.35) : 0, 1.4, i ? rr(0.25, 0.6) : 1, 0.012, rr(0.12, 0.3), 0, 900, 90, 0.8, 0.12);
    tn(o, 0, 1.6, 0.6, 0.01, 0.34, 76 * rr(0.92, 1.1), 34, 0.09, 0); sat(o, 1.8); roll(o, 3, 0.6, 1); ex(o, 0.7); eq(o, 3, 430, 0.5, 6.5); eq(o, 2, 85, 0.7);
  });
  /* 하늘에서 떨어지는 불덩이: 쉬이익 내려오며 낮아지고 커지다가 뚝 끊긴다(그 뒤 폭발음이 이어진다) */
  F.def('meteor', { n: 2, dur: 1.1, sr: 32000 }, (o) => {
    const n = o.length, s = new Float32Array(n);
    nz(s, 0, 1.1, 0.7, 0.002, 9, 1, 2900, 560, 3.2, 0.42); nz(s, 0, 1.1, 0.9, 0.002, 9, 0, 1300, 300, 0.8, 0.5); tn(s, 0, 1.1, 0.16, 0.01, 9, 1750, 420, 0.55, 1); tn(s, 0, 1.1, 0.3, 0.01, 9, 95, 52, 0.4, 1);
    for (let i = 0; i < n; i++) { const u = i / n; o[i] = s[i] * Math.pow(u, 1.7) * (u > 0.94 ? (1 - u) / 0.06 : 1) * (0.8 + 0.2 * Math.sin(i * 0.0021 + Math.sin(i * 0.00071) * 3)); }
  });
  /* 섬광탄 뒤의 귀울림. 귀가 아프지 않게 작고 부드럽게 */
  F.def('ring', { ch: 2, dur: 3.6, sr: 24000 }, (o) => { const d = chan ? 1.004 : 1; tn(o, 0, 3.6, 0.6, 0.05, 1, 2850 * d, 2790 * d, 1.5, 0); tn(o, 0, 3.6, 0.3, 0.08, 0.7, 4120 * d, 4060, 1.5, 0); nz(o, 0, 3.6, 0.22, 0.04, 0.8, 1, 2400, 1500, 1.5); });

  /* ==== 실내 울림의 바탕(합성곱 잔향) ==== 처음 몇 번은 또렷한 벽, 그 뒤는 촘촘한 꼬리. 60 dB 잦아드는 시간: 방 0.35초, 복도·방공호 0.9초, 넓은 홀 1.7초 */
  const IRS = { room: [0.4, 0.052, 9000, 1700, 9, 0.003, 0.016], bunk: [0.95, 0.13, 6000, 1100, 14, 0.004, 0.03], hall: [1.7, 0.25, 7000, 900, 12, 0.012, 0.075] };
  F.IRS = ['room', 'bunk', 'hall'];
  for (const k of F.IRS) {
    const R = IRS[k];
    F.def('IR.' + k, { ch: 2, dur: R[0], raw: true, loop: true, sr: 32000 }, (o) => {
      for (let i = 0; i < R[4]; i++) { const q = (rr(R[5], R[6]) * SR) | 0; o[q] += rr(0.35, 0.8) * (rr(0, 1) < 0.5 ? -1 : 1) * (chan && i % 2 ? 0.6 : 1); }
      if (k === 'bunk') for (let i = 0; i < 11; i++) { const t = 0.0137 * (i + 1); nz(o, t, 0.03, 0.8 * Math.exp(-i * 0.24), 0.0004, 0.0016, 1, 2400, 1500, 1.4); }      // 마주 보는 두 벽 사이를 오가는 파르르 떨림
      nz(o, R[5], R[0], 0.85, 0.006, R[1], 0, R[2], R[3], 0.7, R[0] * 0.3); nz(o, R[5], R[0], 0.35, 0.01, R[1] * 1.5, 0, 700, 300, 0.7);
      eq(o, 2, 110, 0.7); const n = o.length; for (let i = 0; i < 400; i++) o[n - 1 - i] *= i / 400;
    });
  }
})();
