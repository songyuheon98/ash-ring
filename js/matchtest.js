/* 개발용(page.html에 넣지 않는다): 한 판을 끝까지 굴려 본다. dbg.js를 먼저 불러온다.
   await matchRun({ squad, secs, hide }) → 30초마다 한 줄(시각, 남은 사람, 단계, 프레임 시간, 처치 까닭), 오류, 막힌 봇, 물에 빠진 봇.
   hide: 나는 맞지 않는다(기본 참). 24초마다 쉬므로 여러 번 나눠 불러도 이어진다: matchRun({ more: true }) */
(function () {
  const G = window.G, P = G.player; let S = null;
  window.matchRun = async function (o) {
    o = o || {};
    if (!o.more || !S) {
      if (G.state !== 'title') G.toTitle(); G.opt.squad = !!o.squad; G.startSolo();
      S = { rows: [], by: {}, stuck: {}, far: {}, max: 0, slow: 0, n: 0, last: -99, hurt: G.hurtPlayer, end: null, zoneDead: 0, tier: {}, died: [] };
      if (o.hide !== false) G.hurtPlayer = function () { return 0; };
      if (!window.__mk) { window.__mk = 1; G.on('kill', (e) => { if (!S) return; const w = (e && (e.w || e.weapon || e.how)) || '?'; S.by[w] = (S.by[w] || 0) + 1; const v = e && e.b, k = e && e.by; if (v && v.x !== undefined) S.died.push([Math.round(G.matchT), Math.round(v.x), Math.round(v.z), w, k && k.x !== undefined ? Math.round(Math.hypot(k.x - v.x, k.z - v.z)) : -1, v.weapon, k && k.weapon, v._land === undefined ? -1 : Math.round(G.matchT - v._land)]); }); }
      for (const b of G.bots) b._mx = b.x, b._mz = b.z, b._ms = 0, b._land = undefined;
    }
    const t0 = performance.now(), lim = o.ms || 24000;
    while (performance.now() - t0 < lim && G.state === 'play' && (!o.secs || G.matchT < o.secs)) {
      const a = performance.now(); const r = window.sim(60); for (const b of G.bots) if (b._land === undefined && b.alive && !b.drop && !b.ride && !b.air && !b.fall) b._land = G.matchT; const d = performance.now() - a; S.n += 60; if (d / 60 > S.max) S.max = d / 60; if (d > 600) S.slow++;
      if (r.err) { S.end = r.err; break; }
      if (o.hide !== false) { P.hp = 100; if (P.down) P.down = false; }
      if (G.matchT - S.last >= 30) {
        S.last = G.matchT; let still = 0, wet = 0, bad = 0, high = 0;
        for (const b of G.bots) { if (!b.alive || b.drop || b.ride || b.air) continue; const m = Math.hypot(b.x - b._mx, b.z - b._mz); if (m < 1.5) { b._ms += 30; if (b._ms >= 90) still++; } else b._ms = 0; b._mx = b.x; b._mz = b.z; if (b.y < 0.1) wet++; if (!isFinite(b.x + b.y + b.z)) bad++; if (b.y - G.heightAt(b.x, b.z) > 2.2) high++; }
        S.rows.push([Math.round(G.matchT), G.aliveCount(), G.zone.phase, r.ms, still, wet, bad, high]);
      }
      if ((S.n / 60) % 20 === 0) await new Promise((q) => setTimeout(q, 0));
    }
    return { state: G.state, t: Math.round(G.matchT), alive: G.aliveCount(), n: S.n, worst: +S.max.toFixed(1), slowSecs: S.slow, by: S.by, end: S.end, rows: S.rows.map((r) => r.join(' ')), errs: window.__errs };
  };
  window.matchDeaths = () => S && S.died;
})();
