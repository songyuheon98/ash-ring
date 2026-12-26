/* 잿빛 고리 · pierce — 탄이 지나는 한 줄: 얇은 것(나무 판·문, 얇은 철판, 칸막이, 가구, 차 문)은 뚫고 약해지며, 벽돌·돌·콘크리트·흙·굵은 나무·엔진에서는 멈춘다.
   셈은 '단단한 나무 몇 cm'로 한다. 재질마다 값(COST)이 있고 탄마다 뚫는 힘(PEN)이 있어, 남는 피해 = 1 - 지나온 값 / 힘. 15%가 안 남으면 그 안에 박힌다.
   G.trace가 사람·벽·땅·물·차를 한 번에 보고, 들어간 자리와 나온 자리를 차례로 적는다(내 총알, 봇의 총알, 시험이 모두 이것을 쓴다). 객체와 배열은 모두 돌려쓴다 */
(function () {
  'use strict';
  const G = window.G, P = G.player;

  /* ── 재질 ── 상자를 쌓을 때의 무늬를 적어 둔다(회벽은 fx2의 표시로는 돌이지만, 얇으면 뚫리는 칸막이다). 방을 꾸밀 때 놓이는 상자는 가구다 */
  let furn = false;
  /* 나중에 더해진 무늬는 fx2가 모두 돌로 적는다: 골판(ribZ)과 철판(sheet11)은 쇠, 모래 자루는 흙, 천막은 천이다. 소리·불꽃·탄흔도 이것을 따른다 */
  const SF_TEX = { ribZ: 'metal', sheet11: 'metal', sack11: 'dirt', cloth: 'cloth' }, sfOf = (t) => { for (const k in SF_TEX) if (G.TEX[k] === t) return SF_TEX[k]; return ''; };
  if (G.solid && G.tex) {
    const solid0 = G.solid;
    G.solid = function () {
      const k = G.boxes.length, r = solid0.apply(this, arguments), t = G.tex(0); G.tex(t);
      const f = t > 9 ? sfOf(t) : '';
      for (let i = k; i < G.boxes.length; i++) { const b = G.boxes[i]; b.tx = t; if (furn) b.furn = true; if (f && (b.sf === undefined || b.sf === 'stone')) b.sf = f; }
      return r;
    };
  }
  if (G.kit && G.kit.furnishRoom) { const f0 = G.kit.furnishRoom; G.kit.furnishRoom = function () { const p = furn; furn = true; try { return f0.apply(this, arguments); } finally { furn = p; } }; }
  /* 재질마다: [상자 하나를 지날 때 한 번 드는 값, 1 cm마다 드는 값]. 값은 단단한 나무 1 cm를 1로 친 것이다. Infinity는 뚫리지 않는다 */
  const COST = (G.PIERCE_COST = {
    leaf: [0, 0.01], cloth: [0.5, 0.02], glass: [0.6, 0.3], plank: [0, 1], board: [1.5, 0.36], furn: [4, 0.1], sheet: [8, 0.25], earth: [0, 4], stone: [Infinity, 0], steel: [Infinity, 0], trunk: [2, 1.9]
  });
  /* 탄마다 뚫는 힘. 작은 탄은 널빤지와 칸막이까지, 중간 탄은 문·철판·가구·차 문까지, 큰 탄은 그 두 겹이나 통나무 집 벽까지 */
  const PEN = (G.PEN = { small: 10, mid: 25, big: 44, shell: 5 });
  const CUT = 0.15, DEEP = 1.7;                               // 남는 몫이 이보다 적으면 박힌다 / 한 번에 살피는 깊이(m)
  G.matOf = function (b) {
    if (b.mk) return b.mk;
    const w = b.x1 - b.x0, d = b.z1 - b.z0, h = b.y1 - b.y0, thin = Math.min(w, d, h), T = G.TEX || {}, s = b.sf;
    let k = 'stone';
    if (COST[b.mat]) k = b.mat;
    else if (b.furn && !(h > 2.3 && thin < 0.3)) k = thin > 1.4 ? 'stone' : 'furn';
    else if (s === undefined) k = b.lamp ? 'sheet' : thin < 0.14 ? 'plank' : 'steel';      // 움직이는 상자: 얇으면 문짝, 두꺼우면 차체·보급 상자
    else if (s === 'wood') k = thin <= 0.3 && Math.max(w, d) > 0.7 ? 'plank' : b.col !== undefined && thin > 0.3 && h < 2.2 ? 'furn' : w < 0.24 && d < 0.24 ? 'plank' : 'trunk';      // 널벽·문 / 궤짝 / 가는 기둥 / 나무 둥치
    else if (s === 'metal') k = thin <= 0.2 || (thin <= 0.35 && h > 1.7 && Math.max(w, d) > 0.8 && (b.tx === T.ribbed || b.tx === T.ribZ)) ? 'sheet' : 'steel';      // 골판 벽은 두께가 30 cm라도 속이 빈 철판 두 장이다
    else if (s === 'cloth') k = 'cloth';
    else if (s === 'grass') k = 'leaf';
    else if (s === 'dirt') k = 'earth';
    else if ((b.tx === T.plaster || b.tx === T.paper) && thin <= 0.145) k = 'board';      // 방을 가르는 벽(14 cm). 그보다 두꺼운 회벽과 마당 담은 벽돌이다
    return (b.mk = k);
  };
  /* 약속된 부름: 이 상자를 지나면 피해가 얼마나 남는가(0 막힘 ~ 1 그대로). cal 탄(기본 mid), len 지나는 길이 m(기본 가장 얇은 쪽) */
  G.pierce = function (b, cal, len) {
    const C = COST[G.matOf(b)], t = len === undefined ? Math.min(b.x1 - b.x0, b.z1 - b.z0, b.y1 - b.y0) : len, k = 1 - (C[0] + C[1] * t * 100) / (PEN[cal] || PEN.mid);
    return k >= CUT ? k : 0;
  };

  /* ── 벽 속 ── 광선이 tIn에서 들어간 뒤 맞붙은 상자들을 지나 바깥으로 나오는 자리와 든 값. 겹친 자리에서는 더 단단한 쪽을 친다 */
  const near = [], AB = new Float64Array(64 * 2), LB = new Array(64), used = new Uint8Array(64), THR = { t: 0, cost: 0, mat: '', n: 0 };
  function slab(b, ox, oy, oz, dx, dy, dz, out) {
    let a = -Infinity, c = Infinity;
    for (let k = 0; k < 3; k++) {
      const o = k === 0 ? ox : k === 1 ? oy : oz, d = k === 0 ? dx : k === 1 ? dy : dz, lo = k === 0 ? b.x0 : k === 1 ? b.y0 : b.z0, hi = k === 0 ? b.x1 : k === 1 ? b.y1 : b.z1;
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return false; continue; }
      const p = (lo - o) / d, q = (hi - o) / d;
      if (p < q) { if (p > a) a = p; if (q < c) c = q; } else { if (q > a) a = q; if (p < c) c = p; }
    }
    if (a > c) return false;
    out[0] = a; out[1] = c;
    return true;
  }
  const ab = [0, 0];
  function through(ox, oy, oz, dx, dy, dz, tIn, first, left) {
    const x0 = ox + dx * tIn, z0 = oz + dz * tIn, x1 = x0 + dx * DEEP, z1 = z0 + dz * DEEP;
    G.nearBoxes(Math.min(x0, x1) - 0.01, Math.max(x0, x1) + 0.01, Math.min(z0, z1) - 0.01, Math.max(z0, z1) + 0.01, near);
    let n = 0;
    for (let i = 0; i < near.length && n < 64; i++) if (slab(near[i], ox, oy, oz, dx, dy, dz, ab) && ab[1] > tIn + 0.002 && ab[0] < tIn + DEEP) { AB[n * 2] = ab[0]; AB[n * 2 + 1] = ab[1]; LB[n] = near[i]; used[n++] = 0; }
    THR.mat = G.matOf(first); THR.cost = 0; THR.n = 0;
    let cur = tIn;
    for (let s = 0; s < 20; s++) {
      let best = -1, bc = -1, next = Infinity;
      for (let i = 0; i < n; i++) {
        const a = AB[i * 2], c = AB[i * 2 + 1];
        if (a <= cur + 0.004 && c > cur + 0.002) { const C = COST[G.matOf(LB[i])], v = C[0] === Infinity ? 1e9 : C[1] * 100 + (used[i] ? 0 : 0.01); if (v > bc) { bc = v; best = i; } if (c < next) next = c; } else if (a > cur && a < next) next = a;
      }
      if (best < 0) break;
      const C = COST[G.matOf(LB[best])];
      if (C[0] === Infinity) { THR.cost = Infinity; THR.t = cur; return THR; }
      if (!used[best]) { used[best] = 1; THR.cost += C[0]; THR.n++; }
      const room = C[1] > 0 ? (left - THR.cost) / (C[1] * 100) : Infinity;
      if (room < next - cur) { THR.cost = Infinity; THR.t = cur + Math.max(0, room); return THR; }      // 이 안에서 힘이 다한다
      THR.cost += C[1] * (next - cur) * 100; cur = next;
      if (cur > tIn + DEEP) { THR.cost = Infinity; THR.t = cur; return THR; }
    }
    THR.t = cur;
    if (oy + dy * cur < G.heightAt(ox + dx * cur, oz + dz * cur) - 0.02) THR.cost = Infinity;      // 나온 곳이 땅속이다
    return THR;
  }

  /* ── 차 ── 차체 상자(차 기준)를 지난다: 문짝 두 겹은 얇은 철판, 엔진 칸은 쇳덩이. 자리에 앉은 사람의 차체 안쪽 몸은 문짝 한 겹 뒤에 있다 */
  const ENGINE = { fourby: [0.92, 9], truck: [1.25, 9], buggy: [-9, -0.82], bike: [-9, 9] }, DOOR = 8, SEATS = 0.05, CAR = { in: 0, out: 0, e0: 0, e1: 0 };
  function carPath(v, ox, oy, oz, dx, dy, dz, tv) {
    const cx = v.x - ox, cz = v.z - oz, sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), lx = -cx * cs + cz * sn, lz = -cx * sn - cz * cs, ly = oy - v.y, ex = dx * cs - dz * sn, ez = dx * sn + dz * cs;
    const E = ENGINE[v.kind] || ENGINE[v.K.key] || engineOf(v);
    CAR.in = tv; CAR.out = tv; CAR.e0 = CAR.e1 = Infinity;
    for (const h of v.K.hull) {
      B6.x0 = h[0]; B6.y0 = h[1]; B6.z0 = h[2]; B6.x1 = h[3]; B6.y1 = h[4]; B6.z1 = h[5];
      if (!slab(B6, lx, ly, lz, ex, dy, ez, ab) || ab[1] < tv || ab[0] > tv + 0.02) continue;
      if (ab[1] > CAR.out) CAR.out = ab[1];
      B6.z0 = Math.max(h[2], E[0]); B6.z1 = Math.min(h[5], E[1]);
      if (B6.z1 > B6.z0 && slab(B6, lx, ly, lz, ex, dy, ez, ab) && ab[1] > tv) { CAR.e0 = Math.max(tv, ab[0]); CAR.e1 = ab[1]; }
    }
    return CAR;
  }
  const B6 = { x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0 };
  const engineOf = (v) => { for (const k in G.VEHICLES) if (G.VEHICLES[k] === v.K) { v.K.key = k; return ENGINE[k] || ENGINE.fourby; } return ENGINE.fourby; };

  /* ── 한 줄 ── 결과 TR(돌려쓴다)
     end: 'air' 아무것도 없음, 'body' 사람, 'wall' 상자에 박힘, 'ground' 땅, 'water' 물, 'car' 차에 박힘, 'tire' 바퀴
     t: 끝난 거리(air면 len), k: 거기까지 남은 피해의 몫(0~1), bot·part·zone·limb·back·side: 맞은 사람과 부위
     ev[0..n-1]: 지나온 것 { k: 'in' 들어감 | 'out' 나옴 | 'car' 차체에 닿음, t, x, y, z, mat, sf, v } */
  const EV = [];
  for (let i = 0; i < 24; i++) EV.push({ k: '', t: 0, x: 0, y: 0, z: 0, mat: '', sf: '', nx: 0, ny: 0, nz: 0, v: null, tire: -1, box: null });
  const TR = (G.traceHit = { end: 'air', t: 0, k: 1, n: 0, ev: EV, bot: null, part: '', zone: 'body', limb: '', back: false, side: -1, v: null, tire: -1, box: null, x: 0, y: 0, z: 0 });
  const nv = new THREE.Vector3();
  function note(k, ox, oy, oz, dx, dy, dz, t, mat, sf, v, tire) {
    if (TR.n >= EV.length) return null;
    const e = EV[TR.n++];
    e.k = k; e.t = t; e.x = ox + dx * t; e.y = oy + dy * t; e.z = oz + dz * t; e.mat = mat; e.sf = sf; e.v = v || null; e.tire = tire === undefined ? -1 : tire; e.box = null; e.nx = -dx; e.ny = -dy; e.nz = -dz;
    return e;
  }
  function facing(e, box, dx, dy, dz, out) {                  // 상자의 어느 면인가. out이면 나온 쪽
    const keep = G.hitBox;
    G.hitBox = box; G.hitNormal(e.x, e.y, e.z, nv); G.hitBox = keep;
    if ((nv.x * dx + nv.y * dy + nv.z * dz > 0) !== !!out) nv.set(out ? dx : -dx, out ? dy : -dy, out ? dz : -dz);
    e.nx = nv.x; e.ny = nv.y; e.nz = nv.z; e.box = box;
  }
  const end = (how, t, k) => { TR.end = how; TR.t = t; TR.k = k; return TR; };
  /* 몸 앞을 가린 팔·손을 지나온 탄이 잃는 몫은 탄이 클수록 적다: 저격탄은 팔뚝을 지나도 가슴에서 거의 그대로다 */
  const SOFT = { small: 1, mid: 0.7, big: 0.35, shell: 1 };
  const body = (B, tb, kk, cal) => { TR.bot = B.bot; TR.part = B.part; TR.zone = G.zoneOf(B.part); TR.limb = B.limb; TR.back = B.back; TR.side = B.side; return end('body', tb, kk * (1 - (1 - B.k) * (SOFT[cal] || 1))); };
  /* cal 탄, k0 이미 지나온 것까지의 몫, who 쏜 사람(P나 봇), only가 있으면 그 사람만 본다(봇의 총알), lead는 이 구간을 나는 시간(초. 0이면 표적의 움직임을 셈하지 않는다) */
  G.trace = function (ox, oy, oz, dx, dy, dz, len, cal, k0, who, only, lead) {
    const pen = PEN[cal] || PEN.mid, mine = who && (who.vehicle || who.ride) || null, room = G.state === 'room', cars = room ? null : G.vehicles;
    let k = k0 === undefined ? 1 : k0, t = 0, left = pen * k;
    TR.n = 0; TR.bot = null; TR.part = ''; TR.zone = 'body'; TR.limb = ''; TR.v = null; TR.tire = -1; TR.box = null; TR.back = false; TR.side = -1;
    /* 사람: 탄은 처음 만난 몸에서 멈추므로 한 번만 찾는다 */
    const B = G.nearBody(ox, oy, oz, dx, dy, dz, len, who, only, lead), tb = B.bot ? B.t : Infinity;
    const wet = dy < -1e-4 && oy > 0 ? oy / -dy : Infinity;
    if (cars) for (let i = 0; i < cars.length; i++) { const b = cars[i].box; if (b) { b.k0 = b.y0; b.k1 = b.y1; b.y0 = b.y1 = -999; } }      // 네모난 자리 대신 차체 모양으로 본다
    let R = null;
    for (let s = 0; s < 9 && !R; s++) {
      const tw = t + G.rayWorld(ox + dx * t, oy + dy * t, oz + dz * t, dx, dy, dz, len - t), box = tw < len ? G.hitBox : null, c = cars ? G.rayVehicles(ox + dx * t, oy + dy * t, oz + dz * t, dx, dy, dz, Math.min(tw, len) - t, mine) : null, tv = c ? c.t + t : Infinity;
      if (tb <= Math.min(tw, tv, wet)) { R = body(B, tb, k, cal); break; }
      if (wet < Math.min(tw, tv) && wet < len) { R = end('water', wet, k); break; }
      if (tv < tw) {
        const v = c.v;
        TR.v = v;
        if (c.tire >= 0) { TR.tire = c.tire; note('car', ox, oy, oz, dx, dy, dz, tv, 'steel', 'metal', v, c.tire); R = end('tire', tv, k); break; }
        note('car', ox, oy, oz, dx, dy, dz, tv, 'sheet', 'metal', v);
        const q = carPath(v, ox, oy, oz, dx, dy, dz, tv), stop = Math.min(tb, q.out);
        if (q.e0 < stop || v.dead) { R = end('car', Math.min(q.e0, stop), k); break; }      // 엔진에 박혔다(타 버린 껍데기도 막아 준다)
        left -= DOOR + SEATS * (stop - tv) * 100; k = left / pen;
        if (k < CUT) { R = end('car', tv, k0 || 1); break; }
        if (tb <= q.out) { R = body(B, tb, k, cal); break; }
        left -= DOOR * 0.6; k = left / pen;
        if (k < CUT) { R = end('car', q.out, k0 || 1); break; }
        t = q.out + 0.003;
        continue;
      }
      if (tw >= len) { R = end('air', len, k); break; }
      if (!box) { R = end('ground', tw, k); break; }
      const m = G.matOf(box), sf = box.sf || 'metal', thr = through(ox, oy, oz, dx, dy, dz, tw, box, left - pen * CUT), T1 = thr.t, cost = thr.cost;
      if (cost === Infinity) {
        if (tb < T1) { R = body(B, tb, k * 0.5, cal); break; }              // 판에 기댄 몸이 벽 안쪽으로 조금 들어가 있다
        TR.box = box; R = end('wall', tw, k); break;
      }
      const e = note('in', ox, oy, oz, dx, dy, dz, tw, m, sf);
      if (e) facing(e, box, dx, dy, dz, false);
      left -= cost; k = left / pen;
      if (tb <= T1 + 0.01) { R = body(B, tb, k, cal); break; }
      if (T1 >= len) { R = end('air', T1, k); break; }          // 이 구간은 여기까지(다음 구간이 벽 너머에서 이어진다)
      const e2 = note('out', ox, oy, oz, dx, dy, dz, T1, m, sf);
      if (e2) facing(e2, box, dx, dy, dz, true);
      t = T1 + 0.003;
    }
    if (cars) for (let i = 0; i < cars.length; i++) { const b = cars[i].box; if (b) { b.y0 = b.k0; b.y1 = b.k1; } }
    if (!R) end('wall', t, k);
    TR.x = ox + dx * TR.t; TR.y = oy + dy * TR.t; TR.z = oz + dz * TR.t;
    return TR;
  };

  /* ── 봇의 한 발 ── (botfight.js가 부른다) 봇은 드러난 곳의 한가운데를 겨누고, 조준이 흔들리는 폭 sg(m)만큼 둥글게 흩어진다. 그 한 줄이 정말 몸에 닿는지 본다.
     앉거나 기대거나 담 너머로 머리만 내민 몸은 그만큼 덜 맞고, 맞은 부위도 뽑기가 아니라 닿은 곳이다. p는 예전 셈의 맞을 확률로, 아주 가까이에서도 여섯 발에 한 발은 빗나가게 하는 데만 쓴다.
     결과 SH(돌려쓴다): hit, x y z 탄이 닿은 곳, part, k 남은 피해의 몫 */
  const SH = { hit: false, x: 0, y: 0, z: 0, part: 'chest', k: 1, limb: '', back: false }, gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) ;
  const eyeOf = (b) => b.y + (b.ride ? 1.05 : b.prone ? 0.35 : b.crouch ? 1.12 : 1.47);
  function line(b, t, ax, ay, az, cal, len) {
    const ox = b.x, oy = eyeOf(b), oz = b.z; let dx = ax - ox, dy = ay - oy, dz = az - oz; const l = Math.hypot(dx, dy, dz) || 1;
    dx /= l; dy /= l; dz /= l;
    const r = G.trace(ox, oy, oz, dx, dy, dz, len || l + 6, cal, 1, b, t, 0);
    SH.hit = r.end === 'body' && r.bot === t; SH.part = r.part; SH.k = r.k; SH.limb = r.limb; SH.back = r.back;
    if (SH.hit || r.end !== 'air') { SH.x = r.x; SH.y = r.y; SH.z = r.z; } else { SH.x = ax; SH.y = ay; SH.z = az; }
    return SH;
  }
  const FIT = (G.AIMFIT = { stand: 0.72, crouch: 0.92, prone: 1, head: 1, wild: 0.9 });      // 예전 어림셈(원 하나)과 맞는 비율이 같아지게 하는 흩어짐 배율. 난이도는 그대로 두고 맞는 자리만 진짜로 만든다
  /* w: 흩어짐에 곱할 배율(봇끼리 싸울 때 판의 속도를 맞추는 몫) */
  G.aimedShot = function (b, t, p, w) {
    const L = G.hitParts(t), ai = b.ai, W = G.WEAPONS[b.weapon] || G.WEAPONS.rifle, sg = (w || 1) * Math.max(0.05, ai && ai.sg || 0.5) * (ai && ai.e < 1 ? FIT.head : t.prone || t.stance === 'prone' ? FIT.prone : t.crouch || t.down ? FIT.crouch : FIT.stand);
    let c = null, h = null, n = 0;
    for (let i = 0; i < L.length; i++) { const q = L[i]; if (q.part === 'chest' && !c) c = q; if (q.part === 'head') h = q; }
    if (!c) c = L[0];
    const only = ai && ai.e < 1 && h ? h : c;                   // 머리만 보이면 머리를 겨눈다
    let x = (only.ax + only.bx) / 2, y = (only.ay + only.by) / 2, z = (only.az + only.bz) / 2;
    if (only === c) for (let i = 0; i < L.length; i++) if (L[i].part === 'belly' && !n) { n = 1; x = x * 0.62 + (L[i].ax + L[i].bx) * 0.19; y = y * 0.62 + (L[i].ay + L[i].by) * 0.19; z = z * 0.62 + (L[i].az + L[i].bz) * 0.19; }
    const dx = x - b.x, dz = z - b.z, l = Math.hypot(dx, dz) || 1, a = Math.random() * 6.2832, wild = Math.random() > FIT.wild && p < 1, m = sg * gauss() + (wild ? 0.45 + 0.3 * Math.random() : 0), u = Math.cos(a) * m, v = Math.sin(a) * m;
    return line(b, t, x + (-dz / l) * u, y + v * 0.92, z + (dx / l) * u, W.ammo);
  };
  /* 봇끼리 쏘는 탄도 내 눈 가까이(120 m)에서는 정말 줄로 난다: 구경하는 싸움에서도 담장이 막고 맞는 부위가 보이는 대로다. 멀면 예전처럼 뽑기로 싸게 셈한다 */
  G.nearEye = function (a, b) {
    const e = G.camera.matrixWorld.elements, x = e[12], z = e[14], ax = a.x - x, az = a.z - z, bx = b.x - x, bz = b.z - z;
    return ax * ax + az * az < 14400 || bx * bx + bz * bz < 14400;
  };
  /* 벽 너머로 몇 발: 방금 상대를 놓친 자리(ai.kx, ky, kz)만 겨눈다. 상대가 아직 거기 있고 벽이 얇으면 맞는다. 지금 어디 있는지는 쓰지 않는다 */
  G.wallShot = function (b, t, dx, dy, dz) {
    if (!t || !t.alive || (t.isPlayer && G.state !== 'play')) return null;
    const W = G.WEAPONS[b.weapon] || G.WEAPONS.rifle, oy = eyeOf(b), len = Math.min(W.range || 200, 160), s = line(b, t, b.x + dx * len, oy + dy * len, b.z + dz * len, W.ammo, len);
    return s.hit ? s : null;
  };
})();
