// VR 시험 도우미: dev-xr.html(퀘스트 에뮬레이터 IWER)에서 컨트롤러와 머리를 스크립트로 움직인다.
//   쓰는 법(브라우저 콘솔):  const s = document.createElement('script'); s.src = 'js/vrtest.js'; document.head.appendChild(s);
//   (게임 페이지에는 넣지 않는 개발용 파일이다. 개발 서버가 js/ 아래만 내보내서 여기에 둔다)
//   시험할 때는 주소 끝에 #mute를 붙여 연다(dev-xr.html#mute): 소리가 나지 않는다.
//   그다음 await vr.enter() → await vr.click(0) …  좌표는 모두 월드 좌표로 주고, 여기서 몸(rig) 기준으로 바꾼다.
(function () {
  'use strict';
  const G = window.G, D = window.xrDevice;
  /* 기다리기. 주소에 #pump가 있으면(창이 가려져 프레임이 오지 않을 때) 그 시간만큼 프레임을 손으로 넘긴다.
     사이사이 쉬어서 약속(Promise)이 풀리게 하는데, 가려진 창에서는 타이머가 느려지므로 MessageChannel을 쓴다 */
  const yieldNow = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  const wait = async (ms) => {
    if (!window.__pump) return new Promise((r) => setTimeout(r, ms));
    for (let i = 0, n = Math.max(1, Math.round(ms / 16.7)); i < n; i++) { window.__pump(1); if (i % 6 === 0) await yieldNow(); }
    await yieldNow();
  };
  const local = (x, y, z) => { const v = new THREE.Vector3(x, y, z); G.rig.updateMatrixWorld(true); return G.rig.worldToLocal(v); };
  const C = (side) => D.controllers[side];
  window.vr = {
    wait: wait,
    errs: [],
    /* VR 세션을 연다 */
    enter: async () => { await Promise.race([G.enterVR(), wait(4000)]); await wait(500); return G.inVR; },
    btn: (side, id, v) => C(side).updateButtonValue(id, v),                 // id: trigger, squeeze, thumbstick, a-button, b-button, x-button, y-button
    stick: (side, x, y) => C(side).updateAxes('thumbstick', x, y),
    press: async (side, id, ms) => { vr.btn(side, id, 1); await wait(ms || 180); vr.btn(side, id, 0); await wait(120); },
    /* 손을 월드 좌표 (x,y,z)에 둔다 */
    hand: (side, x, y, z) => { const v = local(x, y, z); C(side).position.set(v.x, v.y, v.z); },
    /* 손을 머리 기준 자리로(오른쪽 +x, 위 +y, 앞 -z) */
    handHead: (side, x, y, z) => { C(side).position.set(D.position.x + x, D.position.y + y, D.position.z + z); },
    rest: () => { C('left').position.set(-0.25, 1.5, -0.4); C('right').position.set(0.25, 1.5, -0.4); C('left').quaternion.set(0, 0, 0, 1); C('right').quaternion.set(0, 0, 0, 1); },
    /* 총 든 손이 월드 좌표의 한 점을 겨누게 한다 */
    aimAt: (x, y, z) => {
      const R = C('right'), t = local(x, y, z), p = new THREE.Vector3(R.position.x, R.position.y, R.position.z);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p, t, new THREE.Vector3(0, 1, 0)));
      R.quaternion.set(q.x, q.y, q.z, q.w);
    },
    menu: () => G.scene.children.find((m) => m.geometry && m.geometry.parameters && m.geometry.parameters.width === 1.36 && m.userData && m.userData.g),
    /* 그림판 찾기: 'menu' VR 메뉴, 'panel' 시작 안내·결과판, 'toast' 눈앞 알림, 'tablet' 손목 지도, 'board' 갑판 명단판 */
    find: (kind) => {
      if (kind === 'tablet') return G.tablet;
      if (kind === 'board') return G.shipBoard;
      const w = { menu: 1.36, panel: 1.6, toast: 0.5 }[kind];
      let hit = null;
      G.scene.traverse((m) => { if (!hit && m.geometry && m.geometry.parameters && m.geometry.parameters.width === w && m.userData && m.userData.g) hit = m; });
      return hit;
    },
    /* 그림판의 그림을 화면 가득 띄워 글자가 잘리지 않았는지 본다(kind 없이 부르면 치운다) */
    show: (kind) => {
      let h = document.getElementById('vrsheet');
      if (h) h.remove();
      const m = kind && vr.find(kind);
      if (!m) return false;
      const c = m.userData.g.canvas, img = document.createElement('canvas');
      h = document.createElement('div'); h.id = 'vrsheet';
      h.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#3a4a52;display:flex;align-items:center;justify-content:center';
      img.width = c.width; img.height = c.height; img.getContext('2d').drawImage(c, 0, 0); img.style.cssText = 'max-width:100%;max-height:100%';
      h.appendChild(img);
      (D.canvasContainer && D.canvasContainer.parentNode ? D.canvasContainer.parentNode : document.body).appendChild(h);
      return true;
    },
    /* VR 메뉴의 i번째 단추를 겨누고 트리거를 당긴다. 겨눴을 때의 가리킨 번호를 돌려준다 */
    click: async (i) => {
      const m = vr.menu(), rc = G.vrMenuState().rects[i], cx = rc[0] + rc[2] / 2, cy = rc[1] + rc[3] / 2;
      const v = new THREE.Vector3((cx / 1024 - 0.5) * 1.36, (0.5 - cy / 768) * 1.02, 0);
      m.updateMatrixWorld(true); m.localToWorld(v);
      vr.aimAt(v.x, v.y, v.z); await wait(250);
      const h = G.vrMenuState().hover;
      await vr.press('right', 'trigger');
      return h;
    },
    /* 적 봇을 멀리 치우고 못 맞히게 한다(조용히 시험할 때) */
    calm: () => { const P = G.player; for (const b of G.bots) if (b.team !== P.team || !G.sq.on) Object.assign(b, { x: 150 + b.id * 3, z: 150, lx: 150, lz: 150, wx: 150, wz: 150, skill: 0 }); },
    /* 떨어지는 중이면 땅에 닿을 때까지 기다린다 */
    land: async () => { for (let i = 0; i < 300 && G.player.air; i++) await wait(100); await wait(400); return !G.player.air; }
  };
  window.addEventListener('error', (e) => vr.errs.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
})();
