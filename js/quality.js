/* 잿빛 고리 · quality — 헤드셋에서 프레임이 떨어지면 그림자·풀·해상도를 한 단계씩 낮추고, 여유가 이어지면 되돌린다 */
(function () {
  'use strict';
  const G = window.G;
  /* 단계마다: 그림자 끔, 그림자를 몇 프레임 건너뛸지, 풀 밀도, 화면 해상도 배율, 나무를 얼마나 일찍 간단한 모습으로 바꿀지(plant, 클수록 일찍) */
  const LV = [{ off: false, skip: G.isQuest ? 1 : 0, grass: 1, scale: 1, plant: 1 }, { off: false, skip: 1, grass: 0.6, scale: 0.9, plant: 1.1 }, { off: true, skip: 0, grass: 0.35, scale: 0.8, plant: 1.3 }, { off: true, skip: 0, grass: 0, scale: 0.7, plant: 1.6 }];
  const Q = (G.q = { level: 0, grass: 1, scale: 1, plant: 1, auto: true, bad: 0, good: 0, hold: 0, target: 72, upAt: -99, cap: 0, capT: 0, scaled: false, log: [] });

  function apply(n, fps) {
    const L = LV[G.clamp(n, 0, LV.length - 1)];
    Q.level = LV.indexOf(L); Q.grass = L.grass; Q.scale = L.scale; Q.plant = L.plant;
    G.shadowQuality(L.off, L.skip);
    Q.log.push([Math.round(G.now), Q.level, fps || 0]);
    if (Q.log.length > 24) Q.log.shift();
  }
  if (G.isQuest) G.on('init', () => { if (Q.level === 0) G.shadowQuality(LV[0].off, LV[0].skip); });      // 첫 단계도 걸어 둔다(apply는 단계가 바뀔 때만 불린다)
  /* 손으로 단계를 정한다(시험용). manual이면 자동 조절을 끈다 */
  G.setQuality = function (n, manual) { if (manual) Q.auto = false; apply(n, 0); };

  /* 1초마다 불린다(main.js의 성능 계기). VR에서 판이나 갑판에 있을 때만 조절한다 */
  G.onPerf = function (p) {
    if (!p.vr || !Q.auto || !G.opt.autoQ || (G.state !== 'play' && G.state !== 'room')) return;
    const s = G.renderer.xr.getSession(), t = (s && s.frameRate) || 72, now = G.now;
    Q.target = t;
    if (Q.hold > 0) Q.hold--;
    if (p.fps < t * 0.87) { Q.bad++; Q.good = 0; } else if (p.fps >= t * 0.97) { Q.good++; if (Q.bad > 0) Q.bad--; } else Q.good = 0;
    if (Q.bad >= 3 && Q.level < LV.length - 1) {              // 3초 넘게 버벅이면 한 단계 낮춘다
      if (now - Q.upAt < 20) { Q.cap = Q.level + 1; Q.capT = now + 300; }      // 방금 올렸다가 다시 느려졌으면 5분 동안 그 위로는 안 올린다
      apply(Q.level + 1, p.fps); Q.bad = 0; Q.good = 0; Q.hold = 30;
    } else if (Q.good >= 25 && Q.hold <= 0 && Q.level > 0 && p.cpu < (1000 / t) * 0.55 && !(Q.level - 1 < Q.cap && now < Q.capT)) {
      apply(Q.level - 1, p.fps); Q.good = 0; Q.hold = 45; Q.upAt = now;   // 25초 내내 넉넉하면 한 단계 올린다
    }
  };

  /* VR 프레임마다: 양쪽 눈 화면의 해상도 배율을 건다(지원하는 브라우저에서만 먹힌다) */
  G.applyViewScale = function () {
    const xr = G.renderer.xr, f = xr.getFrame && xr.getFrame(), ref = xr.getReferenceSpace && xr.getReferenceSpace();
    if (!f || !ref) return;
    const pose = f.getViewerPose(ref);
    if (!pose) return;
    for (const v of pose.views) { if (!v.requestViewportScale) return; v.requestViewportScale(Q.scale); }
    Q.scaled = true;
  };
})();
