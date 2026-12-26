/* 잿빛 고리 · hitfeel — 맞고 스치는 느낌과 조준 거리(영점) 표시. shoot.js 다음에 싣는다.
   · 눌림(G.supp 0~1): 탄이 가까이 스치거나 맞으면 커지고, 멎으면 1초쯤 만에 풀린다. 퍼짐이 조금 커지고(shoot.js의 G.STANCE.supp),
     PC는 화면 가장자리가 어두워지고, VR은 두 손이 떨린다. 시야를 흔들거나 돌리는 일은 없다.
   · 맞은 방향의 활: 가까이서 맞으면 두껍고 이어진 활, 멀리서 맞으면 가늘고 끊어진 활(hud.js·xrhud.js가 G.arcThick·G.arcDash를 부른다).
   · 다른 사람의 방탄이 부서진 것은 그 사람 화면에서 셈하므로, 내가 맞힌 뒤에 보이는 단계가 사라지면 그때 '파손'으로 알린다.
   · 영점: 배율 2배 이상인 조준경에서 'zero' 키(기본 N)나 VR 손목 바퀴로 100~400 m를 바꾼다. 조준경 안에 지금 영점과, 실제 낙하에 맞춘 눈금이 뜬다. */
(function () {
  const G = window.G, THREE = window.THREE, P = G.player, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ── 눌림 ── */
  G.supp = 0;
  let hold = 0, veil = null, shown = 0;
  /* 귓가를 지나간 탄이 뒤쪽 벽이나 땅에 박히는 작은 먼지. m: 스친 거리, (ax,ay,az)에서 (dx,dy,dz)로 L m까지 날아갔다(fx2.js가 부른다) */
  G.passBy = function (m, ax, ay, az, dx, dy, dz, L) {
    const k = G.hitBox, t = G.rayWorld(ax + dx * (L - 0.6), ay + dy * (L - 0.6), az + dz * (L - 0.6), dx, dy, dz, 3);
    if (t < 3) { const x = ax + dx * (L - 0.6 + t), y = ay + dy * (L - 0.6 + t), z = az + dz * (L - 0.6 + t); if (Math.hypot(x - P.hx, z - P.hz) < 28) { if (y < 0.05) G.splash(x, z); else { G.impact(x, y, z); G.dust(x, y, z, 0.72, 0.7, 0.66, 0.16, 0.7, 0.5); } } }
    G.hitBox = k;
  };
  const press = (k) => { G.supp = Math.min(1, G.supp + k); hold = 0.3; };
  G.on('nearmiss', (m) => {
    if (G.state !== 'play' || !P.alive) return;
    const k = clamp(0.4 - (+m || 1) * 0.13, 0.07, 0.36); press(k);
    if (G.inVR && G.haptic) { const a = 0.12 + k * 0.7; G.haptic('left', a, 28); G.haptic('right', a, 28); }
  });
  G.on('hurt', (e) => { if (e.by && !e.by.isStorm) press(0.14); });
  const calm = () => { G.supp = 0; hold = 0; };
  G.on('match', calm); G.on('title', calm); G.on('over', calm);
  function cover() {                                          // PC: 가장자리만 어두워진다. 1/16 단위로만 바꿔 화면을 다시 짜는 일을 줄인다
    const q = G.inVR || G.state !== 'play' ? 0 : Math.round(G.supp * G.supp * (1.6 - 0.6 * G.supp) * 16);
    if (q === shown) return;
    if (!veil) { const h = document.getElementById('hud'); if (!h) return; veil = document.createElement('div'); veil.setAttribute('aria-hidden', 'true'); veil.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .12s linear;background:radial-gradient(ellipse 72% 70% at 50% 50%,transparent 58%,rgba(6,9,13,.5) 84%,rgba(6,9,13,.86) 100%)'; h.insertBefore(veil, h.firstChild); }
    shown = q; veil.style.opacity = (q / 16 * 0.85).toFixed(2);
  }

  /* ── 맞은 방향의 활: 거리 느낌 ── */
  G.arcThick = (d) => (d < 12 ? 1.45 : d < 45 ? 1.1 : d < 120 ? 0.8 : 0.62);
  /* 둘레 360 가운데 w만큼의 활. 45 m가 넘으면 세 토막, 120 m가 넘으면 다섯 토막 */
  G.arcDash = function (w, d) {
    const n = d < 45 ? 1 : d < 120 ? 3 : 5;
    if (n === 1) return w + ' 720';
    const s = (w / (2 * n - 1)).toFixed(2); let t = s;
    for (let i = 1; i < 2 * n - 1; i++) t += ' ' + s;
    return t + ' 720';
  };

  /* ── 다른 사람의 방탄 파손 ── */
  function armorWatch(list) {
    for (let i = 0; i < list.length; i++) {
      const p = list[i], v = p.vestLv | 0, h = p.helmLv | 0, v0 = p.vw | 0, h0 = p.hw | 0;
      if (v !== v0 || h !== h0) {
        if (p.alive && p.hitBy === P && G.now - p.hitAt < 0.9 && ((v0 && !v) || (h0 && !h))) {
          const helm = h0 && !h, d = Math.hypot(p.x - P.hx, p.z - P.hz);
          G.emitHit(p, 0, helm ? 'head' : 'chest', d, false, helm ? 'helm' : 'vest');
          if (G.audio.armorBreak) G.audio.armorBreak(d, G.panTo(p.x, p.z)); else G.audio.clink(d, G.panTo(p.x, p.z));
        }
        p.vw = v; p.hw = h;
      }
    }
  }

  /* ── 영점 ── */
  const NS = 'http://www.w3.org/2000/svg';
  const SEEN = { id: '', z: 0, fov: 0, w: 0, h: 0, k: '' };      // 마지막으로 그린 때의 값(달라졌을 때만 다시 그린다)
  let ui = null, lens = null, lensSig = '', tag = null, tagT = 0, tagOn = false, wasAim = false;
  const finger = () => !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  function build() {
    const el = document.getElementById('scope'), first = el && el.querySelector('svg');
    if (!first) return null;
    const s = document.createElementNS(NS, 'svg'), p = document.createElement('p');
    s.setAttribute('viewBox', '-50 -50 100 100'); s.setAttribute('aria-hidden', 'true');
    p.style.top = 'calc(50% + 35.5vmin)'; p.style.whiteSpace = 'nowrap';
    /* 같은 간격으로 찍혀 있던 아래쪽 점은 실제 낙하와 맞지 않으므로 감춘다 */
    const css = document.createElement('style'); css.textContent = '#scope svg circle[cy="10"],#scope svg circle[cy="15"],#scope svg circle[cy="20"],#scope svg circle[cy="25"]{display:none}'; document.head.appendChild(css);
    if (finger()) {      // 손가락: 영점 글씨를 누르면 다음 거리로
      p.style.pointerEvents = 'auto'; p.style.padding = '6px 16px'; p.style.top = 'calc(50% + 21vmin)';      // 휴대폰에서는 아래쪽을 탄약 칸이 덮는다
      p.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); G.nextZero(1); }); p.addEventListener('touchstart', (e) => { e.stopPropagation(); e.preventDefault(); }, { passive: false });
    }
    el.appendChild(s); el.appendChild(p);
    return { el: el, svg: s, txt: p };
  }
  /* 낙하 눈금. h: 화면 절반 높이가 몇 단위인가, t: 화각 절반의 탄젠트. 가로줄은 아래로 갈수록 좁다. 거리는 줄 끝에서 뻗은 가는 선 끝에 적는다: 하나는 오른쪽, 다음 것은 왼쪽(줄 사이가 좁아도 글씨가 겹치지 않는다) */
  function marksSvg(id, h, t) {
    const M = G.dropMarks(id, 4), side = [-9, -9]; let d = '', lead = '', label = '', last = 0.2, n = 0;
    for (let i = 0; i < M.length; i++) {
      const y = (Math.tan(M[i].a) / t) * h; if (y - last < 0.42) continue;
      const w = 3 - n * 0.5, s = n % 2, q = s ? -1 : 1, ly = Math.max(y + 1.2, side[s] + 3.5); last = y; side[s] = ly; n++;
      d += 'M' + -w + ' ' + y.toFixed(2) + 'H' + w; lead += 'M' + (w + 0.3) * q + ' ' + y.toFixed(2) + 'L' + 6.4 * q + ' ' + ly.toFixed(2) + 'H' + 7.6 * q;
      label += '<text x="' + 8.1 * q + '" y="' + (ly + 0.95).toFixed(2) + '"' + (s ? ' text-anchor="end"' : '') + '>' + M[i].m + '</text>';
    }
    return '<g stroke="rgba(238,243,241,.6)" fill="none"><path stroke-width=".62" d="' + d + '"/><path stroke-width=".42" d="' + lead + '"/></g><g stroke="#0c1114" fill="none"><path stroke-width=".26" d="' + d + '"/><path stroke-width=".15" d="' + lead + '"/></g><g font-size="2.7" font-weight="700" fill="#0c1114" stroke="rgba(238,243,241,.85)" stroke-width=".6" paint-order="stroke">' + label + '</g>';
  }
  const word = (id) => { const k = finger() ? (G.scoped > 0 ? '탭' : '') : G.keyName ? G.keyName('zero') : ''; return '영점 ' + G.zeroOf(id) + ' m' + (k ? '  [' + k + ']' : ''); };
  function scopeUi() {
    if (!(G.scoped > 0) || !G.scopeFlat) return;              // 렌즈 안에 비추는 조준경은 눈금과 영점을 scope.js가 무늬에 함께 적는다. 여기는 화면 전체를 덮는 옛 방식일 때만
    if (!ui && !(ui = build())) return;
    const id = P.weapons[P.cur], fov = Math.round(G.camera.fov * 20) / 20, H = window.innerHeight, W = window.innerWidth, z = G.zeroOf(id), k = G.KEY ? G.KEY.zero : '';
    if (SEEN.id === id && SEEN.z === z && SEEN.fov === fov && SEEN.w === W && SEEN.h === H && SEEN.k === k) return;
    SEEN.id = id; SEEN.z = z; SEEN.fov = fov; SEEN.w = W; SEEN.h = H; SEEN.k = k;
    if (!G.zeroable(id)) { ui.svg.innerHTML = ''; ui.txt.hidden = true; return; }
    ui.svg.innerHTML = marksSvg(id, (H / 2 / (0.9 * Math.min(H, W))) * 100, Math.tan((fov * Math.PI) / 360));
    ui.txt.hidden = false; ui.txt.textContent = word(id);
  }
  /* 겨눌 때와 영점을 바꿀 때 렌즈 아래에 잠깐(2.4초) 뜨는 이름표. 손가락으로 할 때는 겨누는 동안 늘 떠 있고, 누르면 다음 거리로 바뀐다 */
  let touch = null;
  function zeroTag(dt) {
    const id = P.weapons[P.cur], lensOn = G.scoped > 0.5 && !G.scopeFlat, aim = !G.inVR && (P.ads || 0) > 0.7 && (lensOn || (!(G.scoped > 0) && !(G.optic && G.optic.scope))) && P.alive && (G.state === 'play' || G.state === 'room') && G.zeroable(id);
    if (aim && !wasAim) tagT = 2.4;
    wasAim = aim; if (tagT > 0) tagT -= dt;
    if (aim && touch === null) touch = finger();
    const on = aim && (tagT > 0 || (lensOn && touch));
    if (on === tagOn && !(on && tag && tag.z !== G.zeroOf(id))) return;
    if (!tag) { const h = document.getElementById('hud'); if (!h) return; tag = document.createElement('div'); tag.z = 0; tag.style.cssText = 'position:fixed;left:50%;top:calc(50% + ' + (touch ? 21 : 42) + 'vmin);transform:translateX(-50%);padding:1px 9px;font-family:var(--num);font-size:.8rem;font-variant-numeric:tabular-nums;white-space:nowrap;color:#0c1114;background:rgba(238,243,241,.72);pointer-events:none;opacity:0;transition:opacity .18s linear'; if (touch) { tag.style.padding = '6px 16px'; tag.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); G.nextZero(1); }); tag.addEventListener('touchstart', (e) => { e.stopPropagation(); e.preventDefault(); }, { passive: false }); } h.appendChild(tag); }
    tagOn = on;
    if (on) { tag.z = G.zeroOf(id); tag.textContent = word(id); }
    tag.style.opacity = on ? 1 : 0; tag.style.pointerEvents = on && touch ? 'auto' : 'none';
  }
  /* VR: 접안 렌즈의 십자선 그림(scope.js가 만든 128칸 캔버스를 256칸으로 키운다)에 같은 눈금과 지금 영점을 덧그린다 */
  function lensUi() {
    if (!G.inVR || !G.gun) return;
    if (!lens) { for (const o of G.gun.children) if (o.userData && o.userData.mats && o.userData.ret) lens = o; if (!lens) return; for (const m of lens.userData.mats) { const c = m.map && m.map.image; if (c && c.getContext) { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); m.map.userData = { base: k }; } } }
    const O = G.optic, id = P.weapons[P.cur], s = O && O.fov > 0 ? id + '|' + G.zeroOf(id) + '|' + O.fov : '';
    if (!s || s === lensSig || !G.zeroable(id)) return;
    lensSig = s;
    const m = lens.userData.ret.material.map, B = m && m.userData && m.userData.base;
    if (!B) return;
    const c = m.image; if (c.width < 256) { c.width = c.height = 256; m.dispose(); }      // 크기가 달라지면 그래픽 쪽 자리도 새로 잡아야 한다
    const g = c.getContext('2d'), t = Math.tan((O.fov * Math.PI) / 360), M = G.dropMarks(id, 4), side = [58, 58];
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(B, 0, 0, c.width, c.height); g.scale(c.width / 128, c.width / 128);
    let last = 0.9, n = 0;                                   // 가로줄과 겹치는 첫 눈금은 그리지 않는다
    g.font = '700 7px sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#0c1114'; g.lineJoin = 'round';
    for (let i = 0; i < M.length; i++) {
      const y = 64 + (Math.tan(M[i].a) / t) * 64; if (y - 64 - last < 1.3) continue; last = y - 64;
      const w = 8 - n * 1.3, s = n % 2, q = s ? -1 : 1, ly = Math.max(y + 3, side[s] + 9); side[s] = ly; n++;
      g.strokeStyle = 'rgba(8,12,14,0.95)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(64 - w, y); g.lineTo(64 + w, y); g.stroke();
      g.lineWidth = 0.4; g.beginPath(); g.moveTo(64 + (w + 0.6) * q, y); g.lineTo(64 + 15 * q, ly); g.stroke();
      g.textAlign = s ? 'right' : 'left'; g.lineWidth = 2; g.strokeStyle = 'rgba(238,243,241,0.85)'; g.strokeText(M[i].m, 64 + 16 * q, ly); g.fillText(M[i].m, 64 + 16 * q, ly);
    }
    g.textBaseline = 'alphabetic';
    g.font = '700 11px sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(238,243,241,0.8)'; g.fillStyle = '#0c1114'; g.strokeText(G.zeroOf(id) + ' m', 64, 122); g.fillText(G.zeroOf(id) + ' m', 64, 122);
    m.needsUpdate = true;
  }
  G.on('zero', (id, m) => { tagT = 2.4; if (!(G.scoped > 0.5) && !wasAim) G.feed(G.WEAPONS[id].name + ' · 영점 ' + m + ' m', G.inVR ? 'pick' : 'info'); });

  let slow = 0;
  G.on('tick', (dt, now, s) => {
    if (hold > 0) hold -= dt; else if (G.supp > 0) { G.supp *= Math.exp(-2.1 * dt); if (G.supp < 0.01) G.supp = 0; }
    cover(); scopeUi(); zeroTag(dt);
    if ((slow -= dt) > 0) return;
    slow = 0.12;
    if (s === 'play') { armorWatch(G.others); if (G.puppet()) armorWatch(G.bots); }
    lensUi();
  });
  void THREE;
})();
