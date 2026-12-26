/* 개발용(page.html에 넣지 않는다): 배틀로얄 기능 점검. dbg.js를 먼저 불러온다.
   await brTest() → 항목별 결과. brTest(['heal', 'bag'])처럼 고를 수 있다. brMatch(프레임) → 판을 그만큼 굴려 오류와 진행을 본다 */
(function () {
  const G = window.G, P = G.player, r1 = (v) => Math.round(v * 10) / 10;
  const keep = {};
  const freeze = () => { for (const k of ['updateBots', 'updateZone']) { keep[k] = keep[k] || G[k]; G[k] = () => {}; } };
  const thaw = () => { for (const k in keep) { G[k] = keep[k]; delete keep[k]; } };
  const ground = (x, z, f) => { G.placePlayer(x, z, f || 0); Object.assign(P, { air: false, glide: false, deploy: false, jet: false, thrust: false, vx: 0, vy: 0, vz: 0, trig: false }); if (G.padDown) G.padDown(); };
  const fresh = (sq) => { thaw(); if (G.state !== 'title') G.toTitle(); G.opt.squad = !!sq; G.startSolo(); freeze(); ground(0, 0, 0); window.sim(3); };
  /* 나와 d m 떨어져 서로 보이는 평평한 자리를 찾아 봇을 세운다 */
  const target = (d) => {
    for (let r = 0; r < 400; r += 25) for (let a = 0; a < 6.28; a += 0.4) {
      const x = Math.cos(a) * r, z = Math.sin(a) * r, y = G.floorAt(x, z);
      if (y < 0.5) continue;
      for (let c = 0; c < 6.28; c += 0.5) {
        const bx = x + Math.sin(c) * d, bz = z + Math.cos(c) * d, by = G.floorAt(bx, bz);
        if (by < 0.5 || !G.los(x, y + 1.6, z, bx, by + 0.4, bz) || !G.los(x, y + 1.6, z, bx, by + 1.6, bz)) continue;
        const b = G.bots.find((q) => q.alive && !G.mate(q, P));
        for (const q of G.bots) if (q !== b) q.hide = true;
        ground(x, z, c); Object.assign(b, { x: bx, z: bz, y: by, hp: 100, armor: 0, vestLv: 0, helm: 0, helmLv: 0, hide: false, down: false, crouch: false });
        return b;
      }
    }
    return null;
  };
  const aimAt = (b, h) => { const g0 = G.getAim; G.getAim = (o, d) => { o.set(P.hx, P.y + 1.6, P.hz); const q = G.hitParts && (h > 1.5 || h < 0.5) && G.hitParts(b).find((c) => c.part === (h > 1.5 ? 'head' : 'shin')), up = h > 1.5 ? h - 1.65 : h < 0.5 ? h - 0.3 : 0; if (q) d.set((q.ax + q.bx) / 2 - o.x, (q.ay + q.by) / 2 + up - o.y, (q.az + q.bz) / 2 - o.z).normalize(); else d.set(b.x - o.x, b.y + h - o.y, b.z - o.z).normalize(); }; return () => { G.getAim = g0; }; };
  const arm = (id) => { if (P.weapons.indexOf(id) < 0) P.weapons.push(id); P.mags[id] = G.WEAPONS[id].mag; P.cur = P.weapons.indexOf(id); P.fireCd = P.reloadT = P.healT = 0; if (G.showGun) G.showGun(id); };
  const TESTS = {
    api: () => ['wstat', 'armorCut', 'dropLoot', 'lootName', 'healUse', 'healStop', 'healTick', 'speedK', 'toggleInv', 'attFit', 'attOff', 'attAuto', 'icon', 'inBarrage', 'nearLoot', 'HEAL', 'CAP', 'ZONE', 'BAL', 'barrage', 'spreadNow'].filter((k) => G[k] === undefined),
    items: () => { const c = {}; let bad = 0; for (const i of G.items) { c[i.kind] = (c[i.kind] || 0) + 1; if (!isFinite(i.y) || i.y < -0.5) bad++; } return { n: G.items.length, spots: G.lootSpots.length, bad: bad, c: c }; },
    armor: () => {
      const b = G.bots.find((q) => !G.mate(q, P)), o = [];
      Object.assign(P, { hp: 100, vestLv: 2, armor: 110, helmLv: 1, helm: 45 });
      G.hurtPlayer(50, b, '', 'body'); o.push(['body', r1(P.hp), r1(P.armor)]);
      P.hp = 100; G.hurtPlayer(40, b, '', 'head'); o.push(['head', r1(P.hp), r1(P.helm)]);
      P.hp = 100; G.hurtPlayer(40, b, '', 'limb'); o.push(['limb', r1(P.hp), r1(P.armor)]);
      P.hp = 100; P.vestLv = 1; P.armor = 3; G.hurtPlayer(40, b, '', 'body'); o.push(['break', r1(P.hp), P.vestLv, r1(P.armor)]);
      P.hp = 100; P.vestLv = 3; P.armor = 150; G.hurtPlayer(40, G.STORM); o.push(['storm', r1(P.hp), r1(P.armor)]);
      P.hp = 100; return o;
    },
    heal: () => {
      const o = {};
      Object.assign(P, { hp: 40, meds: 1, bandages: 0, drinks: 0, boost: 0 }); G.useMed(); o.medKind = P.healKind; o.medT = r1(P.healT); window.sim(260); o.med = [r1(P.hp), P.meds];
      Object.assign(P, { hp: 30, bandages: 5 }); G.healUse('bandage'); window.sim(420); o.bandage = [r1(P.hp), P.bandages, r1(P.healT)];
      Object.assign(P, { hp: 60, bandages: 0, drinks: 1 }); G.healUse('drink'); window.sim(150); o.drink = [r1(P.hp), P.drinks, r1(P.boost), G.speedK()]; window.sim(600); o.regen = [r1(P.hp), r1(P.boost)];
      Object.assign(P, { hp: 40, meds: 1 }); G.useMed(); window.sim(20); G.useMed(); o.cancel = [r1(P.healT), P.meds]; G.useMed(); window.sim(10); P.trig = true; window.sim(2); P.trig = false; o.cancelFire = [r1(P.healT), P.meds];
      Object.assign(P, { hp: 100, boost: 0, healT: 0 }); return o;
    },
    pick: () => {
      const o = {}; ground(0, 0, 0); Object.assign(P, { vestLv: 0, armor: 0, helmLv: 0, helm: 0 });
      G.spawnItem('vest3', P.hx + 0.5, P.hz); window.sim(20); o.vest3 = [P.vestLv, P.armor];
      G.spawnItem('vest1', P.hx + 0.5, P.hz); window.sim(20); o.vest1 = [P.vestLv, P.armor]; o.near = (G.nearLoot || []).slice(0, 3).map((n) => [n.kind, n.name, n.note, n.take]);
      for (const k of ['helm2', 'bandage', 'drink', 'med', 'ammo', 'nade']) G.spawnItem(k, P.hx, P.hz + 0.5);
      const s = [P.bandages, P.drinks, P.meds, P.ammo, P.nades]; window.sim(30); o.after = [P.helmLv, P.helm, s, [P.bandages, P.drinks, P.meds, P.ammo, P.nades]];
      return o;
    },
    bag: () => {
      ground(0, 0, 0); const b = G.bots.find((q) => q.alive && !G.mate(q, P));
      P.weapons = ['pistol']; P.mags = { pistol: 12 }; P.cur = 0; Object.assign(P, { vestLv: 0, armor: 0, helmLv: 0, helm: 0, meds: 0, bandages: 0, drinks: 0 });
      Object.assign(b, { x: P.hx, z: P.hz + 0.6, y: P.y, weapon: 'rifle', vestLv: 2, armor: 60, helmLv: 1, helm: 30 }); const n0 = G.items.filter((i) => i.alive).length, a0 = P.ammo;
      G.dropLoot(b); const it = G.items.filter((i) => i.alive && i.kind === 'bag')[0], loot = it && JSON.stringify(it.loot); window.sim(240);
      return { items: G.items.filter((i) => i.alive).length - n0, loot: loot, w: P.weapons.join(), ammo: P.ammo - a0, vest: [P.vestLv, P.armor], helm: [P.helmLv, P.helm], heal: [P.meds, P.bandages, P.drinks] };
    },
    shoot: () => {
      const o = {};
      for (const [id, d, h, z] of [['rifle', 20, 1.65, 'head'], ['rifle', 20, 1.2, 'body'], ['rifle', 20, 0.3, 'limb'], ['sniper', 150, 1.2, 'body'], ['rifle', 150, 1.2, 'body'], ['pistol', 60, 1.2, 'body']]) {
        const b = target(d); if (!b) { o[id + d + z] = 'no spot'; continue; }
        arm(id); P.ads = 1; const un = aimAt(b, h + (d > 100 ? 0.12 : 0)), W0 = G.WEAPONS[id].spread; G.WEAPONS[id].spread = 0; if (P.att) P.att = {};
        P.trigPrev = false; P.trig = true; let f = 0; window.sim(1); P.trig = false; while (b.hp >= 100 && f < 60) { window.sim(1); f++; }
        o[id + '@' + d + ' ' + z] = [r1(100 - b.hp), f + ' f']; un(); G.WEAPONS[id].spread = W0; window.sim(20);
      }
      return o;
    },
    recoil: () => {
      const o = {}; ground(0, 0, 0);
      for (const id of ['pistol', 'smg', 'rifle', 'shotgun', 'sniper']) {
        arm(id); P.ammo = 0; G.camera.rotation.x = 0; const y0 = G.rig.rotation.y; let n = 0, mx = 0, sp = 0;
        for (let i = 0; i < 90; i++) { P.trig = G.WEAPONS[id].auto ? true : i % 2 === 0; const m = P.mags[id]; window.sim(1); if (P.mags[id] < m) n++; mx = Math.max(mx, G.camera.rotation.x); sp = Math.max(sp, G.spreadNow || 0); }
        P.trig = false; const yw = G.rig.rotation.y - y0; window.sim(60); o[id] = { shots: n, climb: r1(mx * 57.3), side: r1(yw * 57.3), after1s: r1(G.camera.rotation.x * 57.3), spreadMax: +(sp * 57.3).toFixed(2), rest: +((G.spreadNow || 0) * 57.3).toFixed(2) };
      }
      P.ammo = 90; G.camera.rotation.x = 0; return o;
    }
  };
  window.brTest = async function (only) {
    const R = {};
    if (!G.mute) return 'not muted';
    fresh(false);
    for (const k in TESTS) if (!only || only.indexOf(k) >= 0) { try { R[k] = await TESTS[k](); } catch (e) { R[k] = 'ERR ' + String((e && e.stack) || e).slice(0, 420); } }
    thaw(); return R;
  };
  /* 봇끼리 싸우게 두고 판을 굴린다(나는 섬 밖 하늘 발판에 숨는다) */
  window.brMatch = function (n, sq, start) {
    if (start) { thaw(); if (G.state !== 'title') G.toTitle(); G.opt.squad = !!sq; G.startSolo(); }
    const t0 = performance.now(); let r = null, left = n;
    while (left > 0 && performance.now() - t0 < 24000) { P.hp = 100; if (P.down) P.down = false; r = window.sim(Math.min(600, left)); left -= 600; if (r.err || G.state === 'over') break; }
    return { r: r, t: Math.round(G.matchT), alive: G.aliveCount(), squads: G.sq.on ? G.squadsAlive() : 0, phase: G.zone.phase, bar: G.barrage && [G.barrage.on, G.barrage.warn], bags: G.items.filter((i) => i.alive && i.kind === 'bag').length, items: G.items.length, feed: G.feedLog.slice(-3).map((f) => f.text) };
  };
})();
