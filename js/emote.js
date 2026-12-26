/* 잿빛 고리 · emote — 몸짓 스물세 가지의 자세. 움직임(pmcore.js)이 정한 자세 위에 몸짓 자세를 포개어(들어갈 때 0.3초, 나올 때 0.35초) 뼈에 다시 적는다.
   하나하나가 시간의 함수다: 준비 동작, 무게가 실리는 다리, 머리와 손끝이 조금 늦게 따라오는 것까지 여기서 정한다. 손은 몸짓에 맞는 모양(편 손, 주먹, 가리키는 손)으로 바꿔 끼운다.
   총은 그동안 오른쪽 어깨 너머로 돌려 멘다. 춤 셋은 이 게임을 위해 새로 짠 것이다(돌담을 쌓는 손, 밀려왔다 나가는 물, 재의 고리).
   좌표: 뿌리 틀(발밑이 원점, 앞 +z, 오른쪽 −x). 손은 '바깥쪽이 +'로 적어서 오른손과 왼손이 같은 숫자를 쓴다.
   G.emotePose(av, id, t) t초의 자세를 바로 입힌다 · G.emoteStart(누구, id) · G.emoteStop(누구) · G.emoting(누구) → id 또는 '' */
(function () {
  'use strict';
  /* 캐릭터는 다른 파일이 통째로 바꿀 수 있다. 뼈에 직접 적는 데 쓰는 함수가 하나라도 없으면 OWN이 거짓이 되고, 몸짓은 바뀐 캐릭터의 G.poseAvatar가 아는 이름(s.emote, KIN 표)으로 부탁한다.
     그때도 단추 그림(emoteFig·emoteIcon)은 아래의 몸 치수만으로 그대로 그려진다 */
  const G = window.G, A0 = G.AV || {}, H = G.human || {}, OWN = !!(A0.BN && A0.Pose && A0.applyPose && A0.eq && A0.swingTails && A0.touch && H.Shape && H.merge && H.handGeo && H.skinRGB), LY = !OWN && G.RIG && G.PM && G.PM.lay, NEW = !!LY;      // NEW: 실사 비례의 새 사람(pprig.js): 같은 몸짓을 새 뼈대의 관절 자리로 풀어 pmlay.js로 포갠다
  const EU0 = new THREE.Euler(0, 0, 0, 'YXZ'), two = (F) => [new F(), new F()];
  class Pose0 { constructor() { const V = THREE.Vector3, K = THREE.Quaternion; this.pel = new V(); this.pq = new K(); this.cq = new K(); this.hq = new K(); this.no = new V(); this.ft = two(V); this.fq = two(K); this.kp = two(V); this.gun = new V(); this.gq = new K(); this.hp = two(V); this.hq2 = two(K); this.ep = two(V); } }
  const RJ = NEW ? G.RIG.BUILD[0] : null, A = OWN ? A0 : NEW ? { BN: { hd: [5, 8] }, HIP: RJ.HIP, SPY: RJ.SPY, CHY: RJ.CHY, NECK: RJ.HEAD - RJ.NKD - 0.074, SOLE: RJ.SOLE, TOE: 0.13, TH: RJ.TH, ANK: RJ.ANK, SHO: RJ.SHO, SHX: 0.168, AL1: RJ.AL1, AL2: RJ.AL2, Pose: LY.Pose, eq: (q, x, y, z) => q.setFromEuler(EU0.set(x, y, z, 'YXZ')) } : { BN: { hd: [5, 8] }, HIP: 0.86, SPY: 0.1, CHY: 0.25, NECK: 0.6, SOLE: 0.065, TOE: 0.13, TH: 0.42, ANK: 0.375, SHO: 0.47, SHX: 0.158, AL1: 0.3, AL2: 0.275, Pose: Pose0, eq: (q, x, y, z) => q.setFromEuler(EU0.set(x, y, z, 'YXZ')) };
  const KIN = { hi: 'wave', thanks: 'salute', come: 'come', sit: 'calm', clap: 'clap', no: 'calm', stop: 'stop', ok: 'ok', salute: 'salute', far: 'salute', stretch: 'arms', shrug: 'calm', lace: 'calm', bow: 'salute', point: 'point', warm: 'calm', dust: 'calm', think: 'calm', jump: 'arms', laugh: 'fist', step: 'arms', tide: 'arms', whirl: 'arms' };
  const LOW = G.isQuest, BN = A.BN, HIP = A.HIP, SPY = A.SPY, CHY = A.CHY, NECK = A.NECK, SOLE = A.SOLE, TOE = A.TOE, CH0 = NEW ? 0.25 : CHY, HS = HIP / 0.86, YB = NEW ? -0.004 : -0.012, PI = Math.PI, TAU = PI * 2;
  const V3 = () => new THREE.Vector3(), Q4 = () => new THREE.Quaternion(), clamp = G.clamp, lerp = G.lerp, eq = A.eq, sin = Math.sin, cos = Math.cos;
  const S = (t, a, b) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, env = (t, a, b, c, d) => S(t, a, b) * (1 - S(t, c, d)), frac = (v) => v - Math.floor(v);

  /* ───── 손 모양 ───── 옛 몸(G.human.Shape)이 있을 때만 쓴다. 그 손과 같은 줄 수로 빚어서 살갗 모델의 그 자리에 그대로 갈아 끼운다. c 네 손가락이 굽은 각, x 집게손가락, sp 벌린 정도, th 엄지의 자리들 */
  const TH0 = [[0.03, -0.006, 0.016, 0.0115], [0.052, -0.014, 0.04, 0.0105], [0.056, -0.03, 0.066, 0.0095], [0.045, -0.044, 0.084, 0.0085]];
  const FORM = { open: { c: [0.06, 0.1, 0.08], sp: 0.2, th: [[0.03, -0.004, 0.016, 0.0115], [0.055, -0.008, 0.036, 0.0105], [0.072, -0.012, 0.06, 0.0095], [0.08, -0.014, 0.08, 0.008]] },
    relax: { c: [0.38, 0.5, 0.3], sp: 0.06, th: [[0.03, -0.006, 0.016, 0.0115], [0.05, -0.014, 0.04, 0.0105], [0.055, -0.024, 0.066, 0.0095], [0.05, -0.032, 0.086, 0.0085]] },
    fist: { c: [1.5, 1.55, 1.05], sp: 0, th: [[0.03, -0.006, 0.016, 0.0115], [0.046, -0.022, 0.04, 0.0105], [0.034, -0.045, 0.06, 0.0095], [0.012, -0.052, 0.066, 0.0085]] },
    point: { c: [1.45, 1.5, 1.0], x: [0.03, 0.06, 0.04], sp: 0, th: TH0 } };
  const HC = {}, GLOVE = 0x4d4b44;
  function handArr(kind, left, skin) {
    const key = kind + (left ? 'L' : 'R') + (skin || 0); if (HC[key]) return HC[key];
    const F = FORM[kind], s = new H.Shape(), sc = skin ? H.skinRGB(skin) : null, col = sc || G.hexRGB(GLOVE), kn = sc ? [sc[0] * 0.97, sc[1] * 0.85, sc[2] * 0.85] : col.map((v) => v * 0.45), cf = sc ? (r) => (r >= 5 ? kn : col) : () => col, m = left ? -1 : 1, X = [m, 0, 0], Y = [0, 1, 0], T = (x, y, z) => [x * m, y, z];
    s.mat = sc ? 0 : 3;
    s.tube([[0, 0.001, -0.02, 0.0205, 0.0175], [0, 0, -0.004, 0.0255, 0.0175], [0, -0.002, 0.014, 0.0315, 0.016], [0.002, -0.003, 0.045, 0.038, 0.0145], [0.002, -0.003, 0.078, 0.04, 0.013], [0.001, -0.004, 0.092, 0.034, 0.009]].map((q) => T(q[0], q[1], q[2]).concat([q[3], q[4]])), LOW ? 8 : 10, (r) => (r === 4 ? kn : col), X, { capA: true, capB: true });
    [[0.027, 0.074], [0.009, 0.082], [-0.009, 0.076], [-0.026, 0.06]].forEach((f, k) => {
      const cu = k === 0 && F.x ? F.x : F.c, r = k === 3 ? 0.0078 : 0.009, seg = [0.42, 0.32, 0.26], pts = [[f[0], -0.004, 0.082, r * 1.05]], ab = (1.4 - k) * F.sp * 0.5; let y = -0.004, z = 0.088, a = 0, x = f[0];
      for (let i = 0; i < 3; i++) { a += cu[i] + (cu === F.c ? (k - 1.5) * 0.05 : 0); for (let q = 1; q <= 2; q++) { const l = (f[1] * seg[i]) / 2; z += cos(a) * l * cos(ab); y -= sin(a) * l; x += cos(a) * l * sin(ab) - (f[0] * 0.02); pts.push([x, y, z, r * (1 - 0.07 * (i + q / 2))]); } }
      s.tube(pts.map((q) => T(q[0], q[1], q[2]).concat([q[3]])), LOW ? 5 : 6, cf, Y, { capA: true, capB: true });
    });
    s.tube(F.th.map((q) => T(q[0], q[1], q[2]).concat([q[3]])), LOW ? 5 : 6, cf, Y, { capA: true, capB: true });
    return (HC[key] = arrOf(H.merge([s.arrays()])));
  }
  const arrOf = (g) => ({ pos: g.attributes.position.array, nor: g.attributes.normal.array, col: g.attributes.color.array, sw: g.attributes.sway ? g.attributes.sway.array : null, uv: g.attributes.uv ? g.attributes.uv.array : null });
  const stock = (kind, skin) => { const key = '@' + kind + (skin || 0); return HC[key] || (HC[key] = arrOf(H.merge([H.handGeo(kind, skin ? H.skinRGB(skin) : null).arrays()]))); };
  /* 손 i의 모양을 kind로(''면 총 쥔 손으로 되돌린다). 같은 모양이면 아무 일도 하지 않는다 */
  function setHand(av, i, kind) {
    const b = av.buf; if (!OWN || !b || !av.hlN || !av.skin) return;
    if (av.hsk !== av.skin) { av.hsk = av.skin; av.hs = ['', '']; }
    if (av.hs[i] === kind) return; av.hs[i] = kind;
    const a = kind ? handArr(kind, i === 1, av.handSkin) : stock(i ? (av.pose === 'pistol' ? 'wrap' : 'support') : 'grip', av.handSkin), n = a.pos.length / 3, room = i ? av.hlN : n, at = i ? av.hl0 : av.hl0 - n, keep = b.n; if (n > room || at < 0) return;
    if (i) b.pos.fill(0, at * 3, (at + room) * 3); b.n = at; b.put(a, BN.hd[i], av.bare ? 0.86 : 0.9); b.n = keep; A.touch(av, at, room);
  }

  /* ───── 자세 적는 판 ───── */
  const p = { x: 0, y: 0, z: 0, lift: 0, ry: 0, gx: 0, gy: 0, pr: [0, 0, 0], cr: [0, 0, 0], hr: [0, 0, 0], no: [0, 0, 0], f: [{}, {}], kn: [V3(), V3()], L: [[], []], ln: [0, 0], sh: ['relax', 'relax'], smile: 0, mouth: 0 };
  for (const L of p.L) for (let i = 0; i < 8; i++) L.push({ k: 0, v: null, fr: 'c', e: null });
  const REL = [0.215, -0.055, 0.05, 0.02, -1, 0.2, 1, 0, -0.18], EL = [0.35, -0.5, -0.8];
  function zero() {
    p.x = p.z = p.lift = p.ry = p.gx = p.gy = 0; p.y = YB; p.pr[0] = p.pr[1] = p.pr[2] = p.cr[0] = p.cr[1] = p.cr[2] = p.hr[0] = p.hr[1] = p.hr[2] = p.no[0] = p.no[1] = p.no[2] = 0; p.smile = p.mouth = 0;
    for (let i = 0; i < 2; i++) { const f = p.f[i], s = i ? 1 : -1; f.x = 0.1 * s; f.y = 0; f.z = 0; f.p = 0; f.w = TOE * s; f.a = null; f.free = false; p.kn[i].set(0.1 * s, 0, 1); p.ln[i] = 0; p.sh[i] = 'relax'; }
  }
  /* 손 i를 k만큼 그 자리로: v = [바깥, 위(엉덩이에서), 앞, 손가락이 뻗는 쪽 셋, 손등이 보는 쪽 셋], fr: c 가슴 틀, r 뿌리 틀(높이는 땅에서), h 머리 틀(목에서) */
  function hand(i, k, v, sh, fr, e) { if (k < 0.002) return; const l = p.L[i][Math.min(7, p.ln[i]++)]; l.k = k; l.v = v; l.fr = fr || 'c'; l.e = e || EL; if (sh && k > 0.45) p.sh[i] = sh; }
  const both = (k, v, sh, fr, e) => { hand(0, k, v, sh, fr, e); hand(1, k, v, sh, fr, e); };
  const foot = (i, x, z, y, pt, w) => { const f = p.f[i]; f.x = x; f.z = z; f.y = y || 0; f.p = pt || 0; if (w !== undefined) f.w = w; };
  const add = (a, x, y, z) => { a[0] += x; a[1] += y; a[2] += z; };
  /* 박자마다 놓이는 발: K = [[박자, x, z, 발끝 각], …](마지막 박자가 한 바퀴의 길이). 앞 자리에서 떠나 제 박자에 딛는다 */
  function stepF(i, b, K, up) {
    const n = K.length - 1, len = K[n][0]; b = ((b % len) + len) % len; let j = 0; while (j < n - 1 && K[j + 1][0] <= b) j++;
    const q = K[j], r = K[j + 1], mv = Math.abs(q[1] - r[1]) + Math.abs(q[2] - r[2]) + Math.abs((q[3] || 0) - (r[3] || 0)) > 0.01, sw = Math.min(0.72, r[0] - q[0]), k = mv ? S(b, r[0] - sw, r[0]) : 0, h = sin(k * PI), f = p.f[i]; f.x = lerp(q[1], r[1], k); f.z = lerp(q[2], r[2], k); f.y = h * (up || 0.055); f.p = h * 0.35 * (1 - k); f.w = (i ? TOE : -TOE) + lerp(q[3] || 0, r[3] || 0, k);
  }
  /* 제자리에서 도는 발: 딛고 있는 동안에는 땅에 붙어 있고, 뗄 때에 몸이 돈 만큼 따라간다. ang(박자) 몸의 각 */
  function turnF(i, b, ang, x, per, off) { const u = b / per + off, n = Math.floor(u), k = S(u - n, 0.42, 0.95), a0 = ang((n - off + 0.0) * per), a1 = ang((n + 1 - off) * per), f = p.f[i]; f.x = x; f.a = lerp(a0, a1, k); f.y = sin(k * PI) * 0.05; f.p = sin(k * PI) * 0.25; }

  const _sq = Q4(), _qy = Q4(), _q = Q4(), PS = V3(), PC = V3(), NP = V3(), _p = V3(), _a = V3(), _X = V3(), _Y = V3(), _Z = V3(), MB = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), ID = Q4();
  function dirQ(q, dx, dy, dz, nx, ny, nz) { _Z.set(dx, dy, dz).normalize(); _Y.set(nx, ny, nz); _Y.addScaledVector(_Z, -_Y.dot(_Z)); if (_Y.lengthSq() < 1e-6) _Y.set(0, 0, 1); _Y.normalize(); _X.crossVectors(_Y, _Z); return q.setFromRotationMatrix(MB.makeBasis(_X, _Y, _Z)); }
  /* 판에 적힌 것을 자세 P로 */
  function solve(P) {
    P.pel.set(p.x, HIP + p.y + p.lift, p.z); eq(P.pq, p.pr[0], p.pr[1], p.pr[2]); eq(P.cq, p.cr[0], p.cr[1], p.cr[2]); eq(P.hq, p.hr[0], p.hr[1], p.hr[2]); P.no.set(p.no[0], p.no[1], p.no[2]);
    _sq.copy(P.pq).slerp(P.cq, 0.5); PS.set(0, SPY, 0).applyQuaternion(P.pq).add(P.pel); PC.set(0, CHY - SPY, 0).applyQuaternion(_sq).add(PS); NP.set(0, NECK - CHY, 0.008).applyQuaternion(P.cq).add(PC).add(P.no);
    for (let i = 0; i < 2; i++) {
      const f = p.f[i], s = i ? 1 : -1; P.ft[i].set(f.x, SOLE + f.y + p.lift + Math.max(0, sin(f.p)) * 0.115, f.z + (1 - cos(f.p)) * 0.1 * Math.sign(f.p || 1)); eq(P.fq[i], f.p, f.w, 0); P.kp[i].copy(p.kn[i]);
      if (NEW) { const u = Math.max(0, f.p); P.ft[i].y = SOLE + f.y + p.lift + 0.135 * sin(u) - 0.062 * (1 - cos(u)); P.ft[i].z = f.z + 0.135 * (1 - cos(u)) + 0.062 * sin(u) + (f.p < 0 ? -0.05 * sin(-f.p) : 0); P.toe[i] = f.y < 0.02 ? u : u * 0.3; }
      if (f.a !== null) { _qy.setFromAxisAngle(UP, f.a - p.ry); P.ft[i].applyQuaternion(_qy); P.fq[i].premultiply(_qy); }
      _p.set(REL[0] * s, REL[1] - CH0, REL[2]).applyQuaternion(P.cq).add(PC); dirQ(P.hq2[i], REL[3] * s, REL[4], REL[5], REL[6] * s, REL[7], REL[8]).premultiply(P.cq); P.hp[i].copy(_p); P.ep[i].set(EL[0] * s, EL[1], EL[2]);
      for (let j = 0; j < Math.min(8, p.ln[i]); j++) {
        const l = p.L[i][j], v = l.v; _p.set(v[0] * s, v[1], v[2]); dirQ(_q, v[3] * s, v[4], v[5], v[6] * s, v[7], v[8]);
        if (l.fr === 'c') { _p.y -= CH0; _p.applyQuaternion(P.cq).add(PC); _q.premultiply(P.cq); } else if (l.fr === 'h') { _p.applyQuaternion(P.hq).add(NP); _q.premultiply(P.hq); } else { if (NEW) _p.multiplyScalar(HS); _p.y += p.lift; }
        P.hp[i].lerp(_p, l.k); P.hq2[i].slerp(_q, l.k); _a.set(l.e[0] * s, l.e[1], l.e[2]); P.ep[i].lerp(_a, l.k);
      }
    }
    if (p.ry) { _qy.setFromAxisAngle(UP, p.ry); for (const v of [P.pel, P.no, P.ft[0], P.ft[1], P.kp[0], P.kp[1], P.hp[0], P.hp[1], P.ep[0], P.ep[1]]) v.applyQuaternion(_qy); for (const q of [P.pq, P.cq, P.hq, P.fq[0], P.fq[1], P.hq2[0], P.hq2[1]]) q.premultiply(_qy); }
  }

  /* ───── 몸짓 ───── d 길이(초), loop 멈출 때까지 되풀이, snd(t0, t1, 거리, 쪽) 소리 */
  const E = {
    hi: { d: 2.7, f(t) {      // 무게를 왼다리에 싣고, 팔꿈치부터 손목까지 차례로 흔든다
      const k = env(t, 0, 0.4, 2.15, 2.65), m = env(t, 0.3, 0.5, 1.9, 2.2), w = sin((t - 0.3) * 11.5) * m, w2 = sin((t - 0.38) * 11.5) * m; p.x = 0.032 * k; p.pr[2] = 0.05 * k; add(p.cr, 0, -0.06 * k, -0.05 * k + 0.012 * w); add(p.hr, -0.05 * k, -0.06 * k, -0.13 * k - 0.02 * w);
      hand(0, k, [0.35 + 0.045 * w, 0.79 + 0.012 * m, 0.17, 0.42 * w2 + 0.08, 1, 0.05, 0.06, 0.05, -1], 'open', 'c', [0.9, -0.7, -0.05]); hand(1, k * 0.5, [0.2, -0.02, 0.1, -0.05, -1, 0.35, 1, 0, 0]); foot(0, -0.13, 0.05, 0, 0.12 * k, -0.25); p.smile = k > 0.3 ? 1 : 0; } },
    thanks: { d: 2.8, f(t) {      // 가슴에 손을 얹고 가볍게 숙인다
      const k = env(t, 0, 0.42, 2.25, 2.75), b = env(t, 0.55, 1.05, 1.45, 2.0); p.z = -0.05 * b; p.pr[0] = 0.15 * b; p.cr[0] = 0.42 * b - 0.03 * k; p.hr[0] = 0.62 * b - 0.04 * k; p.cr[1] = 0.05 * k; p.hr[2] = 0.05 * k * (1 - b);
      hand(0, k, [-0.045, 0.335, 0.15, -1, 0.22, 0.12, 0.05, 0.1, 1], 'relax', 'c', [0.75, -0.75, 0.1]); hand(1, k * 0.6, [0.19, -0.03, 0.08, -0.05, -1, 0.3, 1, 0, 0]); p.smile = k > 0.4 ? 1 : 0; } },
    come: { d: 3.0, f(t) {      // 팔을 크게 뻗어 세 번 끌어당긴다. 당길 때마다 몸이 함께 물러난다
      const k = env(t, 0, 0.4, 2.5, 2.95), u = clamp((t - 0.4) / 0.66, 0, 3), g = (0.5 - 0.5 * cos(u * TAU)) * k, v = [lerp(0.27, 0.2, g), lerp(0.5, 0.66, g), lerp(0.44, 0.23, g), lerp(0.1, -0.12, g), lerp(0.25, 1, g), lerp(1, -0.25, g), 0, lerp(-1, 0.05, g), lerp(0.2, 1, g)];
      p.z = 0.05 * k - 0.06 * g; p.x = -0.02 * k; p.cr[0] = 0.06 * k - 0.13 * g; p.cr[1] = 0.12 * k; p.hr[0] = -0.04 * k - 0.1 * g; p.hr[2] = 0.05 * k; hand(0, k, v, g > 0.5 ? 'relax' : 'open', 'c', [0.55, -0.85, -0.1]); foot(1, 0.12, 0.1 * k); foot(0, -0.12, -0.06 * k, 0, 0.1 * g); p.smile = 1; p.mouth = k > 0.6 && g < 0.4 && u < 2.9 ? 1 : 0; } },
    sit: { d: 9, loop: true, out: 0.95, f(t) {      // 한 손으로 뒤 땅을 짚으며 내려앉아 무릎을 세우고 팔을 걸친다. 숨을 쉬고 둘레를 둘러본다
      const k = S(t, 0.05, 1.15), d = env(t, 0, 0.45, 0.6, 1.15), sup = env(t, 0.3, 0.7, 0.95, 1.5), k2 = S(t, 0.75, 1.55), br = sin(t * 1.5), lk = (sin(t * 0.62) * 0.75 + sin(t * 1.43 + 1) * 0.25) * S(t, 1.4, 2.4), tap = Math.max(0, sin(t * 4.2)) * env(frac(t / 9) * 9, 4, 4.4, 6.4, 7);
      p.y = lerp(YB, 0.14 * HS - HIP, k); p.z = lerp(0, -0.2, k); p.x = -0.03 * sup; p.pr[0] = lerp(0.4 * d, -0.22, k); p.cr[0] = lerp(0.42 * d, 0.16, k) + 0.02 * br * k; p.cr[2] = 0.1 * sup; p.hr[0] = 0.12 * d + 0.03 * k + 0.05 * sin(t * 0.8) * k; p.hr[1] = 1.0 * lk; p.cr[1] = 0.22 * lk - 0.18 * sup; p.hr[2] = 0.06 * lk;
      foot(0, -0.14, 0.24 * k, 0, 0); foot(1, 0.16, 0.31 * k, 0, -0.28 * tap); p.kn[0].set(-0.28, 1 * k, 1 - 0.55 * k); p.kn[1].set(0.34, 1 * k, 1 - 0.55 * k);
      hand(0, sup, [0.34, 0.1, -0.3, 0.45, -0.45, -0.75, 0.1, 0.85, -0.5], 'open', 'r', [0.5, 0.1, -0.9]); hand(0, k2, [0.14, 0.42 + 0.004 * br, 0.17, -0.3, -0.75, 0.55, 0.15, 0.55, 0.8], 'relax', 'r', [0.9, -0.1, -0.3]); hand(1, S(t, 0.35, 1.2), [0.11, 0.45 + 0.004 * br, 0.24, -0.35, -0.6, 0.65, 0.1, 0.7, 0.7], 'relax', 'r', [0.9, -0.1, -0.3]); } },
    clap: { d: 3.1, f(t) {
      const k = env(t, 0, 0.32, 2.65, 3.05), u = t / 0.34, q = 0.5 + 0.5 * cos(u * TAU), gp = 0.02 + 0.115 * Math.pow(1 - q, 0.8), bn = sin(u * PI) * 0.02; p.y = YB - 0.012 * q * k; p.x = 0.02 * sin(t * 3) * k; p.cr[0] = 0.05 * k; p.cr[1] = 0.05 * sin(t * 3) * k; p.hr[0] = 0.05 * q * k; p.hr[2] = 0.09 * sin(t * 3) * k;
      hand(0, k, [gp, 0.42 + bn, 0.29, -0.12, 0.62, 0.8, 1, 0.1, 0.08], 'open', 'c', [0.8, -0.8, -0.1]); hand(1, k, [gp, 0.4 + bn, 0.3, -0.05, 0.4, 0.95, 1, -0.05, 0.05], 'open', 'c', [0.8, -0.8, -0.1]); p.smile = k > 0.3 ? 1 : 0; }, clap: 0.34, c0: 0.34, c1: 2.7 },
    no: { d: 2.5, f(t) {      // 고개를 젓고 두 손을 앞에서 엇갈려 저어 보인다
      const k = env(t, 0, 0.34, 2.0, 2.45), m = env(t, 0.2, 0.4, 1.8, 2.15), h = sin((t - 0.2) * 9.6) * m, c = 0.5 - 0.5 * cos(clamp((t - 0.35) / 0.58, 0, 2.5) * TAU), ox = lerp(0.17, -0.085, c); p.z = -0.03 * k; p.cr[0] = -0.05 * k; p.hr[0] = 0.07 * k; p.hr[1] = 0.4 * h; p.cr[1] = -0.05 * h;
      hand(0, k, [ox, 0.4, 0.33, -0.42, 0.9, 0.18, 0.1, 0.1, -1], 'open', 'c', [0.8, -0.8, -0.1]); hand(1, k, [ox, 0.36, 0.37, -0.42, 0.9, 0.18, 0.1, 0.1, -1], 'open', 'c', [0.8, -0.8, -0.1]); } },
    far: { d: 4.4, f(t) {      // 손차양을 하고 까치발로 오른쪽 끝에서 왼쪽 끝까지 훑는다
      const k = env(t, 0, 0.5, 3.75, 4.3), sw = -0.62 * env(t, 0.35, 0.9, 1.4, 2.4) + 0.66 * env(t, 1.6, 2.7, 3.2, 3.9), up = env(t, 0.7, 1.1, 3.0, 3.5); p.pr[0] = 0.05 * k; p.pr[1] = 0.22 * sw; p.cr[0] = 0.14 * k; p.cr[1] = 0.52 * sw; p.hr[0] = 0.02 * k; p.hr[1] = sw; p.z = 0.035 * k; p.y = YB + 0.045 * up; p.x = -0.03 * sw;
      foot(0, -0.1, -0.02, 0, 0.3 * up); foot(1, 0.11, 0.05, 0, 0.3 * up); hand(0, k, [0.225, 0.088, 0.075, -0.88, 0.36, 0.3, 0.38, 0.9, 0.12], 'open', 'h', [1, -0.3, 0.1]); hand(1, k, [0.185, 0.125, -0.01, -0.2, -0.45, 0.85, 1, 0.1, 0.25], 'relax', 'c', [1, 0, -0.5]); } },
    stretch: { d: 4.0, f(t) {      // 깍지 낀 손을 밀어 올려 좌우로 늘이고, 팔을 옆으로 크게 내리며 숨을 내쉰다
      const u = env(t, 0.1, 0.95, 2.45, 2.95), o = env(t, 2.4, 2.8, 2.95, 3.5), s = sin((t - 1.0) * 2.7) * env(t, 1.0, 1.3, 2.2, 2.5), ex = env(t, 2.9, 3.3, 3.5, 3.95); p.y = YB + 0.045 * u - 0.03 * ex; p.x = -0.05 * s; p.pr[2] = 0.06 * s; p.pr[0] = 0.05 * u; p.cr[0] = -0.2 * u + 0.12 * ex; p.cr[2] = 0.19 * s; p.hr[0] = -0.36 * u + 0.14 * ex; p.hr[2] = 0.12 * s; p.no[1] = -0.02 * u;
      foot(0, -0.1, 0, 0, 0.32 * u); foot(1, 0.1, 0, 0, 0.32 * u); both(S(t, 0, 0.45) * (1 - S(t, 0.5, 0.9)), [0.03, 0.36, 0.22, -1, 0.2, 0.2, 0, 0.1, 1], 'relax'); both(u, [0.035, 1.03, 0.03, -1, 0.15, 0, 0, -1, 0.1], 'open', 'c', [1, 0.1, 0.05]); both(o, [0.47, 0.56, 0.1, 0.8, 0.35, 0.3, -0.1, 0.4, -0.9], 'open', 'c', [0.3, -0.7, -0.6]); p.mouth = t > 0.9 && t < 1.9 ? 1 : 0; } },
    shrug: { d: 2.0, f(t) {
      const k = env(t, 0.06, 0.34, 1.2, 1.7), j = env(t, 0.06, 0.26, 0.3, 0.5) * 0.35 + k; p.no[1] = -0.03 * j; p.x = -0.03 * k; p.pr[2] = -0.04 * k; p.cr[0] = -0.04 * k; p.hr[2] = 0.2 * k; p.hr[1] = 0.12 * sin(t * 4) * k; p.hr[0] = 0.03 * k;
      both(k, [0.33, 0.3 + 0.03 * j, 0.21, 0.8, 0.22, 0.6, 0.12, -1, 0.15], 'open', 'c', [0.25, -0.95, -0.3]); foot(1, 0.14, 0.04, 0, 0, 0.3); } },
    lace: { d: 5.0, f(t) {      // 한쪽 무릎을 꿇고 신발 끈을 두 번 당겨 묶는다
      const k = env(t, 0, 0.7, 4.2, 4.9), pl = Math.max(0, sin((t - 0.9) * 5.2)) * env(t, 0.9, 1.1, 3.5, 3.8), g = 0.028 + 0.05 * pl, lp = env(t, 1.4, 1.7, 2.2, 2.5) * 0.02; p.y = lerp(YB, 0.47 * HS - HIP, k); p.z = -0.09 * k; p.pr[0] = 0.24 * k; p.cr[0] = 0.78 * k + 0.02 * pl; p.cr[1] = 0.1 * k; p.hr[0] = 0.92 * k - 0.4 * env(t, 3.6, 3.9, 4.1, 4.5); p.hr[1] = 0.12 * k;
      foot(1, 0.12, 0.27 * k, 0, 0, 0.05); foot(0, -0.11, -0.37 * k, 0.012 * k, 1.05 * k, -0.05); p.kn[0].set(-0.12, -0.75 * k, 1); p.kn[1].set(0.12, 0.6 * k, 1);
      const h = k * env(t, 0.35, 0.85, 3.9, 4.4); hand(0, h, [-0.12 + g, 0.17 + 0.4 * lp + 0.02 * pl, 0.33, -0.35, -0.7, 0.45, 0.6, 0.6, 0.25], 'relax', 'r', [0.7, -0.1, -0.5]); hand(1, h, [0.12 + g, 0.17 + lp + 0.02 * pl, 0.33, -0.35, -0.7, 0.45, 0.6, 0.6, 0.25], 'relax', 'r', [0.7, 0.1, -0.5]); hand(1, k * env(t, 4.0, 4.3, 4.5, 4.9), [0.13, 0.5, 0.16, -0.2, -0.5, 0.9, 0.2, 1, 0.4], 'relax', 'r'); } },
    bow: { d: 3.3, f(t) {      // 두 손을 앞에 모으고 허리부터 천천히 깊게
      const k = env(t, 0, 0.45, 2.7, 3.2), b = env(t, 0.45, 1.15, 1.75, 2.55); foot(0, lerp(-0.1, -0.06, k), 0, 0, 0, -0.12); foot(1, lerp(0.1, 0.06, k), 0, 0, 0, 0.12); p.z = -0.13 * b; p.pr[0] = 0.42 * b; p.cr[0] = 0.98 * b; p.hr[0] = 1.1 * b + 0.05 * k; p.y = YB - 0.01 * b;
      hand(1, k, [0.0, 0.08, 0.165 + 0.05 * b, -0.8, -0.55, 0.1, 0.3, 0.1, 1], 'relax', 'c', [0.9, -0.5, -0.1]); hand(0, k, [0.005, 0.1, 0.19 + 0.05 * b, -0.8, -0.55, 0.1, 0.3, 0.1, 1], 'relax', 'c', [0.9, -0.5, -0.1]); } },
    point: { d: 2.6, f(t) {      // 앞을 가리키고, 뒤를 돌아보며 따라오라는 듯 다시 콕 짚는다
      const k = env(t, 0, 0.3, 2.05, 2.5), j = env(t, 0.22, 0.32, 0.36, 0.6) + env(t, 1.35, 1.5, 1.54, 1.8), bk = env(t, 0.7, 0.95, 1.15, 1.4); p.z = 0.07 * k + 0.02 * j; p.pr[1] = -0.12 * k; p.cr[0] = 0.08 * k; p.cr[1] = -0.3 * k; p.hr[1] = -0.12 * k + 0.95 * bk; p.hr[0] = 0.02; foot(0, -0.11, 0.2 * k); foot(1, 0.11, -0.05 * k, 0, 0.18 * k);
      hand(0, k, [0.17, 0.5 - 0.02 * j, 0.47 + 0.04 * j, -0.12, 0.05, 1, 0.1, 1, 0], 'point', 'c', [0.7, -0.7, -0.1]); hand(1, k * 0.8, [0.22, 0.02, -0.03, 0, -1, 0.1, 1, 0, -0.3]); p.mouth = t > 0.3 && t < 0.65 ? 1 : 0; } },
    warm: { d: 5.2, loop: true, f(t0) {      // 두 손을 비비고, 입김을 불고, 발을 구른다
      const t = t0 < 0.5 ? t0 : 0.5 + frac((t0 - 0.5) / 4.6) * 4.6, k = S(t0, 0, 0.4), b = env(t, 2.1, 2.45, 3.4, 3.75), r = (1 - b) * sin(t0 * 24) * 0.022, st = t0 * 2.3, l0 = Math.max(0, sin(st * PI)), l1 = Math.max(0, -sin(st * PI)); p.no[1] = -0.022 * k; p.y = YB - 0.006 * Math.abs(sin(st * PI)); p.x = 0.028 * (l0 - l1) * k; p.pr[2] = 0.03 * (l0 - l1) * k; p.cr[0] = 0.12 * k + 0.05 * b; p.hr[0] = 0.1 * k + 0.12 * b; p.cr[2] = -0.02 * (l0 - l1);
      foot(0, -0.09, 0, 0.045 * l0 * k, 0.1 * l0); foot(1, 0.09, 0, 0.045 * l1 * k, 0.1 * l1); hand(0, k, [0.018, 0.4 + r, 0.235, -0.1, 0.9, 0.35, 1, 0, 0.1], 'open', 'c', [0.8, -0.9, 0]); hand(1, k, [0.018, 0.4 - r, 0.235, -0.1, 0.9, 0.35, 1, 0, 0.1], 'open', 'c', [0.8, -0.9, 0]);
      both(b, [0.036, -0.045, 0.165, -0.28, 0.95, 0.08, 0.75, 0.05, 0.6], 'relax', 'h', [0.8, -0.9, 0.1]); p.mouth = b > 0.7 ? 1 : 0; } },
    dust: { d: 3.8, f(t) {      // 왼쪽 어깨, 오른쪽 소매, 옷자락, 그리고 두 손을 턴다
      const a = env(t, 0, 0.3, 1.0, 1.25), b = env(t, 0.95, 1.25, 1.95, 2.2), c = env(t, 1.95, 2.2, 2.65, 2.9), d = env(t, 2.75, 2.95, 3.35, 3.7), s = 0.5 - 0.5 * cos(t * 17); p.cr[1] = -0.14 * a + 0.16 * b; p.hr[1] = 0.42 * a - 0.42 * b; p.hr[0] = 0.22 * (a + b) + 0.35 * c + 0.12 * d; p.cr[0] = 0.12 * c; p.cr[2] = -0.04 * a + 0.04 * b;
      const sw = (q) => [lerp(-0.045, -0.115, q), lerp(0.49, 0.34, q), lerp(0.15, 0.17, q), -0.85, lerp(0.35, -0.4, q), -0.1, -0.3, 0.5, 0.75]; hand(0, a, sw(s), 'open', 'c', [0.5, -0.5, 0.8]); hand(1, a, [0.25, 0.0, 0.1, -0.1, -1, 0.5, 1, 0, 0]); hand(1, b, sw(s), 'open', 'c', [0.5, -0.5, 0.8]); hand(0, b, [0.25, 0.0, 0.1, -0.1, -1, 0.5, 1, 0, 0]);
      both(c, [0.15, lerp(0.06, -0.06, s), 0.15, -0.15, -1, 0.2, 0.35, 0.1, 1], 'open', 'c', [0.9, -0.3, -0.5]); const z = sin(t * 17) * 0.05; hand(0, d, [0.018, 0.33 + z, 0.28, -0.1, 0.35, 0.95, 1, 0, 0], 'open'); hand(1, d, [0.018, 0.33 - z, 0.28, -0.1, 0.35, 0.95, 1, 0, 0], 'open'); }, puff: [0.35, 0.7, 1.35, 1.7, 2.35, 3.05] },
    think: { d: 4.6, f(t) {      // 턱을 괴고 발끝을 까딱이다가, 아! 하고 손가락을 세운다
      const k = env(t, 0, 0.45, 2.8, 3.05), a = env(t, 2.85, 3.1, 4.0, 4.5), tp = Math.max(0, sin(t * 7)) * env(t, 0.8, 1, 2.4, 2.7), dr = sin(t * 1.3); p.x = -0.045 * k; p.pr[2] = -0.05 * k; p.cr[2] = 0.05 * k; p.cr[1] = 0.08 * k; p.hr[2] = 0.13 * k; p.hr[1] = 0.22 * dr * k; p.hr[0] = -0.1 * k - 0.08 * a; p.y = YB + 0.012 * a - 0.03 * env(t, 2.75, 2.85, 2.9, 3.05); foot(1, 0.15, 0.13 * k, 0, -0.22 * tp, 0.4); foot(0, -0.1, 0, 0, 0.2 * a);
      hand(1, k, [-0.075, 0.19, 0.175, -1, 0.1, 0.15, 0.05, 0.35, 1], 'relax', 'c', [0.9, -0.6, 0]); hand(0, k, [0.004, -0.098, 0.118, -0.32, 0.95, 0.02, 0.4, 0.1, 1], 'fist', 'h', [0.05, -1, 0.35]); hand(0, a, [0.27, 0.72, 0.2, -0.02, 1, 0.05, 0.35, 0, -1], 'point', 'c', [0.7, -0.8, 0]); hand(1, a, [0.2, 0.12, 0.02, -0.2, -0.4, 0.85, 1, 0.1, 0.2], 'relax', 'c', [1, 0, -0.5]); p.smile = a > 0.3 ? 1 : 0; p.mouth = t > 2.95 && t < 3.4 ? 1 : 0; } },
    jump: { d: 2.9, f(t) {      // 웅크렸다가 뛰어올라 주먹을 치켜들고, 내려서며 팔을 힘껏 당긴다
      const cr = env(t, 0, 0.26, 0.32, 0.44), u = clamp((t - 0.42) / 0.56, 0, 1), air = u > 0 && u < 1 ? 1 : 0, L = 4 * u * (1 - u), ld = env(t, 0.96, 1.05, 1.08, 1.45), pm = env(t, 1.45, 1.62, 1.95, 2.5), fr = env(t, 0.27, 0.42, 0.44, 0.62), up = env(t, 0.4, 0.62, 1.15, 1.5), h2 = clamp((t - 1.58) / 0.3, 0, 1), L2 = 4 * h2 * (1 - h2);
      p.lift = 0.31 * L + 0.07 * L2; p.y = YB - 0.24 * cr - 0.17 * ld - 0.05 * pm; p.z = -0.05 * cr - 0.03 * ld; p.pr[0] = 0.2 * cr + 0.1 * ld; p.cr[0] = 0.42 * cr - 0.12 * up + 0.2 * ld + 0.1 * pm; p.hr[0] = 0.12 * cr - 0.28 * up + 0.05 * ld; p.cr[1] = 0.1 * up - 0.22 * pm; p.hr[1] = -0.1 * pm;
      foot(0, -0.12, -0.2 * L * air, 0.16 * L * air, 0.7 * L * air + 0.2 * S(t, 0.36, 0.44) * (1 - S(t, 0.5, 0.6))); foot(1, 0.12, 0.05 * L * air, 0.04 * L * air, 0.45 * L * air); both(cr, [0.3, 0.06, -0.24, 0.1, -0.7, -0.7, 1, 0, 0], 'fist', 'c', [0.4, 0.2, -1]);
      both(fr, [0.27, 0.34, 0.36, -0.05, 0.35, 0.95, 1, 0, 0], 'fist', 'c', [0.7, -0.7, -0.2]); both(env(t, 1.14, 1.32, 1.38, 1.6), [0.27, 0.36, 0.36, -0.05, 0.6, 0.8, 0.9, 0, 0.2], 'fist', 'c', [0.7, -0.7, -0.2]); hand(0, up * (1 - S(t, 1.14, 1.3)), [0.17, 1.0, 0.07, 0, 1, 0.02, 0.3, 0, -1], 'fist', 'c', [1, -0.2, 0.1]); hand(1, up * (1 - S(t, 1.14, 1.3)), [0.3, 0.62, 0.2, -0.05, 1, 0.1, 0.4, 0, -1], 'fist', 'c', [0.9, -0.6, 0]); hand(0, pm, [0.2, 0.3, 0.18, -0.1, 0.55, 0.85, 0.2, -0.8, 0.5], 'fist', 'c', [0.5, -0.5, -1]); hand(1, pm, [0.22, 0.12, 0.2, -0.2, 0.1, 1, 0.8, 0.5, 0], 'fist'); p.smile = 1; p.mouth = (t > 0.42 && t < 1.3) || (t > 1.6 && t < 2.1) ? 1 : 0; }, land: [0.98, 1.88] },
    laugh: { d: 3.8, f(t) {      // 배를 잡고 숙였다가, 고개를 젖히고, 무릎을 친다
      const k = env(t, 0, 0.35, 3.2, 3.7), bk = env(t, 1.15, 1.55, 2.0, 2.35), sl = env(t, 2.15, 2.4, 2.95, 3.25), q = sin(t * 31) * k, sp = 0.5 - 0.5 * cos(clamp((t - 2.35) / 0.3, 0, 2) * TAU), fw = k * (1 - bk); p.y = YB - 0.035 * fw + 0.006 * q - 0.05 * sl; p.z = -0.06 * fw; p.pr[0] = 0.14 * fw - 0.05 * bk; p.cr[0] = 0.42 * fw - 0.24 * bk + 0.2 * sl + 0.012 * q; p.hr[0] = 0.32 * fw - 0.5 * bk + 0.1 * sl + 0.02 * q; p.hr[2] = 0.1 * sin(t * 2.4) * k; p.cr[1] = -0.1 * sl; p.no[1] = -0.012 + 0.006 * q;
      foot(1, 0.15, 0.02, 0, 0.15 * bk); hand(1, k, [-0.05, 0.13, 0.17, -1, -0.12, 0.05, 0, 0.15, 1], 'relax', 'c', [0.9, -0.5, -0.1]); hand(0, k * (1 - sl), [-0.03, 0.18, 0.185, -1, -0.05, 0.05, 0, 0.15, 1], 'relax', 'c', [0.9, -0.5, -0.1]); hand(0, sl, [0.13, lerp(0.57, 0.72, sp), 0.17, -0.1, -0.3, 0.95, 0.05, 1, 0.3], 'open', 'r', [0.8, 0.2, -0.6]); p.smile = 1; p.mouth = k > 0.4 ? 1 : 0; } },

    stop: { d: 2.4, f(t) {      // 손바닥을 앞으로 세워 멈추라고 한다. 체중을 뒷발에 두고 한 번 더 민다
      const k = env(t, 0, 0.3, 1.85, 2.35), j = env(t, 0.24, 0.36, 0.42, 0.75) + 0.8 * env(t, 1.0, 1.12, 1.18, 1.5); p.z = -0.03 * k + 0.012 * j; p.x = 0.02 * k; p.cr[1] = 0.2 * k; p.pr[1] = 0.08 * k; p.hr[1] = -0.1 * k + 0.05 * sin(t * 7) * env(t, 0.5, 0.7, 1.4, 1.7); p.hr[0] = 0.05 * k + 0.04 * j; p.cr[0] = -0.02 * k + 0.03 * j; foot(1, 0.12, -0.12 * k, 0, 0, 0.3); foot(0, -0.1, 0.07 * k);
      hand(0, k, [0.13 - 0.01 * j, 0.47, 0.41 + 0.035 * j, -0.04, 1, 0.12, 0.05, 0.12, -1], 'open', 'c', [0.75, -0.75, -0.1]); hand(1, k * 0.7, [0.24, 0.0, 0.06, 0.05, -1, 0.3, 0.8, 0.1, -0.4], 'relax'); p.mouth = t > 0.3 && t < 0.6 ? 1 : 0; } },
    ok: { d: 2.2, f(t) {      // 엄지를 세워 내밀고 고개를 끄덕인다
      const k = env(t, 0, 0.32, 1.65, 2.15), j = env(t, 0.24, 0.36, 0.42, 0.7), nd = sin((t - 0.45) * 9) * env(t, 0.45, 0.6, 1.0, 1.25); p.x = 0.04 * k; p.pr[2] = 0.05 * k; p.cr[2] = -0.05 * k; p.cr[1] = 0.13 * k; p.cr[0] = 0.03 * j; p.hr[1] = -0.1 * k; p.hr[2] = -0.09 * k; p.hr[0] = 0.1 * nd - 0.03 * k; foot(0, -0.13, 0.07 * k, 0, 0, -0.28);
      hand(0, k, [0.17, 0.27 + 0.02 * j, 0.33 + 0.045 * j, -0.2, 0.22, 1, 1, 0.05, 0.15], 'thumb', 'c', [0.6, -0.85, -0.3]); hand(1, k * 0.5, [0.2, -0.02, 0.1, -0.05, -1, 0.35, 1, 0, 0]); p.smile = k > 0.3 ? 1 : 0; } },
    salute: { d: 2.4, f(t) {      // 두 발을 모으고 바로 서서, 손끝을 눈썹 끝에 댔다가 곧게 내린다
      const k = env(t, 0.1, 0.42, 1.7, 2.05), a = env(t, 0, 0.35, 2.0, 2.4), st = env(t, 0.36, 0.44, 0.46, 0.6); p.cr[0] = -0.05 * a; p.hr[0] = -0.04 * a + 0.02 * st; p.no[1] = -0.004 * a; foot(0, lerp(-0.1, -0.075, a), 0, 0, 0, -0.1); foot(1, lerp(0.1, 0.075, a), 0, 0, 0, 0.1);
      hand(1, a, [0.222, -0.06, 0.025, -0.03, -1, 0.1, 1, 0, 0], 'relax'); hand(0, k, [0.17, 0.03 - 0.01 * st, 0.088, -0.57, 0.81, 0.124, 0.55, 0.5, 0.65], 'open', 'h', [1, -0.25, 0.12]); } },

    /* ───── 춤 ───── */
    step: { d: 16 * 60 / 116, loop: true, bpm: 116, f(t) {      // 돌담 스텝: 옆으로 엮어 걷고, 두 손으로 돌을 번갈아 쌓고, 굴리고, 턴다
      const b = (t * 116) / 60, m = ((b % 16) + 16) % 16, on = S(t, 0, 0.4), bn = 0.5 + 0.5 * cos(b * TAU), B = b % 8, x = [0.15, 0, -0.07, -0.15, -0.15, 0, 0.07, 0.15, 0.15], j = Math.floor(B), bx = lerp(x[j], x[j + 1], S(B - j, 0.15, 0.95)), hp = sin(b * PI);
      stepF(0, b, [[0, 0.05, 0], [1, -0.14, 0.03, -0.1], [3, -0.29, 0], [6, 0.0, -0.13], [8, 0.05, 0]]); stepF(1, b, [[0, 0.29, 0], [2, -0.0, -0.13], [4, -0.07, 0], [5, 0.12, 0.03, 0.1], [7, 0.29, 0], [8, 0.29, 0]]);
      p.x = bx * on; p.y = YB - 0.008 - 0.03 * bn; p.pr[2] = 0.08 * hp; p.pr[1] = 0.16 * hp; p.cr[2] = -0.07 * hp; p.cr[1] = -0.24 * hp; p.cr[0] = 0.05 + 0.03 * bn; p.hr[2] = 0.08 * sin(b * PI / 2); p.hr[1] = 0.18 * sin(b * PI / 4); p.hr[0] = 0.05 * bn;
      const c4 = Math.max(env(B, 3.45, 3.95, 4.05, 4.6), B > 7.4 ? S(B, 7.45, 7.95) : 1 - S(B, 0.05, 0.6)), s = 0.5 + 0.5 * cos(b * PI), roll = S(m, 7.6, 8.4) * (1 - S(m, 15.3, 15.9)), th = b * TAU, side = B > 2 && B < 6 ? -1 : 1;
      const lay = (q, i) => { const a = sin(q * PI), u = S(q, 0, 1); hand(i, on * (1 - roll), [lerp(0.34, 0.0, u) + 0.05 * a, lerp(0.04, 0.3, u) + 0.15 * a, lerp(0.14, 0.37, u) + 0.05 * a, lerp(-0.05, -0.95, u), lerp(-0.75, -0.05, u), lerp(0.65, 0.3, u), lerp(0.95, 0.05, u), lerp(0.2, 1, u), 0.05], u > 0.6 ? 'open' : 'relax', 'c', [0.9, -0.55, -0.35]); }; lay(s, 0); lay(1 - s, 1);      // 옆에서 돌을 집어 와 가운데에 번갈아 얹는다
      hand(0, on * roll, [0.05, 0.36 + 0.115 * sin(th), 0.33 + 0.1 * cos(th), -0.9, 0.12, 0.35, 0, 0.6, 0.8], 'fist', 'c', [0.95, -0.35, -0.1]); hand(1, on * roll, [0.05, 0.36 - 0.115 * sin(th), 0.33 - 0.1 * cos(th), -0.9, 0.12, 0.35, 0, 0.6, 0.8], 'fist', 'c', [0.95, -0.35, -0.1]);
      const cy = 0.6, cl = c4 * on; hand(0, cl, [0.02 - side * 0.17, cy, 0.24, -0.1, 0.85, 0.5, 1, 0, 0.1], 'open', 'c', [0.7, -0.8, 0]); hand(1, cl, [0.02 + side * 0.17, cy, 0.24, -0.1, 0.85, 0.5, 1, 0, 0.1], 'open', 'c', [0.7, -0.8, 0]); p.smile = 1; }, beat: 1, cb: 4 },
    tide: { d: 16 * 60 / 84, loop: true, bpm: 84, f(t) {      // 밀물 춤: 어깨에서 손끝으로 번지는 물결, 그다음 밀려왔다 나가며 한 바퀴
      const b = (t * 84) / 60, m = ((b % 16) + 16) % 16, on = S(t, 0, 0.5), z = S(m, 7.4, 8.4) * (1 - S(m, 15.2, 16)), s = sin(b * PI / 4), s1 = sin(b * PI / 4 - 0.55), s2 = sin(b * PI / 4 - 1.1), u = 0.5 - 0.5 * cos((m - 8) * PI / 4), ang = (q) => { const n = Math.floor(q / 16), r = q - n * 16; return n * 0 + TAU * S(r, 8.2, 15.4) * (r < 8 ? 0 : 1); };
      p.x = 0.1 * s * (1 - z) * on; p.y = YB - 0.008 - 0.035 * (0.5 + 0.5 * cos(b * PI / 2)) * (1 - z) - z * lerp(0.17, 0.01, u); p.pr[2] = -0.1 * s1 * (1 - z); p.cr[2] = 0.13 * s2 * (1 - z); p.hr[2] = 0.13 * sin(b * PI / 4 - 1.6) * (1 - z); p.pr[0] = 0.05 * z * (1 - u); p.cr[0] = z * lerp(0.3, -0.14, u) + 0.03; p.hr[0] = z * lerp(0.28, -0.28, u); p.pr[1] = 0.1 * s;
      foot(0, -0.15, 0, 0, 0.16 * Math.max(0, s) * (1 - z)); foot(1, 0.15, 0, 0, 0.16 * Math.max(0, -s) * (1 - z)); if (m >= 8 && m < 15.99) { const r = m; p.ry = TAU * S(r, 8.2, 15.4); for (let i = 0; i < 2; i++) turnF(i, r, (q) => TAU * S(q, 8.2, 15.4), i ? 0.13 : -0.13, 2, i * 0.5); }
      const wv = (ph) => sin(b * PI / 2 - ph); for (let i = 0; i < 2; i++) { const o = i ? 2.5 : 0, y = wv(o + (i ? 0.3 : -0.3)), y2 = wv(o + (i ? 0.95 : -0.95)); hand(i, on * (1 - z), [0.55, 0.47 + 0.13 * y, 0.08, 1, 0.75 * y2, 0.12, 0, 1, 0], 'open', 'c', [0.1, -0.7 + 0.9 * wv(o - (i ? 0.4 : -0.4) + 1.2), -0.7]); }
      const rs = m < 12 ? 1 : 0, tl = rs ? -1 : 1; both(on * z, [lerp(0.2, 0.3, u), lerp(0.02, 0.86, u), lerp(0.36, 0.2, u), 0.15, lerp(0.1, 0.8, u), 0.8, 0.1, tl, lerp(0, 0.3, u) * -tl], 'open', 'c', [0.8, -0.6, -0.3]); p.smile = 1; }, beat: 2 },
    whirl: { d: 16 * 60 / 124, loop: true, bpm: 124, f(t) {      // 고리 돌기: 발차기 스텝, 한 발로 한 바퀴, 큰 고리를 그리고, 머리 위 박수 뒤에 낮게 맺는다
      const b = (t * 124) / 60, m = ((b % 16) + 16) % 16, on = S(t, 0, 0.35), bn = 0.5 + 0.5 * cos(b * TAU), k1 = 1 - S(m, 3.6, 4.2) + (m > 15.5 ? S(m, 15.5, 16) : 0), sp = env(m, 3.8, 4.5, 7.4, 8.1), rg = env(m, 7.6, 8.3, 11.6, 12.1), ov = env(m, 11.7, 12.2, 13.9, 14.3), en = env(m, 13.9, 14.5, 15.5, 16); p.y = YB - 0.006 - 0.022 * bn * (1 - sp) - 0.2 * en - 0.05 * rg;
      const kr = env(m, 0.4, 0.95, 1.05, 1.6), kl = env(m, 2.4, 2.95, 3.05, 3.6); foot(0, -0.1 - 0.12 * rg - 0.2 * en, 0.34 * kr, 0.2 * kr, -0.35 * kr); foot(1, 0.1 + 0.1 * rg + 0.12 * en, 0.34 * kl, 0.2 * kl, -0.35 * kl); p.x = 0.035 * (kr - kl) + 0.06 * sin((m - 8) * PI) * rg - 0.1 * en; p.pr[0] = -0.08 * (kr + kl); p.cr[0] = 0.05 * (kr + kl) + 0.1 * en - 0.08 * sp; p.cr[1] = 0.24 * (kl - kr); p.hr[0] = -0.12 * sp - 0.2 * en; p.hr[2] = 0.1 * sin(b * PI / 2);
      if (sp > 0.001) { p.ry = TAU * S(m, 4.5, 7.3); p.f[1].x = 0; p.f[1].z = -0.12; p.z = -0.03 * sp; p.f[1].p = 0.55 * sp; p.f[1].free = m > 4.45 && m < 7.35; p.x = lerp(p.x, -0.012, sp); p.f[0].x = lerp(p.f[0].x, -0.05, sp); p.f[0].y = 0.33 * sp; p.f[0].z = 0.09 * sp; p.f[0].p = 0.7 * sp; p.kn[0].set(-0.1 - 0.9 * sp, 0.3 * sp, 1); }
      hand(0, on * k1, [0.24, lerp(0.2, 0.52, kl), lerp(-0.05, 0.34, kl), 0, lerp(-0.6, 0.5, kl), 1, 1, 0, 0], 'fist', 'c', [0.6, -0.6, -0.8]); hand(1, on * k1, [0.24, lerp(0.2, 0.52, kr), lerp(-0.05, 0.34, kr), 0, lerp(-0.6, 0.5, kr), 1, 1, 0, 0], 'fist', 'c', [0.6, -0.6, -0.8]);
      both(on * env(m, 3.55, 4.05, 4.2, 4.9), [0.26, 0.4, 0.37, -0.1, 0.6, 0.8, 0.9, 0.1, 0.2], 'relax', 'c', [0.7, -0.7, -0.2]); both(on * S(m, 4.1, 4.9) * (1 - S(m, 7.4, 8.1)), [0.075, 0.98, 0.08, -0.85, 0.6, 0.05, 0.5, 0.9, 0], 'relax', 'c', [1, 0, 0.1]); const th = (m - 8) * PI / 2 * 2; hand(0, on * rg, [0.12 - 0.32 * sin(th) * 0.8, 0.5 + 0.33 * cos(th), 0.36, -sin(th) * 0.4, cos(th) * 0.5 + 0.2, 1, 0.2, 1, 0], 'open', 'c', [0.7, -0.7, 0]); hand(1, on * rg, [0.19, 0.14, 0, -0.2, -0.4, 0.85, 1, 0.1, 0.2], 'relax', 'c', [1, 0, -0.5]);
      const cp = 0.5 - 0.5 * cos((m - 12) * TAU); both(on * env(m, 7.2, 7.7, 7.85, 8.6), [0.33, 0.42, 0.3, 0.1, 0.4, 0.9, 0.9, 0.2, 0.1], 'relax', 'c', [0.7, -0.75, -0.2]); both(on * ov, [0.02 + 0.13 * cp, 0.93, 0.13, -0.1, 1, 0.1, 1, 0, 0.1], 'open', 'c', [1, -0.2, 0.1]); hand(0, on * en, [0.52, 0.66, 0.08, 0.8, 0.6, 0.1, -0.3, 0.5, -0.8], 'open', 'c', [0.2, -0.9, -0.3]); hand(1, on * en, [0.44, 0.12, 0.26, 0.8, -0.2, 0.6, 0.1, 1, 0], 'open', 'c', [0.3, -0.8, -0.4]); p.smile = 1; p.mouth = en > 0.5 || ov > 0.6 ? 1 : 0; }, beat: 1, cb: 0 }
  };
  G.EMOTE_DEF = E;
  function poseAt(id, t) { zero(); E[id].f(t); if (NEW) { p.z += 0.022 * (1 - S(-p.y, 0.05, 0.22)); p.cr[0] += 0.011 * sin(t * 1.75); p.no[1] -= 0.0025 * sin(t * 1.75 - 0.4); p.x += 0.005 * sin(t * 0.83); p.cr[2] += 0.008 * sin(t * 1.07 + 1); p.hr[1] += 0.022 * sin(t * 0.71) * sin(t * 1.9); p.hr[0] += 0.012 * sin(t * 1.31 + 2); } }

  /* ───── 포개기 ───── */
  const N = new A.Pose(), HW = [0, 0], none = [], gm = V3(), gb = V3(), gq = Q4();
  function mixTo(P, C, w, av, S0) {      // N ← 바탕 C와 몸짓 P의 사이
    for (const k of ['pel', 'no']) N[k].copy(C[k]).lerp(P[k], w); for (const k of ['pq', 'cq', 'hq']) N[k].copy(C[k]).slerp(P[k], w);
    for (let i = 0; i < 2; i++) { N.ft[i].copy(C.ft[i]).lerp(P.ft[i], w); N.fq[i].copy(C.fq[i]).slerp(P.fq[i], w); N.kp[i].copy(C.kp[i]).lerp(P.kp[i], w); N.hp[i].copy(av.bh[i]).lerp(P.hp[i], w); N.hq2[i].copy(av.bq[i]).slerp(P.hq2[i], w); N.ep[i].copy(C.ep[i]).lerp(P.ep[i], w); }
    /* 총: 오른쪽 어깨 위로 돌아 등으로 간다 */
    _sq.copy(N.pq).slerp(N.cq, 0.5); PS.set(0, SPY, 0).applyQuaternion(N.pq).add(N.pel); PC.set(0, CHY - SPY, 0).applyQuaternion(_sq).add(PS);
    gb.set(-0.02, 0.32 - CHY, av.back && av.backId ? -0.3 : -0.235).applyQuaternion(N.cq).add(PC); gm.set(-0.42, 0.62 - CHY, 0.02).applyQuaternion(N.cq).add(PC); const g = w * w * (3 - 2 * w), a = (1 - g) * (1 - g), b = 2 * g * (1 - g), c = g * g;
    N.gun.set(C.gun.x * a + gm.x * b + gb.x * c, C.gun.y * a + gm.y * b + gb.y * c, C.gun.z * a + gm.z * b + gb.z * c); gq.copy(N.cq).multiply(eq(_q, -1.05, PI / 2, 0)); N.gq.copy(C.gq).slerp(gq, g);
  }
  function put(av, w) { const s = av.A, h0 = s.hw, ng = s.noGun; s.hw = HW; A.applyPose(av, s, N); s.hw = h0; s.noGun = ng; }
  const EP = new A.Pose();

  /* av에 id의 t초 자세를 곧바로(대기실 미리 보기, 시험). 바탕 자세가 한 번은 잡혀 있어야 한다 */
  G.emotePose = function (av, id, t) {
    if (NEW) { if (!E[id] || !av || !av.posed || !av.T) return false; LY.keep(av); over(av, id, t, 1); return true; }
    if (!E[id] || !av || av.isFar || !OWN) return false; const s = av.A; if (!s || !s.init) return false;
    if (!av.bh) keep(av); poseAt(id, t); solve(EP); mixTo(EP, s.C, 1, av, s); put(av, 1); for (let i = 0; i < 2; i++) setHand(av, i, p.sh[i]); face(av); return true;
  };
  /* 새 사람: 몸짓을 풀어 바닥 높이에 맞추고(비탈과 층계에서도 발이 묻히지 않게) w만큼 포갠다. 자세의 판 p는 부른 뒤에도 남아 있다 */
  const KH = { open: 'flat', relax: 'open', fist: 'fist', point: 'point', thumb: 'thumb' };
  if (NEW && G.PP && G.PP.handSpec) G.PP.handSpec('thumb', { f: [[1.44, 1.84, 1.05, 0.03], [1.5, 1.86, 1.05, 0.01], [1.52, 1.86, 1.05, -0.015], [1.52, 1.8, 1.05, -0.05]], t: [0.97, -0.06, 0.2, 0, 0.02, 0.02, -0.2, -0.3, 0.9] });      // 주먹에서 엄지만 세운다

  /* ── 땅을 디디는 발 ── 한 번 디딘 앞꿈치는 그 자리에 붙어 있다. 몸짓이 바라는 자리(그칠 때는 선 자세의 자리)가 2.5 cm 넘게 달라지면 한 발씩 들어서 옮겨 딛는다. 몸짓이 스스로 발을 들면(춤, 뜀) 떠 있는 동안 어긋남을 푼다 */
  const BL = new THREE.Vector3(0, -0.09, 0.135), HL = new THREE.Vector3(0, -0.09, -0.05), _fq = Q4(), _gq = Q4(), _b = V3(), _c = V3();
  const yawOf = (q) => { _c.set(0, 0, 1).applyQuaternion(q); return Math.atan2(_c.x, _c.z); }, turn = (a) => Math.atan2(sin(a), cos(a));
  function plant(av, e, w, dt, go) {
    const B = av.lay, sw = (e.out && !e.sw) || (!!e.x0 && !e.s0), F = e.F || (e.F = [0, 1].map(() => ({ on: false, x: 0, z: 0, a: 0, ox: 0, oz: 0, oa: 0, t: 0, k: 0, h: 0, u: 0 }))); let rest = 0; if (sw) { if (e.out) e.sw = true; else e.s0 = true; }
    for (let i = 0; i < 2; i++) {
      const s = F[i], o = F[1 - i], R = e.out ? B : EP, y = lerp(B.ft[i].y, EP.ft[i].y, w), q = _fq.copy(B.fq[i]).slerp(EP.fq[i], w); _a.copy(BL).applyQuaternion(R.fq[i]).add(R.ft[i]); const tx = _a.x, tz = _a.z, ta = yawOf(R.fq[i]);
      if (!s.on) { _b.copy(BL).applyQuaternion(B.fq[i]).add(B.ft[i]); s.on = true; s.x = _b.x; s.z = _b.z; s.a = yawOf(B.fq[i]); }
      const low = (e.x0 ? 1 : 0) * -9 + y + Math.min(_b.copy(BL).applyQuaternion(q).y, _c.copy(HL).applyQuaternion(q).y), g = !e.out && p.f[i].free; let ox = s.x - tx, oz = s.z - tz, oa = turn(s.a - ta), up = 0, tip = 0;
      if (sw && !go && (s.t || low > 0.018)) { const c = 1 - S(0.35, 0.13, 0.87); s.t = 0.36; s.k = 0.35; s.ox = ox / c; s.oz = oz / c; s.oa = oa / c; s.h = Math.max(0.02, s.u / 0.794); }      // 옮기던 발은 그대로 선 자리로 이어 간다
      if (g || go || (low > 0.018 && !e.out)) { const c = Math.exp(-dt * (go ? 13 : g ? 9 : 13)); ox *= c; oz *= c; oa *= c; s.t = 0; }
      else {
        const l = Math.hypot(ox, oz), th = e.out ? 0.007 : 0.025;
        if (!s.t && (l > th || Math.abs(oa) > (e.out ? 0.05 : 0.12)) && !(o.t && o.k < 0.72)) { s.t = clamp(0.24 + l * 0.75, 0.24, 0.44); s.k = 0; s.ox = ox; s.oz = oz; s.oa = oa; s.h = clamp(0.022 + l * 0.17, 0.022, 0.075); }
        if (s.t) { s.k = Math.min(1, s.k + dt / s.t); const c = 1 - S(s.k, 0.13, 0.87); ox = s.ox * c; oz = s.oz * c; oa = s.oa * c; up = sin(PI * s.k); up *= up; tip = 0.34 * up * (1 - s.k); up *= s.h; s.u = up; EP.pel.x += (i ? -1 : 1) * 0.02 * sin(PI * s.k) * (1 - S(p.lift, 0, 0.05)); if (s.k >= 1) s.t = 0; }
      }
      s.x = tx + ox; s.z = tz + oz; s.a = ta + oa; rest = Math.max(rest, s.t ? 1 : Math.hypot(ox, oz));
      q.premultiply(_gq.setFromAxisAngle(UP, turn(s.a - yawOf(q)))); if (tip) q.multiply(eq(_gq, tip, 0, 0)); _b.copy(BL).applyQuaternion(q); EP.fq[i].copy(q); EP.ft[i].set(s.x - _b.x, y + up + 0.135 * sin(tip), s.z - _b.z); EP.toe[i] = lerp(B.toe[i], EP.toe[i], w) + tip * 0.5;
    }
    EP.wf = 1; e.rest = rest;
  }
  /* 다리가 닿는 만큼만 골반을 내린다: 무릎은 거의 곧게 서고, 발은 뜨지 않는다 */
  const LEG = NEW ? (RJ.TH + RJ.ANK) * 0.9985 : 0.86;
  function sink(av, w) {
    const B = av.lay, x = RJ.HPX; _b.copy(B.pel).lerp(EP.pel, w); _fq.copy(B.pq).slerp(EP.pq, w); let d = 0;
    for (let i = 0; i < 2; i++) { const f = EP.wf ? EP.ft[i] : _a.copy(B.ft[i]).lerp(EP.ft[i], w); _c.set(i ? x : -x, 0, 0).applyQuaternion(_fq).add(_b); const r = Math.hypot(_c.x - f.x, _c.z - f.z), n = _c.y - (f.y + Math.sqrt(Math.max(0.01, LEG * LEG - r * r))); d = Math.max(d, (n + Math.sqrt(n * n + 0.00004)) / 2); }
    return Math.min(d, 0.4) * S(w, 0, 0.5);
  }
  function over(av, id, t, w, e, dt, go) {
    poseAt(id, t); solve(EP); EP.up = Math.max(0, -p.no[1]) * 1.3; EP.no.multiplyScalar(0.4); EP.wf = 0; EP.dt = 0; const m = av.m, h = [0, 0];
    if (e) {
      if (e.x0) { const u = S(e.t, 0, 0.4), X = e.x0; if (u >= 1) e.x0 = null; else { for (const k of ['pel', 'no']) EP[k].lerp(X[k], 1 - u); for (const k of ['pq', 'cq', 'hq']) EP[k].slerp(X[k], 1 - u); for (let i = 0; i < 2; i++) { EP.hp[i].lerp(X.hp[i], 1 - u); EP.hq2[i].slerp(X.hq2[i], 1 - u); EP.ep[i].normalize().lerp(X.ep[i], 1 - u); EP.kp[i].normalize().lerp(X.kp[i], 1 - u); EP.ft[i].y = lerp(X.ft[i].y, EP.ft[i].y, u); EP.fq[i].slerp(X.fq[i], 1 - u); EP.toe[i] = lerp(X.toe[i], EP.toe[i], u); } } }      // 다른 몸짓을 하던 가운데 시작했으면 그 자세에서 이어 간다
      EP.dt = dt; EP.fresh = !e.F; plant(av, e, w, dt, go);
    }
    if (m && m.init && G.state !== 'title') for (let i = 0; i < 2; i++) h[i] = clamp(G.PM.floor(av, m, EP.ft[i].x, EP.ft[i].z), -0.35, 0.35) * (EP.wf ? w : 1);
    const lo = Math.min(h[0], h[1], 0) + Math.max(0, Math.min(h[0], h[1])); EP.pel.y += lo; for (let i = 0; i < 2; i++) { EP.ft[i].y += h[i]; EP.hp[i].y += lo; }
    EP.pd = p.lift > 0.02 ? 0 : sink(av, w); LY.put(av, EP, w); LY.stow(av, w); for (let i = 0; i < 2; i++) LY.hand(av, i, w > 0.5 ? KH[p.sh[i]] : '');
    const F = av.face; if (F) { F.talk = w > 0.5 && p.mouth ? 0.7 : 0; if (e && F.gaze && dt > 0) { const y = p.hr[1], v = e.hy === undefined ? 0 : clamp(((y - e.hy) / dt) * 0.16, -0.38, 0.38); e.hy = y; const c = 1 - Math.exp(-10 * dt); e.gx = (e.gx || 0) + (v - (e.gx || 0)) * c; F.gaze[0] = (e.gx + p.gx) * w; F.gaze[1] = p.gy * w; } }      // 눈이 고개보다 먼저 간다
  }
  function fin(av) { av.em = null; LY.hand(av, 0, ''); LY.hand(av, 1, ''); const F = av.face; if (F) { F.talk = 0; if (F.gaze) F.gaze[0] = F.gaze[1] = 0; } }
  function layer(av, s, dt, e, base) {
    const go = s.speed > 0.4 || !!s.air || !!s.down || !!s.swim || !!s.prone || s.veh >= 0;
    if (e.w <= 0 && e.out && (go || !(e.rest > 0.007) || (e.ot || 0) > 1.6)) { fin(av); base(av, s, dt); return; }
    const sm = s.smile, c0 = s.cheer, D = E[e.id], t0 = e.t; if (e.sm && e.w > 0.4 && !e.out) s.smile = 1; if (e.w > 0.3) s.cheer = undefined;
    try { base(av, s, dt); } finally { s.smile = sm; s.cheer = c0; }
    e.t += dt; if (!e.stay && busy(s, e.net)) e.out = true; if (e.t >= D.d * e.rep - (D.loop ? 0 : 0.02)) { if (e.rep > 1 || !e.stay) e.out = true; else e.t = 0; }
    if (e.out) e.ot = (e.ot || 0) + dt; e.w = clamp(e.w + (e.out ? -dt / (go ? 0.3 : D.out || 0.42) : dt / 0.32), 0, 1); if (!e.out) events(av, e, D, t0, e.t); if (!av.posed || !av.root.visible || av.fall) return;
    LY.keep(av); over(av, e.id, D.loop ? e.t : Math.min(e.t, D.d), S(e.w, 0, 1), e, Math.min(dt, 0.12), go); e.sm = p.smile;
  }
  function keep(av) { if (!av.bh) { av.bh = [V3(), V3()]; av.bq = [Q4(), Q4()]; } for (let i = 0; i < 2; i++) { av.bh[i].copy(av.hd[i].position); av.bq[i].copy(av.hd[i].quaternion); } }
  function face(av) { if (av.mouth) av.mouth.visible = p.mouth > 0; }

  /* ───── 작은 그림 ───── 그 몸짓의 진짜 자세에서 관절 자리를 뽑아 막대 사람으로 그린다(돌림판과 모음의 단추 그림). at: 가장 그 몸짓다운 순간 */
  const AT = { stop: 0.7, ok: 0.7, salute: 1, hi: 0.8, thanks: 1.1, come: 0.42, sit: 3, clap: 0.68, no: 0.65, far: 1.6, stretch: 1.9, shrug: 0.9, lace: 1.6, bow: 1.1, point: 1.0, warm: 1.2, dust: 1.4, think: 2.0, jump: 0.72, laugh: 0.9, step: 0.5, tide: 1.9, whirl: 2.4 };
  G.emoteFig = function (id, t, yaw) {
    const D = E[id]; if (!D) return null; poseAt(id, t === undefined ? AT[id] || D.d / 2 : t); solve(EP); const P = EP, ca = cos(yaw === undefined ? 0.5 : yaw), sa = sin(yaw === undefined ? 0.5 : yaw), xy = (v) => [v.x * ca + v.z * sa, v.y], o = {};
    _sq.copy(P.pq).slerp(P.cq, 0.5); PS.set(0, SPY, 0).applyQuaternion(P.pq).add(P.pel); PC.set(0, CHY - SPY, 0).applyQuaternion(_sq).add(PS); NP.set(0, NECK - CHY, 0.008).applyQuaternion(P.cq).add(PC); o.pel = xy(P.pel); o.sp = xy(PS); o.neck = xy(NP); o.head = xy(_p.set(0, 0.15, 0.02).applyQuaternion(P.hq).add(NP));
    const ik = (a, b, l1, l2, pole) => { _X.subVectors(b, a); const d = Math.min(_X.length(), (l1 + l2) * 0.999); _X.normalize(); const u = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)); _Y.copy(pole).addScaledVector(_X, -pole.dot(_X)); if (_Y.lengthSq() < 1e-6) _Y.set(0, 0, 1); _Y.normalize(); return _Z.copy(a).addScaledVector(_X, u).addScaledVector(_Y, h); };
    o.arm = []; o.leg = [];
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1; _a.set(A.SHX * s, A.SHO - CHY, 0).applyQuaternion(P.cq).add(PC); const w = xy(_a), e = xy(ik(_a, P.hp[i], A.AL1, A.AL2, P.ep[i])); o.arm.push([w, e, xy(P.hp[i]), xy(_p.set(0, 0, 0.11).applyQuaternion(P.hq2[i]).add(P.hp[i]))]);
      _a.set(0.085 * s, -0.03, 0).applyQuaternion(P.pq).add(P.pel); const h = xy(_a), k = xy(ik(_a, P.ft[i], A.TH, A.ANK, P.kp[i])); o.leg.push([h, k, xy(P.ft[i]), xy(_p.set(0, -0.05, 0.13).applyQuaternion(P.fq[i]).add(P.ft[i]))]);
    }
    return o;
  };
  const figs = {}, FULL = { sit: 1, lace: 1, bow: 1, jump: 1, step: 1, tide: 1, whirl: 1 }, VIEW = { stop: -1.2, ok: -1.1, salute: 0.1, hi: 0.1, bow: 1.1, lace: 0.9, sit: 0.9, thanks: 0.2, come: -1.2, far: 0.15, point: -1.25, laugh: 0.25, think: 0.2, dust: 0.2, warm: 0, clap: 0, no: 0, stretch: 0.05, shrug: 0, step: 0.2, tide: 0.1, whirl: 0.2 }; let nid = 0;
  /* 곁들이는 표시 [길, 굵기]: 24×24 자리의 오른쪽 위나 왼쪽 위. 사람은 그만큼 비켜 조금 작게 그린다. at: 사람을 옮길 만큼 [x, y] */
  const MARK = { stop: { p: [['M3 2.500L3 9.500', 1.8], ['M6.500 2.500L6.500 9.500', 1.8]], at: [2.4, 1.4] }, ok: { p: [['M2.500 6L5.200 8.800L10 2.800', 1.8]], at: [2.4, 1.4] }, salute: { p: [['M18.500 2L18.500 9.500', 1.5], ['M22 2L22 9.500', 1.5]], at: [-2.4, 1] }, hi: { p: [['M2.2 9.200A6 6 0 0 1 2.2 3', 1.4], ['M10.8 3.200A6 6 0 0 1 11.200 8.200', 1.4]], at: [1.5, 1] }, thanks: { p: [['M19 9.500C15.500 7 14.800 5.200 15.600 3.700C16.500 2.200 18.500 2.500 19 4.200C19.500 2.500 21.500 2.200 22.400 3.700C23.200 5.200 22.500 7 19 9.500', 1.5]], at: [-3, 1] },
    come: { p: [['M2 9.500C2 4.500 5.500 2.800 10 3.800', 1.5], ['M7.600 1L10.400 3.900L7.200 6.400', 1.5]], at: [2.8, 1.8] }, clap: { p: [['M12 1.200L12 4', 1.5], ['M5.500 2.500L7.300 5', 1.5], ['M18.500 2.500L16.700 5', 1.5]], at: [0, 2.6] }, no: { p: [['M17 2.500L22.500 8', 2], ['M22.500 2.500L17 8', 2]], at: [-2.5, 1] },
    far: { p: [['M16.500 4.500L19 4.500', 1.6], ['M20.800 4.500L23.200 4.500', 1.6]], at: [-2, 1] }, stretch: { p: [['M3.500 9L3.500 2.500L1.500 5M3.500 2.500L5.500 5', 1.4], ['M20.500 9L20.500 2.500L18.500 5M20.500 2.500L22.500 5', 1.4]], at: [0, 1] }, point: { p: [['M10 4.500L2 4.500', 1.6], ['M5 1.500L2 4.500L5 7.500', 1.6]], at: [2.2, 1.8] },
    warm: { p: [['M7.500 6C6 4.500 9 3 7.500 1', 1.4], ['M12 6C10.500 4.500 13.500 3 12 1', 1.4], ['M16.500 6C15 4.500 18 3 16.500 1', 1.4]], at: [0, 3.4] }, dust: { p: [['M18 4L18.010 4', 2.2], ['M21.500 6.500L21.510 6.500', 1.7], ['M19.500 9L19.510 9', 1.5], ['M22 2.500L22.010 2.500', 1.4]], at: [-2, 1] },
    think: { p: [['M17.200 4.200A2.700 2.700 0 1 1 20.500 6.700L20.500 8.200', 1.6], ['M20.500 11L20.510 11', 1.9]], at: [-3, 1] }, jump: { p: [['M5 22.500L3.500 18.500', 1.4], ['M19 22.500L20.500 18.500', 1.4], ['M9 23L15 23', 1.4]], at: [0, -1.2] }, laugh: { p: [['M18 3.500L21 1.800', 1.5], ['M18.800 6.200L22.500 6.200', 1.5], ['M18 8.900L21 10.600', 1.5]], at: [-2.500, 1] },
    step: { p: [['M18 8L18 2.500L22.500 1.500L22.500 7', 1.4], ['M17 8L17.010 8', 2.6], ['M21.500 7L21.510 7', 2.6]], at: [-2.5, 0] }, tide: { p: [['M1.500 22Q4.100 19.500 6.700 22T12 22T17.300 22T22.500 22', 1.5]], at: [0, -1.6] }, whirl: { p: [['M3.500 17.500C3.500 22 20.500 22 20.500 17.500', 1.4], ['M20.800 20.800L20.500 17.300L17.300 18.600', 1.4]], at: [0, -1.4] } };
  /* 손짓은 허리 위만 크게, 온몸을 쓰는 것은 온몸을 그린다. 몸 앞을 지나는 팔은 둘레를 파내어 또렷하게 한다 */
  G.emoteIcon = function (id) {
    if (figs[id] === undefined) {
      const o = E[id] ? G.emoteFig(id, undefined, VIEW[id]) : null; if (!o) return (figs[id] = '');
      const full = FULL[id], hx = o.head, all = [o.pel, o.neck, [hx[0] - 0.13, hx[1] + 0.14], [hx[0] + 0.13, hx[1]]].concat(o.arm[0], o.arm[1], full ? o.leg[0].concat(o.leg[1]) : [[o.pel[0], o.pel[1] - 0.1]]); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const q of all) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
      const mk = MARK[id], sz = mk ? (full ? 19.5 : 17.5) : 21, ox = 12 + (mk ? mk.at[0] : 0), oy = 12 + (mk ? mk.at[1] : 0), k = Math.min(sz / (y1 - y0), sz / (x1 - x0), 24), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, q = (v) => (ox + (v[0] - cx) * k).toFixed(1) + ' ' + (oy - (v[1] - cy) * k).toFixed(1), L = (a, w) => '<path d="M' + a.map(q).join('L') + '" stroke-width="' + (w * k).toFixed(2) + '"/>', h = q(hx).split(' '), cir = '<circle cx="' + h[0] + '" cy="' + h[1] + '" r="' + (0.125 * k).toFixed(2) + '" fill="FILL" stroke="none"/>';
      const G0 = '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"', arms = (w) => L(o.arm[1], w) + L(o.arm[0], w), body = (full ? L(o.leg[1], 0.115) + L(o.leg[0], 0.115) : '') + L([full ? o.pel : [o.pel[0], o.pel[1] - 0.08], o.sp, [o.sp[0] * 0.45 + o.neck[0] * 0.55, o.sp[1] * 0.45 + o.neck[1] * 0.55]], 0.25);
      figs[id] = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><mask id="emk#" maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28"><rect x="-2" y="-2" width="28" height="28" fill="#fff"/><g fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round">' + arms(0.17) + '</g></mask>' + G0 + ' mask="url(#emk#)">' + body + cir.replace('FILL', 'currentColor') + '</g>' + G0 + '>' + arms(0.095) + (mk ? mk.p.map((m) => '<path d="' + m[0] + '" stroke-width="' + m[1] + '"/>').join('') : '') + '</g></svg>';
    }
    return figs[id].replace(/emk#/g, 'emk' + ++nid);
  };
  /* 같은 그림을 캔버스에(VR 판과 바퀴): 몸을 그리고 팔 둘레를 도려낸 뒤 팔을 얹는다 */
  const DR = {};
  G.emoteDraw = function (g, id, cx, cy, size, col) {
    const s = G.emoteIcon(id); if (!s) return; let c = DR[id + col];
    if (!c) {
      c = DR[id + col] = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.scale(128 / 24, 128 / 24); x.lineCap = x.lineJoin = 'round';
      const P = s.split('</mask>'), lines = (t, op, k) => { x.globalCompositeOperation = op; x.strokeStyle = x.fillStyle = k; const re = /<path d="([^"]+)" stroke-width="([\d.]+)"/g; let m; while ((m = re.exec(t))) { x.lineWidth = +m[2]; x.stroke(new Path2D(m[1])); } const h = /<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.]+)"/.exec(t); if (h) { x.beginPath(); x.arc(+h[1], +h[2], +h[3], 0, 7); x.fill(); } };
      const Q = P[1].split('</g>'); lines(Q[0], 'source-over', col); lines(P[0], 'destination-out', '#000'); lines(Q[1], 'source-over', col);
    }
    g.drawImage(c, cx - size / 2, cy - size / 2, size, size);
  };
  /* ───── 시작과 끝 ───── 누구: 나(G.player), 봇, 다른 사람, 또는 캐릭터(av) */
  const avOf = (who) => (who === G.player || !who ? G.meAv : who.av || (who.root ? who : null));
  G.emoteStart = function (who, id, o) { const av = avOf(who); if (!av || !E[id]) return false; const w = av.em ? av.em.w : 0; const was = av.em; av.em = { F: was ? was.F : null, x0: NEW && w > 0.02 && av.posed && av.T ? LY.snap(av) : null, id: id, t: 0, w: w, out: false, stay: !!(o && o.stay), net: !!(o && o.net), done: o && o.done, rep: (o && o.rep) || (E[id].loop ? 60 : 1), ev: 0 }; return true; };
  /* 말에 딸린 손짓: 총을 든 채(걸으면서도) 왼손으로만 한다. k 'wave' 'point' 'come' 'stop' 'ok' 'salute', at 가리킬 월드 자리 { x, y, z } */
  G.gesture = function (who, k, at, sec) { const av = avOf(who); if (!NEW || !av || av.em || (av.gz && av.gz.k === k)) return false; av.gz = { k: k, at: at || null, t: sec || 1.7 }; return true; };
  function hands(av, s, dt, base) {
    const g = av.gz, r = av.root, e0 = s.emote, y0 = s.emoteYaw, p0 = s.emotePitch; g.t -= dt; if (g.t <= 0 || av.em || s.speed > 4.6 || s.shotT > 0 || s.sees || busy(Object.assign(BZ, s, { speed: 0 }), false)) { av.gz = null; base(av, s, dt); return; }
    s.emote = g.k; if (g.at) { const dx = g.at.x - r.position.x, dz = g.at.z - r.position.z; s.emoteYaw = G.angDiff(r.rotation.y, Math.atan2(dx, dz)); s.emotePitch = Math.atan2(g.at.y - r.position.y - 1.4, Math.hypot(dx, dz)); }
    try { base(av, s, dt); } finally { s.emote = e0; s.emoteYaw = y0; s.emotePitch = p0; }
  }
  const BZ = {};
  G.emoteStop = function (who) { const av = avOf(who); if (av && av.em) av.em.out = true; };
  G.emoting = function (who) { const av = avOf(who); return av && av.em && !av.em.out ? av.em.id : ''; };
  G.emoteOwn = OWN || NEW;
  G.emoteLen = (id) => (E[id] ? E[id].d : 0);
  const SURF = (av) => { const q = av.root.position; return G.surfaceAt ? G.surfaceAt(q.x, q.y, q.z) : 'grass'; };
  /* 몸짓에 맞는 작은 소리와 먼지: 박수, 춤의 발소리, 착지 */
  function events(av, e, d, t0, t1) {
    const D = E[e.id], au = G.audio, q = av.root.position, m = G.camera.matrixWorld.elements, dx = q.x - m[12], dz = q.z - m[14], far = Math.hypot(dx, dz); if (far > 26 || !au) return;
    const pan = G.panTo ? G.panTo(q.x, q.z) : 0, hit = (per, off) => Math.floor((t1 - off) / per) > Math.floor((t0 - off) / per);
    if (D.clap && t1 > D.c0 && t0 < D.c1 && hit(D.clap, 0) && au.stepSnd) au.stepSnd('wood', true, far + 2, pan, true);
    if (D.beat) { const per = (60 / D.bpm) * D.beat; if (hit(per, 0) && au.stepSnd) au.stepSnd(SURF(av), false, far + 2, pan, true); }
    if (D.land) for (const l of D.land) if (t0 < l && t1 >= l) { if (au.stepSnd) au.stepSnd(SURF(av), true, far, pan); if (G.dust && far < 20) for (let i = 0; i < 4; i++) G.dust(q.x + (Math.random() - 0.5) * 0.5, q.y + 0.06, q.z + (Math.random() - 0.5) * 0.5, 0.6, 0.55, 0.46, 0.34, 0.8, 0.25); }
    if (D.puff) for (const l of D.puff) if (t0 < l && t1 >= l && G.dust && far < 14) G.dust(q.x + (Math.random() - 0.5) * 0.4, q.y + 1.2 - (l > 2 ? 0.3 : 0), q.z + (Math.random() - 0.5) * 0.4, 0.62, 0.61, 0.58, 0.26, 0.9, 0.1);
  }
  /* 뼈에 직접 적지 못하는 캐릭터: 이름만 건네고 드나드는 움직임은 그쪽에 맡긴다. 시간, 그치는 때, 소리는 여기서 그대로 센다 */
  function kin(av, s, dt, e, base) {
    const D = E[e.id], t0 = e.t, m0 = s.emote, c0 = s.cheer; e.t += dt; if (!e.stay && busy(s, e.net)) e.out = true; if (e.t >= D.d * e.rep - (D.loop ? 0 : 0.02)) { if (e.rep > 1 || !e.stay) e.out = true; else e.t = 0; }
    e.w = clamp(e.w + (e.out ? -dt / 0.34 : dt / 0.28), 0, 1); if (!e.out) { s.emote = KIN[e.id]; s.cheer = undefined; }
    try { base(av, s, dt); } finally { s.emote = m0; s.cheer = c0; }
    if (!e.out && !av.isFar) events(av, e, D, t0, e.t); if (e.w <= 0) av.em = null;
  }
  function busy(s, net) { return s.speed > 0.7 || s.air || s.down || s.ride || s.veh >= 0 || s.swim || s.prone || (s.aim && !net) || s.reloadT > 0 || s.flinchT > 0.05 || s.healT > 0 || s.throwT > 0 || s.meleeT > 0; }

  G.on('init', () => {
    const base = G.poseAvatar; if (!base) return;
    G.poseAvatar = function (av, s, dt) {
      const e = av.em;
      if (!e) { if (av.gz) hands(av, s, dt, base); else base(av, s, dt); return; }
      if (NEW) { layer(av, s, dt, e, base); return; }
      if (!OWN) { kin(av, s, dt, e, base); return; }
      if (e.w <= 0 && e.out) { av.em = null; setHand(av, 0, ''); setHand(av, 1, ''); base(av, s, dt); return; }
      const T = av.tails, B = av.btails, sm = s.smile; av.tails = none; av.btails = none; if (e.sm && e.w > 0.4 && !e.out) s.smile = 1; const c0 = s.cheer; if (e.w > 0.3) s.cheer = undefined;
      try { base(av, s, dt); } finally { av.tails = T; av.btails = B; s.smile = sm; s.cheer = c0; }
      const st = av.A; if (!st || !st.init || av.isFar) { e.t += dt; if (av.isFar) { const D0 = E[e.id]; if (e.t > D0.d * e.rep || busy(s, e.net)) av.em = null; } return; }
      if (st.acc === 0 || !av.bh) keep(av);
      const D = E[e.id], t0 = e.t; e.t += dt; if (!e.stay && busy(s, e.net)) e.out = true; if (e.t >= D.d * e.rep - (D.loop ? 0 : 0.02)) { if (e.rep > 1 || !e.stay) e.out = true; else e.t = 0; }
      e.w = clamp(e.w + (e.out ? -dt / 0.34 : dt / 0.28), 0, 1);
      poseAt(e.id, D.loop ? e.t : Math.min(e.t, D.d)); e.sm = p.smile; solve(EP); mixTo(EP, st.C, S(e.w, 0, 1), av, st); put(av, e.w);
      for (let i = 0; i < 2; i++) setHand(av, i, e.w > 0.5 ? p.sh[i] : '');
      if (av.tails.length && av.head) A.swingTails(av.head, av.tails, dt); if (av.btails.length) A.swingTails(av.pelvis, av.btails, dt);
      if (av.mouth && e.w > 0.5) av.mouth.visible = p.mouth > 0 || av.mo > 0; if (!e.out) events(av, e, D, t0, e.t);
      if (e.w <= 0) { av.em = null; setHand(av, 0, ''); setHand(av, 1, ''); }
    };
  });
  /* 다른 모습으로 바뀌면(차림을 바꿔 새로 만들면) 하던 몸짓은 그친다. 왼손 모양은 총을 바꿀 때 pmavatar.js가 되돌리므로 표시도 지운다 */
  G.on('init', () => { const h0 = G.holdWeapon; if (h0) G.holdWeapon = function (av, id) { const p0 = av && av.pose; h0(av, id); if (av && av.hs && av.pose !== p0) av.hs[1] = ''; }; });
})();
