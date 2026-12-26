/* 잿빛 고리 · skinui — 대기실의 '모음': 총 마감, 장식 고리, 몸짓, 벽 그림, 이름판을 훑어보고 쓴다. 왼쪽 무대에서 총이 돌고 내 캐릭터가 몸짓을 해 보인다.
   칸을 한 번 고르면 미리 보고, 고른 칸을 다시 누르면(또는 Enter) 바로 쓴다. 등급은 이름과 눈금 수로, 잠긴 것은 자물쇠와 진행 막대로, 새것은 '새것' 표로 알린다(색만으로 나누지 않는다).
   판이 끝나고 새로 얻은 것이 있으면 결과 화면에 한 장씩 펼쳐 보인다. 상점도 뽑기도 없다: 모두 놀면서 얻는다 */
(function () {
  'use strict';
  const G = window.G, CO = G.COL, P = G.player, PR = G.profile, $ = (id) => document.getElementById(id); if (!CO || !$('title')) return;
  const mk = (t, c, p, s) => { const n = document.createElement(t); if (c) n.className = c; if (s !== undefined && s !== null) n.textContent = s; if (p) p.appendChild(n); return n; };
  const btn = (c, p, s, f) => { const b = mk('button', c, p, s); b.type = 'button'; if (f) b.addEventListener('click', f); return b; };
  const CATS = [['skin', '총 마감'], ['charm', '장식 고리'], ['emote', '몸짓'], ['spray', '벽 그림'], ['name', '이름판']], SUB = [['motif', '무늬'], ['frame', '테두리'], ['pair', '색'], ['title', '칭호']], KINDS = { name: ['motif', 'frame', 'pair'] };
  const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>', STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1.100 5.900L12 16.900l-5.300 2.800 1.100-5.900L3.500 9.700l5.900-.8z"/></svg>';
  const GUNS = () => ['rifle', 'burst', 'smg', 'pdw', 'dmr', 'sniper', 'lmg', 'shotgun', 'autoshot', 'pistol', 'revolver'].filter((k) => G.WEAPONS[k] && G.GUN_MODELS[k]);
  let cat = 'skin', sub = 'motif', gun = '*', sel = {}, only = '', pane = null, el = {}, open = false, tiles = [];
  const kind = () => (cat === 'name' ? sub : cat), TNONE = { id: '', name: '칭호 없음', kind: 'title', g: 0 };
  const titles = () => { const own = {}; for (const t of G.myTitles()) own[t[0]] = 1; const L = [TNONE]; for (const r of G.REWARDS) if (r[1] === 'title') L.push({ id: r[2], name: r[3], kind: 'title', g: 0, lv: r[0], own: !!own[r[2]] }); for (const m of G.MEDALS || []) if (own[m.id] && !L.some((x) => x.id === m.id)) L.push({ id: m.id, name: m.name, kind: 'title', g: 0, md: m, own: true }); return L; };
  const list = () => (kind() === 'title' ? titles() : CO.LIST[kind()]), has = (x) => (x.kind === 'title' ? !x.id || x.own || CO.all : CO.has(x));
  const using = (x) => { const k = x.kind; if (k === 'skin') return gun === '*' ? CO.skinFor('rifle') === x.id && GUNS().every((w) => CO.skinFor(w) === x.id) : CO.skinFor(gun) === x.id; if (k === 'charm') return CO.charm() === x.id; if (k === 'emote' || k === 'spray') return CO.isFav(k, x.id); if (k === 'title') return (PR.title || '') === x.id; return CO.banner()[SUB.findIndex((s) => s[0] === k)] === x.id; };
  const pick = () => { const L = list(); return L.find((x) => x.id === sel[kind()]) || L.find((x) => using(x)) || L[0]; };
  const say = (t) => { el.live.textContent = t; };

  /* ───── 작은 그림 ───── 마감은 진짜 무늬 그림과 색을 섞어 그 자리에서 물들인다(셰이더와 같은 셈) */
  const SW = {}, wait = [];
  function swatch(x) {
    let c = SW[x.id]; if (c) return c; c = SW[x.id] = document.createElement('canvas'); c.width = 116; c.height = 76; const g = c.getContext('2d'); g.fillStyle = '#' + ('00000' + x.c[0].toString(16)).slice(-6); g.fillRect(0, 0, 116, 76);
    G.skinArt.get(x.m, () => wait.push(x)); return c;
  }
  function tint(x) {
    const D = G.skinArt.get(x.m), c = SW[x.id]; if (!D || !c) return; const g = c.getContext('2d'), im = g.createImageData(c.width, c.height), o = im.data, W = G.skinArt.W || 256, k = (x.s * (x.m === 'hull' ? 0.3 : 0.125) * W) / c.width, h = (n) => [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map((v) => v * v), A = x.c.map(h), cs = Math.cos(x.r), sn = Math.sin(x.r), st = (v) => { v = Math.max(0, Math.min(1, (v / 255 - 0.28) / 0.44)); return v * v * (3 - 2 * v); };
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
      const u = i * k, v = (c.height - j) * k, a = (((((u * cs - v * sn) | 0) % W) + W) % W), b = (((((u * sn + v * cs) | 0) % W) + W) % W), q = (b * W + a) * 4, r = st(D[q]), e = st(D[q + 1]), t = 0.36 + (1.28 * D[q + 2]) / 255, sh = 1 + 0.32 * Math.exp(-Math.pow((i * 0.5 + j - 52) / 15, 2)) * x.sh, z = (j * c.width + i) * 4;
      const cl = x.gd ? Math.pow(0.5 + 0.5 * Math.sin(i * 0.06 + j * 0.075 + Math.sin(j * 0.09 + i * 0.03) * 1.6), 2) * Math.abs(x.gd) : 0, c2 = x.gd < 0 ? A[2] : A[1], ck = x.gd < 0 ? 0.55 : 1;
      for (let n = 0; n < 3; n++) o[z + n] = Math.min(255, 255 * Math.sqrt((((A[0][n] * (1 - cl) + c2[n] * ck * cl) * (1 - r) + A[1][n] * r) * (1 - e) + A[2][n] * e) * t * sh)); o[z + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }
  const CH = {};
  function charmPic(x) {                                      // 장식은 진짜 모형을 작은 화면에 한 번 그려 둔다
    if (CH[x.id]) return CH[x.id]; const c = (CH[x.id] = document.createElement('canvas')), N = 116; c.width = c.height = N; wait.push(() => {
      if (!stage.sc) { stage.sc = new THREE.Scene(); stage.sc.add(new THREE.HemisphereLight(0xdfeaf0, 0x7a7060, 1.1)); const d = new THREE.DirectionalLight(0xfff2dc, 1.6); d.position.set(-1, 1.4, 0.6); stage.sc.add(d); stage.cam = new THREE.PerspectiveCamera(10.5, 1, 0.02, 3); stage.cam.position.set(-0.17, -0.02, 0.068); stage.cam.lookAt(0, -0.0335, 0); stage.rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }); stage.rt.texture.encoding = THREE.sRGBEncoding; stage.px = new Uint8Array(N * N * 4); }
      const m = new THREE.Mesh(G.charmGeo(x.id), G.charmMat()), R = G.renderer, xr = R.xr.enabled, cc = R.getClearColor(new THREE.Color()).clone(), ca = R.getClearAlpha(), au = R.shadowMap.autoUpdate; stage.sc.add(m); R.xr.enabled = false; R.shadowMap.autoUpdate = false; R.setClearColor(0, 0); R.setRenderTarget(stage.rt); R.clear(); R.render(stage.sc, stage.cam); R.readRenderTargetPixels(stage.rt, 0, 0, N, N, stage.px); R.setRenderTarget(null); R.setClearColor(cc, ca); R.xr.enabled = xr; R.shadowMap.autoUpdate = au; stage.sc.remove(m);
      const g = c.getContext('2d'), im = g.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(stage.px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); g.putImageData(im, 0, 0);
    }); return c;
  }
  const BN = {};
  function thumb(x, big) {
    const k = x.kind; if (k === 'skin') return swatch(x); if (k === 'charm') return charmPic(x); if (k === 'spray') return G.sprayCanvas(x.id); if (k === 'emote') { const s = mk('span', 'co-ic'); s.innerHTML = G.icon('em_' + x.id); return s; } if (k === 'title') return null;
    const b = CO.banner(), i = SUB.findIndex((s) => s[0] === k), key = k + x.id + b.filter((q, j) => j !== i).join(); if (BN[k + x.id] && BN[k + x.id].key === key) return BN[k + x.id]; const v = b.slice(); v[i] = x.id; const c = (BN[k + x.id] = BN[k + x.id] || document.createElement('canvas')); G.bannerDraw(c, { bn: v }, null, 300); c.key = key; return c;
  }
  const copy = (c) => { if (!c || c.tagName !== 'CANVAS') return c; const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); return d; };
  const notch = (g, host) => { const n = mk('i', 'co-n', host); n.setAttribute('role', 'img'); n.setAttribute('aria-label', '등급 ' + CO.GR[g] + ', 눈금 ' + g + '칸'); for (let i = 1; i < 5; i++) mk('u', i <= g ? 'on' : '', n); return n; };

  /* ───── 화면 뼈대 ───── */
  function build() {
    const st = mk('style', '', document.head); st.textContent = CSS;
    const t = document.createElement('button'); t.type = 'button'; t.id = 'tabCol'; t.setAttribute('role', 'tab'); t.setAttribute('aria-selected', 'false'); t.setAttribute('aria-controls', 'paneCol'); t.tabIndex = -1;
    t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 8.500h17v11.500h-17zM3.500 8.500 6 4h12l2.500 4.500M9.500 8.500v4h5v-4"/></svg><span>모음</span><i class="co-new" id="coNew" hidden></i>'; $('tabLook').after(t);
    pane = mk('div', 'pane colp'); pane.id = 'paneCol'; pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-labelledby', 'tabCol'); pane.hidden = true; $('paneLook').after(pane);
    el.cats = mk('div', 'seg co-cats', pane); el.cats.setAttribute('role', 'group'); el.cats.setAttribute('aria-label', '모음 갈래'); el.cb = {};
    for (const c of CATS) { const b = (el.cb[c[0]] = btn('', el.cats, null, () => { cat = c[0]; draw(true); })); mk('span', '', b, c[1]); b.ct = mk('small', '', b); b.nw = mk('i', 'co-new', b); }
    el.guns = mk('div', 'co-guns', pane); el.guns.setAttribute('role', 'group');
    el.bar = mk('div', 'co-bar', pane); el.fl = {}; for (const f of [['', '모두'], ['own', '가진 것'], ['want', '얻을 것']]) { const b = (el.fl[f[0]] = btn('', el.bar, f[1], () => { only = f[0]; draw(true); })); if (f[0] === 'want') b.title = '가까운 것부터 보여 줍니다'; }
    el.seen = btn('co-seen', el.bar, '새것 표시 지우기', () => { CO.seeAll(KINDS[cat] || [cat]); after('새것 표시를 지웠습니다'); el.fl[only].focus({ preventScroll: true }); });
    el.grid = mk('div', 'co-grid', pane); el.grid.setAttribute('role', 'group');
    el.grid.addEventListener('keydown', (e) => {              // 화살표로 칸을 옮겨 다닌다. 위아래는 바로 위아래 줄의 같은 칸
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9, Home: -99, End: 99 }[e.code], i = tiles.findIndex((t) => t.b === document.activeElement); if (!d || i < 0) return; let col = 1; while (col < tiles.length && tiles[col].b.offsetTop === tiles[0].b.offsetTop) col++;
      const j = Math.abs(d) === 99 ? (d < 0 ? 0 : tiles.length - 1) : i + (Math.abs(d) === 9 ? Math.sign(d) * col : d); e.preventDefault(); e.stopPropagation(); if (j < 0 || j >= tiles.length) return; tiles[j].b.focus({ preventScroll: true }); choose(tiles[j].x);
    });
    el.card = mk('div', 'co-card', pane); el.live = mk('p', 'sr', pane); el.live.setAttribute('aria-live', 'polite');
    el.over = mk('div', 'co-over', $('lbStage')); el.over.hidden = true; el.cap = mk('div', 'co-cap', $('lbStage')); el.cap.hidden = true;
  }
  const CSS = '#title[data-tab=Col]{grid-template-columns:minmax(0,1fr) minmax(0,33rem)}#title[data-tab=Col] .lb-news{display:none}#title[data-tab=Col] .lb-stage{grid-row:2/-1;position:relative}#title[data-tab=Col] .lb-stage>p{display:none}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}' +
    '.colp{overflow:hidden!important;gap:10px!important}.colp>*{flex:none}.co-cats button{display:grid;justify-items:center;gap:1px;position:relative}.co-cats small{font-family:var(--data);font-size:.66rem;font-weight:700;opacity:.8}.co-cats button[aria-pressed=true]{background:var(--ink);color:#fff}' +
    '.co-new{position:absolute;top:-.55em;right:-.2em;min-width:1.5em;height:1.5em;padding:0 .35em;box-sizing:border-box;display:grid;place-items:center;background:var(--amber);color:#14222b;border:1.5px solid #14222b;font:800 .66rem/1 var(--data);font-style:normal;z-index:1}.co-new[hidden],.co-new:empty{display:none!important}#tabCol .co-new{top:-.25em;right:-.55em}#tabCol{position:relative}' +
    '.co-guns{display:flex;gap:6px;overflow:auto hidden;scrollbar-width:thin;padding-bottom:2px}.co-guns button{flex:none;display:grid;justify-items:center;align-content:center;gap:2px;min-width:4.4rem;min-height:3rem;padding:.3em .55em;border:2px solid rgba(20,34,43,.35);background:rgba(238,243,241,.55);font-weight:800;font-size:.74rem;cursor:pointer;white-space:nowrap}.co-guns svg{height:1.05rem;width:3.6rem}.co-guns button[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:#fff}.co-guns button.own::before{content:"";width:.7em;height:.22em;background:currentColor}' +
    '.co-bar{display:flex;gap:6px;align-items:center}.co-bar button{padding:.3em .8em;border:1.5px solid rgba(20,34,43,.4);background:none;color:var(--ink);font-weight:800;font-size:.76rem;cursor:pointer;min-height:1.9rem}.co-bar button[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:#fff}.co-bar .co-seen{margin-left:auto;border-color:transparent;text-decoration:underline;text-underline-offset:.2em;padding-inline:.3em}.co-empty{grid-column:1/-1;margin:1.4em .4em;font-weight:700;font-size:.9rem;line-height:1.5}.co-t .vl{position:absolute;right:.55em;bottom:8px;font:700 .64rem/1 var(--data);font-style:normal;color:var(--ink-soft)}' +
    '.co-grid{flex:1 1 0!important;min-height:9rem;overflow:hidden auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(7.2rem,1fr));grid-auto-rows:max-content;gap:8px;align-content:start;scrollbar-width:thin;scrollbar-color:rgba(20,34,43,.45) transparent;padding:3px}' +
    '.co-t{position:relative;display:grid;grid-template-rows:auto auto auto;justify-items:start;gap:3px;padding:0 0 6px;border:2px solid rgba(20,34,43,.3);background:rgba(238,243,241,.62);cursor:pointer;text-align:left;min-width:0;color:var(--ink)}.co-t:hover{border-color:var(--ink);background:var(--chart-hi)}.co-t[aria-current=true]{border-color:var(--ink);box-shadow:0 0 0 2px var(--ink)}' +
    '.co-t .th{width:100%;height:3.9rem;display:grid;place-items:center;overflow:hidden;background:#33464f;color:#eef3f1;border-bottom:2px solid rgba(20,34,43,.3)}.co-t .th,.co-got .th{position:relative}.co-t .th canvas,.co-got .th canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.co-t.k-charm .th canvas,.co-t.k-spray .th canvas{object-fit:contain}.co-t.k-spray .th{background:#a9aba2}.co-t.k-motif .th,.co-t.k-frame .th,.co-t.k-pair .th{height:auto;aspect-ratio:600/128}.co-ic{display:grid}.co-ic svg{width:3rem;height:3rem}' +
    '.co-t b{font-size:.8rem;font-weight:800;line-height:1.2;padding:0 .5em;word-break:keep-all}.co-t .co-n{margin:0 .5em}.co-t.lock .th>*{filter:grayscale(.7) brightness(.72)}.co-t.lock b{color:var(--ink-soft)}.co-t .lk{position:absolute;right:.3rem;top:.3rem;width:1.5rem;height:1.5rem;color:#fff;display:grid;place-items:center;background:rgba(10,18,22,.7);border-radius:50%}.co-t .lk svg{width:1.05rem;height:1.05rem}' +
    '.co-t .us{position:absolute;right:0;top:0;padding:.22em .5em;background:var(--ink);color:#fff;font-size:.66rem;font-weight:800;display:flex;align-items:center;gap:.25em}.co-t .us svg{width:.95em;height:.95em;fill:currentColor}.co-t .nw{position:absolute;left:0;top:0;padding:.22em .5em;background:var(--amber);color:#14222b;font-size:.66rem;font-weight:800;border:solid #14222b;border-width:0 1.5px 1.5px 0}.co-t .pg{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(20,34,43,.18)}.co-t .pg u{display:block;height:100%;background:#2f6ea3}' +
    '.co-n{display:inline-flex;gap:2px;font-style:normal}.co-n u{width:.42rem;height:.62rem;transform:skewX(-14deg);border:1.5px solid currentColor;box-sizing:border-box;opacity:.55}.co-n u.on{background:currentColor;opacity:1}' +
    '.co-card{display:grid;gap:8px;border-top:2px solid var(--ink);padding-top:10px}.co-hd{display:flex;align-items:center;gap:.6em;flex-wrap:wrap}.co-hd strong{font-size:1.16rem;font-weight:800;line-height:1.2}.co-hd span{font-size:.82rem;font-weight:800;display:inline-flex;align-items:center;gap:.4em}.co-how{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;font-size:.84rem;font-weight:700;line-height:1.35;margin:0}.co-how em{font-style:normal;font-family:var(--data);font-size:.76rem}.co-how i{grid-column:1/-1;height:7px;background:rgba(20,34,43,.16)}.co-how i u{display:block;height:100%;background:#2f6ea3}' +
    '.co-act{display:flex;flex-wrap:wrap;gap:8px}.co-act .btn{flex:1 1 auto;padding:.62em .9em;font-size:.92rem;display:inline-flex;justify-content:center;align-items:center;gap:.45em}.co-act .btn svg{width:1.1em;height:1.1em;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}.co-act .btn[aria-pressed=true]{background:var(--ink);color:#fff}.co-act .btn[aria-pressed=true] svg{fill:currentColor}' +
    '.co-cap{position:absolute;left:0;bottom:0;display:grid;gap:.3rem;color:var(--hud);text-shadow:0 1px 12px rgba(10,18,22,.9);pointer-events:none}.co-cap b{font-family:var(--display);font-weight:400;font-size:2.3rem;line-height:1.05}.co-cap span{display:flex;align-items:center;gap:.55em;font-weight:800;font-size:.95rem}.co-cap small{font-size:.8rem;font-weight:700;opacity:.9}.co-over{position:absolute;left:0;right:8%;bottom:6.5rem;display:grid;place-items:center;pointer-events:none}.co-over canvas{width:min(100%,34rem);height:auto;box-shadow:0 10px 34px rgba(0,0,0,.45)}' +
    '.co-got{position:fixed;inset:0;display:grid;place-items:center;align-content:center;gap:1.1rem;background:rgba(10,18,22,.78);z-index:30;color:var(--hud);cursor:pointer;animation:coIn .25s both}.co-got h2{margin:0;font-family:var(--display);font-weight:400;font-size:2rem}.co-got ul{list-style:none;margin:0;padding:0 1rem;display:flex;flex-wrap:wrap;justify-content:center;gap:14px}.co-got li{width:10.5rem;background:var(--chart);color:var(--ink);display:grid;gap:5px;padding-bottom:.7rem;border:2px solid var(--chart-hi);animation:coUp .5s cubic-bezier(.2,.9,.3,1.15) both}.co-got .th{height:6.6rem;display:grid;place-items:center;background:#33464f;color:#eef3f1;overflow:hidden}.co-got .k-charm canvas,.co-got .k-spray canvas,.co-got .k-motif canvas,.co-got .k-frame canvas,.co-got .k-pair canvas{object-fit:contain}.co-got .k-spray{background:#a9aba2}.co-got .co-ic svg{width:4.6rem;height:4.6rem}.co-got li>*:not(.th){margin:0 .7rem}.co-got small{font-size:.74rem;font-weight:700;color:var(--ink-soft);line-height:1.35}.co-got b{font-weight:800}.co-got .nx{margin:0;font-size:.88rem;font-weight:700;opacity:.9;text-align:center;padding:0 1rem}.co-got .go{display:flex;gap:10px}.co-got .btn{border-color:var(--hud);color:var(--hud)}.co-got .btn.primary{color:#fff;border-color:var(--ember-deep)}' +
    '@keyframes coIn{from{opacity:0}}@keyframes coUp{from{opacity:0;transform:translateY(26px) scale(.92)}}@media (prefers-reduced-motion:reduce){.co-got,.co-got li{animation:none}}' +
    '@media (max-width:1180px){#title[data-tab=Col]{grid-template-columns:minmax(0,1fr) minmax(0,27rem)}}@media (max-width:859px) and (max-aspect-ratio:8/5){#title[data-tab=Col]{grid-template-columns:minmax(0,1fr)}.lb-nav{grid-template-columns:repeat(7,minmax(0,1fr))!important}#title[data-tab=Col] .lb-stage{grid-row:2}.co-cap{display:none}.co-over{right:0;bottom:.5rem}.colp{gap:8px!important}.co-cats button{font-size:.76rem}.co-cats .co-new{top:auto;bottom:-.85em;font-size:.58rem;min-width:1.35em;height:1.35em}.co-grid{grid-template-columns:repeat(auto-fill,minmax(5.9rem,1fr))}.co-t .th{height:3.2rem}.co-act .btn{padding:.55em .6em;font-size:.84rem}}' +
    '@media (max-height:560px) and (min-width:600px){#title[data-tab=Col]{grid-template-columns:minmax(0,1fr) minmax(0,25rem)}.colp{padding:8px 12px!important;gap:6px!important}.co-cats button{padding-block:.25em;font-size:.8rem}.co-guns{scrollbar-width:none}.co-guns button{min-height:1.6rem;padding-block:.15em}.co-guns svg{display:none}.co-cats .co-new{top:auto;bottom:-.85em;font-size:.58rem;min-width:1.35em;height:1.35em}.co-bar button{min-height:1.6rem;padding-block:.15em}.co-grid{min-height:4.6rem}.co-t .th{height:2.6rem}.co-card{gap:5px;padding-top:6px;grid-template-columns:minmax(0,1fr) auto;align-items:center}.co-hd strong{font-size:1rem}.co-hd span:last-child:not(:nth-child(2)){display:none}.co-how{font-size:.76rem;grid-column:1}.co-act{grid-column:2;grid-row:1/span 2}.co-act .btn{padding:.5em .7em;font-size:.8rem}.co-card .fine{display:none}.co-cap b{font-size:1.5rem}.co-cap small{display:none}}';

  /* ───── 그리기 ───── */
  function draw(top) {
    if (!pane) return;
    let nn = 0; for (const c of CATS) { const b = el.cb[c[0]], ks = KINDS[c[0]] || [c[0]]; let a = 0, n = 0, w = 0; for (const q of ks) { const z = CO.count(q); a += z[0]; n += z[1]; w += CO.news(q); } b.ct.textContent = a + '/' + n; b.nw.textContent = w || ''; nn += w; b.setAttribute('aria-pressed', String(cat === c[0])); b.setAttribute('aria-label', c[1] + ', ' + n + '개 가운데 ' + a + '개 가짐' + (w ? ', 새것 ' + w + '개' : '')); }
    badge(nn);
    el.guns.hidden = cat === 'charm' || cat === 'emote' || cat === 'spray'; el.guns.textContent = ''; el.guns.setAttribute('aria-label', cat === 'name' ? '이름판 부분' : '바를 총');
    if (cat === 'skin') { for (const w of ['*'].concat(GUNS())) { const b = btn(w !== '*' && CO.skinFor(w) !== CO.skinFor('*') && (PR.col.eq.sk[w] !== undefined) ? 'own' : '', el.guns, null, () => { if (tiles.now && using(tiles.now)) sel.skin = ''; gun = w; draw(); focusIn(el.guns, w); }); b.dataset.k = w; if (w !== '*' && G.gunSvg) b.insertAdjacentHTML("beforeend", G.gunSvg(w)); mk('span', '', b, w === '*' ? '모든 총' : G.WEAPONS[w].name); b.setAttribute('aria-pressed', String(gun === w)); if (b.classList.contains('own')) b.title = '따로 바른 총'; } }
    else if (cat === 'name') for (const s of SUB) { const b = btn('', el.guns, null, () => { sub = s[0]; draw(true); focusIn(el.guns, s[0]); }); b.dataset.k = s[0]; mk('span', '', b, s[1]); b.setAttribute('aria-pressed', String(sub === s[0])); }
    const x0 = pick(), y = el.grid.scrollTop; el.grid.textContent = ''; tiles = []; el.grid.setAttribute('aria-label', (CATS.find((c) => c[0] === cat) || [])[1] + ' 목록');
    for (const f in el.fl) el.fl[f].setAttribute('aria-pressed', String(only === f)); el.seen.hidden = !(KINDS[cat] || [cat]).some((q) => CO.news(q));
    const pr = (x) => (x.kind === 'title' ? how(x)[2] : CO.prog(x)[2]), L = list().map((x, i) => [x, has(x) ? 0 : 1, only === 'want' && !has(x) ? -pr(x) : 0, i]).filter((q) => !only || (only === 'own') === !q[1]).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
    for (const q of L) tile(q[0], !q[1]); if (!L.length) mk('p', 'co-empty', el.grid, only === 'want' ? '이 갈래의 것은 모두 얻었습니다.' : '아직 얻은 것이 없습니다. ‘얻을 것’에서 가까운 것부터 살펴보세요.'); el.grid.scrollTop = top ? 0 : y; choose(L.some((q) => q[0] === x0 || (q[0].id === x0.id && q[0].kind === x0.kind)) || !L.length ? x0 : L[0][0], true); if (top) { const t = tiles.find((z) => z.x === x0); if (t && t.b.offsetTop + t.b.offsetHeight > el.grid.clientHeight) el.grid.scrollTop = t.b.offsetTop - el.grid.offsetTop - 40; }
  }
  const focusIn = (h, k) => { const b = h.querySelector('[data-k="' + k + '"]'); if (b) b.focus({ preventScroll: true }); };
  function tile(x, own) {
    const k = x.kind, b = btn('co-t k-' + k + (own ? '' : ' lock') + (KINDS.name.indexOf(k) >= 0 ? ' wide' : ''), el.grid, null, () => { const again = sel[k] === x.id && tiles.now === x; choose(x); if (again && own) use(x); }), u = using(x), nw = k !== 'title' && CO.isNew(x);
    const t = thumb(x); if (t) { const th = mk('span', 'th', b); th.appendChild(t.parentNode && t.tagName === 'CANVAS' && document.contains(t) && k !== 'spray' ? t : k === 'spray' ? copy(t) : t); } mk('b', '', b, x.name); if (x.g) notch(x.g, b);
    if (!own) { mk('span', 'lk', b).innerHTML = LOCK; if (k !== 'title') { const q = CO.prog(x); mk('u', '', mk('i', 'pg', b)).style.width = q[2] * 100 + '%'; mk('i', 'vl', b, q[4].replace(/ /g, '')).setAttribute('aria-hidden', 'true'); } }
    if (u) { const s = mk('span', 'us', b); if (k === 'emote' || k === 'spray') { s.innerHTML = STAR; if (k === 'emote' && CO.win() === x.id) s.appendChild(document.createTextNode('우승')); } else s.textContent = '사용 중'; }
    if (nw) mk('span', 'nw', b, '새것');
    b.setAttribute('aria-label', x.name + (x.g ? ', ' + CO.GR[x.g] : '') + (own ? '' : ', 잠김') + (u ? ', 사용 중' : '') + (nw ? ', 새것' : '')); b.addEventListener('focus', () => { if (tiles.now !== x && b.matches(':focus-visible')) choose(x); }); tiles.push({ x: x, b: b });
  }
  function choose(x, quiet) {
    if (!x) return; sel[x.kind] = x.id; tiles.now = x; for (const t of tiles) t.b.setAttribute('aria-current', String(t.x === x || (t.x.id === x.id && t.x.kind === x.kind)));
    if (!quiet) { const t = tiles.find((q) => q.x === x); if (t) t.b.scrollIntoView({ block: 'nearest' }); }
    if (!quiet && x.kind !== 'title' && CO.look(x)) { const t = tiles.find((q) => q.x === x), n = t && t.b.querySelector('.nw'); if (n) n.remove(); marks(); }
    card(x); stage.show(x); if (!quiet) say(x.name + (x.g ? ', ' + CO.GR[x.g] : '') + '. ' + (has(x) ? '' : how(x)[3]));
  }
  function marks() { let nn = 0; for (const c of CATS) { let w = 0; for (const q of KINDS[c[0]] || [c[0]]) w += CO.news(q); el.cb[c[0]].nw.textContent = w || ''; nn += w; } badge(nn); }
  function badge(n) { const b = $('coNew'); if (!b) return; b.textContent = n || ''; b.hidden = !n; $('tabCol').setAttribute('aria-label', '모음' + (n ? ', 새것 ' + n + '개' : '')); }
  const how = (x) => { if (x.kind !== 'title') return CO.prog(x); if (!x.id) return [1, 1, 1, '이름판에 칭호를 적지 않습니다', '']; if (x.md) return [1, 1, 1, '훈장 ‘' + x.name + '’', '']; const lv = G.levelOf(PR.st.xp).lv; return [Math.min(lv, x.lv), x.lv, Math.min(1, lv / x.lv), '레벨 ' + x.lv + ' 달성', Math.min(lv, x.lv) + ' / ' + x.lv]; };
  function card(x) {
    const c = el.card, foc = c.contains(document.activeElement) ? [].indexOf.call(c.querySelectorAll('button'), document.activeElement) : -1; c.textContent = ''; const own = has(x), h = mk('div', 'co-hd', c), q = how(x); mk('strong', '', h, x.name); if (x.g) { const s = mk('span', '', h); notch(x.g, s); s.appendChild(document.createTextNode(CO.GR[x.g])); } if (cat === 'skin') mk('span', '', h, gun === '*' ? '모든 총' : G.WEAPONS[gun].name);
    const p = mk('p', 'co-how', c); mk('span', '', p, own && q[0] >= q[1] ? (x.how || x.lv || x.md ? '얻음 · ' + q[3] : q[3]) : q[3]); if (!own) { mk('em', '', p, q[4]); mk('u', '', mk('i', '', p)).style.width = q[2] * 100 + '%'; }
    const a = mk('div', 'co-act', c), B = (t, on, f, pri, ic) => { const b = btn('btn' + (pri ? ' primary' : ''), a, null, f); if (ic) b.innerHTML = ic; b.appendChild(document.createTextNode(t)); if (on !== null) b.setAttribute('aria-pressed', String(!!on)); b.disabled = !own; return b; }, k = x.kind;
    if (k === 'skin') { const on = using(x); B(on ? '벗기기' : gun === '*' ? '모든 총에 바르기' : '이 총에 바르기', null, () => use(x), !on); if (gun !== '*') B('모든 총에', null, () => { CO.setSkin(x.id, '*'); after('모든 총에 ' + x.name); }); else if (CO.skinFor('*') || Object.keys(PR.col.eq.sk).length) B('맨 총으로', null, () => { CO.setSkin('', '*'); after('모든 총에서 마감을 벗겼습니다'); }); }
    else if (k === 'charm') { const on = using(x); B(on ? '떼기' : '총에 달기', null, () => use(x), !on); }
    else if (k === 'emote') { B(CO.isFav(k, x.id) ? '돌림판에 있음' : '돌림판에 넣기', CO.isFav(k, x.id), () => use(x), false, STAR); B('우승 장면에서', CO.win() === x.id, () => { CO.setWin(CO.win() === x.id ? '' : x.id); after(CO.win() ? '이기면 ‘' + x.name + '’로 기뻐합니다' : '우승 몸짓을 비웠습니다'); }); }
    else if (k === 'spray') B(CO.isFav(k, x.id) ? '돌림판에 있음' : '돌림판에 넣기', CO.isFav(k, x.id), () => use(x), false, STAR);
    else { const on = using(x); const b = B(on ? '쓰는 중' : '이름판에 쓰기', null, () => use(x), !on); if (on) b.disabled = true; }
    if (k === 'emote' || k === 'spray') mk('p', 'fine', c, (k === 'emote' ? '돌림판 ' + CO.favs('emote').length + ' / 8 · 판에서 ' + (G.keyHint ? G.keyHint('emote', '5') : '5') + ' 단추를 누르고 있으면 고릅니다' : '돌림판 ' + CO.favs('spray').length + ' / 6 · 벽 앞에서 ' + (G.keyHint ? G.keyHint('spray', 'J') : 'J') + ' 단추를 누르고 있으면 고릅니다'));
    if (foc >= 0) { const b = c.querySelectorAll('button')[Math.min(foc, c.querySelectorAll('button').length - 1)]; if (b) b.focus({ preventScroll: true }); }
  }
  function after(t) { if (t) say(t); const y = el.grid.scrollTop, a = document.activeElement, i = tiles.findIndex((q) => q.b === a); draw(); el.grid.scrollTop = y; if (i >= 0 && tiles[i]) tiles[i].b.focus({ preventScroll: true }); if (G.audio && G.audio.ui && G.audio.ctx) G.audio.ui('click'); }
  function use(x) {
    if (!has(x)) return; const k = x.kind, on = using(x);
    if (k === 'skin') { CO.setSkin(on ? '' : x.id, gun); after(on ? '벗겼습니다' : x.name + ' 바름'); } else if (k === 'charm') { CO.setCharm(on ? '' : x.id); after(on ? '뗐습니다' : x.name + ' 달았습니다'); }
    else if (k === 'emote' || k === 'spray') { if (!CO.fav(k, x.id)) say('돌림판에는 하나는 남겨 두어야 합니다'); else after(CO.isFav(k, x.id) ? x.name + ' 돌림판에 넣음' : x.name + ' 뺌'); }
    else if (k === 'title') { PR.title = x.id; CO.ver++; G.saveProfile(); G.emit('cosmetic'); after(x.name); } else { CO.setBanner(k, x.id); after(x.name); }
  }

  /* ───── 무대 ───── 대기실 카메라가 자리를 잡은 뒤에(tick) 끼어들어, 총이나 내 캐릭터를 보인다 */
  const stage = { x: null, yaw: 0, vy: 0, pit: 0, drag: false, gun: '', id: null, grp: null, mesh: null, mat: null, pend: null, wall: null };
  const GEO = {}, folk = new Set(), V = new THREE.Vector3(), V2 = new THREE.Vector3();
  const geo = (id) => { if (GEO[id]) return GEO[id]; const g = G.assemble(G.GUN_MODELS[id].parts.concat((G.GUN_DETAIL && G.GUN_DETAIL[id]) || [], (G.GUN_PUMP && G.GUN_PUMP[id]) || [], (G.GUN_MOVE && G.GUN_MOVE[id]) || [])); g.computeBoundingBox(); return (GEO[id] = g); };
  stage.show = function (x) {
    const s = stage, k = x.kind, vk = k === 'skin' ? 'gun' : k; s.x = x; if (s.vk !== vk) { s.vk = vk; s.yaw = s.vy = s.pit = 0; } el.cap.hidden = false; el.cap.textContent = ''; const nameK = KINDS.name.indexOf(k) >= 0 || k === 'title';
    if (!nameK) { mk('b', '', el.cap, x.name); const q = mk('span', '', el.cap); notch(x.g, q); q.appendChild(document.createTextNode(CO.GR[x.g] + ' · ' + CO.KN[k])); } mk('small', '', el.cap, k === 'emote' ? '끌어서 둘러보기' : k === 'skin' || k === 'charm' ? '끌어서 총 돌려 보기' : nameK ? '결과 화면과 관전 화면에 보입니다' : '벽과 바닥에 뿌리고, 몇 분 뒤 바랩니다');
    el.over.hidden = !nameK; if (nameK) { el.over.textContent = ''; const b = CO.banner(), i = SUB.findIndex((q) => q[0] === k), c = document.createElement('canvas'); if (i < 3) b[i] = x.id; G.bannerDraw(c, { bn: b, ti: k === 'title' ? (x.id ? x.name : '') : G.titleName(), lv: G.levelOf(PR.st.xp).lv }, PR.name, 900); el.over.appendChild(c); }
    if (G.meAv) { if (k === 'emote') { if (G.emoting(G.meAv) !== x.id || !G.meAv.em) G.emoteStart(G.meAv, x.id, { stay: true }); } else G.emoteStop(G.meAv); }
  };
  function build3d() {
    if (stage.grp) return; stage.grp = new THREE.Group(); G.scene.add(stage.grp); const o = { shin: 60, spec: 0x3a3a3a, gloss: 0.85, grain: 1 }; stage.src = G.arms && G.arms.material ? G.arms.material(o) : new THREE.MeshPhongMaterial({ vertexColors: true }); stage.mesh = new THREE.Mesh(geo('rifle'), stage.src); stage.mesh.castShadow = false; stage.grp.add(stage.mesh); stage.pend = G.CharmPend ? new G.CharmPend() : null; if (stage.pend) stage.mesh.add(stage.pend.m);
    const c = document.createElement('canvas'); c.width = c.height = 512; stage.wc = c; stage.wt = new THREE.CanvasTexture(c); stage.wt.encoding = THREE.sRGBEncoding; stage.wt.anisotropy = 8; stage.wall = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 0.12), [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshLambertMaterial(i === 4 ? { map: stage.wt, color: 0xb4b4b4 } : { color: 0x8f8d80 }))); G.scene.add(stage.wall);
  }
  function wallArt(id) {
    if (stage.wid === id) return; stage.wid = id; const g = stage.wc.getContext('2d'), r = G.mulberry(77); g.fillStyle = '#b9b7aa'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { const v = 150 + ((r() * 60) | 0); g.fillStyle = 'rgba(' + v + ',' + (v - 3) + ',' + (v - 14) + ',' + (0.05 + r() * 0.12).toFixed(2) + ')'; g.beginPath(); g.ellipse(r() * 512, r() * 512, 4 + r() * 40, 2 + r() * 16, r() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(70,66,56,.35)'; g.lineWidth = 1.5; for (const q of [[60, 0, 96, 150, 70, 260], [430, 512, 400, 380, 452, 300]]) { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.lineTo(q[4], q[5]); g.stroke(); } if (G.sprayArt) g.drawImage(G.sprayArt(id, 400, true), 56, 56); stage.wt.needsUpdate = true;
  }
  const hideAll = () => { if (stage.grp) stage.grp.visible = false; if (stage.wall) stage.wall.visible = false; };
  function tick(dt) {
    const on = open && G.state === 'title' && !G.inVR; if (!on) { if (stage.on) { stage.on = false; hideAll(); if (G.meAv && G.meAv.em) G.meAv.em.out = true; } return; }
    stage.on = true; const x = stage.x; if (!x || !G.meAv || !G.meAv.root) return; if (!stage.grp) build3d(); const s = stage, k = x.kind, L = G.LB || { ang: -0.45, dist: 3.3 }, cam = G.camera, rig = G.rig, av = G.meAv, guns = k === 'skin' || k === 'charm', px = av.root.position.x, py = av.root.position.y, pz = av.root.position.z;
    for (const m of folk) m.root.visible = false; s.grp.visible = guns; s.wall.visible = k === 'spray'; av.root.visible = !guns && k !== 'spray'; if (k === 'emote') { av.root.rotation.y += s.yaw; }
    if (!s.drag) { s.vy *= Math.exp(-2.4 * dt); s.yaw += s.vy * dt; if (k === 'charm') { s.yaw *= Math.exp(-0.9 * dt); s.pit *= Math.exp(-0.9 * dt); } else if (guns) { s.yaw += dt * 0.32; s.pit *= Math.exp(-0.8 * dt); } }
    const tall = cam.aspect < 1; if (!guns && k !== 'spray' && !(tall && k === 'emote')) return; const a = L.ang, dx = Math.sin(a), dz = Math.cos(a); let cy = py + 1.5;
    if (k === 'emote') { cy = py + 0.92; rig.position.set(px + dx * 7.4, cy, pz + dz * 7.4); cam.position.set(0, 2.1, 0); cam.lookAt(px, cy, pz); } else if (guns) {
      const id = gun === '*' ? (P.weapons && GUNS().indexOf(s.gk) >= 0 ? s.gk : 'rifle') : gun, g = geo(id), b = g.boundingBox, len = b.max.z - b.min.z, sk = k === 'skin' ? x.id : CO.skinFor(id); if (s.mesh.geometry !== g) s.mesh.geometry = g; const m = sk ? G.skinDerive(s.src, sk, id) : s.src; if (s.mesh.material !== m) s.mesh.material = m;
      b.getCenter(V); if (k === 'charm') { V2.copy(G.charmAt(id)); V.set(0, V2.y - 0.034, V2.z * 0.82 + V.z * 0.18); } s.mesh.position.copy(V).negate(); s.grp.position.set(px, cy, pz); s.grp.rotation.set(0, 0, 0); s.grp.rotation.order = 'YXZ'; s.grp.rotation.y = a + Math.PI / 2 + (k === 'charm' ? 0.2 + 0.22 * Math.sin((s.ph = (s.ph || 0) + dt) * 0.9) + G.clamp(s.yaw, -0.7, 0.7) : 0.42 + s.yaw); s.grp.rotation.z = s.pit; s.grp.updateMatrixWorld(true);
      if (s.pend) { s.pend.set(k === 'charm' ? x.id : CO.charm()); if (s.pend.id) s.pend.step(dt, s.mesh, G.charmAt(id), false); else s.pend.m.visible = false; }
      const d = k === 'charm' ? 0.31 : Math.max(0.42, len) * 1.75 * (cam.aspect < 1 ? 1.25 : 1); rig.position.set(px + dx * d, cy, pz + dz * d); cam.position.set(0, d * 0.16, 0); cam.lookAt(px, cy, pz);
    } else { wallArt(x.id); cy = py + 1.62; s.wall.position.set(px, cy, pz); s.wall.rotation.set(0, a + 0.28 + Math.sin(s.yaw) * 0.6, 0); const d = tall ? 6.4 : 3.5; rig.position.set(px + dx * d, cy, pz + dz * d); cam.position.set(0, 0.3, 0); cam.lookAt(px, cy, pz); }
    if (tall) cam.rotateX(-0.088);                           // 세로 화면: 판에 가리지 않는 위쪽 틈의 가운데로 올린다
    rig.rotation.y = 0; rig.updateMatrixWorld(true);
  }
  function paintSome(a, b) { const n0 = wait.length; if (G.skinArt.pending()) G.skinArt.work(a); const t0 = performance.now(); while (wait.length && performance.now() - t0 < b) { const w = wait.shift(); try { if (typeof w === 'function') w(); else tint(w); } catch (e) { /* 그림이 없으면 바탕색으로 남는다 */ } } return wait.length < n0; }
  G.colPic = { skin: swatch, charm: charmPic, work: paintSome, how: how, guns: GUNS };      // VR 모음(xrcol.js)도 같은 그림을 쓴다
  G.on('tick', (dt, now, state) => {
    if (open) paintSome(9, 5);
    if (state === 'title' || stage.on) tick(dt);
  });

  G.on('init', () => {
    const f = G.poseAvatar; if (f) G.poseAvatar = function (av, s, dt) { if (open && G.state === 'title' && !G.inVR && av !== G.meAv && s && s.weapon === undefined && s.speed === 0) folk.add(av); return f(av, s, dt); };
    const lt = G.lobbyTurn; G.lobbyTurn = function (d) { if (open && stage.x && (stage.grp && stage.grp.visible || stage.wall && stage.wall.visible)) { stage.yaw += d; stage.vy = d * 30; return; } if (lt) lt(d); };
    const S = $('lbStage'); S.addEventListener('pointerdown', () => { stage.drag = true; stage.vy = 0; }); for (const e of ['pointerup', 'pointercancel']) S.addEventListener(e, () => { stage.drag = false; }); let ly = null; S.addEventListener('pointermove', (e) => { if (stage.drag) { if (ly !== null) stage.pit = G.clamp(stage.pit + (e.clientY - ly) * 0.006, -0.7, 0.7); ly = e.clientY; } else ly = null; });
    badge(CO.news());
  });
  G.on('lobbytab', (t) => { const was = open; open = t === 'Col'; if (open) { if (G.skinArt) for (const x of CO.LIST.skin) G.skinArt.get(x.m); if (!was) { stage.yaw = 0; const w = CATS.find((c) => (KINDS[c[0]] || [c[0]]).some((q) => CO.news(q))); if (w && !sel.seen) { cat = w[0]; if (cat === 'name') sub = KINDS.name.find((q) => CO.news(q)); } sel.seen = 1; } draw(true); } else if (was) { el.cap.hidden = el.over.hidden = true; if (G.meAv && G.meAv.em) G.emoteStop(G.meAv); } });
  G.onProfile(() => { if (open && G.state === 'title') { marks(); } else badge(CO.news()); });
  G.on('collect', () => badge(CO.news()));

  /* ───── 새로 얻은 순간 ───── 결과 화면이 자리를 잡은 뒤 한 장씩. 한 번 누르면 닫히고, 결과를 보는 데 끼어들지 않게 다섯 장까지만 */
  let got = [], gotT = 0, box = null;
  G.on('recorded', (R, gain) => { if (gain && gain.got && gain.got.length) { got = gain.got.slice(); gotT = 0; } });
  const close = () => { if (box) { box.remove(); box = null; } }; for (const e of ['title', 'match']) G.on(e, () => { close(); got = []; });
  function moment() {
    const L = got.slice().sort((a, b) => b.g - a.g), n = L.length; got = []; if (G.inVR) { G.feed('새로 얻음 · ' + L.slice(0, 2).map((x) => x.name).join(', ') + (n > 2 ? ' 외 ' + (n - 2) + '개' : ''), 'info'); return; }
    close(); box = mk('div', 'co-got', document.body); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '새로 얻은 것'); mk('h2', '', box, '새로 얻었습니다'); const u = mk('ul', '', box);
    L.slice(0, 5).forEach((x, i) => { const li = mk('li', '', u); li.style.animationDelay = 0.12 + i * 0.16 + 's'; const t = mk('span', 'th k-' + x.kind, li); const c = thumb(x); if (c) t.appendChild(x.kind === 'spray' ? copy(c) : c); const h = mk('span', '', li); notch(x.g, h); h.appendChild(document.createTextNode(' ' + CO.GR[x.g])); mk('b', '', li, x.name); mk('small', '', li, CO.KN[x.kind] + ' · ' + CO.prog(x)[3]); }); if (n > 5) mk('p', '', box, '그 밖에 ' + (n - 5) + '개를 더 얻었습니다'); const nx = CO.near().find((x) => x.how && x.how.slice(0, 3) !== 'lv:'); if (nx) mk('p', 'nx', box, '다음으로 가까운 것 · ' + nx.name + ' (' + CO.prog(nx)[3] + ', ' + CO.prog(nx)[4] + ')');
    const g = mk('div', 'go', box), ok = btn('btn', g, '좋아요', (e) => { e.stopPropagation(); close(); }); btn('btn primary', g, '모음에서 보기', (e) => { e.stopPropagation(); const x = L[0]; close(); G.toTitle(); cat = KINDS.name.indexOf(x.kind) >= 0 ? 'name' : x.kind; if (cat === 'name') sub = x.kind; sel[x.kind] = x.id; sel.seen = 1; only = ''; G.lobbyTab('Col'); const t = tiles.find((q) => q.x === x); if (t) { t.b.scrollIntoView({ block: 'nearest' }); t.b.focus({ preventScroll: true }); } });
    box.addEventListener('click', close); box.addEventListener('keydown', (e) => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }); ok.focus({ preventScroll: true }); if (G.gotSnd) G.gotSnd();
    drain();
  }
  function drain() { let n = 0; const f = () => { for (let i = 0; i < 2 && wait.length; i++) { const w = wait.shift(); try { if (typeof w === 'function') w(); else tint(w); } catch (e) { /* 다음 것으로 */ } } if (box && n++ < 200) setTimeout(f, 40); }; f(); }
  G.on('tick', (dt, now, state) => { if (got.length && state === 'over' && G.result && !G.result.pending && !G.spec && !(G.finale && G.finale.on) && !document.body.classList.contains('falling')) { gotT += dt; const o = $('over'); if (gotT > (G.result.win ? 6.5 : 2.6) && (G.inVR || (o && !o.hidden))) moment(); } });
  G.colMoment = (L) => { got = L; moment(); };                // 시험용

  build();
})();
