/* 잿빛 고리 · netcode — 자리와 상태를 짧은 글로 줄이고 푼다. 게임(window.G.netcode)과 부하 시험(dev/swarm.js)이 같이 쓴다. 중계 서버(dev/relay.py)는 줄 길이와 온전한 줄의 자리만 안다.
   글자 하나가 여섯 비트다. 한 줄: [무엇이 들었는가 1][차례 1] 온전한 줄이면 x3 z3 y3 방향2, 아니면 온전한 줄에서 벌어진 만큼 dx2 dz2 (dy2) 방향2, 그리고 있을 때만 고개1 상태3 차12 체력2.
   무엇이 들었는가: 1 온전한 줄, 2 높이, 4 고개, 8 상태, 16 차, 32 체력. 온전한 줄에 빠진 값은 기본값, 짧은 줄에 빠진 값은 온전한 줄과 같은 값이다.
   자리 1/64 m, 방향 0.09도. 가만히 서 있으면 여덟 글자, 뛰면 여덟~열한 글자 */
(function () {
  'use strict';
  const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', VAL = new Int16Array(128).fill(-1), TAU = Math.PI * 2;
  for (let i = 0; i < 64; i++) VAL[CH.charCodeAt(i)] = i;
  const e1 = (v) => CH[v & 63], e2 = (v) => CH[(v >> 6) & 63] + CH[v & 63], e3 = (v) => CH[(v >> 12) & 63] + CH[(v >> 6) & 63] + CH[v & 63];
  const d1 = (s, i) => VAL[s.charCodeAt(i) & 127], d2 = (s, i) => (VAL[s.charCodeAt(i) & 127] << 6) | VAL[s.charCodeAt(i + 1) & 127], d3 = (s, i) => (d2(s, i) << 6) | VAL[s.charCodeAt(i + 2) & 127];
  const lim = (v, hi) => (v < 0 ? 0 : v > hi ? hi : v), qp = (v) => lim(Math.round((v + 2048) * 64), 262143), qh = (v) => lim(Math.round((v + 64) * 64), 262143), up = (q) => q / 64 - 2048, uh = (q) => q / 64 - 64;
  const qa = (a) => Math.round((a / TAU) * 4096) & 4095, ua = (q) => (q / 4096) * TAU, qv = (v) => lim(Math.round((v + 64) * 32), 4095), uv = (q) => q / 32 - 64;
  const LEN = [];
  for (let m = 0; m < 64; m++) LEN.push((m & 1 ? 13 : 8 + (m & 2 ? 2 : 0)) + (m & 4 ? 1 : 0) + (m & 8 ? 3 : 0) + (m & 16 ? 12 : 0) + (m & 32 ? 2 : 0));
  const KEYT = 1.4;                                            // 온전한 줄을 적어도 이만큼마다(초)

  const C = { CH: CH, LEN: LEN, KEYT: KEYT, e1: e1, e2: e2, e3: e3, d1: d1, d2: d2, d3: d3, qp: qp, qh: qh, up: up, uh: uh, qa: qa, ua: ua,
    ok: (s) => typeof s === 'string' && /^[A-Za-z0-9_-]*$/.test(s) };
  /* 상태 f의 비트 */
  C.F = { crouch: 1, air: 2, alive: 4, glide: 8, deck: 16, ready: 32, hide: 32, down: 64, squad: 128, sit: 128, prone: 256, swim: 512, aim: 1024, reload: 2048, heal: 4096, slide: 8192, away: 16384, revive: 32768, leanL: 65536, leanR: 131072 };
  /* 시각은 2 ms 단위 두 글자(8.19초마다 되풀이된다) */
  C.stamp = (t) => Math.floor(t * 500) & 4095;

  /* 보내는 쪽: 한 몸의 온전한 줄을 기억한다 */
  C.encoder = () => ({ has: false, seq: 0, kt: -9, x: 0, y: 0, z: 0, pit: 32, f: 4, hp: 100, last: '', key: false, at: -9 });
  /* s: { x, y, z, yaw, pitch -1~1, f, hp 0~100, k 활력 0~100, v 차 번호(-1), vx, vz, vw, vs } → 줄. E.key에 온전한 줄인지, E.same에 지난번과 똑같은지 */
  C.write = function (E, s, now, full) {
    const x = qp(s.x), y = qh(s.y), z = qp(s.z), yaw = qa(s.yaw), pit = Math.round(lim(s.pitch + 1, 2) * 31) + 1, f = s.f & 262143, hp = lim(Math.round(s.hp), 100) | (lim(Math.round((s.k || 0) / 3.23), 31) << 7);
    const dx = x - E.x + 2048, dy = y - E.y + 2048, dz = z - E.z + 2048;
    const key = full || !E.has || f !== E.f || now - E.kt > KEYT || dx < 0 || dx > 4095 || dy < 0 || dy > 4095 || dz < 0 || dz > 4095;
    let m, o;
    if (key) {
      m = 1; E.has = true; E.kt = now; E.seq = (E.seq + 1) & 63; E.x = x; E.y = y; E.z = z; E.pit = pit; E.f = f; E.hp = hp;
      o = e1(E.seq) + e3(x) + e3(z) + e3(y) + e2(yaw);
      if (pit !== 32) { m |= 4; o += e1(pit); }
      if (f !== 4) { m |= 8; o += e3(f); }
    } else {
      m = 0; o = e1(E.seq) + e2(dx) + e2(dz);
      if (dy !== 2048) { m |= 2; o += e2(dy); }
      o += e2(yaw);
      if (pit !== E.pit) { m |= 4; o += e1(pit); }
    }
    if (s.v >= 0) { m |= 16; o += e2(s.v) + e3(qp(s.vx)) + e3(qp(s.vz)) + e2(qa(s.vw)) + e2(qv(s.vs)); }
    if (key ? hp !== 100 : hp !== E.hp) { m |= 32; o += e2(hp); }
    o = e1(m) + o; E.key = key; E.same = !key && o === E.last; E.last = o;
    return o;
  };
  /* 받는 쪽: R은 온전한 줄의 기억 { seq, x, y, z, pit, f, hp }. 글 s의 i번째부터 한 줄을 읽어 o에 적고 다음 자리를 돌려준다. 못 읽으면 -1. o.ok가 거짓이면 온전한 줄을 놓친 것이라 버린다 */
  C.memory = () => ({ seq: -1, x: 0, y: 0, z: 0, pit: 32, f: 4, hp: 100 });
  C.read = function (R, s, i, o) {
    const m = d1(s, i), n = m >= 0 ? i + LEN[m] : -1;
    if (n < 0 || n > s.length) return -1;
    const seq = d1(s, i + 1);
    let x, y, z, yaw, p = R.pit, f = R.f, hp = R.hp;
    i += 2;
    if (m & 1) { x = d3(s, i); z = d3(s, i + 3); y = d3(s, i + 6); yaw = d2(s, i + 9); i += 11; p = 32; f = 4; hp = 100; }
    else {
      x = R.x + d2(s, i) - 2048; z = R.z + d2(s, i + 2) - 2048; i += 4; y = R.y;
      if (m & 2) { y += d2(s, i) - 2048; i += 2; }
      yaw = d2(s, i); i += 2;
    }
    if (m & 4) p = d1(s, i++);
    if (m & 8) { f = d3(s, i); i += 3; }
    o.v = -1;
    if (m & 16) { o.v = d2(s, i); o.vx = up(d3(s, i + 2)); o.vz = up(d3(s, i + 5)); o.vw = ua(d2(s, i + 8)); o.vs = uv(d2(s, i + 10)); i += 12; }
    if (m & 32) { hp = d2(s, i); i += 2; }
    if (m & 1) { R.seq = seq; R.x = x; R.y = y; R.z = z; R.pit = p; R.f = f; R.hp = hp; }
    o.ok = seq === R.seq; o.key = !!(m & 1);
    o.x = up(x); o.y = uh(y); o.z = up(z); o.yaw = ua(yaw); o.pitch = (p - 1) / 31 - 1; o.f = f; o.hp = hp & 127; o.k = (hp >> 7) * 3.23;
    return n;
  };
  if (typeof window !== 'undefined' && window.G) window.G.netcode = C;
  if (typeof module !== 'undefined') module.exports = C;
})();
