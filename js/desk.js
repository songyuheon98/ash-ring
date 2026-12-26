/* 잿빛 고리 · desk — PC(마우스·키보드·게임패드)와 터치 조작. 어느 단추가 어느 동작인지는 keys.js가 정하고, 여기서는 동작만 다룬다 */
(function () {
  'use strict';
  const G = window.G, touch = { move: -1, look: -1, sx: 0, sy: 0, lx: 0, ly: 0, mx: 0, mz: 0 };
  const codes = {}, cnt = {};                                // 눌린 단추 → 그때 맡은 동작들, 동작 → 누르고 있는 단추 수(키보드·패드·터치를 함께 센다)
  let P = null, locked = false, drag = false, lastX = 0, lastY = 0, jumpT = 0, jumpQ = 0, jumpAir = false, auto = false, fireWait = false, runT = 0, aimTap = false, coarse = false, roll = 0, dust = 0;
  const live = () => (G.state === 'play' || G.state === 'room') && !G.inVR;      // 판 안이나 비행선 갑판에서만 움직인다
  const held = (a) => cnt[a] > 0;
  const EYES = { crouch: 1.0, prone: 0.45, slide: 0.76, down: 0.62 };

  /* ---- 시선 ---- */
  /* 조준하면 조준 감도를, 조준경을 보면 조준경 감도를 곱하고, 시야가 좁아진 만큼 천천히 돈다 */
  function sens() {
    const O = G.opt, a = P.ads || 0, k = G.scoped > 0.5 ? O.scopeSens : 1 + (O.adsSens - 1) * a;
    return O.sens * k * (((G.scoped > 0.5 && G.scopeFov) || G.camera.fov) / (G.state === 'title' ? 72 : O.fov || 72));
  }
  const looking = () => held('look') && !held('fire') && !(P.ads > 0.15) && !P.adsWant && !P.down;
  function look(dx, dy) {
    const c = G.camera.rotation;
    if (looking()) {                                          // 둘러보기: 몸은 두고 고개만 돌린다(좌우 약 135°)
      const p0 = c.x;
      P.freeY = G.clamp(P.freeY - dx, -2.35, 2.35); c.y = P.freeY;
      c.x = G.clamp(c.x - dy, -1.45, 1.45); P.freeP += c.x - p0;
      return;
    }
    G.rig.rotation.y -= dx;
    c.x = G.clamp(c.x - dy, -1.45, 1.45);
  }
  function freeBack(dt) {                                     // 놓으면 몸이 보던 쪽으로 부드럽게 돌아온다
    if (!P.freeY && !P.freeP) return;
    if (!looking()) {
      const k = 1 - Math.exp(-(held('fire') || held('aim') ? 26 : 12) * dt), dp = P.freeP * k;
      P.freeY -= P.freeY * k; P.freeP -= dp; G.camera.rotation.x -= dp;
      if (Math.abs(P.freeY) < 0.003 && Math.abs(P.freeP) < 0.003) { G.camera.rotation.x -= P.freeP; P.freeY = P.freeP = 0; }
      G.camera.rotation.y = P.freeY;
    }
  }
  /* 고개가 아직 돌아가 있거나 몸을 눕히고 일으키는 동안에는 쏘지 못한다. 단추를 누르고 있었으면 자세가 잡히는 대로 쏜다 */
  function fireGate(moving) {
    if (moving && P.trig) { P.trig = false; fireWait = true; }
    if (fireWait && !moving && Math.abs(P.freeY) < 0.04 && Math.abs(P.freeP) < 0.04) { fireWait = false; if (held('fire')) { P.trig = true; P.trigPrev = false; } }
  }
  G.lockPointer = function () {
    const cv = G.renderer.domElement;
    try { const p = cv.requestPointerLock && cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* 잠금이 안 되면 끌어서 본다 */ }
  };

  /* ---- 동작 ---- src: 'key'(키보드·마우스) | 'pad' | 'touch' */
  const canLean = () => !coarse && (P.adsWant || P.ads > 0.4) && !P.air && !P.prone && !P.swim && !P.down && !P.vehicle;
  const LEANS = { leanL: 1, leanR: 1 };
  /* 조준 중에는 기울이기 단추(Q·E)가 함께 맡은 다른 동작을 하지 않는다. 게임패드·터치의 단추는 따로이므로 그대로 듣는다 */
  const shared = (a, src) => src === 'key' && !LEANS[a] && canLean() && (G.KEY[a] === G.KEY.leanL || G.KEY[a] === G.KEY.leanR);
  const leanHeld = () => canLean() && (held('leanL') || held('leanR'));
  function slot(n) {
    if (P.healT > 0 && G.healStop) G.healStop('치료를 멈췄다 · 무기 바꾸기');
    if (G.selectSlot) { G.selectSlot(n); return; }
    const i = P.weapons.indexOf(G.SLOTS[n - 1]);
    if (i >= 0 && i !== P.cur) G.setWeapon(i);
  }
  function lower(to) {                                        // 붙박이 낮은 자세를 바꾼다('' 서기)
    if (P.low === to) return;
    if (to === 'prone' && !G.canProne()) { if (!P.air && !P.vehicle) G.feed(P.y < -0.35 ? '물속에서는 엎드릴 수 없다' : '엎드릴 자리가 좁다', 'info'); return; }
    P.low = to;
  }
  function crouchKey(src) {
    if (P.vehicle || P.swim) return;
    if (!P.air && P.speed > 5 && !(P.slideT > 0) && !P.prone && G.now - (P.slideEnd || -9) > 0.7) {      // 달리다가 웅크리기: 낮게 미끄러진다
      P.slideV = G.clamp(P.speed * 1.38, 7.8, 9.4); P.slideT = 0.8; P.slideX = P.vx / P.speed; P.slideZ = P.vz / P.speed; G.audio.slide();
      P.low = src !== 'key' || G.opt.toggleCrouch ? 'crouch' : '';
      return;
    }
    if (G.opt.toggleCrouch || src !== 'key') lower(P.low === 'crouch' ? '' : 'crouch');
    else if (P.low) P.low = '';                               // 누르고 있기 방식: 엎드려 있었으면 웅크린 자세로 올라온다
  }
  function jumpKey() {
    jumpT = 0; jumpAir = P.air; auto = auto && !P.prone;
    if (P.prone || P.low === 'prone') { P.low = ''; jumpT = -9; return; }           // 엎드렸으면 뛰는 대신 일어난다
    if (G.tryMantle()) { jumpT = -9; jumpAir = false; return; }                                      // 앞에 턱이 있으면 짚고 넘는다
    if (P.low === 'crouch' && !P.air && !(P.slideT > 0)) { P.low = ''; jumpT = -0.3; return; }
    if (G.jump()) P.low = ''; else if (!P.air) jumpQ = 0.15;                       // 막 내려앉은 순간에 눌렀으면 잠깐 기억했다가 뛴다
  }
  function onPress(a, src) {
    if (!live() || G.paused) return;
    if (P.down) { if (a === 'map') G.toggleBigMap(); return; }                      // 기절해 있으면 기는 것과 지도 보기만 된다
    if (shared(a, src)) return;
    switch (a) {
      case 'fire': if (P.freeY || P.freeP) fireWait = true; else P.trig = true; break;
      case 'aim': aimTap = src === 'touch'; if (G.opt.toggleAds || aimTap) P.adsTog = !P.air && !P.vehicle && !P.adsTog; break;
      case 'reload': if (!P.swim) G.reload(); break;
      case 'swap': G.swapWeapon(); break;
      case 'use': if (G.nearSlide && G.slideUse && !G.sq.revTarget && G.slideUse()) break; if (G.swapOffer && G.takeSwap && !G.sq.revTarget) G.takeSwap(); break;
      case 'heal': G.useMed(); break;
      case 'vehicle': if (G.tryVehicle) { P.low = ''; G.tryVehicle(); } break;
      case 'map': G.toggleBigMap(); break;
      case 'crouch': crouchKey(src); break;
      case 'prone': lower(P.low === 'prone' ? '' : 'prone'); break;
      case 'auto': if (!P.vehicle) { auto = !auto; if (auto) { P.low = ''; G.feed('계속 달리기 · 앞이나 뒤로 가는 단추를 누르면 멈춘다', 'info'); } } break;
      case 'fwd': case 'back': auto = false; break;
      case 'run': if (P.low && (held('fwd') || touch.mz > 0.5 || G.pad.mz > 0.3)) P.low = ''; break;      // 달리려고 하면 일어선다
      case 'ping': G.sqPing(); break;                                               // 보는 곳(또는 적)을 분대에 알린다
      case 'throw': G.nadeAim(true); break;                                         // 누르고 있으면 궤적, 놓으면 던진다
      case 'jump': jumpKey(); break;
      case 'mode': if (G.nextMode) G.nextMode(); break;
      case 'zero': if (G.nextZero) G.nextZero(1); break;
      case 'melee': if (G.quickMelee) G.quickMelee(); else if (G.selectSlot) G.selectSlot(4); break;
      case 'slot1': slot(1); break; case 'slot2': slot(2); break; case 'slot3': slot(3); break; case 'slot4': slot(4); break;
      case 'throwNext': if (src !== 'key' && G.throwNext) G.throwNext(); break;      // 키보드의 배낭·투척 전환·회복 물품·현황판 키는 그 기능의 파일이 직접 듣는다
      case 'bag': if (src !== 'key' && G.toggleInv) G.toggleInv(!G.invOpen); break;
      case 'med': case 'bandage': case 'drink': if (src !== 'key' && G.healUse) G.healUse(a); break;
    }
  }
  function press(a, src) { cnt[a] = (cnt[a] || 0) + 1; if (cnt[a] === 1) onPress(a, src); }
  function release(a) {
    if (!cnt[a]) return;
    if (--cnt[a] > 0) return;
    if (a === 'fire') { P.trig = false; fireWait = false; }
    if (a === 'throw') G.nadeAim(false);
  }
  /* 눌린 것을 모두 놓는다: 창이 가려지거나 마우스 잠금이 풀렸을 때 혼자 계속 걷거나 쏘지 않게 */
  function releaseAll() {
    for (const c in codes) delete codes[c];
    for (const a in cnt) if (cnt[a]) { cnt[a] = 1; if (a === 'throw' && live() && G.nadeCancel) { cnt[a] = 0; G.nadeCancel(); } else release(a); }
    if (P) P.trig = false;
    drag = false; fireWait = false;
  }
  G.releaseKeys = releaseAll;
  function codeDown(c) {
    if (codes[c]) return;
    const l = (codes[c] = G.actionsOf(c).slice());
    for (let i = 0; i < l.length; i++) press(l[i], 'key');
    if (/^Digit5$/.test(c) && !G.selectSlot && live() && !G.paused && !P.down) slot(5);      // 예전 다섯 무기의 마지막 칸
  }
  function codeUp(c) {
    const l = codes[c];
    if (!l) return;
    delete codes[c];
    for (let i = 0; i < l.length; i++) release(l[i]);
  }

  G.initDesk = function () {
    const cv = G.renderer.domElement;
    P = G.player;
    window.addEventListener('keydown', (e) => {
      if (G.typing(e)) return;
      const a = G.actionsOf(e.code);
      if (live() && !G.paused && (e.code === 'Space' || e.code === 'AltLeft' || e.code === 'AltRight' || e.code === 'Slash' || e.code === 'Quote' || e.code === 'Backspace') && (a.length || e.code[0] === 'A')) e.preventDefault();      // 화면이 밀리거나 브라우저 메뉴가 열리지 않게
      if ((e.ctrlKey || e.altKey) && a.length && live() && !G.paused) e.preventDefault();          // Ctrl로 웅크린 채 S·D·F·R을 눌러도 저장·즐겨찾기·찾기·새로 고침이 열리지 않는다
      if (e.repeat || e.metaKey) return;
      codeDown(e.code);
    });
    window.addEventListener('keyup', (e) => { if (/^Alt/.test(e.code) && live() && !G.paused) e.preventDefault(); codeUp(e.code); if (/^Meta/.test(e.code)) releaseAll(); });
    window.addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
    /* 웅크린 채(Ctrl) W를 누르면 브라우저가 탭을 닫으려 한다: 판이 도는 중이면 정말 닫을지 먼저 묻는다 */
    window.addEventListener('beforeunload', (e) => { if (codes.ControlLeft && live() && G.state === 'play') { e.preventDefault(); e.returnValue = ''; } });
    document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === cv; if (!locked) { P.trig = false; for (const c in codes) if (c[0] === 'M' && c[1] === 'o') codeUp(c); } });

    cv.addEventListener('mousedown', (e) => {
      if (!live()) return;
      if (!locked) { G.lockPointer(); drag = true; lastX = e.clientX; lastY = e.clientY; }
      if (e.button === 1 || e.button > 2) e.preventDefault();
      codeDown('Mouse' + e.button);
    });
    window.addEventListener('mouseup', (e) => { if (e.button > 2 && locked) e.preventDefault(); codeUp('Mouse' + e.button); drag = false; });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    /* 마우스 휠: 가진 무기를 차례로 바꾼다(위로 굴리면 앞 무기) */
    let wheelT = 0;
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (!live() || G.paused || P.down || P.weapons.length < 2 || P.healT > 0 || performance.now() - wheelT < 160) return;
      wheelT = performance.now();
      G.swapWeapon(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });
    window.addEventListener('mousemove', (e) => {
      if (!live() || G.paused) return;
      const k = sens();
      if (locked) { coarse = false; if (Math.abs(e.movementX) < 600 && Math.abs(e.movementY) < 600) look(e.movementX * 0.0023 * k, e.movementY * 0.0023 * k); }      // 잠금이 걸리는 순간 브라우저가 내는 튄 값은 버린다
      else if (drag) { look((e.clientX - lastX) * 0.004 * k, (e.clientY - lastY) * 0.004 * k); lastX = e.clientX; lastY = e.clientY; }
    });
    initTouch(cv);
  };

  /* ---- 터치 ---- 화면 왼쪽은 이동 스틱, 오른쪽은 시선. 엄지가 쉬는 발사 단추를 가운데 두고 자주 쓰는 순서로 둘레에 놓는다 */
  const T = {};
  let useWhat = '', useT = 0;
  function initTouch(cv) {
    const st = document.createElement('style');
    st.textContent = '.tpad{position:absolute;width:56px;height:56px;border-radius:50%;padding:0;background:rgba(12,22,28,.62);color:#fff;border:2px solid rgba(255,255,255,.72);font-weight:700;font-size:.78rem;line-height:1.05;touch-action:none}' +
      '.tpad.on{background:#fff;color:#10202a;border-style:double;border-width:4px}.tpad[hidden]{display:none}#tUse{border-radius:14px;width:auto;min-width:76px;height:46px;padding:0 12px;background:rgba(255,214,64,.92);color:#10202a;border-color:#fff}' +
      '#tStick{position:fixed;width:116px;height:116px;margin:-58px 0 0 -58px;border-radius:50%;border:2px solid rgba(255,255,255,.5);background:rgba(12,22,28,.22);pointer-events:none;z-index:3}#tStick i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.62)}' +
      '#tStick.run{border-color:#fff;border-style:dashed}#tStick.run::after{content:"달리기";position:absolute;left:0;right:0;top:-1.5em;text-align:center;color:#fff;font-size:.75rem;text-shadow:0 1px 3px #000}#tFire{touch-action:none}#touch button{user-select:none;-webkit-user-select:none}';
    document.head.appendChild(st);
    const host = document.getElementById('touch'), fire = document.getElementById('tFire');
    /* [이름표, 발사 단추 가운데에서 왼쪽으로, 위로(px)] */
    const mk = (id, txt, l, u) => {
      const b = document.createElement('button');
      b.type = 'button'; b.id = id; b.className = 'tpad'; b.textContent = txt;
      b.style.right = 'calc(42px + ' + (l - 28) + 'px)'; b.style.bottom = 'calc(42px + ' + (u - 28) + 'px)';
      host.appendChild(b); T[id] = b;
      return b;
    };
    const stick = (T.stick = document.createElement('div')); stick.id = 'tStick'; stick.hidden = true; stick.appendChild(document.createElement('i')); document.body.appendChild(stick);
    const mq = window.matchMedia && window.matchMedia('(pointer:coarse)');
    coarse = !!(mq && mq.matches); if (mq && mq.addEventListener) mq.addEventListener('change', () => { coarse = mq.matches; });

    const turn = (dx, dy) => { const k = 0.0062 * Math.sqrt(1 + Math.hypot(dx, dy) * 0.05) * sens() * (G.opt.touchSens || 1); look(dx * k, dy * k); };      // 빨리 밀면 조금 더 돈다
    cv.addEventListener('touchstart', (e) => {
      coarse = true;
      if (!live()) return;
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.clientX < window.innerWidth * 0.45 && touch.move < 0) {
          touch.move = t.identifier; touch.sx = t.clientX; touch.sy = t.clientY;
          stick.style.left = t.clientX + 'px'; stick.style.top = t.clientY + 'px'; stick.firstChild.style.transform = ''; stick.hidden = false;
        } else if (touch.look < 0) { touch.look = t.identifier; touch.lx = t.clientX; touch.ly = t.clientY; }
      }
    }, { passive: false });
    cv.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === touch.move) {
          let x = t.clientX - touch.sx, y = touch.sy - t.clientY;
          const m = Math.hypot(x, y), q = m > 55 ? 55 / m : 1;
          x *= q; y *= q;
          stick.firstChild.style.transform = 'translate(' + x + 'px,' + -y + 'px)';
          touch.mx = m < 7 ? 0 : x / 55; touch.mz = m < 7 ? 0 : y / 55;
        } else if (t.identifier === touch.look) { turn(t.clientX - touch.lx, t.clientY - touch.ly); touch.lx = t.clientX; touch.ly = t.clientY; }
      }
    }, { passive: false });
    const end = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === touch.move) { touch.move = -1; touch.mx = touch.mz = 0; stick.hidden = true; }
        else if (t.identifier === touch.look) touch.look = -1;
      }
    };
    cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
    /* 누르고 있는 동안 손가락이 단추 밖으로 나가도 놓친 것으로 치지 않는다 */
    const hold = (id, down, up) => {
      const b = document.getElementById(id);
      if (!b) return null;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!live() || G.paused) return; try { b.setPointerCapture(e.pointerId); } catch (x) { /* 못 잡아도 동작한다 */ } down(e); });
      if (up) { b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); }
      return b;
    };
    const act = (id, a) => hold(id, () => press(a, 'touch'), () => release(a));
    let fx = 0, fy = 0, firing = false;
    hold('tFire', (e) => { fx = e.clientX; fy = e.clientY; firing = true; press('fire', 'touch'); }, () => { if (firing) { firing = false; release('fire'); } });
    if (fire) fire.addEventListener('pointermove', (e) => { if (firing && live()) { turn(e.clientX - fx, e.clientY - fy); fx = e.clientX; fy = e.clientY; } });      // 발사 단추를 누른 채 밀면 조준을 옮긴다
    act('tReload', 'reload'); act('tSwap', 'swap'); act('tMed', 'heal'); act('tMap', 'map'); act('tNade', 'throw');
    /* 조준·점프·앉기 단추: HUD(wheel.js)가 제 격자에 이미 놓았으면(#touch.lie) 만들지 않는다. 그쪽은 단축키를 누른 것처럼 알려 온다 */
    const own = () => {
      if (!host || T.tAim || host.classList.contains('lie')) return;
      mk('tAim', '조준', 80, 18); mk('tJump', '점프', 72, -44); mk('tLow', '앉기', 138, -16); mk('tUse', '', 212, 18).hidden = true;
      act('tAim', 'aim'); act('tJump', 'jump');
      let lowT = 0;                                             // 앉기: 짧게 누르면 앉기·서기, 길게 누르면 엎드리기
      hold('tLow', () => { clearTimeout(lowT); lowT = setTimeout(() => { lowT = 0; press('prone', 'touch'); release('prone'); }, 330); }, () => { if (!lowT) return; clearTimeout(lowT); lowT = 0; press('crouch', 'touch'); release('crouch'); });
      hold('tUse', () => { if (useWhat === '타기' || useWhat === '내리기') { press('vehicle', 'touch'); release('vehicle'); } else press('use', 'touch'); }, () => release('use'));
    };
    G.on('init', () => setTimeout(own, 0));
  }
  const setT = (b, txt, on) => { if (b.textContent !== txt) b.textContent = txt; if (b.classList.contains('on') !== on) b.classList.toggle('on', on); };
  function touchUI(dt) {
    if (!coarse) return;
    T.stick.classList.toggle('run', touch.move >= 0 && !!P.sprint);
    if (!T.tAim) return;
    setT(T.tAim, P.air ? '활강' : '조준', P.ads > 0.5 || (P.air && P.glide));
    setT(T.tLow, P.low === 'prone' ? '엎드림' : P.low === 'crouch' ? '앉음' : '앉기', !!P.low);
    if ((useT -= dt) > 0) return;
    useT = 0.2;
    useWhat = P.vehicle ? '내리기' : P.down ? '' : G.sq.revTarget ? '일으키기' : G.swapOffer ? '바꾸기' : G.nearVehicle && !P.air && G.state === 'play' && G.nearVehicle() ? '타기' : G.nearSlide ? '줄 타기' : G.nearWall ? '오르기' : '';
    T.tUse.hidden = !useWhat; if (useWhat && T.tUse.textContent !== useWhat) T.tUse.textContent = useWhat;
  }

  /* ---- 자세 ---- 눈높이는 정해진 시간에 걸쳐 움직인다: 앉기 0.2초, 엎드리기 0.55초, 엎드렸다 일어서기 0.7초 */
  function eyeTo(y, dt) {
    if (Math.abs(y - P.eyeB) > 0.01) {
      const a = P.eye, d = Math.abs(y - a);
      P.eyeT = Math.max(0.1, y < 0.66 && !P.down ? 0.26 + d * 0.27 : a < 0.66 ? 0.3 + d * 0.34 : y < a ? 0.2 : 0.12 + d * 0.22);
      P.eyeA = a; P.eyeB = y; P.eyeK = 0;
    }
    if (P.eyeK < 1) { P.eyeK = Math.min(1, P.eyeK + dt / P.eyeT); P.eye = P.eyeA + (P.eyeB - P.eyeA) * G.smooth(P.eyeK); } else P.eye = P.eyeB;
  }
  /* 기울이기: 조준 중 Q·E. 머리가 옆으로 42 cm까지 나가고, 벽이 있으면 그 앞에서 멈춘다. 총알은 기울인 눈에서 나간다 */
  const LEAN = 0.42;
  function leanTick(dt, eye) {
    let want = canLean() && P.speed < 4.2 && !(P.slideT > 0) ? (held('leanR') ? 1 : 0) - (held('leanL') ? 1 : 0) : 0;
    if (want || P.lean) {
      const s = want || Math.sign(P.lean), a = G.rig.rotation.y, t = G.rayBoxes(G.rig.position.x, G.rig.position.y + eye - 0.05, G.rig.position.z, Math.cos(a) * s, 0.0001, -Math.sin(a) * s, LEAN + 0.3), max = G.clamp((t - 0.22) / LEAN, 0, 1);
      want = G.clamp(want, -max, max);
      if (Math.sign(P.lean) === s && Math.abs(P.lean) > max) P.lean = max * s;      // 벽에 다가서면 머리가 먼저 밀려 들어온다
    }
    P.lean += (want - P.lean) * (1 - Math.exp(-11 * dt));
    if (!want && Math.abs(P.lean) < 0.004) P.lean = 0;
  }
  /* 화면의 무게: 걸음마다 오르내리고 좌우로 조금 흔들린다. 설정의 화면 흔들림에 비례하고 조준하면 거의 멎는다 */
  let bobA = 0;
  function pose(dt, fwd) {
    const cam = G.camera, k = G.opt.shake, eye = P.eye, tr = P.eyeK < 1 && (P.eyeA < 0.66 || P.eyeB < 0.66) ? Math.sin(Math.PI * P.eyeK) : 0;
    const walk = P.air || G.mantle.on || P.slideT > 0 ? 0 : P.prone ? 0.5 * Math.min(1, P.speed / 0.9) : P.swim ? 0.25 : Math.min(1, P.speed / 3.6) * (P.speed > 4.4 ? 1.65 : P.crouch ? 0.8 : 1);
    bobA += (walk * (1 - 0.8 * (P.ads || 0)) * k - bobA) * (1 - Math.exp(-9 * dt));
    const ph = P.stepK || 0, up = -Math.cos(ph * 6.2832) * 0.017 * bobA, side = Math.sin(ph * 3.1416) * (P.stepL ? 1 : -1) * 0.011 * bobA;
    const land = P.landK * P.landK * (3 - 2 * P.landK);
    let lift = 0;
    if (P.prone) {                                            // 엎드렸을 때 앞의 오르막에 눈이 파묻히지 않게 고개를 든다
      const h = G.standAt(P.bx + P.fx * 0.45, P.bz + P.fz * 0.45, P.y) - P.y;
      lift = G.clamp(h * 0.9, 0, 0.5);
    }
    P.lift = (P.lift || 0) + (lift - (P.lift || 0)) * (1 - Math.exp(-10 * dt));
    leanTick(dt, eye);
    cam.position.y = eye + P.lift + up - land * (0.1 + 0.2 * k) * (P.eye > 1.2 ? 1 : 0.4) - Math.abs(P.lean) * 0.07;
    cam.position.x = P.lean * LEAN + side; cam.position.z = 0;
    if (G.mantle.on) { roll = cam.rotation.z; return; }
    const st = P.slideT > 0 ? 0.05 + (P.slideTurn || 0) * 0.05 : -P.lean * 0.17 + tr * 0.045 * k + side * 0.35 - fwd * 0.006 * k * (P.speed > 4.4 ? 1.6 : 1) * (1 - (P.ads || 0));
    roll += (st - roll) * (1 - Math.exp(-11 * dt)); cam.rotation.z = roll;
  }
  /* 미끄러지기: 비탈을 내려가면 더 멀리, 오르막이면 짧게. 좌우 키로 조금 휘고, 점프로 기세를 살려 뛰어나간다 */
  function slideTick(dt, s) {
    if (!(P.slideT > 0)) return;
    const h = G.standAt(P.bx + P.slideX * 0.9, P.bz + P.slideZ * 0.9, P.y) - P.y, a = -s * 0.8 * dt, c = Math.cos(a), n = Math.sin(a), x = P.slideX;
    P.slideX = x * c + P.slideZ * n; P.slideZ = -x * n + P.slideZ * c; P.slideTurn = s;
    P.slideV -= (5.6 + G.clamp(h / 0.9, -0.7, 0.8) * 9) * dt; P.slideV = Math.min(P.slideV, 10.5);
    if (P.speed < P.slideV * 0.55) P.slideV = P.speed;                              // 벽에 막혔다
    P.slideT = Math.max(0, Math.min(1.2, (P.slideV - 3.1) / 5.6));
    if ((dust -= dt) <= 0 && G.dust && P.y > 0 && P.y - G.heightAt(P.bx, P.bz) < 0.25) { dust = 0.07; const g3 = G.groundRGB(P.bx, P.bz, P.y, 0); G.dust(P.bx - P.slideX * 0.5, P.y + 0.1, P.bz - P.slideZ * 0.5, 0.62 + g3[0] * 0.2, 0.55 + g3[1] * 0.15, 0.45 + g3[2] * 0.12, 0.7, 0.7, 0.22); }
    if (P.air || P.swim || P.down) P.slideT = 0;
    if (P.slideT <= 0) { P.slideT = 0; P.slideEnd = G.now; P.slideTurn = 0; }
  }

  let lastW = '';
  G.updateDesk = function (dt) {
    if (G.state !== 'play' && G.state !== 'room') return;
    const C = G.cfg, O = G.opt, cam = G.camera, pad = G.pad;
    if (pad.on && G.padPoll(dt, press, release, P.adsWant) && (pad.lx || pad.ly)) look(pad.lx * sens(), pad.ly * sens());
    let f = (held('fwd') ? 1 : 0) - (held('back') ? 1 : 0) + touch.mz + pad.mz;
    if (auto && (touch.mz < -0.4 || pad.mz < -0.4 || P.vehicle || P.down || P.low || held('crouch') || (P.adsWant && !P.air))) auto = false;      // 계속 달리기는 물러서거나 자세를 낮추거나 조준하면 풀린다
    if (auto) f = 1;
    let s = (held('right') ? 1 : 0) - (held('left') ? 1 : 0) + touch.mx + pad.mx;
    const l = Math.hypot(f, s);
    if (l > 1) { f /= l; s /= l; }
    P.landK = Math.max(0, (P.landK || 0) - dt * 2.6);                               // 착지 충격은 0.4초에 걸쳐 풀린다
    freeBack(dt);
    slideTick(dt, s);
    if (P.air || P.swim || P.vehicle || P.down || P.y < -0.5) P.low = '';
    /* 웅크린 자세는 누르고 있거나(기본) 한 번 눌러 켠다 */
    const low = P.low || (!O.toggleCrouch && held('crouch') && !P.swim && !P.vehicle && P.y > -0.6 ? 'crouch' : '');
    eyeTo(P.down ? EYES.down : P.vehicle ? C.EYE : P.slideT > 0 ? EYES.slide : low ? EYES[low] : C.EYE, dt);
    G.sq.hold = held('use') && !leanHeld();                                                        // 누르고 있으면 곁에 쓰러진 동료를 일으켜 세운다
    const wid = P.weapons[P.cur];
    if (wid !== lastW || P.air || P.down || P.vehicle || (held('run') && f > 0.3 && O.toggleAds)) P.adsTog = false;      // 한 번 눌러 켠 조준은 총을 바꾸거나 달리거나 뛰면 풀린다
    lastW = wid;
    const getting = P.eyeK < 0.85 && P.eyeB < 0.66 !== P.eyeA < 0.66;               // 엎드리거나 일어나는 중
    const aimKey = held('aim');
    fireGate((getting && !P.down) || P.swim);                                       // 헤엄치는 동안에는 두 손이 바쁘다: 총은 뭍에 올라서야 쏜다
    P.adsWant = (O.toggleAds || aimTap ? !!P.adsTog : aimKey) && !P.air && !P.down && !P.vehicle && !P.swim && !getting && !G.mantle.on;   // 땅에서 우클릭: 조준
    if (P.vehicle) {                                                                // 운전 중: W·S 가속·후진, A·D 조향
      cam.position.x = cam.position.z = 0; cam.position.y = P.eye; P.lean = 0; roll *= Math.exp(-10 * dt); cam.rotation.z = roll;
      G.nearWall = false; P.thrust = P.sprint = false; G.driveUpdate(dt, f, -s); touchUI(dt); return;
    }
    pose(dt, s);
    G.syncPlayer();
    let pull = null;
    const q = probe; q.x = P.bx + P.fx * 0.45; q.z = P.bz + P.fz * 0.45;
    const wall = G.pushOut(q, P.y - 0.3, 0.3);
    G.nearWall = wall && !P.air && !P.prone;
    if (held('use') && wall && !G.doorHold && !G.sq.revTarget && !P.down && !P.prone && !leanHeld()) { pull = pullV; pull.x = P.fx * 1.4 * dt; pull.y = 3.2 * dt; pull.z = P.fz * 1.4 * dt; P.low = ''; }   // E: 앞에 있는 벽을 타고 오른다
    P.glide = P.air && !pull && (P.deploy || aimKey);                               // 공중에서 우클릭을 누르고 있으면 활강
    jumpT = held('jump') ? jumpT + dt : 0;
    P.thrust = held('jump') && !P.down && !P.prone && (jumpAir || jumpT > 0.26);    // Space를 누르고 있거나 공중에서 다시 누르면 추진 배낭(짧게 누르면 연료를 쓰지 않고 뛰기만 한다)
    P.fDive = P.glide ? f : 0;                                                      // 나는 중: W 급강하·가속, S 감속
    if (jumpQ > 0) { jumpQ -= dt; if (P.air || G.jump()) jumpQ = 0; }
    G.scanLedge();
    if (P.air && !P.glide && !P.jet && f > 0.3 && P.vy < 1.5 && P.vy > -10) G.tryMantle();   // 뛰어서 닿은 턱은 붙잡고 올라간다
    if (P.glide && s) G.rig.rotation.y -= s * 1.4 * dt;                             // 나는 중: A·D로 선회
    const W = G.WEAPONS[wid];
    runT = P.trig && !(W && W.slot === 'melee') ? 0.3 : Math.max(0, runT - dt);         // 쏘는 동안과 그 직후에는 달리지 않는다: 총을 든 채 걷는다
    const run = (held('run') || auto || touch.mz > 0.93) && f > 0.25 && !P.adsWant && !P.prone && !getting && !(runT > 0 && !P.air);
    if (P.slideT > 0) G.movePlayer(dt, P.slideX, P.slideZ, false, pull);            // 미끄러지는 동안은 가던 쪽으로 간다
    else G.movePlayer(dt, P.fx * f - P.fz * s, P.fz * f + P.fx * s, run, pull);
    touchUI(dt);
  };
  const probe = { x: 0, z: 0 }, pullV = { x: 0, y: 0, z: 0 };

  /* 둘러보는 동안 총은 고개가 아니라 몸을 따라간다: 총이 카메라에 달려 있으므로 고개가 돌아간 만큼 되돌려 놓는다(gun.js가 매 프레임 자리를 새로 잡은 뒤에) */
  const qf = new THREE.Quaternion(), qc = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  G.on('tick', function () {
    if (G.inVR || !P || (!P.freeY && !P.freeP) || !G.gun || G.gun.parent !== G.camera) return;
    const r = G.camera.rotation;
    qc.setFromEuler(r).invert(); qf.setFromEuler(eu.set(r.x - P.freeP, 0, r.z, 'YXZ')); qc.multiply(qf);
    G.gun.position.applyQuaternion(qc); G.gun.quaternion.premultiply(qc);
  });
  const clear = () => { fireWait = auto = false; roll = bobA = runT = 0; if (P) P.freeY = P.freeP = 0; };
  G.on('match', clear); G.on('title', clear); G.on('over', clear);
})();
