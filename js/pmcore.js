/* 잿빛 고리 · pmcore — 새 움직임의 바탕. 한 사람의 자세를 켜켜이 정해 뼈대(pprig.js)에 적는다.
   G.PM.drive(p, s, dt): p = { root, rig, T(Joints), sex, look, hand?(i, 모양) } — 스튜디오의 사람이거나 게임의 아바타. s = 게임이 주는 상태(docs/people.md 6번).
   켜(layer)는 차례대로 불린다. 저마다 다른 파일이 맡는다:
     gait   서기·숨·무게 옮기기·제자리 돌기·걷기·뛰기·옆걸음·뒷걸음·앉아 걷기·층계와 비탈·출발과 멈춤·착지. 몸 전체의 자세를 다 정한다(총이 없을 때의 팔 흔들기까지)
     acts   몸 전체가 달라지는 동작: 엎드리기·기기·기절·헤엄·차에 앉기·활강·떨어짐·미끄러지기·담 넘기·일으키기·환호. m.act(0~1)만큼 gait를 덮는다
     arms   총 들기·겨누기·장전·던지기·치료·근접: 가슴·머리를 더 돌리고 팔을 다시 푼다
     react  맞은 충격·반동·흔들림처럼 위에 더하는 것
     flow   마지막에 바탕의 흐름을 매끄럽게 잇는다(pmflow.js가 끼운다)
   한 켜는 (p, m, s, dt)를 받아 p.T만 고친다. 모든 자리는 뿌리 틀이고 길이는 root.scale로 나눈 값이다 */
(function () {
  'use strict';
  const G = window.G, RIG = G.RIG, V3 = THREE.Vector3, Q4 = THREE.Quaternion, clamp = G.clamp, kOf = (r, dt) => 1 - Math.exp(-r * dt);
  const ORDER = ['gait', 'acts', 'arms', 'react'];

  function fresh(p) {
    const h = Math.abs(Math.sin(((p.look && p.look.jacket) | 0) * 0.37 + (p.seed || 0) * 91.7 + ((p.look && p.look.face) | 0)) * 4375.5), r = (k) => { const v = Math.sin((h + k) * 37.3) * 951.7; return v - Math.floor(v); };
    return { t: r(9) * 20, init: false, rnd: r, px: 0, py: 0, pz: 0, ry: 0, vx: 0, vy: 0, vz: 0, v: 0, ax: 0, az: 0, yr: 0, air: 0, act: 0, st: 'ground',      // vx·vz: 뿌리 틀에서 본 속도(vz 앞으로, vx 왼쪽으로, m/s), v 그 크기, ax·az 가속도, yr 도는 빠르기(rad/s), air 떠 있은 시간, st 지금의 큰 상태
      Vx: 0, Vz: 0, snk: 0, drop: false, gun: { p: new V3(0, 1.2, 0.3), q: new Q4(), on: false, stock: 0.3 }, grip: ['open', 'open'], g: {}, a: {}, w: {}, x: {} };      // gun: 든 총의 원점(권총 손잡이)이 놓일 자리와 방향(+z 총구, +y 위), on 손에 있는가 / grip 두 손의 모양 / g·a·w·x 켜마다 마음대로 쓰는 자리(gait, acts, arms, react)
  }
  /* 월드에서의 움직임을 재어 뿌리 틀의 속도로 바꾼다. 발 딛기에 필요한 땅의 높이는 floor로 묻는다 */
  function measure(p, m, s, dt) {
    const r = p.root.position, ry = p.root.rotation.y, sc = p.root.scale.x || 1;
    if (!m.init || Math.abs(r.x - m.px) + Math.abs(r.z - m.pz) > 0.9 + 28 * dt || Math.abs(r.y - m.py) > 5) { m.init = true; m.jump = true; m.px = r.x; m.py = r.y; m.pz = r.z; m.ry = ry; m.vx = m.vy = m.vz = m.ax = m.az = m.yr = m.Vx = m.Vz = m.snk = 0; m.drop = false; }      // jump: 자리를 옮겨 놓았다(발을 새로 놓는다)
    else m.jump = false;
    const c = Math.cos(ry), n = Math.sin(ry), k = kOf(12, dt), ox = m.vx, oz = m.vz; m.Vx += ((r.x - m.px) / dt - m.Vx) * k; m.Vz += ((r.z - m.pz) / dt - m.Vz) * k;      // 빠르기는 월드에서 고르게 한 뒤 뿌리 틀로 돌린다(몸만 돌 때 나아가는 쪽이 따라 돌지 않게)
    m.dx = r.x - m.px; m.dy = r.y - m.py; m.dz = r.z - m.pz; m.dyaw = G.angDiff(m.ry, ry);
    m.vx = c * m.Vx - n * m.Vz; m.vz = n * m.Vx + c * m.Vz; m.vy += (m.dy / dt - m.vy) * kOf(18, dt); m.yr += (m.dyaw / dt - m.yr) * k; m.ax += ((m.vx - ox) / dt - m.ax) * kOf(8, dt); m.az += ((m.vz - oz) / dt - m.az) * kOf(8, dt); m.v = Math.hypot(m.vx, m.vz);
    m.px = r.x; m.py = r.y; m.pz = r.z; m.ry = ry; m.sc = sc; m.t += dt; m.c = c; m.n = n;
    /* 게임이 알리지 않은 떨어짐(봇이 턱이나 지붕에서 내려설 때): 층계 한두 단보다 많이 쉬지 않고 내려가면 떠 있는 것으로 본다 */
    const own = !s.air && !s.ride && !s.vault && !s.swim && !s.down && !s.prone && s.climb === undefined && !m.jump; if (own && m.dy < -3.4 * dt) m.snk -= m.dy; else m.snk = 0; m.drop = own && m.snk > 0.34; m.air = s.air || m.drop ? m.air + dt : 0;
  }
  /* 뿌리 틀의 자리(x, z) 아래 땅이 발밑보다 얼마나 높은가(뿌리 틀 길이). 층계와 집 안의 바닥은 G.standAt(발 높이에서 설 수 있는 가장 높은 바닥)으로 안다.
     발밑과 max(m, 기본 0.5) 넘게 차이 나면 벼랑이나 알 수 없는 바닥이다: 발밑과 같은 높이로 친다 */
  function ground(x, z, y, max) { const h = G.standAt ? G.standAt(x, z, y) : G.floorAt(x, z); return Math.abs(h - y) > (max || 0.5) ? y : h; }      // 월드 자리. y는 발 높이. G.floorAt은 상자·위층·비행선 갑판을 모르므로 발 둘레의 바닥은 꼭 이것으로 잰다
  function floor(p, m, x, z, max) { const r = p.root.position, sc = m.sc || 1; return (ground(r.x + (m.c * x + m.n * z) * sc, r.z + (-m.n * x + m.c * z) * sc, r.y, max) - r.y) / sc; }
  /* 뿌리 틀 ↔ 월드(디딘 발을 월드에 못 박을 때) */
  function toWorld(p, m, v, out) { const r = p.root.position, sc = m.sc || 1; return out.set(r.x + (m.c * v.x + m.n * v.z) * sc, r.y + v.y * sc, r.z + (-m.n * v.x + m.c * v.z) * sc); }
  function toRoot(p, m, w, out) { const r = p.root.position, sc = m.sc || 1, x = (w.x - r.x) / sc, z = (w.z - r.z) / sc; return out.set(m.c * x - m.n * z, (w.y - r.y) / sc, m.n * x + m.c * z); }

  function drive(p, s, dt) {
    const m = p.m || (p.m = fresh(p)); measure(p, m, s, clamp(dt, 0.0005, 0.5)); dt = clamp(dt, 0.0005, 0.12);      // 멀리 있는 사람은 드물게 불린다: 빠르기는 지난 시간 그대로 재고, 용수철들은 잘게
    if (!PM.gait) RIG.fk(p.T, RIG.POSES.stand, p.sex);          // 걸음 켜가 아직 없을 때
    for (const k of ORDER) if (PM[k]) PM[k](p, m, s, dt);
    if (p.hand) for (let i = 0; i < 2; i++) if (m.grip[i] !== m['h' + i]) p.hand(i, (m['h' + i] = m.grip[i]));
    RIG.write(p.rig, p.T); if (p.gunM) { p.gunM.position.copy(m.gun.p); p.gunM.quaternion.copy(m.gun.q); p.gunM.visible = m.gun.on !== false; }
  }
  const PM = (G.PM = { ORDER: ORDER, fresh: fresh, drive: drive, floor: floor, ground: ground, toWorld: toWorld, toRoot: toRoot, kOf: kOf, gait: null, acts: null, arms: null, react: null });
})();
