/* 잿빛 고리 · signs — 글씨와 그림이 있는 것: 간판·문패(그림판 한 장에 모아 그린다)와, 집 안 물건의 앞면(그림은 pics.js).
   G.sign({x, y, z, th, w, h, text, bg, fg, st, two}) 판 하나: th 바라보는 쪽(0이면 +z, π/2이면 +x), text의 '|' 뒤는 작은 둘째 줄,
     st 'board' 간판(기본) 'wood' 나무판 'plate' 문패 'warn' 경고판 'blade' 세로로 긴 돌출 간판. 판의 두께(상자)는 부르는 쪽이 만든다
   G.pic(이름, 자세, a, b, y, w, h, k, up) 집 안 그림 하나: 자세(G.kit.pose) 안의 a 가운데·b 앞면·y 밑에 붙인다. up이면 눕힌다 */
(function () {
  'use strict';
  const G = window.G, K = G.kit, FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';
  const LIST = [], hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const css = (c) => '#' + ('000000' + c.toString(16)).slice(-6);

  G.sign = function (o) {
    LIST.push(Object.assign({ th: 0, w: 2.4, h: 0.6, bg: 0x20384c, fg: 0xf2ecd8, st: 'board' }, o));
  };

  /* 낡은 자국: 녹물, 긁힘, 가장자리 때 */
  function wear(g, w, h, r, k) {
    for (let i = 0; i < 5 + w / 40; i++) { const x = r() * w, l = h * (0.2 + r() * 0.6), gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(60,40,26,' + (0.34 * k).toFixed(2) + ')'); gr.addColorStop(1, 'rgba(60,40,26,0)'); g.fillStyle = gr; g.fillRect(x, 0, 1 + r() * 3, l); }
    for (let i = 0; i < 6 + w / 30; i++) { g.strokeStyle = 'rgba(' + (r() < 0.6 ? '240,236,220,' : '20,18,16,') + (0.3 * k * r()).toFixed(2) + ')'; g.lineWidth = 0.6 + r(); g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 26, y + (r() - 0.5) * 12); g.stroke(); }
    for (let i = 0; i < 4; i++) { const x = r() < 0.5 ? r() * w * 0.12 : w - r() * w * 0.12, y = r() * h, R = 5 + r() * h * 0.2, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(96,56,30,' + (0.6 * k).toFixed(2) + ')'); gr.addColorStop(1, 'rgba(96,56,30,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
  }
  K.wear = wear;
  function fit(g, t, w, h, weight) { return G.fitFont(g, t, w, h, weight, FONT); }
  function drawSign(g, w, h, o, r) {
    const wood = o.st === 'wood', T = String(o.text).split('|'), bg = css(o.bg), fg = css(o.fg);
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (wood) for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(20,12,6,' + (0.08 + r() * 0.14).toFixed(2) + ')'; g.lineWidth = 0.6 + r() * 1.4; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 8, w * 0.6, y + (r() - 0.5) * 8, w, y + (r() - 0.5) * 6); g.stroke(); }
    if (o.st === 'warn') { const s = h * 0.16; g.fillStyle = '#17181a'; for (const y of [0, h - s]) { g.save(); g.beginPath(); g.rect(0, y, w, s); g.clip(); for (let x = -h; x < w + h; x += s * 2) { g.beginPath(); g.moveTo(x, y + s); g.lineTo(x + s, y + s); g.lineTo(x + s * 2, y); g.lineTo(x + s, y); g.fill(); } g.restore(); } }
    else { g.strokeStyle = fg; g.globalAlpha = 0.75; g.lineWidth = Math.max(1, h * 0.028); const m = h * 0.07; g.strokeRect(m, m, w - m * 2, h - m * 2); g.globalAlpha = 1; }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (o.st === 'blade') {                                  // 세로 간판: 한 글자씩 아래로
      const L = Array.from(T[0].replace(/ /g, '')), s = Math.min(w * 0.72, (h * 0.86) / L.length);
      g.font = '800 ' + s + 'px ' + FONT; L.forEach((c, i) => g.fillText(c, w / 2, h / 2 + (i - (L.length - 1) / 2) * s * 1.06));
    } else {
      const sub = T[1], H = h * (o.st === 'warn' ? 0.5 : sub ? 0.5 : 0.66), s = fit(g, T[0], w * 0.86, H, '800');
      g.fillText(T[0], w / 2, sub ? h * 0.4 : h * 0.52);
      if (sub) { fit(g, sub, w * 0.82, Math.min(h * 0.24, s * 0.6), '600'); g.fillText(sub, w / 2, h * 0.78); }
    }
    wear(g, w, h, r, o.st === 'plate' ? 0.5 : 1);
  }

  /* 네모들을 줄 맞춰 채워 넣는다. 다 들어가지 않으면 null */
  K.pack = function (L, W, H) {
    const Q = L.slice().sort((a, b) => b.ph - a.ph || b.pw - a.pw);
    let x = 0, y = 0, row = 0;
    for (const q of Q) { if (x + q.pw + 2 > W) { x = 0; y += row + 2; row = 0; } if (y + q.ph + 2 > H || q.pw + 2 > W) return null; q.px = x + 1; q.py = y + 1; x += q.pw + 2; if (q.ph > row) row = q.ph; }
    return L;
  };

  /* 간판을 모두 그려 메시 하나로 만든다(살림을 다 들인 다음 places7.js가 부른다) */
  K.buildSigns = function () {
    if (!LIST.length) return;
    const W = G.isQuest ? 1024 : 2048, cells = new Map();
    for (const o of LIST) {
      const key = [o.text, o.bg, o.fg, o.st, Math.round((o.w / o.h) * 10)].join('~');
      if (!cells.has(key)) cells.set(key, { o: o, w: o.w, h: o.h });
      const c = cells.get(key); if (o.w > c.w) { c.w = o.w; c.h = o.h; }
      o.key = key;
    }
    const L = Array.from(cells.values());
    let k = G.isQuest ? 90 : 170, H = W;
    for (;;) { for (const c of L) { c.pw = Math.max(12, Math.min(W - 4, Math.round(c.w * k))); c.ph = Math.max(10, Math.round(c.h * k)); } if (K.pack(L, W, H)) break; k *= 0.9; }
    const used = L.reduce((a, c) => Math.max(a, c.py + c.ph), 0); while (H / 2 >= used + 1) H /= 2;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = '#555'; g.fillRect(0, 0, W, H);
    for (const c of L) { g.save(); g.translate(c.px, c.py); g.beginPath(); g.rect(-1, -1, c.pw + 2, c.ph + 2); g.clip(); drawSign(g, c.pw, c.ph, c.o, G.mulberry(hash(c.o.text))); g.restore(); }
    const P = [], U = [], C = [];
    for (const o of LIST) {
      const c = cells.get(o.key), u0 = c.px / W, u1 = (c.px + c.pw) / W, v1 = 1 - c.py / H, v0 = 1 - (c.py + c.ph) / H;
      for (const f of o.two ? [0, 1] : [0]) {
        const p = K.pose(null, o.x, o.y, o.z, o.th + f * Math.PI), d = f ? (o.dep || 0.06) : 0, a = p.at(-o.w / 2, d, -o.h / 2), b = p.at(o.w / 2, d, -o.h / 2), y1 = o.y + o.h / 2, e = o.lit ? 1.9 : 0.96;
        P.push(a[0], a[1], a[2], b[0], b[1], b[2], b[0], y1, b[2], a[0], a[1], a[2], b[0], y1, b[2], a[0], y1, a[2]);
        U.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
        for (let i = 0; i < 18; i++) C.push(e);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, G.cloudify(new THREE.MeshLambertMaterial({ map: K.tex(cv), vertexColors: true })));
    m.receiveShadow = true; m.matrixAutoUpdate = false; G.scene.add(m); G.signMesh = m;
  };
  K.tex = function (cv) { const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = Math.min(G.isQuest ? 2 : 8, G.renderer.capabilities.getMaxAnisotropy()); return t; };
  G.signList = LIST;
})();
