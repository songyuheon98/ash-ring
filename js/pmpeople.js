/* 잿빛 고리 · pmpeople — 옛 사람 파일(human·toon·iris·head·hairs·wear·wear2)이 내놓던 이름 가운데 게임이 아직 쓰는 것만 새 사람에게 잇는다.
   G.human.skinRGB(hex) 살빛의 바탕색(선형). 표는 얼굴의 pfskin.js 한 곳에만 있다(몸·손·1인칭 팔도 이것을 부른다)
   G.human.FACES[번호] = { age, neck } 차림을 뽑을 때(looks.js)만 쓴다: age 1 서른 남짓, 2 중년, 3 노년, neck > 1.05면 남자(머리 모양과 몸집을 고르는 기준)
   얼굴(pf*) 다음, 움직임(pm*) 앞에 싣는다 */
(function () {
  'use strict';
  const G = window.G, PF = G.PF || {}, AGE = { 13: 2, 14: 3, 15: 1, 16: 3, 25: 2, 26: 2 }, H = (G.human = G.human || {});
  H.skinRGB = PF.skinRGB || ((hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v, i) => Math.pow(v / 255, 2.2) * [0.7, 0.52, 0.6][i]));
  H.FACES = G.FACE_SEX.map((s, i) => ({ age: AGE[i] || 0, neck: s ? 1.1 : 1 }));
  const PP = G.PP;
  /* ───── 쉬는 때 미리 짓기 ───── 새 사람이 나타날 때 옷·장비·머리의 틀이 이미 있게 한다. pmavatar.js가 할 일이 없는 프레임에 부른다: PP.idle(쓸 시간 ms, 모든 사람) */
  const did = new Set(), Q1 = G.isQuest ? [1] : [1, 0]; let job = null, wait = 0;
  function* ahead(L) {
    for (const k in PP.layers) if (!PP.layers[k].on) { PP.layers[k].need(); yield; }
    if (G.PFH && G.PFH.hatTex) { G.PFH.hatTex(); if (G.PFH.hatPaint) yield* G.PFH.hatPaint(); }
    const once = (k) => (did.has(k) ? false : (did.add(k), true));
    for (const q of Q1) {
      for (const L0 of L) { const w = PP.wearing(L0); for (const e of [['t', w.top], ['l', w.low], ['s', w.shoe]]) if (once(e + '|' + w.sex + q)) { yield; yield* PP.tplS(e[0], e[1], w.sex, q); } const gl = PP.gloveOf(L0); for (const h of ['open', 'grip', 'support']) if (once(h + w.sex + q + JSON.stringify(gl))) { yield; yield* PP.handS(w.sex, q, h, gl); } if (PP.wearAcc && once('a' + [L0.acc, w.top, w.sex, q])) { yield; PP.wearAcc(w, L0, q); } }
      for (const L0 of L) { const w = PP.wearing(L0), t = w.top + '|' + w.sex; for (let v = 1; v < 4; v++) for (const g of [{ vest: v }, { helm: v }, { pack: v }]) if (once('g' + JSON.stringify(g) + t + q)) { yield; PP.eq.list(L0, q, g); } }
      if (PP.head && PP.head.steps) for (const L0 of L) if (once('h' + [L0.face, L0.hat, L0.acc, L0.sex, q])) { yield; const h = yield* PP.head.steps(L0, q, {}); h.dispose(); }
    }
    for (const L0 of L) { const w = PP.wearing(L0); for (let v = 1; v < 4; v++) if (once('f' + v + w.top + '|' + w.sex)) { yield; const f = yield* PP.far.steps(L0, { vest: v, helm: v, pack: v }); f.dispose(); if (G.isQuest && PP.mid) { yield; const m = yield* PP.mid.steps(L0, { vest: v, helm: v, pack: v }); m.dispose(); } } }
  }
  /* 주름 그림(0.3초쯤)과 모자 천은 켤 때 셰이더가 만들어지기를 기다리는 사이에 그린다(warm.js가 PP.idle을 부른다). 스튜디오는 다 그린 뒤에 연다 */
  if (/studio/.test(location.hash)) PP.wait.push(new Promise((res) => { const l = Object.values(PP.layers); let i = 0; const go = () => { const t = performance.now(); while (i < l.length && performance.now() - t < 60) l[i++].need(); if (i < l.length) setTimeout(go, 0); else res(); }; setTimeout(go, 0); }));
  PP.idleStat = { ms: 0, runs: 0, done: 0 };      // 재는 값: 미리 짓는 데 든 시간, 다 끝난 때
  PP.idle = function (ms, all) {
    const t = performance.now(), S = PP.idleStat; if (!job) { if (t < wait) return; S.runs++; const on = (a) => (a.root.visible && a.root.parent ? 0 : 1); job = ahead(all.filter((a) => !a.gone).sort((a, b) => on(a) - on(b)).map((a) => a.look)); }
    try { let z; do z = job.next(); while (!z.done && performance.now() - t < ms); S.ms += performance.now() - t; if (z.done) { job = null; S.done = S.done || performance.now(); wait = t + 3000; } } catch (e) { job = null; wait = 1 / 0; console.error('pmpeople 미리 짓기', e); }
  };
})();
