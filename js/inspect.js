/* 잿빛 고리 · inspect — 총 살펴보기(기본 K): 짧게 누르면 왼쪽 면과 오른쪽 면을 차례로 보고, 길게 누르면 탄창을 반쯤 뽑아 남은 탄을 확인한다. 쏘기·조준·달리기·재장전이 끼어들면 바로 끊긴다.
   그리고 무기 칸과 결과 화면의 옆모습 그림을 새 총 모델에서 뽑는다 */
(function () {
  'use strict';
  const G = window.G, P = G.player;
  let down = 0, long = false;
  const code = () => (G.KEY && G.KEY.inspect) || 'KeyK';
  if (G.KEY && G.KEY.inspect === undefined) G.KEY.inspect = 'KeyK';
  const ok = (e) => { const t = e.target; return !e.ctrlKey && !e.altKey && !e.metaKey && !(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) && (G.state === 'play' || G.state === 'room') && !G.inVR && !G.paused; };
  /* 남은 탄을 눈으로 본 만큼만 말한다 */
  function tell() {
    const id = P.weapons[P.cur], W = (G.wstat && G.wstat(id)) || G.WEAPONS[id] || {}, n = P.mags[id] | 0, m = W.mag || 1, k = n / m;
    const s = n <= 0 ? '비었다' : k >= 1 ? '가득 찼다' : k > 0.7 ? '넉넉하다' : k > 0.4 ? '절반쯤 남았다' : k > 0.15 ? '얼마 남지 않았다' : '거의 비었다';
    if (G.feed) G.feed('탄창 확인 · ' + s + ' (' + n + ' / ' + m + ')', 'info');
  }
  window.addEventListener('keydown', (e) => { if (e.code !== code() || e.repeat || !ok(e)) return; down = performance.now(); long = false; });
  window.addEventListener('keyup', (e) => { if (e.code !== code() || !down) return; down = 0; if (!long && ok(e) && G.gunInspect) G.gunInspect('look'); });
  window.addEventListener('blur', () => { down = 0; clearTimeout(tapT); });
  /* 터치: 재장전 단추를 길게 누르면(넣을 탄이 없어 재장전이 시작되지 않았을 때) 탄창을 확인한다 */
  let tapT = 0;
  G.on('init', () => {
    const b = document.getElementById('tReload'); if (!b) return; const off = () => clearTimeout(tapT);
    b.addEventListener('pointerdown', () => { off(); tapT = setTimeout(() => { if (!(P.reloadT > 0) && G.state === 'play' && !G.paused && G.gunInspect && !(G.WEAPONS[P.weapons[P.cur]] || {}).melee && G.gunInspect('mag')) tell(); }, 380); });
    for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, off);
  });
  G.on('tick', () => { if (down && !long && performance.now() - down > 320) { long = true; if (G.gunInspect && !(G.WEAPONS[P.weapons[P.cur]] || {}).melee && G.gunInspect('mag')) tell(); } });

  /* ───── 옆모습 그림 ───── 총 모델의 삼각형을 옆에서 내려다보며 칠한다. 총마다 한 번만 그려 둔다 */
  const pic = {};
  function side(id, w, h) {
    const key = id + w + 'x' + h; if (pic[key]) return pic[key];
    if (!G.gunModel || !G.gunModel[id]) return null;
    const g = G.gunFar(id, null, false, 0), q = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, cv = document.createElement('canvas'), T = []; cv.width = w; cv.height = h;
    const ax = id === 'axe', U = (i) => (ax ? -q[i + 1] : q[i + 2]), W = (i) => (ax ? -q[i + 2] : q[i + 1]); let z0 = 9, z1 = -9, y0 = 9, y1 = -9;      // 긴 자루는 눕혀 그린다(머리가 왼쪽)
    for (let i = 0; i < q.length; i += 3) { z0 = Math.min(z0, U(i)); z1 = Math.max(z1, U(i)); y0 = Math.min(y0, W(i)); y1 = Math.max(y1, W(i)); }
    const s = Math.min((w - 10) / (z1 - z0), (h - 8) / (y1 - y0)), X = (z) => w / 2 + (z - (z0 + z1) / 2) * s, Y = (y) => h / 2 - (y - (y0 + y1) / 2) * s;      // 왼쪽 면. 총구가 왼쪽
    for (let i = 0; i < q.length; i += 9) { const nx = -(n[i] + n[i + 3] + n[i + 6]) / 3; if (nx > 0.1) T.push([(q[i] + q[i + 3] + q[i + 6]) / 3, i, nx, (n[i + 1] + n[i + 4] + n[i + 7]) / 3]); }
    T.sort((a, b) => b[0] - a[0]);
    const x = cv.getContext('2d'); x.lineJoin = 'round';
    for (const t of T) {                                       // 밝은 회색 그림: 재질이 어두우면 조금 어둡게, 위를 보는 면은 밝게
      const i = t[1], l = (c[i] + c[i + 1] + c[i + 2]) / 3, k = l < 0.006 ? 0.3 : Math.min(1, 0.5 + 0.2 * t[2] + 0.3 * t[3] + Math.min(0.24, l * 1.5));
      x.fillStyle = x.strokeStyle = 'rgb(' + Math.round(240 * k) + ',' + Math.round(245 * k) + ',' + Math.round(243 * k) + ')'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(X(U(i)), Y(W(i))); x.lineTo(X(U(i + 3)), Y(W(i + 3))); x.lineTo(X(U(i + 6)), Y(W(i + 6))); x.closePath(); x.fill(); x.stroke();
    }
    return (pic[key] = cv);
  }
  const gs0 = G.gunSide;
  G.gunSide = function (g, id, w, h) { const c = side(id, w, h); if (!c) return gs0 ? gs0(g, id, w, h) : false; g.clearRect(0, 0, w, h); g.drawImage(c, 0, 0); return true; };
  G.on('init', () => { const d0 = G.drawWeaponIcon; if (d0) G.drawWeaponIcon = function (g, id) { if (!G.gunModel || !G.gunModel[id] || !G.gunSide(g, id, 300, 96)) d0(g, id); }; });
})();
