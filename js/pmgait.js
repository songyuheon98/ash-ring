/* 잿빛 고리 · pmgait — 서기와 걸음(G.PM.gait). 몸 전체의 바탕 자세를 정한다.
   생각의 차례: ① 발 둘을 월드에 놓는다(디딘 발은 못 박히고, 뜬 발은 다음 디딜 자리로 난다) ② 골반의 높이·흔들림·돌기 ③ 가슴·머리 ④ 다리 IK ⑤ 팔 흔들기.
   걸음 한 바퀴(ph 0~1): 0은 오른발이 닿는 순간, 0.5는 왼발이 닿는 순간. 디딤 몫 β는 걸을 때 0.6 남짓(두 발이 함께 닿는 때가 있다), 뛸 때 0.25~0.35(두 발이 다 뜨는 때가 있다).
   뜬 발의 길(prog·hgt·pit 표)은 걷기 1.4·뛰기 3.3·전력 6.5 m/s의 엉덩이·무릎·발목 각 곡선에서 한 번 셈해 둔다. 곡선은 이 게임을 위해 손으로 적은 값이다.
   다른 켜가 쓰는 값(m.g): phase(걸음의 자리 0~1) sway(골반이 옆으로 간 m, +는 왼쪽) bob(골반이 오르내린 m) mv(움직이는 정도 0~1) rk(뛰는 정도) cr(앉은 정도) rd(싸울 태세) hipYaw(골반이 가슴에 견줘 돌아간 라디안) land(착지로 눌린 m) eff(숨찬 정도) */
(function () {
  'use strict';
  const G = window.G, RIG = G.RIG, PM = G.PM, V3 = THREE.Vector3, Q4 = THREE.Quaternion, PI = Math.PI, TAU = PI * 2, D = PI / 180;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt, exp = Math.exp;
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), c1 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), mix = (a, b, k) => a + (b - a) * k, fr = (x) => x - Math.floor(x), ss = (x) => { x = c1(x); return x * x * (3 - 2 * x); }, kO = (r, dt) => 1 - exp(-r * dt), ang = (a) => { a = (a + PI) % TAU; return (a < 0 ? a + TAU : a) - PI; };

  /* ───── 1. 각 곡선 → 뜬 발의 길 ───── [걸음의 %, 도] 엉덩이(+ 앞으로), 무릎(+ 굽힘), 발목(+ 발등 쪽) */
  const W = {
    hip: [0, 27, 5, 25.5, 10, 22, 20, 14, 30, 4, 40, -5, 50, -11, 55, -9.5, 60, -2, 65, 9, 70, 18, 75, 25, 80, 30, 85, 32, 90, 31.5, 95, 29],
    kn: [0, 4, 5, 11, 10, 17, 15, 18, 20, 16, 30, 9, 40, 5, 45, 7, 50, 13, 55, 25, 60, 41, 65, 55, 70, 61, 75, 58, 80, 47, 85, 30, 90, 14, 95, 4.5],
    an: [0, 1, 5, -4, 10, -2, 20, 4, 30, 8, 40, 10, 46, 9, 50, 4, 55, -7, 60, -17, 65, -14, 70, -6, 75, -1, 80, 1.5, 90, 1.5]
  }, R = {
    hip: [0, 34, 6, 32, 13, 24, 20, 14, 27, 1, 33, -11, 39, -14, 46, -7, 52, 7, 58, 21, 64, 34, 70, 42, 76, 46, 82, 45, 88, 41, 94, 36],
    kn: [0, 15, 6, 31, 13, 42, 20, 39, 27, 28, 34, 18, 40, 25, 46, 43, 52, 65, 58, 84, 64, 92, 70, 90, 76, 78, 82, 57, 88, 33, 94, 16],
    an: [0, 5, 6, 12, 13, 21, 20, 20, 27, 4, 34, -19, 40, -20, 48, -11, 60, -1, 75, 4, 90, 6]
  }, S = {
    hip: [0, 40, 6, 31, 12, 18, 17, 5, 22, -12, 28, -20, 34, -16, 41, 4, 48, 27, 55, 46, 61, 58, 67, 65, 73, 67, 79, 63, 85, 56, 92, 47],
    kn: [0, 20, 6, 32, 12, 35, 18, 27, 25, 18, 31, 32, 37, 58, 43, 85, 49, 106, 55, 117, 61, 116, 67, 104, 73, 86, 79, 63, 85, 41, 92, 24],
    an: [0, 2, 6, 14, 12, 18, 18, 6, 25, -20, 31, -21, 40, -12, 55, 0, 75, 6, 92, 5]
  };
  const NT = 32;
  function curve(l) {                                           // 듬성듬성한 점 → 매끈한 주기 곡선(1000칸)
    const n = l.length / 2, a = new Float64Array(1000), b = new Float64Array(1000);
    for (let k = 0; k < 1000; k++) { const x = k / 10; let i = n - 1; while (i > 0 && l[i * 2] > x) i--; const j = (i + 1) % n, x0 = l[i * 2], x1 = j ? l[j * 2] : 100; a[k] = mix(l[i * 2 + 1], l[j * 2 + 1], (x - x0) / (x1 - x0)); }
    for (let r = 0; r < 3; r++) { for (let k = 0; k < 1000; k++) { let s = 0; for (let d = -14; d <= 14; d++) s += a[(k + d + 1000) % 1000]; b[k] = s / 29; } a.set(b); }
    return (p) => { const x = fr(p) * 1000, i = x | 0; return mix(a[i], a[(i + 1) % 1000], x - i); };
  }
  function table(c, v, f, beta, y0, amp, pm) {
    const hip = curve(c.hip), kn = curve(c.kn), an = curve(c.an), J = RIG.BUILD[1], X = [], Y = [], P = [];
    for (let k = 0; k <= NT; k++) { const p = beta + (1 - beta) * k / NT, h = hip(p) * D, s = h - kn(p) * D; X.push(v * (p - beta) / f + J.TH * sin(h) + J.ANK * sin(s)); Y.push(y0 + amp * cos(TAU * 2 * (p - pm)) - J.TH * cos(h) - J.ANK * cos(s)); P.push(-s - an(p) * D); }
    const o = { prog: new Float64Array(NT + 2), hgt: new Float64Array(NT + 2), pit: new Float64Array(NT + 2) };
    for (let k = 0; k <= NT + 1; k++) { const i = min(k, NT); o.prog[k] = 1 - (1 - (X[i] - X[0]) / (X[NT] - X[0])) * (1 - 0.72 * ss((i / NT - 0.62) / 0.38));      // 닿기 직전에는 발을 되당겨 땅과 빠르기를 맞춘다
      o.hgt[k] = (Y[i] - mix(Y[0], Y[NT], i / NT)) * (1 - 0.6 * ss((i / NT - 0.62) / 0.38)); o.pit[k] = P[i]; } return o;
  }
  const TB = [table(W, 1.4, 0.95, 0.6, -0.03, 0.022, 0.3), table(R, 3.3, 1.4, 0.31, -0.03, 0.036, 0.41), table(S, 6.5, 1.78, 0.22, -0.04, 0.026, 0.38)];
  const look = (a, t) => { t = t < 0 ? 0 : t > 1 ? NT : t * NT; const i = t | 0; return a[i] + (a[i + 1] - a[i]) * (t - i); };

  /* ───── 2. 빠르기마다의 치수 ───── [빠르기, 1초에 몇 바퀴, 디딤 몫, 디딜 때 발이 몸 앞에 있는 거리, 골반 낮춤, 오르내림] */
  const PW = [[0.2, 0.55, 0.7, 0.1, -0.012, 0.004], [0.7, 0.72, 0.655, 0.22, -0.016, 0.008], [1.4, 0.95, 0.605, 0.375, -0.027, 0.021], [2, 1.18, 0.575, 0.44, -0.04, 0.026], [2.6, 1.4, 0.55, 0.47, -0.05, 0.026]];
  const PR = [[1.8, 1.26, 0.37, 0.19, -0.03, 0.03], [2.4, 1.32, 0.34, 0.24, -0.03, 0.034], [3.3, 1.4, 0.31, 0.28, -0.034, 0.036], [4.5, 1.5, 0.26, 0.31, -0.038, 0.032], [5.5, 1.62, 0.24, 0.32, -0.043, 0.029], [6.5, 1.78, 0.222, 0.325, -0.046, 0.026], [7.5, 1.92, 0.212, 0.33, -0.048, 0.024]];
  const pw = new Float64Array(6), pr = new Float64Array(6);
  function row(T, v, o) { let i = 0; while (i < T.length - 2 && T[i + 1][0] < v) i++; const a = T[i], b = T[i + 1], k = c1((v - a[0]) / (b[0] - a[0])); for (let j = 1; j < 6; j++) o[j] = a[j] + (b[j] - a[j]) * k; }

  /* 오일러(YXZ) → 사원수, 쓰레기 없이 */
  function eq(q, x, y, z) { const a = cos(x / 2), b = cos(y / 2), c = cos(z / 2), d = sin(x / 2), e = sin(y / 2), f = sin(z / 2); return q.set(d * b * c + a * e * f, a * e * c - d * b * f, a * b * f - d * e * c, a * b * c + d * e * f); }

  /* ───── 3. 발 ───── p: 바닥의 기준점(편 발의 발목 바로 아래, 월드), yaw 발끝이 향하는 쪽(월드), gp·gr 땅의 기울기(앞이 높으면 +, 왼쪽이 높으면 +), pit 구른 각(+ 뒤꿈치가 듦) */
  function foot() { return { p: new V3(), yaw: 0, gp: 0, gr: 0, pit: 0, toe: 0, sw: false, st: 0, t: 0, t0: 0, dur: 0.4, from: new V3(), fpit: 0, fyaw: 0, fgy: 0, fgp: 0, fgr: 0, to: new V3(), tyaw: 0, tgp: 0, tgr: 0, ty: 0, q: 0, lp: 0, last: new V3(), off: new V3(), ov: new V3(), sv: new V3(), rv: new V3(), flt: false, off0: new V3(), stk: 0, ax: 0, az: 0, ak: 0, stair: 0, goal: 0, dp: 0, dp0: 0, step: 0, up: 0, cut: false, u: 0, air: new V3() }; }
  const TOEMAX = 55 * D, BZ = 0.135, HZ = 0.066;
  let of = 0, ou = 0;
  /* 발이 구른 각 → 기준점에서 발목까지(of 앞으로, ou 위로): 뒤꿈치·발볼·발가락 끝을 차례로 축 삼아 돈다 */
  function roll(a) {
    if (a <= 0) { const c = cos(a), s = sin(a); of = -HZ + HZ * c + 0.09 * s; ou = -HZ * s + 0.09 * c; return; }
    const c = cos(a), s = sin(a); let jx = BZ, jy = 0.028; if (a > TOEMAX) { const e = a - TOEMAX; jx = BZ + 0.065 - 0.065 * cos(e) + 0.028 * sin(e); jy = 0.065 * sin(e) + 0.028 * cos(e); }
    of = jx - BZ * c + 0.062 * s; ou = jy + BZ * s + 0.062 * c;
  }
  const _a = new V3(), _b = new V3(), _c = new V3(), _p = new V3(), _q = new Q4(), _r = new Q4(), _e = new Q4(), _e3 = new V3();
  /* 디딘 발의 발목(월드). pos: 기준점, 땅의 기울기 gp만큼 눕힌 틀에서 */
  function ankle(out, pos, yaw, gp, a, sc) { roll(a); const cg = cos(gp), sg = sin(gp), h = (of * cg - ou * sg) * sc; return out.set(pos.x + sin(yaw) * h, pos.y + (of * sg + ou * cg) * sc, pos.z + cos(yaw) * h); }

  /* 디딜 자리의 땅을 잰다: 뒤꿈치·가운데·발볼·옆. 한 켠만 높으면 층계로 보고 디딤판 위로 옮긴다. f.to·f.ty·f.tgp·f.tgr을 채운다 */
  const fl = (x, z, y) => PM.ground(x, z, y - 0.6);
  /* 지금 선 곳에서 디딜 곳까지 땅을 한 뼘씩 따라가 그곳의 높이를 안다(층계·비탈에서 한 걸음 앞은 반 미터 넘게 높거나 낮다) */
  /* 내리막에서만 무릎을 더 굽힌다. 층계(기울기 0.6 넘음)는 뺀다 */ const dnK = (s) => 0.05 + (s < 0 ? 0.19 * max(0, min(1, (0.75 + s) / 0.15)) : 0);
  function along(x0, z0, y, x1, z1) { const n = min(8, Math.ceil(sqrt((x1 - x0) ** 2 + (z1 - z0) ** 2) / 0.24)); for (let i = 1; i <= n; i++) y = PM.ground(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, y); return y; }
  const TR = new Float64Array(13);
  function place(f, y, sc) {
    const sx = sin(f.tyaw), sz = cos(f.tyaw), Y = y + 0.6, at = (d) => fl(f.to.x + sx * d * sc, f.to.z + sz * d * sc, Y), hh = at(-0.055), h0 = at(0), hb = at(0.13), d = hb - hh;
    f.tgr = 0; f.stair = 0;
    if (abs(d) > 0.05 * sc && (abs(h0 - hh) < 0.02 || abs(h0 - hb) < 0.02) && abs(d) < 0.7) {      // 층계(끊긴 높이)
      f.stair = d; for (let k = 0; k < 13; k++) TR[k] = at(-0.15 + 0.045 * k);
      let bk = -1, bc = 9; for (let k = 0; k < 8; k++) { const e = -0.09 + 0.045 * k, h = TR[k + 4], cost = abs(e - 0.02) + (abs(TR[k] - h) > 0.03 ? 0.3 : 0) + (TR[k + 1] === h ? 0 : 0.2) + (TR[k + 5] - h > 0.05 ? 0.5 : 0) + abs(h - (d > 0 ? hb : hb)) * 0.8; if (cost < bc) { bc = cost; bk = k; } }
      const s = (-0.09 + 0.045 * bk) * sc; f.ax = f.to.x + sx * s; f.az = f.to.z + sz * s; f.ty = TR[bk + 4]; f.tgp = 0; return;
    }
    const s = cl(d / (0.185 * sc), -1, 1); f.tgp = Math.atan(s); f.ty = hh + d * 0.3; const hs = fl(f.to.x + sz * 0.09 * sc, f.to.z - sx * 0.09 * sc, Y) - f.ty; if (abs(hs) < 0.1 * sc) f.tgr = Math.atan(hs / (0.09 * sc)) * 0.9;
  }

  /* ───── 4. 처음 ───── */
  function begin(p, m) {
    const g = m.g, r = m.rnd; if (g.f) return g;
    Object.assign(g, { f: [foot(), foot()], phase: r(1), sway: 0, bob: 0, mv: 0, go: false, rk: 0, run: false, bk: 0, back: false, cr: 0, rd: 0, hy: 0, pyw: 0, cyw: 0, gy: 0, px: 0, pz: 0, wt: 0.5, wv: 0, wf: r(2) > 0.5 ? 1 : 0, wT: 2 + r(3) * 6, jx: r(4), jz: r(5), settle: 0, wx: 0, wz: 0, ax: 0, az: 0, air: 0, fall: 0, ly: 0, lv: 0, land: 0, eff: 0, vs: 0, bo: 0, phd: 0, qt: 0, idle: r(10) < 0.45 ? 0 : 1 + ((r(21) * 4.99) | 0), ia: [0, 0], iv: [0, 0], ik: [0, 0], crv: 0, low: 0, flo: 0, br: r(6) * TAU, lk: 0, lkv: 0, lkT: 0, lp: 0, lpT: 0, lkt: r(7) * 3, hipYaw: 0, ph0: 0, beta: 0.6, yo: 0, lead: 0, wasAir: false,
      af: 0, aa: 0, ab: 8, at: 14, ae: 16, aea: 0, alg: 0, leanF: 0, leanS: 0, hx: 0, seq: 1 + ((r(8) * 997) | 0),
      P: { cad: 0.96 + r(11) * 0.08, arm: 0.85 + r(12) * 0.3, el: (r(13) - 0.5) * 12, out: (r(14) - 0.5) * 6, wide: 0.9 + r(15) * 0.25, lean: (r(16) - 0.5) * 3 * D, sway: 0.8 + r(17) * 0.5, asym: (r(18) - 0.5) * 0.16, hip: 0.85 + r(19) * 0.35, slouch: (r(20) - 0.4) * 3 * D } });
    return g;
  }
  const rnd = (g) => { g.seq = (g.seq * 1103 + 12345) % 1048573; return g.seq / 1048573; };      // 사람마다 이어지는 흐트러짐

  /* 서 있을 때 발이 놓일 자리(뿌리 틀). 느긋하면 한 다리에 기대고, 싸울 태세면 왼발이 앞, 앉으면 앞뒤로 벌린다 */
  let hx = 0, hz = 0, hw = 0, hp = 0;
  function home(g, i) {
    const s = i ? 1 : -1, w = g.wf === i, rd = g.rd, cr = g.cr, P = g.P;
    let x = w ? 0.084 : 0.125 + 0.035 * g.jx, z = w ? -0.012 : 0.02 + 0.075 * g.jz, y = (w ? 7 : 16 + 9 * g.jx) + P.out, k = 0; x *= P.wide;
    x = mix(x, i ? 0.125 : 0.135, rd); z = mix(z, i ? 0.13 : -0.13, rd); y = mix(y, i ? 5 : 33, rd);
    x = mix(x, i ? 0.13 : 0.15, cr); z = mix(z, i ? 0.17 : -0.2, cr); y = mix(y, i ? 8 : 24, cr); if (!i) k = 0.72 * cr;
    hx = x * s; hz = z; hw = y * D * s; hp = k;
  }
  function lift(f, st) { f.sw = true; f.st = st; f.t = 0; f.t0 = 0; f.ak = 0; f.stair = 0; f.from.copy(f.last); f.fpit = f.pit; f.fyaw = f.yaw; f.fgy = f.p.y; f.fgp = f.gp; f.fgr = f.gr; f.q = 0; f.to.copy(f.p); f.ty = f.p.y; f.tyaw = f.yaw; f.tgp = f.gp; f.tgr = f.gr; f.off0.copy(f.off); f.off.set(0, 0, 0); f.dp0 = f.dp; f.dp = 0; }
  /* 남은 어긋남만큼 발을 살짝 든다: 바닥에 붙은 채 끌리지 않고 작은 걸음으로 보인다 */
  const heave = (f, sc) => min(0.07, 0.3 * max(0, sqrt(f.off.x * f.off.x + f.off.z * f.off.z) - 0.03)) * sc;
  function plant(f) { f.sw = false; f.p.set(f.to.x, f.ty, f.to.z); f.yaw = f.tyaw; f.gp = f.tgp; f.gr = f.tgr; f.cut = true; f.u = 0; }

  /* 걸음의 자리를 건너뛸 때: 발은 바로, 몸통과 팔은 천천히 따라온다 */
  function jumpTo(g, x) { g.phd += x - g.phase; g.phd -= Math.round(g.phd); g.phase = x; }
  function reset(p, m, g) {
    const r = p.root.position; g.pyw = g.cyw = m.ry; g.gy = r.y; g.wx = g.wz = g.ax = g.az = 0; g.go = false; g.mv = 0; g.ly = g.lv = 0; g.air = 0; g.pw = 0; g.rs = r.y;
    for (let i = 0; i < 2; i++) { const f = g.f[i]; home(g, i); f.to.set(r.x + (m.c * hx + m.n * hz) * m.sc, r.y, r.z + (-m.n * hx + m.c * hz) * m.sc); f.tyaw = m.ry + hw; place(f, r.y, m.sc); plant(f); f.pit = hp; f.cut = false; f.off.set(0, 0, 0); f.dp = 0; ankle(f.last, f.p, f.yaw, f.gp, f.pit, m.sc); f.t = 1; }
  }

  /* ───── 5. 한 프레임 ───── */
  function gait(p, m, s, dt) {
    const g = begin(p, m), T = p.T, sex = p.sex ? 1 : 0, J = RIG.BUILD[sex], sc = m.sc, r = p.root.position, P = g.P, ry = m.ry, c = m.c, n = m.n, L = J.TH + J.ANK, F = g.f;
    if (m.jump || g.f[0].last.lengthSq() === 0) reset(p, m, g);
    const vx = m.vx / sc, vz = m.vz / sc, v = sqrt(vx * vx + vz * vz), aim = !!s.aim, arm = !!s.weapon && !p.bare, air = (!!s.air || m.drop) && m.air > 0;

    /* 뿌리가 한 프레임에 훌쩍 오르내렸다(턱 위로 올려놓음 따위): 뜬 발과 디딘 발의 기억도 같이 옮긴다 */
    if (!m.jump && !air && abs(m.dy) > 0.34) for (const f of F) { f.last.y += m.dy; f.from.y += m.dy; f.fgy += m.dy; f.ty += m.dy; f.p.y += m.dy; f.goal += m.dy; g.gy += 0; f.q = 0; if (!f.sw) f.p.y = PM.ground(f.p.x, f.p.z, r.y); }
    /* 월드에서 본 속도와 가속도(몸을 돌리는 것과 섞이지 않게) */
    const wx = c * m.vx + n * m.vz, wz = -n * m.vx + c * m.vz; if (!m.jump) { const k = kO(9, dt); g.ax += ((wx - g.wx) / dt - g.ax) * k; g.az += ((wz - g.wz) / dt - g.az) * k; } g.wx = wx; g.wz = wz;
    const al = sqrt(g.ax * g.ax + g.az * g.az), am = al > 9 ? 9 / al : 1, ax = (c * g.ax - n * g.az) * am, az = (n * g.ax + c * g.az) * am;

    /* 큰 상태들을 매끈하게 */
    { const w = 13, h = min(dt, 0.04); g.crv += (w * w * ((s.crouch ? 1 : 0) - g.cr) - 2 * 0.95 * w * g.crv) * h; g.cr = cl(g.cr + g.crv * h, 0, 1.02); if (g.cr < 0.0005 && !s.crouch) g.cr = g.crv = 0; } g.rd += ((aim ? 1 : arm ? 0.55 : 0) - g.rd) * kO(6, dt);
    if (g.run ? v < 2.15 : v > 2.45) g.run = !g.run; if (g.cr > 0.5 && v < 3.2) g.run = false; g.rk += ((g.run ? 1 : 0) - g.rk) * kO(9, dt);
    const vd = -(g.ax * wx + g.az * wz) / (sqrt(wx * wx + wz * wz) + 0.01), halt = vd > 3.5 && v < 1.6 && v * v / (2 * vd) < 0.1, go = !halt && (g.go ? v > 0.22 : v > 0.38); g.mv += ((go ? 1 : 0) - g.mv) * kO(go ? 11 : 8, dt); g.eff += (c1((v - 2.6) / 3.4) - g.eff) * kO(v > 3 ? 0.35 : 0.12, dt);
    const rk = g.rk, cr = g.cr, mv = g.mv, sk = c1((v - 3.3) / 3.2), rd = g.rd * (1 - mv);
    /* 나아가는 쪽 δ: 앞이면 골반과 발이 그쪽으로 돌고, 뒤로 갈 때는 거꾸로 돈다 */
    const dl = v > 0.15 ? Math.atan2(vx, vz) : 0, ad = abs(dl); if (go) { if (g.back ? ad < 80 * D : ad > 116 * D) g.back = !g.back; } else g.back = false;
    g.bk += ((g.back ? 1 : 0) - g.bk) * kO(10, dt); const bk = g.bk, df = g.back ? ang(dl + PI) : dl, hyT = go ? cl(df * 0.8, -58 * D, 58 * D) : 0; g.hy += (hyT - g.hy) * kO(9, dt);
    const ex = v > 0.2 ? abs(sin(dl - g.hy)) * mv : 0;            // 발끝과 나아가는 쪽이 어긋난 만큼(옆걸음)

    /* 걸음의 치수 */
    g.vs += (v - g.vs) * (v > g.vs ? 1 : kO(3.2, dt)); row(PW, max(v, min(g.vs, 2)), pw); row(PR, max(v, min(g.vs, 4)), pr); const cw = pw[1], cr2 = pr[1]; row(PW, v, pw); row(PR, v, pr); pw[1] = cw; pr[1] = cr2; let f0 = mix(pw[1], pr[1], rk) * P.cad, beta = mix(pw[2], pr[2], rk), fw = mix(pw[3], pr[3], rk), yb = mix(pw[4], pr[4], rk), ya = mix(pw[5], pr[5], rk);
    f0 *= 1 + 0.26 * bk + 0.12 * ex + 0.26 * cr; fw *= 1 - 0.2 * ex * (1 - bk) - 0.16 * cr - 0.14 * bk; beta += 0.03 * cr * (1 - rk); ya *= 1 - 0.45 * cr - 0.25 * ex - 0.4 * bk; const slope = g.sl || 0; f0 *= 1 + 0.25 * abs(slope); fw *= 1 - 0.25 * abs(slope);
    g.beta = beta; const crY = mix(0.31, 0.2, mv) * cr; g.landY = J.HIP + yb - crY + ya * cos(TAU * 2 * mix(0.3, beta / 2 + 0.25, rk)) - dnK(slope) * abs(slope); g.reach = L * mix(0.9965, 0.989, rk);

    /* 공중에 뜸 ↔ 착지 */
    if (air) { if (!g.wasAir) { g.wasAir = true; g.fall = 0; g.lead = F[0].sw || (!F[1].sw && fr(g.phase) > 0.3 && fr(g.phase) < 0.8) ? 0 : 1; for (const f of F) { PM.toRoot(p, m, f.last, f.air); f.fpit = f.pit; f.sw = true; } } g.fall = min(g.fall, m.dy / dt); }
    else if (g.wasAir) {
      g.wasAir = false; const hit = max(0, -g.fall); g.lv -= min(4.6, hit * 0.56); g.hard = c1((hit - 4) / 5);
      for (let i = 0; i < 2; i++) { const f = F[i]; f.to.copy(f.last); f.tyaw = f.yaw; place(f, r.y, sc); if (abs(f.ty - r.y) > 0.5) f.ty = r.y; f.to.y = 0; roll(f.pit); f.to.x -= sin(f.yaw) * of * sc; f.to.z -= cos(f.yaw) * of * sc; plant(f); f.u = 0.2; f.t = 1; }
      if (go) jumpTo(g, g.lead ? 0.5 + beta * 0.5 : beta * 0.5); g.settle = 1; g.gy = r.y;
    }
    g.air += ((air ? 1 : 0) - g.air) * kO(air ? 16 : 14, dt); if (g.air < 0.002) g.air = 0;
    { const w = 10.5 - 3.2 * (g.hard || 0); g.lv += (-w * w * g.ly - 2 * 0.82 * w * g.lv) * dt; g.ly += g.lv * dt; if (g.ly < -0.46) { g.ly = -0.46; g.lv = 0; } g.land = max(0, -g.ly); }

    if (!air) {
      if (go !== g.go) {
        g.go = go;
        if (go) {                                                 // 출발: 몸무게를 싣지 않은 발, 또는 뒤에 남은 발부터 든다
          let i = F[0].sw ? 0 : F[1].sw ? 1 : -1; if (i < 0) { const d = (f) => (f.p.x - r.x) * wx + (f.p.z - r.z) * wz, k = d(F[0]) - d(F[1]); i = abs(k) > 0.05 * v ? (k < 0 ? 0 : 1) : g.wt > 0.5 ? 0 : 1; jumpTo(g, fr(beta - 0.035 + (i ? 0.5 : 0))); }
          else { const f = F[i], t = min(0.8, f.t); jumpTo(g, fr(beta + (1 - beta) * t + (i ? 0.5 : 0))); f.st = 0; f.q = 0; f.ak = 0; f.stair = 0; f.goal = f.ty; f.t = f.t0 = t; f.from.copy(f.last); f.fpit = f.pit; f.fyaw = f.yaw; }
        } else { g.settle = 1; for (const f of F) if (f.sw) { f.st = 1; f.off.set(0, 0, 0); f.ov.set(0, 0, 0); f.from.copy(f.last); f.fpit = f.pit; f.fyaw = f.yaw; f.t = f.t0 = 0; f.dur = 0.25; f.up = 0.012; } if (g.wt > 0.5) g.wf = 1; else g.wf = 0; }
        for (const f of F) f.cut = true;
      }
      if (go) walk(p, m, g, dt, v, vx, vz, f0, beta, fw, rk, sk, cr, bk, ex); else stand(p, m, s, g, dt);
    }
    /* 발마다: 지금의 발목 자리와 구른 각 */
    for (let i = 0; i < 2; i++) {
      const f = F[i], sg = i ? 1 : -1; let a = 0, toe = 0.06;
      if (air || (g.wasAir && 0)) { flyFoot(p, m, g, f, i, v, dt); continue; }
      if (f.sw) {
        const t = f.t, top = r.y + (0.5 + 0.3 * rk) * sc; if (f.from.y > top) f.from.y = top;      // 높은 데서 내려선 발이 엉덩이보다 위에 남지 않게
        if (f.st) { const e = ss(t); a = mix(f.fpit, f.lp, ss(t * 1.15)) + 0.34 * sin(PI * min(1, t * 1.5)) * (1 - t) * min(1, f.up * 14); f.to.y = f.ty; ankle(_b, f.to, f.tyaw, f.tgp, f.lp, sc); _a.lerpVectors(f.from, _b, e); const dy = f.ty - f.fgy; _a.y += (f.up * sin(PI * t) + abs(dy) * 0.3 * sin(PI * t) + (dy > 0 ? dy * (ss(t / 0.6) - e) : dy * (ss((t - 0.35) / 0.65) - e))) * 1; f.yaw = f.fyaw + ang(f.tyaw - f.fyaw) * e; }
        else {
          const A = swing(t, rk, sk, bk), k = f.t0 > 0 ? (A.prog - A.p0(f.t0, rk, sk, bk)) / (1 - A.q0) : A.prog, lk = f.t0 > 0 ? (1 - t) / (1 - f.t0) : 0, hk = (1 - 0.42 * cr) * (1 - 0.35 * ex) * (1 - 0.35 * bk) * mix(0.75 + 0.25 * c1(v / 1.4), 1, rk);
          const inn = f.t0 > 0 ? A.pt0 : A.pit0; a = (A.pit * mix(1, 0.6, max(ex, cr * 0.8))) + (f.fpit - inn * mix(1, 0.6, max(ex, cr * 0.8))) * (f.t0 > 0 ? lk * lk : (1 - t) * (1 - t)) + (f.lp - A.pit1 * mix(1, 0.6, max(ex, cr * 0.8))) * t * t;
          _p.set(f.to.x, f.ty, f.to.z); ankle(_b, _p, f.tyaw, f.tgp, f.lp, sc); _a.lerpVectors(f.from, _b, k); const dy = f.ty - f.fgy, sr = f.stk * (1 - 0.8 * rk), by = mix(cl(k, 0, 1), dy > 0 ? ss(t / 0.62) : ss((t - 0.12) / 0.82), sr);      // 비탈에서는 땅을 따라, 층계에서는 단을 먼저 넘고
          _a.y = f.from.y + (_b.y - f.from.y - dy) * t + dy * by + (A.hgt - (f.t0 > 0 ? A.h0 * lk : 0)) * hk * sc + (dy > 0 ? 0.24 : -0.1) * abs(dy) * sr * sin(PI * t);
          const bul = (mix(0.012, 0.045, rk) + 0.03 * cr) * sg * sin(PI * t) * sc, hh = ry + g.hy; _a.x += cos(hh) * bul; _a.z -= sin(hh) * bul; f.yaw = f.fyaw + ang(f.tyaw - f.fyaw) * ss(t * 1.1); toe = mix(min(TOEMAX, max(0, f.fpit)) * 0.7, 0.1 + 0.1 * (1 - rk), c1(t * 5));
        }
        f.gp = mix(f.fgp, f.tgp, t); f.gr = mix(f.fgr, f.tgr, t);
      } else {
        if (abs(f.p.y - r.y) > 0.2) { const h = PM.ground(f.p.x, f.p.z, r.y, 0.55); if (h > f.p.y + 0.05) { f.p.y = h; f.cut = true; } }      // 뿌리가 턱 위로 올라선 뒤에도 디딘 발이 바닥 밑에 남지 않게
        if (go) a = stance(f.u, f.lp, rk, sk, bk, ex, cr); else { home(g, i); a = f.pit + (hp - f.pit) * kO(11, dt); }
        _p.copy(f.p); ankle(_a, _p, f.yaw, f.gp, a, sc);
      }
      if (f.cut) { f.cut = false; f.off.subVectors(f.last, _a); f.dp = go || f.sw ? f.pit - a : 0; if (!f.sw && abs(f.dp) > 0.001) { ankle(_b, _p, f.yaw, f.gp, a + f.dp, sc); f.off.subVectors(f.last, _b); } f.off.y -= heave(f, sc); const l = f.off.length(); if (l <= f.step || l > 1.2) { f.off.set(0, 0, 0); f.ov.set(0, 0, 0); } else if (!f.sw) f.ov.copy(f.sv).multiplyScalar(0.7); }      // 발이 어차피 한 프레임에 갈 만큼은 튄 것이 아니다
      else { f.dp *= exp(-16 * dt); if (f.off.lengthSq() + f.ov.lengthSq() > 1e-8) { const w = f.sw ? 15 : 24, k = exp(-w * dt); _e3.copy(f.ov).addScaledVector(f.off, w); f.off.addScaledVector(_e3, dt).multiplyScalar(k); f.ov.addScaledVector(_e3, -w * dt).multiplyScalar(k); } }      // 임계 감쇠: 어긋난 만큼을 넘치지 않고 푼다
      if (abs(f.dp) > 0.0005) { a += f.dp; if (!f.sw) ankle(_a, _p, f.yaw, f.gp, a, sc); }
      _a.add(f.off); _a.y += heave(f, sc);
      if (f.sw && g.pw) { const hi = max(g.pw - (0.5 - 0.1 * rk - 0.2 * cr) * sc, f.ty + 0.1 * sc); if (_a.y > hi) _a.y = hi; }      // 발이 엉덩이 바로 아래까지 올라오면 무릎이 갈 곳을 잃는다
      if (f.sw) {                                                 // 뜬 발의 빠르기(몸에 견준)가 갑자기 바뀌면 어긋난 만큼을 남겨 두었다가 천천히 푼다
        _b.subVectors(_a, f.last); _b.x -= m.dx; _b.z -= m.dz; _b.multiplyScalar(1 / dt).sub(f.rv); const e = _b.length(), lm = 3.1 * min(3, dt * 60); if (e > lm && !m.jump) { _b.multiplyScalar((1 - lm / e) * dt); f.off.sub(_b); _a.sub(_b); }
        const dx = _a.x - r.x, dz = _a.z - r.z, d = sqrt(dx * dx + dz * dz), M = 0.86 * sc; if (d > M) { const q = M / d - 1; _a.x += dx * q; _a.z += dz * q; f.off.x += dx * q; f.off.z += dz * q; } const l = f.off.length(); if (l > 0.6) f.off.multiplyScalar(0.6 / l);      // 다리보다 멀리 갈 수는 없다
      }
      f.sv.subVectors(_a, f.last).multiplyScalar(1 / dt); f.rv.set(f.sv.x - m.dx / dt, f.sv.y, f.sv.z - m.dz / dt); f.pit = a; if (!f.sw) toe = min(TOEMAX, max(0, a)); f.toe += (toe - f.toe) * (f.sw ? kO(30, dt) : 1); f.step = min(0.09, f.last.distanceTo(_a)); f.last.copy(_a); PM.toRoot(p, m, _a, T.A[i]);
    }
    body(p, m, s, g, dt, { v: v, vx: vx, vz: vz, ax: ax, az: az, go: go, aim: aim, arm: arm, air: air, ya: ya, yb: yb, ex: ex, sk: sk, dl: dl }, T, J, sex, L);
  }

  /* 뜬 발의 표를 빠르기로 섞는다. 뒤로 걸을 때는 거꾸로 읽는다(뒷걸음은 앞걸음을 거꾸로 돌린 것과 거의 같다) */
  const A = { prog: 0, hgt: 0, pit: 0, pit0: 0, pit1: 0, q0: 0, h0: 0, pt0: 0, p0: null };
  function tb(k, t, rk, sk) { const a = look(TB[0][k], t); if (rk < 0.001) return a; const b = look(TB[1][k], t), e = sk > 0 ? b + (look(TB[2][k], t) - b) * sk : b; return a + (e - a) * rk; }
  function swing(t, rk, sk, bk) {
    A.prog = tb('prog', t, rk, sk); A.hgt = tb('hgt', t, rk, sk); A.pit = tb('pit', t, rk, sk); A.pit0 = tb('pit', 0, rk, sk); A.pit1 = tb('pit', 1, rk, sk);
    if (bk > 0.001) { A.prog = mix(A.prog, 1 - tb('prog', 1 - t, rk, sk), bk); A.hgt = mix(A.hgt, tb('hgt', 1 - t, rk, sk), bk); A.pit = mix(A.pit, tb('pit', 1 - t, rk, sk) * 0.55, bk); const x = A.pit0; A.pit0 = mix(A.pit0, A.pit1 * 0.55, bk); A.pit1 = mix(A.pit1, x * 0.55, bk); }
    return A;
  }
  A.p0 = (t0, rk, sk, bk) => { const a = A.prog, h = A.hgt, q = A.pit, x = A.pit0, y = A.pit1; swing(t0, rk, sk, bk); A.q0 = min(0.95, A.prog); A.h0 = A.hgt; A.pt0 = A.pit; A.prog = a; A.hgt = h; A.pit = q; A.pit0 = x; A.pit1 = y; return A.q0; };
  /* 디딘 발이 구르는 각: 뒤꿈치 → 온 발 → 뒤꿈치 들기 → 발가락으로 밀기. 뒷걸음은 앞꿈치가 먼저 닿고 뒤꿈치가 나중에 뜬다 */
  function stance(u, lp, rk, sk, bk, ex, cr) {
    const u1 = mix(0.15, 0.2, rk), u2 = mix(0.61, mix(0.42, 0.36, sk), rk), k = 1 - 0.45 * max(ex, 0.7 * cr); let x = c1((u - u2) / (1 - u2)); x = x * x * (1.35 - 0.35 * x); const a = lp * (1 - ss(u / u1)) + x * mix(63, mix(50, 56, sk), rk) * D * k;
    if (bk < 0.001) return a; const y = c1((u - 0.8) / 0.2), b = lp * (1 - ss(u / 0.3)) - 0.2 * y * y * (1 - rk); return mix(a, b, bk);
  }
  const strike = (v, rk, sk, bk, ex, cr) => mix(mix(-(8 + 11 * c1(v / 1.5)) * (1 - 0.8 * cr) * (1 - 0.7 * ex), mix(-5, 7, sk), rk), mix(24, 20, rk), bk) * D;

  /* 걸음의 자리를 나아가게 하고 발을 들고 딛는다 */
  function walk(p, m, g, dt, v, vx, vz, f0, beta, fw, rk, sk, cr, bk, ex) {
    const F = g.f, r = p.root.position, sc = m.sc, ry = m.ry, P = g.P; let over = 0;
    for (let i = 0; i < 2; i++) { const f = F[i]; if (!f.sw) { const d = sqrt((f.p.x - r.x) ** 2 + (f.p.z - r.z) ** 2) / sc; if ((f.p.x - r.x) * g.wx + (f.p.z - r.z) * g.wz < 0.1 || d > 0.7) over = max(over, d - (0.6 + 0.02 * rk)); } }
    g.bo += (min(1.8, 14 * max(0, over)) + min(3, 30 * g.flo) - g.bo) * kO(18, dt); g.flo = 0; g.phase = fr(g.phase + min(f0 * dt * (1 + g.bo), f0 * dt + 0.06));
    const V = sqrt(g.wx * g.wx + g.wz * g.wz) || 1, hh = ry + g.hy, lx = cos(hh), lz = -sin(hh), wd = (mix(0.05, 0.022, rk) * P.wide + 0.075 * ex + 0.055 * cr) * sc, lp = strike(v, rk, sk, bk, ex, cr);
    for (let i = 0; i < 2; i++) {
      const f = F[i], sg = i ? 1 : -1, q = fr(g.phase + i * 0.5);
      if (q < beta) { if (f.sw && f.t > 0.45) { if (f.q < 4) target(1); { ankle(_b, _a.set(f.to.x, f.ty, f.to.z), f.tyaw, f.tgp, f.lp, sc); const dx = f.last.x - _b.x, dz = f.last.z - _b.z, d = sqrt(dx * dx + dz * dz), e = d - f.step - 0.012; if (e > 0) { f.to.x += dx * e / d; f.to.z += dz * e / d; const o = f.ty; place(f, r.y, sc); if (abs(f.ty - o) > 0.3) f.ty = o; } } plant(f); } if (!f.sw) f.u = q / beta; else f.t = min(1, f.t + dt * 2); }
      else if (!f.sw) { lift(f, 0); const a = max(f.pit, stance(1, f.lp, rk, sk, bk, ex, cr) + f.dp0); f.fpit = a; ankle(f.from, f.p, f.yaw, f.gp, a, sc); f.from.add(f.off0); const t = (q - beta) / (1 - beta); if (t > 0.14 || f.flt) { f.from.copy(f.last); f.fpit = f.pit; f.t = f.t0 = min(0.6, t); } }      // 마지막까지 구른 자리에서 떠난다
      if (f.sw && q >= beta) f.t = max(f.t, min(1, (q - beta) / (1 - beta)));
      if (f.sw && f.t < 0.86) target(f.t);
      if (f.sw) { const w = ang(f.tyaw - f.fyaw); if (abs(w) > 1.5) f.fyaw = f.tyaw - (w > 0 ? 1.5 : -1.5); }      // 몸이 빨리 돌면 뜬 발의 처음 방향도 데려간다: 반 바퀴 넘게 벌어지면 발과 무릎이 한순간에 뒤집힌다
      if (!f.sw) { const ex0 = f.p.x - r.x, ez0 = f.p.z - r.z, d0 = sqrt(ex0 * ex0 + ez0 * ez0); if (d0 > 0.95 * sc) { f.p.x = r.x + ex0 / d0 * 0.95 * sc; f.p.z = r.z + ez0 / d0 * 0.95 * sc; } const tw = ang(f.yaw - ry - g.hy); if (abs(tw) > 0.8) f.yaw = ry + g.hy + (tw > 0 ? 0.8 : -0.8); }
      function target(t) {
        const reachT = V * (1 - t) * (1 - beta) / f0, rise = cl((f.ty - g.gy) / sc * fw * sc / (reachT + fw * sc), -0.4, 0.5), hy = g.landY - 0.105 - 0.5 * rise, /* rise: 딛는 순간의 뿌리에 견준 높이(그때까지 뿌리도 오르내린다) */ fwd = min(fw, max(rise < 0 ? 0.5 * fw : 0, sqrt(max(0.02, g.reach * g.reach - hy * hy)) + (lp < 0 ? 0.03 : -0.02))); const Tr = (1 - t) * (1 - beta) / f0, k = min(1, Tr * 3), aX = cl(g.ax, -7, 7), aZ = cl(g.az, -7, 7), qx = g.wx + aX * 0.07, qz = g.wz + aZ * 0.07, Vq = sqrt(qx * qx + qz * qz) || 1, gx = r.x + (qx + 0.5 * aX * Tr * k) * Tr, gz = r.z + (qz + 0.5 * aZ * Tr * k) * Tr;
        const dec = -(g.ax * g.wx + g.az * g.wz) / V; let lim = 9; if (dec > 2) lim = Vq * Vq / (2 * dec) + 0.15; let ux = qx + aX * Tr * 0.6, uz = qz + aZ * Tr * 0.6; const U = sqrt(ux * ux + uz * uz) || 1; ux /= U; uz /= U;
        if (lim < Vq * Tr + fwd * sc) { const e = lim; f.to.x = r.x + g.wx / V * e + lx * sg * wd; f.to.z = r.z + g.wz / V * e + lz * sg * wd; } else { f.to.x = gx + ux * fwd * sc + lx * sg * wd - aX * 0.016 * sc; f.to.z = gz + uz * fwd * sc + lz * sg * wd - aZ * 0.016 * sc; } f.tyaw = ry + g.hy + m.yr * Tr * 0.4 * (ex < 0.5 ? 1 : 0) + sg * (mix(7, 4, rk) + 7 * cr + P.out * 0.6) * D; f.lp = lp;
        const z = t < 0.35 ? 1 : t < 0.65 ? 2 : t < 0.8 ? 3 : 4; if (f.q !== z) { f.q = z; const oy = f.ty; if (f.ak < 0.5 || (f.to.x - f.ax) ** 2 + (f.to.z - f.az) ** 2 > 0.03) { place(f, along(r.x, r.z, r.y, f.to.x, f.to.z), sc); if (!f.stair) f.ak = 0; else if (z > 1) f.ak = max(f.ak, 0.01); } f.goal = f.ty; f.ty = z === 1 ? f.ty : oy; if (f.stair) f.lp = lp * 0.2; g.sl = mix(g.sl || 0, cl((f.goal - f.fgy) / max(0.3, U * 0.5 / f0), -0.6, 0.6), 0.6); } f.ty += (f.goal - f.ty) * (t > 0.99 ? 1 : kO(22, dt)); { const h = abs(f.goal - f.fgy), e = sqrt((f.to.x - f.p.x) ** 2 + (f.to.z - f.p.z) ** 2) + 0.05; f.stk += (c1(h / (0.1 * sc)) * (1 - c1(2 * abs(Math.tan(f.tgp)) * e / (h + 0.001))) - f.stk) * kO(14, dt); } if (f.stair) f.lp = lp * 0.2; if (f.ak > 0) { f.ak = min(1, f.ak + dt * f0 / (1 - beta) * 3.2); const e = ss(f.ak); f.to.x = mix(f.to.x, f.ax, e); f.to.z = mix(f.to.z, f.az, e); }
      }
    }
    g.wt = 0.5 - 0.5 * sin(TAU * (g.phase - 0.05)); g.wv = 0;
  }

  /* 서 있기: 무게를 옮겨 싣고, 발이 제자리에서 벗어나거나 몸이 돌아가면 한 발씩 옮겨 딛는다 */
  function stand(p, m, s, g, dt) {
    const F = g.f, r = p.root.position, sc = m.sc, ry = m.ry, yr = abs(m.yr);
    if (g.rd < 0.4 && g.cr < 0.4 && yr < 0.2 && (g.wT -= dt) < 0) { g.wT = 4.5 + rnd(g) * 9; g.wf = 1 - g.wf; g.jx = rnd(g); g.jz = rnd(g); if (rnd(g) < 0.6) g.settle = 0.6; g.idle = rnd(g) < 0.45 ? 0 : 1 + ((rnd(g) * 4.99) | 0); }
    let busy = F[0].sw || F[1].sw, best = -1, bd = 0;
    for (let i = 0; i < 2; i++) {
      const f = F[i]; home(g, i); const X = r.x + (m.c * hx + m.n * hz) * sc, Z = r.z + (-m.n * hx + m.c * hz) * sc, Y = ry + hw;
      if (f.sw) {
        f.t = min(1, f.t + dt / f.dur);
        if (f.t < 0.8) { f.to.x = X; f.to.z = Z; f.tyaw = Y + cl(m.yr * 0.12, -0.3, 0.3); f.lp = hp; const z = f.t < 0.5 ? 1 : 2; if (f.q !== z) { f.q = z; place(f, r.y, sc); if (f.stair) f.ak = 1; else f.ak = 0; } if (f.ak) { f.to.x = f.ax; f.to.z = f.az; } }
        if (f.t >= 1) { plant(f); }
      } else {
        const d = sqrt((X - f.p.x) ** 2 + (Z - f.p.z) ** 2) / sc, w = ang(Y - f.yaw), a = abs(w), e = d / 0.1 + a / 0.5 + (m.yr * (i ? 1 : -1) > 0.4 ? 0.35 : 0) + (g.settle && (g.wt > 0.5) !== !!i ? 0.2 : 0), need = d > 0.1 || a > 0.5 || (g.settle > 0 && (d > 0.035 || a > 0.16));
        if (need && e > bd && g.air < 0.1) { bd = e; best = i; f.nd = d; f.nw = a; }
        if (a > 1.05) f.yaw = Y - (w > 0 ? 1.05 : -1.05);      // 발목이 더는 못 비틀리면 앞꿈치로 돈다
      }
    }
    if (best >= 0 && !busy && g.land < 0.09) { const f = F[best]; lift(f, 1); home(g, best); f.lp = hp; f.dur = cl(0.44 - 0.055 * min(3, yr) - 0.16 * c1(f.nd - 0.2) - (g.rd > 0.8 ? 0.06 : 0), 0.22, 0.44); f.up = 0.018 + 0.1 * min(0.5, f.nd) + 0.018 * min(1.5, f.nw); f.q = 0; }
    else if (best < 0 && !busy) g.settle = 0;
    const l = 1 - max(g.rd, g.cr), tw = F[0].sw ? 0.86 : F[1].sw ? 0.14 : best === 0 ? 0.8 : best === 1 ? 0.2 : mix(0.5, g.wf ? 0.85 : 0.15, l) - 0.06 * g.cr, w = F[0].sw || F[1].sw || best >= 0 ? 9 : 4.2;
    g.wv += (w * w * (tw - g.wt) - 2 * w * g.wv) * dt; g.wt += g.wv * dt; g.sl = 0;
  }

  /* 공중의 다리(뿌리 틀): 박차고 오를 때는 길게, 꼭대기에서 당기고, 내려올 때 발을 아래로 뻗어 땅을 맞는다 */
  function flyFoot(p, m, g, f, i, v, dt) {
    const J = RIG.BUILD[p.sex ? 1 : 0], t = m.air, vy = m.vy, up = c1(vy / 2.5), dn = c1(-vy / 3.5), mid = 1 - max(up, dn), run = c1((v - 1) / 2.5), ld = g.lead === i; let h, k, a;
    h = mix(6 * up + 34 * mid + 24 * dn, ld ? 52 * up + 56 * mid + 30 * dn : -16 * up + 4 * mid + 16 * dn, run); k = mix(12 * up + 58 * mid + 30 * dn, ld ? 62 * up + 66 * mid + 26 * dn : 34 * up + 58 * mid + 32 * dn, run); a = mix(-32 * up - 12 * mid - 14 * dn, ld ? -4 * up - 4 * mid - 6 * dn : -30 * up - 18 * mid - 14 * dn, run);
    h *= D; k *= D; a *= D; const s = i ? 1 : -1, z = J.TH * sin(h) + J.ANK * sin(h - k) - 0.03, y = J.HIP - J.TH * cos(h) - J.ANK * cos(h - k), e = ss(t / 0.2), r = p.root.position;
    _a.set(s * (0.1 + 0.03 * (1 - run)), y, z); _a.lerpVectors(f.air, _a, e); const pt = -(h - k) - a, gr = ((G.standAt || G.floorAt)(r.x, r.z, r.y) - r.y) / m.sc; f.pit = mix(f.fpit, pt, e); roll(max(0, f.pit)); _a.y = max(_a.y, gr + ou);
    f.toe += (0.15 - f.toe) * kO(14, dt); f.gp *= exp(-10 * dt); f.gr *= exp(-10 * dt); f.yaw = m.ry + ang(f.yaw - m.ry) * exp(-9 * dt) + 0; p.T.A[i].copy(_a); PM.toWorld(p, m, _a, f.last); f.t = 1;
  }

  /* 무릎이 한순간에 뒤집히지 않는다: 무릎이 향하는 쪽(_a)은 엉덩이와 발목을 잇는 줄 둘레로 1초에 14라디안까지만 돈다(턱을 디디느라 발이 높이 들려 다리가 앞으로 누울 때) */
  const _n = new V3(), _k = new V3(), _x = new V3();
  function knee(f, T, i, dt, now) {
    _n.subVectors(T.A[i], T.H[i]).normalize(); _b.copy(_a).addScaledVector(_n, -_a.dot(_n)); const lb = _b.length(), o = f.kn || (f.kn = new V3()); if (lb > 1e-3) _b.multiplyScalar(1 / lb);
    _k.copy(o).addScaledVector(_n, -o.dot(_n)); const lk = _k.length(); if (now || lk < 0.05) { if (lb > 1e-3) o.copy(_b); return; }
    _k.multiplyScalar(1 / lk); if (lb < 1e-3) { _a.copy(_k); o.copy(_k); return; }
    const an = Math.atan2(_x.crossVectors(_k, _b).dot(_n), _k.dot(_b)), mx = 14 * dt; if (abs(an) > mx) _a.copy(_k).applyAxisAngle(_n, an > 0 ? mx : -mx); else _a.copy(_b); o.copy(_a);
  }

  /* ───── 6. 골반·가슴·머리·다리·팔 ───── */
  function body(p, m, s, g, dt, o, T, J, sex, L) {
    const F = g.f, P = g.P, sc = m.sc, r = p.root.position, ry = m.ry, mv = g.mv * (1 - g.air), rk = g.rk, sk = o.sk, cr = g.cr, bk = g.bk, beta = g.beta, ph = (g.phd *= exp(-6 * dt), g.phase - g.phd), v = o.v, idle = 1 - g.mv, now = m.t;
    const sp = sin(TAU * ph), wk = 1 - rk, calm = idle * (1 - cr) * (1 - g.rd) * (1 - g.air), W2 = (g.wt - 0.5) * 2;

    /* 땅의 높이: 몸 아래를 지나는 발의 땅을 잇는다. 층계에서 뿌리가 한 단씩 튀어도 골반은 매끈하게 오른다 */
    let gy;
    if (o.air) gy = r.y; else if (o.go) { const c0 = mix(0.29, beta * 0.48, rk); gy = 0; for (let i = 0; i < 2; i++) { const f = F[i], q = fr(g.phase + i * 0.5), w = 0.5 + 0.5 * cos(TAU * (q - c0)); gy += w * (f.sw ? (q > c0 + 0.5 || f.t > 0.6 ? f.ty : f.fgy) : f.p.y); } } else { const a = F[0].sw ? F[1].p.y : F[0].p.y, b = F[1].sw ? F[0].p.y : F[1].p.y; gy = mix(a, b, g.wt); gy = mix(gy, min(a, b), 0.4); }
    /* 층계를 뛰어오를 때: 발만 따라가면 골반이 디딤판에 잠기고, 낮은 골반이 다시 발을 낮춘다. 뿌리가 오르는 길을 고르게 편 높이(g.rs)를 벗어나지 않는다 */
    if (o.air || !(abs(r.y - g.rs) < 1)) g.rs = r.y; else g.rs += (r.y - g.rs) * kO(20, dt);
    if (o.go) gy = cl(gy, mix(r.y - 0.3, g.rs - 0.06, g.mv), mix(r.y + 0.3, g.rs + 0.14, g.mv)); else gy = cl(gy, r.y - 0.3, r.y + 0.3); if (o.air) g.gy = gy; else g.gy += (gy - g.gy) * kO(o.go ? 26 : 9, dt);

    /* 골반 높이 */
    const pm = mix(0.3, beta / 2 + 0.255, rk), osc = o.ya * cos(TAU * 2 * (ph - pm)) * mv; g.bob = osc;
    let y = J.HIP + (g.gy - r.y) / sc + o.yb * mv + osc - 0.006 * idle - 0.03 * g.rd * idle * (1 - cr) - mix(0.31, 0.2, g.mv) * cr + g.ly - dnK(g.sl || 0) * abs(g.sl || 0) * mv - 0.02 * o.ex * mv - 0.02 * bk * mv;

    /* 골반이 놓이는 자리: 걸을 때는 뿌리 위에서 디딘 다리 쪽으로 조금, 설 때는 무게를 실은 발 쪽으로 */
    const sw = -mix(0.021, 0.007, rk) * P.sway * (1 - 0.3 * o.ex) * sin(TAU * (ph - 0.05)) * mv; let tx = 0, tz = -0.05 * cr - 0.02 * rk * mv;
    if (!o.go && !o.air) { PM.toRoot(p, m, F[0].sw ? F[0].last : F[0].p, _a); PM.toRoot(p, m, F[1].sw ? F[1].last : F[1].p, _b); tx = cl(mix(_a.x, _b.x, g.wt) * mix(0.72, 0.9, g.rd), -0.2, 0.2); tz = cl(mix(_a.z, _b.z, mix(g.wt, 0.5, 0.35)) * 0.9 + 0.005, -0.24, 0.24) - 0.04 * cr; }
    { const k = kO(o.go ? 8 : 10, dt); g.px += (tx - g.px) * k; g.pz += (tz - g.pz) * k; }
    /* 몸을 기울인다: 빠를수록 앞으로, 가속하는 쪽으로, 도는 쪽으로 */
    const lf = (mix(2 * c1(v / 1.2), mix(7, 13.5, sk), rk) * D * (1 - 0.9 * bk) * (1 - 0.45 * o.ex) + P.lean * 0.6) * mv, ux = v > 0.2 ? o.vx / v : 0, uz = v > 0.2 ? o.vz / v : 1, us = mix(1, -0.25, bk);
    const LF = lf * mix(1, max(0.2, uz * us), 0.8) + cl(o.az * 0.022, -0.16, 0.24) + (g.sl || 0) * 0.28 * mix(1, -1, bk) * mv, LS = lf * ux * 0.45 + cl(o.ax * 0.032, -0.27, 0.27); { const k = kO(9, dt); g.leanF += (LF - g.leanF) * k; g.leanS += (LS - g.leanS) * k; }
    const px = g.px + sw + g.leanS * 0.06, pz = g.pz - 0.06 * g.leanF; g.sway = sw;

    /* 골반의 방향: 다리를 내미는 쪽 엉덩이가 앞으로, 뜬 다리 쪽이 처진다 */
    const rot = mix(5.2 * c1(v / 1.3), mix(6, 8.5, sk), rk) * D * P.hip * mv * (1 - 0.5 * o.ex) * mix(1, -0.7, bk), rotY = rot * cos(TAU * (ph + 0.07 * rk)), obl = -mix(3.8, 4.6, rk) * D * P.hip * mv * (1 - 0.3 * cr) * sin(TAU * (ph + mix(0.11, 0.08, rk))) * (0.4 + 0.6 * c1(v / 1.2));
    let pyT; if (o.go) pyT = ry + g.hy; else if (o.air) pyT = ry; else { const a = (ang((F[0].sw ? F[0].tyaw : F[0].yaw) - ry) + ang((F[1].sw ? F[1].tyaw : F[1].yaw) - ry)) / 2; home(g, 0); const b = hw; home(g, 1); pyT = ry + cl((a - (b + hw) / 2) * 0.75, -0.75, 0.75) + mix(P.asym * 0.5 - 0.09 * W2 * calm, -0.3, max(g.rd, 0.7 * cr) * (cr > 0.5 ? 0.8 : 1)) * 1; }
    g.pyw += ang(pyT - g.pyw) * kO(o.go ? 12 : 8, dt); let py = cl(ang(g.pyw - ry), -1.05, 1.05); g.pyw = ry + py; g.hipYaw = py;
    const brk = 0.25 + 0.42 * g.eff, B = (g.br = (g.br + dt * brk * TAU) % TAU), breath = 0.5 - 0.5 * cos(B + 0.45 * sin(B)); T.breath = breath;
    const ptch = (0.5 * mix(1.5, 4.5, rk) + cr * 17 + 24 * g.land) * D + 0.016 * cos(TAU * 2 * (ph - 0.1)) * mv * (0.4 + rk);
    eq(_r, g.leanF * 0.7, 0, -g.leanS * 0.85); eq(_q, ptch, py + rotY, obl + W2 * 6 * D * calm); T.pq.multiplyQuaternions(_r, _q);

    /* 가슴: 골반과 반대로 돌아 팔을 흔든다. 겨누는 쪽(뿌리 앞)을 지킨다 */
    const tw = o.arm ? 0.45 : 1, crot = -mix(5 * c1(v / 1.4), mix(9, 14, sk), rk) * D * mv * tw * (1 - 0.4 * o.ex) * mix(1, -0.7, bk) * cos(TAU * (ph + mix(-0.02, 0.05, rk)));
    g.cyw += ang(ry - g.cyw) * kO(o.aim ? 40 : 13, dt); let cy = cl(ang(g.cyw - ry), -0.6, 0.6); g.cyw = ry + cy;
    gaze(s, g, o, dt, idle, cr); const cyaw = cy + py * 0.14 * (o.aim ? 0 : 1) + crot + g.lk * 0.22 * (o.arm ? 0.4 : 1) * (o.aim ? 0 : 1);
    const cp = P.slouch * (1 - 0.6 * mv) + 0.025 + (mix(1.5 * mv, mix(3.5, 5, sk), rk) * mv + cr * 32) * D + 0.42 * g.land * 2.2 - breath * (0.012 + 0.016 * g.eff) + 0.02 * cos(TAU * 2 * (ph - mix(0.08, beta * 0.6, rk))) * mv * (0.4 + rk), croll = -0.42 * obl - W2 * 3.4 * D * calm;
    eq(_r, g.leanF, 0, -g.leanS); eq(_q, cp, cyaw, croll); T.cq.multiplyQuaternions(_r, _q);
    /* 머리는 흔들리지 않는다: 눈높이의 수평을 지키고, 기울 때만 조금 따라 기운다 */
    eq(T.hq, g.hpS + 0.1 * g.leanF, g.lk + cy * 0.25, -0.22 * g.leanS - 0.15 * croll + g.lk * 0.03); T.no.set(0, 0, 0);

    /* 디딘 다리가 닿는 만큼만 골반을 둔다: 먼저 뒤꿈치를 들고, 그래도 모자라면 골반을 낮춘다 */
    T.pel.set(px, y, pz); RIG.trunk(T, sex); const Lm = L - 0.0022; let low = 0;
    for (let i = 0; i < 2 && !o.air; i++) {
      const f = F[i], w = f.sw ? ss((f.t - 0.88) / 0.12) : 1; if (w <= 0) continue; let a = T.A[i], h = T.H[i], need = 0;
      for (let k = 0; k < 4; k++) { const dx = h.x - a.x, dz = h.z - a.z; need = h.y - (a.y + sqrt(max(0.04, Lm * Lm - dx * dx - dz * dz))); if (need <= 0.0005 || f.sw || (a.x - h.x) * sin(f.yaw - ry) + (a.z - h.z) * cos(f.yaw - ry) > 0.04 || f.pit < -0.02 && f.u < 0.3 || f.pit > 1.4 || bk > 0.6) break; const e = min(0.25, need / 0.15); f.pit += e; ankle(_a, f.p, f.yaw, f.gp, f.pit, sc); _a.add(f.off); PM.toRoot(p, m, _a, a); f.last.copy(_a); f.toe = min(TOEMAX, max(0, f.pit)); }
      if (need > 0) low = max(low, need * w);
    }
    if (o.go) { const lm = 0.08 + 0.25 * abs(g.sl || 0); if (low > lm) { g.flo = low - lm; low = lm; } } g.low = low = max(low, g.low * exp(-(o.go ? 13 : 8) * dt)); if (low > 0.0003) { T.pel.y -= low; RIG.trunk(T, sex); }
    g.py = T.pel.y; g.pw = r.y + T.pel.y * sc;

    /* 어깨: 숨과 달리기로 조금 오르고, 팔이 나가는 쪽 어깨가 앞으로 */
    P1.v = v; armsOf(g, o, dt, mv, rk, sk, cr, breath);
    for (let i = 0; i < 2; i++) {
      const sg = i ? 1 : -1, f = F[i]; if (f.sw || o.air) { const a = T.A[i], h = T.H[i], w = o.air ? 1 : ss(f.t / 0.1) * ss((1 - f.t) / 0.1), d = a.distanceTo(h), m0 = 0.93 * L; if (d > m0 && w > 0) { const e = m0 + 0.055 * L * (1 - exp((m0 - d) / (0.055 * L))); a.lerpVectors(h, a, 1 + (e / d - 1) * w); } }      // 뜬 다리는 끝까지 펴지지 않는다
      const yl = ang(f.yaw - ry), kt = cl(ang(yl - py), -1.15, 1.15) * 0.8, kd = 14 * dt; f.kd = f.kd === undefined || m.jump ? kt : f.kd + cl(kt - f.kd, -kd, kd); const ky = py + f.kd + sg * 0.12 * cr; eq(T.ftq[i], f.pit - f.gp, yl, f.gr); T.toe[i] = f.toe; _c.copy(T.A[i]); _a.set(sin(ky), 0, cos(ky)); knee(f, T, i, dt, m.jump); RIG.leg(T, i, _a, sex); f.flt = false; if (!f.sw && _c.distanceTo(T.A[i]) > 0.01) { f.flt = true; PM.toWorld(p, m, T.A[i], f.last); }      // 다리가 모자라 발이 끌려 올라왔으면 그 자리에서 이어 간다
     
      const q = fr(ph + i * 0.5), sway = -cos(TAU * (q - g.alg)), el = -cos(TAU * (q - g.alg - 0.07)), as = 1 + P.asym * sg, mvA = mv, fx = g.af + g.aa * as * sway * mvA * mix(1, -0.6, bk), fwd = 0.5 + 0.5 * sway;
      const id = calm * (0.8 * sin(now * 0.7 + i * 2.1) + 1.4 * W2 * sg), up = 0.006 * breath + 0.012 * rk * mv + 0.02 * cr * 0.5; _b.set(sg * -0.004 * g.air, up, 0.012 * rk * mv * sway).applyQuaternion(T.cq); T.S[i].add(_b);
      armFK(T, i, J, sex, fx + id - (o.az * 0.9) * (1 - rk), g.ab + (1 - fwd) * 3 * rk * mv + 2 * abs(id) + (o.ax * sg > 0 ? 0 : 1.1 * min(5, abs(o.ax))), g.at + (3 + 5 * rk) * fwd * mv, g.ae + g.aea * el * mvA + 1.5 * id * 0.5, -4 + 8 * rk * sway * mv - 6 * wk * mv * sin(TAU * (q - g.alg)), 0, 0);
    }
    if (!o.arm) { m.grip[0] = m.grip[1] = 'open'; rest(s, g, T, J, sex, dt, calm * (1 - mv), breath); }
    T.pack[0] = 0.05 * rk * mv * cos(TAU * 2 * (ph - pm) + 1.2); T.pack[1] = 0.035 * mv * sin(TAU * (ph - 0.12)) * (0.5 + rk * 0.5); T.speed = v;
  }
  /* 빈손으로 느긋하게 설 때의 손: 0 늘어뜨림, 1 오른손 허리, 2 왼손 허리, 3 두 손 허리, 4 앞주머니 언저리, 5 앞에 모아 쥠. 골반 틀에서 손목 자리[옆, 위, 앞], 손가락 쪽, 손등 쪽, 팔꿈치가 나가는 쪽(모두 왼쪽 기준) */
  const HANDS = [null, { w: [0.232, 0.062, -0.012], d: [-0.42, -0.42, 0.8], b: [0.75, 0.45, 0.42], e: [1, -0.1, -0.75] }, { w: [0.205, -0.004, 0.082], d: [-0.3, -0.86, 0.42], b: [0.72, 0.1, 0.68], e: [0.8, -0.2, -1] }, { w: [0.066, 0.045, 0.185], d: [-0.62, -0.72, 0.1], b: [0.1, 0.35, 0.95], e: [1, -0.5, -0.5] }];
  const WHO = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 2], [3, 3]], _w = new V3(), _d = new V3(), _u = new V3(), _g = new Q4();
  function rest(s, g, T, J, sex, dt, k, breath) {
    const id = WHO[s.idle !== undefined ? s.idle : g.idle] || WHO[0], w = 6; g.qt = k > 0.9 ? g.qt + dt : 0; const ok = k > 0.5 && (s.idle !== undefined || g.qt > 3.5);      // 멈추자마자 손을 허리에 얹지는 않는다
   
    for (let i = 0; i < 2; i++) {
      const want = ok || (g.ik[i] === id[i] && k > 0.5) ? id[i] : 0, sg = i ? 1 : -1; let h = g.ik[i]; if (want !== h && g.ia[i] < 0.03) g.ik[i] = h = want; const to = want === h && h ? 1 : 0, q = to ? w : w * 1.5, dd = min(dt, 0.05);
      g.iv[i] += (q * q * (to - g.ia[i]) - 2 * q * g.iv[i]) * dd; g.ia[i] = cl(g.ia[i] + g.iv[i] * dd, 0, 1); const e = min(ss(g.ia[i]), c1(k * 1.6)), H = HANDS[h]; if (!H || e < 0.002) continue;
      const wide = sex ? 1 : 0.95; _w.set(sg * H.w[0] * wide, H.w[1] + 0.004 * breath, H.w[2] + (h === 3 ? (i ? 0 : 0.028) : 0)).applyQuaternion(T.pq).add(T.pel); _d.set(sg * H.d[0], H.d[1], H.d[2]).applyQuaternion(T.pq); _u.set(sg * H.b[0], H.b[1], H.b[2]).applyQuaternion(T.pq); RIG.handQ(_g, _d, _u);
      _a.addVectors(T.S[i], T.W[i]).multiplyScalar(0.5).sub(T.E[i]).negate().normalize(); _b.set(sg * H.e[0], H.e[1], H.e[2]).normalize(); _a.lerp(_b, e); T.W[i].lerp(_w, e); T.W[i].x += sg * 0.05 * sin(PI * e); T.W[i].z += 0.03 * sin(PI * e); T.hdq[i].slerp(_g, e); RIG.arm(T, i, _a, sex);
    }
  }
  const P1 = { v: 0 };

  /* 팔의 바탕(도): 서면 늘어뜨리고, 걸으면 어깨에서 흔들고, 뛰면 팔꿈치를 직각으로 굽힌다 */
  function armsOf(g, o, dt, mv, rk, sk, cr) {
    const v = o.v, P = g.P, w = mv, k = kO(7, dt), A0 = g.air, ld = min(1, g.land * 4), dn = A0;
    let af = mix(1.5, mix(-3, mix(-12, -5, sk), rk), w), aa = mix(cl(9.5 * v, 6, 20), mix(26, 43, sk), rk) * P.arm, ab = mix(7.2 + P.wide * 1.2, mix(5.8, 12, rk), w), at = mix(29 + P.out, mix(13, 9, rk), w), ae = mix(21 + P.el * 0.6, mix(24 + P.el * 0.6, mix(92, 94, sk) + P.el * 0.8, rk), w), ea = mix(8, mix(13, 18, sk), rk), lg = mix(0.02, -0.09, rk);
    af = mix(af, 24, cr * 0.8); ab = mix(ab, 13, cr); ae = mix(ae, 44, cr * 0.8); aa *= 1 - 0.45 * cr; af += 22 * dn + 16 * ld; ab += 26 * dn + 10 * ld; ae += 26 * dn + 18 * ld; aa *= 1 - 0.8 * dn;
    g.af += (af - g.af) * k; g.aa += (aa - g.aa) * k; g.ab += (ab - g.ab) * k; g.at += (at - g.at) * k; g.ae += (ae - g.ae) * k; g.aea += (ea - g.aea) * k; g.alg += (lg - g.alg) * k;
  }
  /* 각(도)으로 팔을 편다: 앞으로, 옆으로, 안으로 비틀기, 팔꿈치, 손목 셋 */
  function armFK(T, i, J, sex, f, a, t, e, h0, h1, h2) {
    const s = i ? 1 : -1; T.uq[i].copy(T.cq).multiply(eq(_e, 0, 0, s * a * D)).multiply(eq(_e, -f * D, 0, 0)).multiply(eq(_e, 0, -s * t * D, 0)); T.E[i].set(0, -J.AL1, 0).applyQuaternion(T.uq[i]).add(T.S[i]);
    T.fq[i].copy(T.uq[i]).multiply(eq(_e, -max(3, e) * D, 0, 0)); T.W[i].set(0, -J.AL2, 0).applyQuaternion(T.fq[i]).add(T.E[i]); T.hdq[i].copy(T.fq[i]).multiply(eq(_e, 0, -s * h2 * D, 0)).multiply(RIG.REST[sex].handR[i]).multiply(eq(_e, h0 * D, h1 * D, 0));
  }

  /* 눈길: 느긋하면 여기저기 둘러보고(머리가 먼저, 가슴이 조금 따라간다), 돌 때는 머리가 앞선다 */
  function gaze(s, g, o, dt, idle, cr) {
    let ty, tp; const pit = s.pitch || 0;
    if (s.headYaw !== undefined) ty = s.headYaw; else if (o.aim) ty = 0;
    else { if ((g.lkt -= dt) < 0) { const k = rnd(g); g.lkT = k < 0.3 ? 0 : (rnd(g) - 0.5) * 2; g.lkt = 0.9 + rnd(g) * 3.4; g.lpT = (rnd(g) - 0.45) * 0.16; } ty = g.lkT * (s.isBot === false || o.me ? 0.2 : 1) * mix(0.75, 0.22, g.mv) * (1 - 0.35 * cr); }
    if (s.headPitch !== undefined) tp = s.headPitch; else tp = -pit * 0.85 + (o.aim ? 0 : g.lpT * idle + 0.02);
    const w = 7.5; g.lkv += (w * w * (ty - g.lk) - 2 * w * g.lkv) * dt; g.lk = cl(g.lk + g.lkv * dt, -1.35, 1.35); g.hpS = (g.hpS || 0) + (tp - (g.hpS || 0)) * kO(9, dt);
  }

  PM.gait = gait; PM.armFK = armFK; PM.eq = eq;
})();
