/* 잿빛 고리 · hitvol — 맞는 몸. 사람마다 머리·목·가슴·배·팔·손·다리·발을 캡슐(두 점과 반지름)로 두고, 지금 정말 취한 자세를 따라간다. 배낭과 총은 몸이 아니다.
   사람의 캡슐표와 자세는 pmhit.js가 만든다(보이는 뼈를 그대로 읽는다). 여기에는 훈련 표적의 캡슐, 광선과 캡슐, 뚫고 가는 셈, 움직이는 표적이 있다.
   싸다: 먼저 공 하나로 거르고, 탄이 몸 곁을 지날 때만 캡슐을 셈한다. 객체는 사람마다 한 번만 만들어 돌려쓴다 */
(function () {
  'use strict';
  const G = window.G, P = G.player;

  /* 훈련 표적: 과녁은 판 모양, 풍선은 길쭉한 덩어리 */
  const TG = { board: [['head', 0, 1.62, 0, 1.66, 0.15], ['chest', -0.15, 0.89, -0.15, 1.31, 0.13], ['chest', 0.15, 0.89, 0.15, 1.31, 0.13], ['chest', 0, 0.89, 0, 1.31, 0.13]], ball: [['chest', 0, 0.52, 0, 1.38, 0.42]] };
  function target(t) {
    const K = TG[t.kind] || TG.board, L = t.hv && t.hv.length === K.length ? t.hv : (t.hv = K.map((k) => ({ ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, r: k[5], part: k[0], side: -1 })));
    for (let i = 0; i < K.length; i++) { const k = K[i], c = L[i]; c.ax = t.x + k[1]; c.ay = t.y + k[2]; c.az = c.bz = t.z; c.bx = t.x + k[3]; c.by = t.y + k[4]; }
    L.src = 'target'; L.fx = L.fy = 0; L.fz = 0; L.hx = L.hy = L.hz = 0;
    return L;
  }

  /* 그 사람의 캡슐 목록: 여기에는 훈련 표적만 있다. 사람은 다음에 읽는 pmhit.js가 G.hitParts를 감싸 새 뼈대에서 셈한다 */
  G.hitParts = (t) => target(t);

  /* ── 광선과 몸 ── */
  /* 광선과 캡슐. 닿는 거리(광선 매개변수 0~), 없으면 -1. 처음부터 안에 있으면 0.
     위치와 방향을 캡슐의 축을 따라 잰 높이와 축에 수직인 옆 성분으로 나눈다. 옆으로 반지름 안에 드는 때를 찾고, 그때의 높이가 몸통을 벗어나면 가까운 끝의 공으로 다시 잰다 */
  function capT(ox, oy, oz, dx, dy, dz, c, r) {
    let ux = c.bx - c.ax, uy = c.by - c.ay, uz = c.bz - c.az; const px = ox - c.ax, py = oy - c.ay, pz = oz - c.az, len = Math.sqrt(ux * ux + uy * uy + uz * uz);
    if (len > 1e-7) { ux /= len; uy /= len; uz /= len; } else { ux = uz = 0; uy = 1; }
    const high = px * ux + py * uy + pz * uz, climb = dx * ux + dy * uy + dz * uz;          // 지금 높이, 나아가며 높이가 바뀌는 빠르기
    const sx = px - high * ux, sy = py - high * uy, sz = pz - high * uz, vx = dx - climb * ux, vy = dy - climb * uy, vz = dz - climb * uz;
    const off = high < 0 ? high : high > len ? high - len : 0, away = sx * sx + sy * sy + sz * sz - r * r, speed = vx * vx + vy * vy + vz * vz;
    if (away + off * off < 0) return 0;                       // 이미 안에 있다
    let end = climb > 0 ? 0 : len;                            // 축과 나란히 날면 먼저 만나는 쪽의 끝
    if (speed > 1e-9) {
      const near = -(sx * vx + sy * vy + sz * vz) / speed, half = near * near - away / speed;
      if (half < 0) return -1;                                // 옆으로 반지름 안에 드는 때가 없다
      const t = near - Math.sqrt(half), at = high + climb * t;
      if (at > 0 && at < len) return t >= 0 ? t : -1;
      end = at <= 0 ? 0 : len;
    }
    const k = high - end, ex = sx + k * ux, ey = sy + k * uy, ez = sz + k * uz, close = -(ex * dx + ey * dy + ez * dz), left = close * close + r * r - ex * ex - ey * ey - ez * ez;      // 끝의 공
    if (left < 0) return -1;
    const t = close - Math.sqrt(left);
    return t >= 0 ? t : -1;
  }
  G.rayCapsule = capT;
  const LIMB = { arm: 1, hand: 1, thigh: 1, shin: 1, foot: 1 };
  G.partIsLimb = (p) => LIMB[p] === 1;

  /* 한 줄의 탄이 이 사람의 어디에 맞는가. 결과 R(돌려쓴다): t 거리(안 맞았으면 Infinity), part 부위, k 피해에 곱할 몫, limb 먼저 뚫고 온 팔다리, back 등 뒤에서 왔는가, side -1 가운데 0 오른쪽 1 왼쪽.
     팔이나 총 든 손이 몸 앞을 가리면 탄은 그것을 지나 몸에 박힌다: 뒤에 머리·목·가슴·배가 있으면 그쪽으로 치되 조금 약해진다(손에 맞았다고 가슴이 멀쩡하지는 않다) */
  const R = (G.bodyHit = { t: Infinity, part: 'chest', k: 1, limb: '', back: false, side: -1 });
  const THRU = { hand: 0.94, arm: 0.88, foot: 0.86, shin: 0.84, thigh: 0.74 };
  /* pad: 탄이 아니라 도끼날·던진 것처럼 굵은 것의 반지름(m) */
  G.rayBody = function (t, ox, oy, oz, dx, dy, dz, max, pad) {
    R.t = Infinity; R.limb = ''; R.k = 1; R.side = -1;
    const g = t.av && t.av.root && t.av.root.visible ? t.av.root.position : t, bx = t.isPlayer ? t.hx : g.x, bz = t.isPlayer ? t.hz : g.z, cx = bx - ox, cy = (t.isPlayer ? t.y : g.y) + 0.85 - oy, cz = bz - oz, al = cx * dx + cy * dy + cz * dz, p = pad || 0, rr = 1.95 + p;
    if (al < -rr || al > max + rr || cx * cx + cy * cy + cz * cz - al * al > rr * rr) return R;
    const L = G.hitParts(t);
    let core = Infinity, ci = -1, lim = Infinity, li = -1;
    for (let i = 0; i < L.length; i++) {
      const c = L[i], q = capT(ox, oy, oz, dx, dy, dz, c, c.r + p);
      if (q < 0 || q > max) continue;
      if (LIMB[c.part]) { if (q < lim) { lim = q; li = i; } } else if (q < core) { core = q; ci = i; }
    }
    if (ci < 0 && li < 0) return R;
    if (ci >= 0) {
      const c = L[ci];
      R.t = core; R.part = c.part;
      if (li >= 0 && lim < core) { R.limb = L[li].part; R.k = THRU[R.limb]; R.t = lim; }
      if (c.part === 'head' && L.src !== 'target') {           // 얼굴: 머리의 앞쪽 아래(이마선 밑). 방탄모가 다 가리지 못한다
        const px = ox + dx * core - L.hx, py = oy + dy * core - L.hy, pz = oz + dz * core - L.hz, f = px * L.fx + py * L.fy + pz * L.fz;
        if (f > c.r * 0.42 && py < c.r * 0.3) R.part = 'face';
      }
    } else { R.t = lim; R.part = L[li].part; R.side = L[li].side; }
    R.back = dx * L.fx + dz * L.fz > 0.45;
    return R;
  };

  /* ── 움직이는 표적 ── 탄은 한 프레임 동안 여러 미터를 날고 표적도 그사이 움직인다. 프레임마다 사람들의 빠르기를 적어 두고, 탄의 한 구간을 볼 때 그 시간만큼 표적이 갈 거리를 셈에 넣는다(combat.js의 G.nearBody).
     그래서 초당 30장이든 72장이든 같은 곳에 맞는다. o: 결과를 담는 { x, y, z }, T: 구간을 나는 시간(초) */
  let frame = 0;
  const spot = (t) => (t.isPlayer ? null : t.av && t.av.root && t.av.root.visible ? t.av.root.position : t);
  G.shiftOf = function (t, o, T) {
    if (t.hvF !== frame || !(T > 0)) { o.x = o.y = o.z = 0; return false; }
    o.x = t.hvx * T; o.y = t.hvy * T; o.z = t.hvz * T;
    return true;
  };
  function note(t, dt) {
    const g = spot(t), x = g ? g.x : t.hx, y = g ? g.y : t.y, z = g ? g.z : t.hz, dx = x - t.pvx, dy = y - t.pvy, dz = z - t.pvz, ok = t.hvF === frame - 1 && dt > 0 && dx * dx + dy * dy + dz * dz < 2500 * dt * dt + 0.04;      // 순간 이동(내림, 되살아남)은 움직임으로 치지 않는다
    if (ok) { const k = 0.6 / dt; t.hvx = t.hvx * 0.4 + dx * k; t.hvy = t.hvy * 0.4 + dy * k; t.hvz = t.hvz * 0.4 + dz * k; } else t.hvx = t.hvy = t.hvz = 0;      // 멀리 있는 봇은 몇 프레임에 한 번 움직이므로 고르게 편다
    t.pvx = x; t.pvy = y; t.pvz = z; t.hvF = frame;
  }
  G.noteBodies = function (dt) {                              // 프레임 끝에서 한 번(shoot.js가 탄을 다 옮긴 뒤에 부른다)
    const B = G.state === 'room' ? G.dummies : G.bots, O = G.others;
    frame++;
    if (B) for (let i = 0; i < B.length; i++) if (B[i].alive) note(B[i], dt);
    if (O) for (let i = 0; i < O.length; i++) if (O[i].alive) note(O[i], dt);
    note(P, dt);
  };
})();
