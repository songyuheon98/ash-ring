/* 개발용(page.html에 넣지 않는다): 화면 확인 도우미.
   쓰는 법: const s = document.createElement('script'); s.src = 'js/dbg.js'; document.head.appendChild(s);
   step(n) n프레임 진행 · sim(n) 그리지 않고 진행(오류·시간 측정) · hideUI() · view(av, 거리, 카메라 높이, 보는 높이, 각, 화각) · face(av, 거리, 각, 화각, dy) */
(function () {
  const G = window.G, THREE = window.THREE;
  G.renderer.setAnimationLoop(null);
  let t = performance.now();
  window.step = function (n) { for (let i = 0; i < (n || 1); i++) { t += 1000 / 60; G.tick(t); } };
  window.sim = function (n) {
    const r = G.renderer.render; G.renderer.render = function () {};
    let e = null, i = 0; const t0 = performance.now();
    try { for (; i < n; i++) window.step(1); } catch (x) { e = String((x && x.stack) || x).slice(0, 700); }
    G.renderer.render = r;
    return { frames: i, ms: +((performance.now() - t0) / Math.max(1, i)).toFixed(3), err: e, state: G.state };
  };
  window.hideUI = function () { document.querySelectorAll('body *').forEach(function (e) { if (e.tagName !== 'CANVAS') e.style.visibility = 'hidden'; }); };
  const cam2 = (window.cam2 = new THREE.PerspectiveCamera(30, 1, 0.02, 5000));
  function shot() {
    const c = G.renderer.domElement; cam2.aspect = c.width / c.height; cam2.updateProjectionMatrix(); cam2.updateMatrixWorld(true);
    const keep = G.camera; G.camera = cam2; if (G.cullInstances) G.cullInstances(); G.camera = keep; if (G.cullWorld) G.cullWorld(cam2, 0.7265 / Math.tan(cam2.fov * Math.PI / 360));      // 나무·바위는 보이는 것만 추려 그리므로 이 카메라로 다시 추린다
    if (G.draw) G.draw(G.scene, cam2); else G.renderer.render(G.scene, cam2);
  }
  window.shot = shot;
  /* 캐릭터 둘레에서 본다: ang 0이 정면, 양수는 캐릭터의 왼쪽으로 돈다 */
  window.view = function (av, dist, h, lookY, ang, fov) {
    av.root.updateWorldMatrix(true, true);
    const p = new THREE.Vector3(), q = new THREE.Quaternion(); av.root.getWorldPosition(p); av.root.getWorldQuaternion(q);
    const f = new THREE.Vector3(Math.sin(ang || 0), 0, Math.cos(ang || 0)).applyQuaternion(q);
    cam2.fov = fov || 30; cam2.position.set(p.x + f.x * dist, p.y + h, p.z + f.z * dist); cam2.lookAt(p.x, p.y + lookY, p.z); shot();
  };
  /* 얼굴을 가까이에서 본다(눈높이 기준, dy만큼 위아래로) */
  window.face = function (av, dist, ang, fov, dy) {
    av.root.updateWorldMatrix(true, true);
    const p = new THREE.Vector3(), q = new THREE.Quaternion(); av.root.getWorldQuaternion(q); p.copy(av.T.hed).applyMatrix4(av.root.matrixWorld); q.multiply(av.T.hq || new THREE.Quaternion());
    const f = new THREE.Vector3(Math.sin(ang || 0), 0, Math.cos(ang || 0)).applyQuaternion(q);
    const e = new THREE.Vector3(0, 0.115 + (dy || 0), 0).applyQuaternion(q).add(p);
    cam2.fov = fov || 30; cam2.position.set(e.x + f.x * dist, e.y + f.y * dist, e.z + f.z * dist); cam2.lookAt(e); shot();
  };
  /* 걸음 검사: 캐릭터를 일정한 속력으로 밀며, 발바닥이 평평하게 디딘 동안 발목이 땅 위에서 얼마나 미끄러지는지 잰다.
     → 속력마다 [속력, 표본 수, 앞뒤 최대, 앞뒤 평균, 좌우 최대, 좌우 평균(mm/s), 발끝·뒤꿈치의 가장 낮은 높이(mm), 앞뒤로 100 mm/s 넘게 미끄러진 프레임 수] */
  window.gaitTest = function (state) {
    const av = G.makeAvatar(0x556070); G.scene.add(av.root);
    const out = [], v3 = new THREE.Vector3(), toe = new THREE.Vector3(), heel = new THREE.Vector3();
    for (const sp of [0, 1.2, 2.5, 3.6, 5, 6.2]) {
      av.root.position.set(0, 300, 0); av.root.rotation.set(0, 0.6, 0); av.px = undefined; av.vs = sp; av.phase = 0;
      const dt = 1 / 60, dir = [Math.sin(0.6), Math.cos(0.6)];
      let maxF = 0, maxL = 0, minY = 9, n = 0, sumF = 0, sumL = 0, big = 0;
      const last = [null, null];
      for (let f = 0; f < 600; f++) {
        G.now = (G.now || 0) + dt;
        av.root.position.x += dir[0] * sp * dt; av.root.position.z += dir[1] * sp * dt;
        G.poseAvatar(av, Object.assign({ speed: sp }, state || {}), dt);
        av.root.updateWorldMatrix(true, true);
        for (let i = 0; i < 2; i++) {
          const L = av.legs[i], ft = L.ank.children[0];
          toe.set(0, -0.065, 0.163); ft.localToWorld(toe); heel.set(0, -0.065, -0.099); ft.localToWorld(heel);
          if (f > 120) minY = Math.min(minY, toe.y - 300, heel.y - 300);
          L.ank.getWorldPosition(v3);
          const flat = av.wasSt[i] && Math.abs(av.fl[i]) < 1e-6;
          if (flat && last[i] && f > 120) {
            const dx = v3.x - last[i][0], dz = v3.z - last[i][1], fw = (dx * dir[0] + dz * dir[1]) / dt, lat = (dx * dir[1] - dz * dir[0]) / dt;
            maxF = Math.max(maxF, Math.abs(fw)); maxL = Math.max(maxL, Math.abs(lat)); sumF += Math.abs(fw); sumL += Math.abs(lat); n++; if (Math.abs(fw) > 0.1) big++;
          }
          last[i] = flat ? [v3.x, v3.z] : null;
        }
      }
      out.push([sp, n, +(maxF * 1000).toFixed(0), +((sumF / Math.max(1, n)) * 1000).toFixed(1), +(maxL * 1000).toFixed(0), +((sumL / Math.max(1, n)) * 1000).toFixed(1), +(minY * 1000).toFixed(1), big]);
    }
    G.scene.remove(av.root); G.dropAvatar(av);
    return out;
  };
  /* 시험용 캐릭터를 대기실의 내 캐릭터 옆에 줄지어 세운다: defs [[머리 종류, 웃옷 색, 상태, 총]…] → window.tv. poseT(n) n프레임 자세 잡기, walkT(a, 속력, n, 상태) 앞으로 걷게 하기 */
  window.tv = [];
  window.mk = function (defs) {
    const base = G.meAv.root.position, par = G.meAv.root.parent;
    for (const a of window.tv) { if (a.root.parent) a.root.parent.remove(a.root); G.dropAvatar(a); }
    window.tv = defs.map(function (h, i) {
      const a = G.makeAvatar(h[1], { hat: h[0] }); par.add(a.root);
      a.root.position.set(base.x + 1.0 * (i + 1) + 0.6, base.y, base.z + 0.3); a.root.rotation.y = G.meAv.root.rotation.y; a.st = Object.assign({ weapon: h[3] || 'rifle' }, h[2] || { speed: 0 });
      return a;
    });
    return window.tv.length;
  };
  window.poseT = function (n) { for (let k = 0; k < n; k++) { G.now += 1 / 60; for (const a of window.tv) G.poseAvatar(a, a.st, 1 / 60); } };
  window.walkT = function (a, sp, n, st) {
    const ry = a.root.rotation.y;
    for (let k = 0; k < n; k++) { G.now += 1 / 60; a.root.position.x += (Math.sin(ry) * sp) / 60; a.root.position.z += (Math.cos(ry) * sp) / 60; G.poseAvatar(a, Object.assign({}, st || a.st, { speed: sp }), 1 / 60); }
  };
  /* 겨눈 자세 검사: 오른쪽 눈이 총 기준으로 어디에 있는지(가늠쇠 높이와 견준다), 아래팔 끝과 손목 사이의 틈(mm) */
  window.aimCheck = function (a) {
    a.root.updateWorldMatrix(true, true);
    const eye = new THREE.Vector3(-0.036, G.human.EYE_Y - 0.011, 0.092); a.head.localToWorld(eye); a.held.worldToLocal(eye);
    const sh = new THREE.Vector3(-G.human.SHX * 0.5, G.human.SHO + 0.05, 0.08); a.upper.localToWorld(sh); a.held.worldToLocal(sh);
    const p = a.held.geometry.attributes.position.array; let zmin = 9;
    for (let k = 2; k < p.length; k += 3) zmin = Math.min(zmin, p[k]);
    const gaps = [0, 1].map(function (j) { const w = new THREE.Vector3(0, -G.human.AL2, 0); a.fa[j].localToWorld(w); const h = new THREE.Vector3(); a.hd[j].getWorldPosition(h); return +(w.distanceTo(h) * 1000).toFixed(1); });
    return { gun: a.heldId, sight: G.GUN_SIGHT && G.GUN_SIGHT[a.heldId], eyeInGun: eye.toArray().map(function (v) { return +v.toFixed(3); }), chestInGun: sh.toArray().map(function (v) { return +v.toFixed(3); }), stockEndZ: +zmin.toFixed(3), wristGap: gaps };
  };
  /* 머리 모양·얼굴을 한 줄로 세워 본다: looks [[머리 종류, 웃옷 색, 머리 색, 피부색, 얼굴 번호]…] */
  window.demo = function (looks) {
    const base = G.meAv.root.position, par = G.meAv.root.parent;
    for (const a of window.tv) { if (a.root.parent) a.root.parent.remove(a.root); G.dropAvatar(a); }
    window.tv = (looks || [[6, 0x2f4a6b, 0xc9c4d4, 0xf0c8a0, 0], [5, 0x8a3b2e, 0x3a2a22, 0xf0c8a0, 2], [7, 0x3f6b3a, 0xd9b46a, 0xd8a47c, 4], [4, 0x7a5c3a, 0x2a211b, 0xd8a47c, 1], [0, 0x4a4f7a, 0x8a4a3a, 0xa9744f, 3], [2, 0x556070, 0x5a8fc0, 0xf0c8a0, 6], [6, 0x9a5a2a, 0xe08aa0, 0xf0c8a0, 5]]).map(function (h, i) {
      const a = G.makeAvatar(h[1], { hat: h[0], hair: h[2], skin: h[3], face: h[4] }); par.add(a.root);
      a.root.position.set(base.x + 0.9 * (i + 1) + 0.5, base.y, base.z + 0.3); a.root.rotation.y = G.meAv.root.rotation.y; a.st = { speed: 0 };
      return a;
    });
    window.poseT(30);
    return window.tv.length;
  };
  /* 모습(look)을 통째로 주어 한 줄로 세운다: list [[웃옷 색, {hat, hair, skin, face, acc, outfit, bottom, vest, helm}]…], gap 간격 */
  window.demoL = function (list, gap) {
    const base = G.meAv.root.position, par = G.meAv.root.parent;
    for (const a of window.tv) { if (a.root.parent) a.root.parent.remove(a.root); G.dropAvatar(a); }
    window.tv = list.map(function (h, i) {
      const a = G.makeAvatar(h[0], h[1]); par.add(a.root);
      a.root.position.set(base.x + (gap || 0.9) * (i + 1) + 0.5, base.y, base.z + 0.3); a.root.rotation.y = G.meAv.root.rotation.y; a.st = Object.assign({ speed: 0 }, h[2] || {});
      return a;
    });
    window.poseT(30);
    return window.tv.length;
  };
  /* 빈 하늘 위의 무대에 세운다(대기실 구조물에 가리지 않는다): list는 demoL과 같다. ring(각, 거리, 높이, 보는 높이, 화각): 무대 가운데를 둘레에서 본다 */
  window.stage = function (list, gap) {
    if (!window.__st) { window.__st = new THREE.Group(); window.__st.position.set(0, 700, 0); G.scene.add(window.__st); }
    for (const a of window.tv) { if (a.root.parent) a.root.parent.remove(a.root); G.dropAvatar(a); }
    const g = gap || 0.8, n = list.length;
    window.tv = list.map(function (h, i) {
      const a = G.makeAvatar(h[0], h[1]); window.__st.add(a.root);
      a.root.position.set((i - (n - 1) / 2) * g, 0, 0); a.root.rotation.y = 0; a.st = Object.assign({ speed: 0 }, h[2] || {});
      return a;
    });
    window.poseT(30);
    return n;
  };
  window.ring = function (ang, dist, h, lookY, fov, cx) {
    cam2.fov = fov || 30; cam2.position.set((cx || 0) + Math.sin(ang) * dist, 700 + h, Math.cos(ang) * dist); cam2.lookAt(cx || 0, 700 + lookY, 0); shot();
  };
  /* 총 다섯 자루를 옆에서 본다(잔부품과 움직이는 부품까지): ang 0이면 왼쪽 옆면, 양수면 앞쪽으로 돌려 본다 */
  window.guns = function (ang, only) {
    if (window.__gv) { G.scene.remove(window.__gv); }
    const grp = (window.__gv = new THREE.Group()), mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: 0x444444 }), ids = only ? [only] : ['pistol', 'smg', 'rifle', 'shotgun', 'sniper'];
    ids.forEach(function (k, i) {
      const m = new THREE.Mesh(G.assemble(G.GUN_MODELS[k].parts.concat(G.GUN_DETAIL[k] || [], G.GUN_PUMP[k] || [])), mat);
      m.position.set(only ? 0 : (i % 2 ? 0.62 : -0.62), only ? 0 : 0.42 - Math.floor(i / 2) * 0.42 - (i === 4 ? 0 : 0), 0); if (!only && i === 4) m.position.set(0, -0.44, 0);
      m.rotation.y = Math.PI / 2 + (ang || 0); grp.add(m);
    });
    grp.position.set(0, 400, 0); G.scene.add(grp);
    cam2.fov = only ? 22 : 34; cam2.position.set(0, 400, only ? 2.6 : 3.4); cam2.lookAt(0, 400, 0); shot();
  };
  /* 가까운 모습과 먼 모습(한 덩어리)을 나란히 세운다: 짝마다 왼쪽이 가까운 모습, 오른쪽이 먼 모습. 삼각형 수를 돌려준다 */
  window.stageNF = function (list, gap) {
    const l2 = [];
    list.forEach(function (h) { l2.push(h, h); });
    window.stage(l2, gap);
    window.tv.forEach(function (a, i) { G.lodAvatar(a, i % 2 === 1); });
    return window.tv.filter(function (a, i) { return i % 2 === 1; }).map(function (a) { return a.far.geometry.attributes.position.count / 3; });
  };
  /* 방금 그린 화면을 개발 서버(serve.py --plain)에 보내 shots/이름.jpg로 저장한다. 창이 가려져 화면 캡처가 빈 화면일 때 쓴다(그린 직후 같은 실행 안에서 부른다) */
  window.save = function (name, q) {
    const url = G.renderer.domElement.toDataURL('image/jpeg', q || 0.9), bin = atob(url.split(',')[1]), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return fetch('/shot?n=' + name, { method: 'POST', body: u8 }).then((r) => r.status);
  };
  /* 고칠 때마다 같은 구도로 찍어 전후를 견준다: 네 사람을 무대에 세우고 얼굴(정면·3/4·옆)·상반신·전신·대기실을 shots/접두어_이름.jpg로 저장한다 */
  window.STD = [[0x2f5d8a, { hat: 6, hair: 0x4a3426, face: 0, outfit: 4, bottom: 2, shoes: 2, acc: 5, helm: 0x8a3b2e, skin: 0xf0c8a0 }],
    [0x7a4a6b, { hat: 15, hair: 0xc9c4d4 + 0x2000000, face: 7, outfit: 6, bottom: 5, shoes: 3, acc: 1, helm: 0x2b2f36, skin: 0xf0c8a0 }],
    [0x8a3b2e, { hat: 5, hair: 0x2a211b, face: 3, outfit: 1, bottom: 1, shoes: 2, acc: 2, helm: 0xd9d6cc, skin: 0xd8a47c }],
    [0x3f6b3a, { hat: 8, hair: 0xd9b46a, face: 2, outfit: 0, bottom: 4, shoes: 1, acc: 16, helm: 0x7a6a4a, skin: 0xf0c8a0 }]];
  window.stdShots = async function (p, frames) {
    const out = [];
    G.renderer.render(G.scene, G.camera); out.push(await window.save(p + '_lobby'));
    window.hideUI(); window.stage(window.STD, 0.62); window.poseT(frames || 40);
    const S = [['bust4', () => window.ring(0.35, 2.3, 1.48, 1.36, 24)], ['full4', () => window.ring(0, 6.2, 0.95, 0.86, 24)],
      ['face_front', () => window.face(window.tv[1], 0.55, 0, 26, -0.02)], ['face_34', () => window.face(window.tv[0], 0.6, 0.6, 26, -0.02)],
      ['face_side', () => window.face(window.tv[3], 0.62, 1.2, 26, -0.02)], ['upper_34', () => window.view(window.tv[3], 1.6, 1.3, 1.1, 0.5, 30)]];
    for (const s of S) { s[1](); out.push(await window.save(p + '_' + s[0])); }
    return out;
  };
  window.__dbg = true;
})();
