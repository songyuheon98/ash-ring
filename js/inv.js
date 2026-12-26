/* 잿빛 고리 · inv — 배낭 화면과 부착물: 달기·떼기·버리기, 던질 것 고르기, 탄약 종류, 비교 카드, 끌어서 옮기기 (hud.js 다음에 읽는다) */
(function () {
  'use strict';
  const G = window.G, P = G.player;
  const cap = (k, d) => (G.CAP && G.CAP[k]) || d, room4 = () => cap('spare', 6);
  const PARTS = [['sight', '조준경'], ['muzzle', '총구'], ['grip', '손잡이'], ['mag', '탄창']];
  const HEALS = [['bandage', '붕대', 'bandages', 10], ['med', '구급상자', 'meds', 5], ['drink', '회복 물약', 'drinks', 5]];
  const THROWS = [['nade', '수류탄', 'nades', 4], ['smoke', '연막탄', 'smokes', 3], ['flash', '섬광탄', 'flashes', 3], ['fire', '화염병', 'fires', 3]];
  const wname = (w) => (G.WEAPONS[w] ? G.WEAPONS[w].name : w), aname = (a) => (G.ATT[a] ? G.ATT[a].name : a);
  const capOf = (r) => (r[0] === 'nade' ? cap('nade', G.nadeMax || r[3]) : cap(r[0], r[3]));

  /* ── 탄약 ── 종류가 나뉘어 있으면(G.AMMO·P.pool) 그 총의 탄으로, 아니면 하나뿐인 예비 탄약으로 셈한다 */
  const pooled = () => !!(G.AMMO && P.pool), typeOf = (w) => (G.WEAPONS[w] && G.WEAPONS[w].ammo) || '';
  function giveBack(w, n) {
    const t = typeOf(w);
    if (!(n > 0)) return;
    if (pooled()) { if (t) P.pool[t] = Math.min(Math.max(P.pool[t] | 0, G.AMMO[t] ? G.AMMO[t].max : 999), (P.pool[t] | 0) + n); } else P.ammo += n;
  }
  const shortOf = (t) => { const A = G.AMMO[t]; return A.short || A.name.replace(/ 탄약$/, ''); };      // '탄약' 제목 아래에서는 짧은 이름으로
  const withs = (s) => { const c = s.charCodeAt(s.length - 1) - 44032; return s + (c >= 0 && c < 11172 && c % 28 ? '과' : '와'); };      // 받침에 맞는 조사
  const packOf = (t) => Math.max(5, Math.ceil(((G.AMMO[t] && G.AMMO[t].max) || 120) / 30) * 5);      // 한 번에 버리는 묶음

  /* ── 부착물 ── */
  const attOf = (w) => { const all = P.att || (P.att = {}); return all[w] || (all[w] = {}); };
  const fits = (att, w) => { const A = G.ATT[att]; return !!A && A.fits.indexOf(w) >= 0 && P.weapons.indexOf(w) >= 0; };
  /* 부품이 바뀐 뒤: 탄창이 작아졌으면 넘치는 탄을 예비 탄약으로 돌리고, 장전 중이었으면 멈춘다 */
  function settle(w, slot) {
    if (slot === 'mag') {
      const W = G.wstat ? G.wstat(w) : G.WEAPONS[w], m = W && W.mag;
      if (m && P.mags[w] > m) { giveBack(w, P.mags[w] - m); P.mags[w] = m; }
      if (P.weapons[P.cur] === w && P.reloadT > 0) P.reloadT = 0;
    }
    G.emit('att', w, slot);
  }
  function mount(att, w) {                                    // 달려 있던 부품은 배낭으로(부르는 쪽이 자리를 확인해 둔다)
    const s = G.ATT[att].slot, a = attOf(w), old = a[s];
    a[s] = att;
    if (old) P.spare.push(old);
    settle(w, s);
  }
  /* 이 부품을 달 총: 빈 자리가 있는 총(든 총 먼저). any면 이미 다른 부품이 달린 총이라도 고른다 */
  function targetFor(att, any) {
    if (!G.ATT[att]) return '';
    const s = G.ATT[att].slot, cur = P.weapons[P.cur];
    for (let pass = 0; pass < (any ? 2 : 1); pass++) {
      const ok = (w) => fits(att, w) && (pass ? attOf(w)[s] !== att : !attOf(w)[s]);
      if (ok(cur)) return cur;
      for (const w of P.weapons) if (ok(w)) return w;
    }
    return '';
  }
  /* 배낭에 있는 부품을 총에 단다 */
  G.attFit = function (att, w) {
    const i = P.spare.indexOf(att);
    if (i < 0) return false;
    w = w || targetFor(att, true);
    if (!w || !fits(att, w) || attOf(w)[G.ATT[att].slot] === att) return false;
    P.spare.splice(i, 1); mount(att, w);
    return true;
  };
  /* 떼어서 배낭에 넣는다. 배낭이 가득하면 앞에 내려놓고, 그것도 안 되면 그대로 둔다 */
  G.attOff = function (w, slot) {
    const a = P.att && P.att[w], id = a && a[slot];
    if (!id) return false;
    if (P.spare.length < room4()) P.spare.push(id);
    else if (!put(id)) return false;
    a[slot] = null; settle(w, slot);
    return true;
  };
  /* 새로 얻은 부품: 빈 자리가 있으면 바로 달고, 없으면 배낭에 넣는다. 둘 다 안 되면 false */
  G.attAuto = function (att) {
    if (!G.ATT[att]) return false;
    const w = targetFor(att, false);
    if (w) { mount(att, w); return true; }
    if (P.spare.length >= room4()) return false;
    P.spare.push(att);
    return true;
  };
  /* 새 총을 얻으면 배낭에 있던 맞는 부품을 빈 자리에 단다. 떼어 둔 부품을 다시 달지는 않는다 */
  const known = { pistol: true };
  function newGuns() {
    for (const w of P.weapons) {
      if (known[w]) continue;
      known[w] = true;
      for (let i = P.spare.length - 1; i >= 0; i--) {
        const id = P.spare[i];
        if (fits(id, w) && !attOf(w)[G.ATT[id].slot]) { P.spare.splice(i, 1); mount(id, w); }
      }
    }
    for (const w in known) if (known[w] && P.weapons.indexOf(w) < 0) known[w] = false;
  }

  /* ── 던질 것 ── */
  const count = (k) => { for (const r of THROWS) if (r[0] === k) return P[r[2]] || 0; return 0; };
  function nextThrow(quiet) {
    const n = THROWS.findIndex((r) => r[0] === P.throwKind);
    for (let i = 1; i <= THROWS.length; i++) {
      const r = THROWS[(n + i) % THROWS.length];
      if (P[r[2]] > 0 && r[0] !== P.throwKind) { P.throwKind = r[0]; if (!quiet) G.feed('투척 · ' + r[1], 'info'); return true; }
    }
    return false;
  }
  if (!G.throwNext) {                                         // nade.js가 이미 맡았으면 그쪽을 쓴다
    G.throwNext = () => nextThrow(false);
    window.addEventListener('keydown', (e) => { if (e.code === ((G.KEY && G.KEY.throwNext) || 'KeyY') && !e.repeat && !typing(e) && !G.paused && P.alive && !P.down && (G.state === 'play' || G.state === 'room')) G.throwNext(); });
  }

  /* ── 버리기 ── */
  const near2 = (kind, x, z) => { let n = 0; if (G.items) for (const it of G.items) if (it.alive !== false && it.kind === kind && Math.abs(it.x - x) < 1.6 && Math.abs(it.z - z) < 1.6) n++; return n; };
  /* 1.4 m 앞에 내려놓는다(벽이 있으면 그 앞). 정말 놓였으면 true */
  function put(kind, extra) {
    if (G.state !== 'play' || !P.alive || P.down || P.vehicle || !G.dropItem) return false;
    const free = G.rayWorld ? G.rayWorld(P.hx, P.y + 0.7, P.hz, P.fx, 0, P.fz, 1.8) : 1.8, r = Math.max(0, Math.min(1.4, free - 0.35));
    const x = P.hx + P.fx * r, z = P.hz + P.fz * r, before = near2(kind, x, z);
    let ok;
    try { ok = G.dropItem(kind, x, z, Object.assign({ hold: true, y: G.standAt(x, z, P.y) }, extra)); } catch (e) { return false; }      // 지붕이나 위층에 서 있으면 그 바닥에 놓는다
    return !!ok || !G.items || near2(kind, x, z) > before;      // 자리가 없어 놓이지 않았으면 물건을 잃지 않는다
  }
  const PACK = () => G.AMMO_PACK || 40;
  const vestLv = () => P.vestLv || (P.armor > 0 ? 2 : 0);
  /* 가진 것 하나를 버린다. 돌려주는 값은 화면에 적을 한마디(버리지 못하면 빈 글) */
  const loose = (w) => (G.WEAPONS[w].slot ? G.WEAPONS[w].slot !== 'melee' && P.weapons.length > 1 : w !== 'pistol');      // 버려도 되는 무기
  function drop(kind) {
    if (pooled()) for (const t in G.AMMO) {
      if (kind !== G.HUDK.AMK[t]) continue;
      const n = Math.min(P.pool[t] | 0, packOf(t));
      if (!n || !put(kind, { n: n })) return '';
      P.pool[t] -= n;
      return G.AMMO[t].name + ' ' + n + '발';
    }
    if (kind === 'ammo') { if (pooled() || P.ammo < PACK() || !put('ammo', { n: PACK() })) return ''; P.ammo -= PACK(); return '탄약 ' + PACK() + '발'; }
    for (const r of HEALS.concat(THROWS, G.toolRows || [])) {
      if (r[0] !== kind) continue;
      if (!(P[r[2]] > 0) || !put(kind)) return '';
      P[r[2]]--;
      if (P.healT > 0 && P.healKind === kind && P[r[2]] <= 0 && G.healStop) G.healStop();
      if (kind === P.throwKind && !count(kind)) nextThrow(true);
      return r[1];
    }
    if (kind === 'vest') { const l = vestLv(); if (!l || !put(l === 2 ? 'armor' : 'vest' + l, { hp: P.armor })) return ''; P.armor = 0; P.vestLv = 0; return '방탄조끼'; }
    if (kind === 'helm') { const l = P.helmLv; if (!l || !put('helm' + l, { hp: P.helm })) return ''; P.helm = 0; P.helmLv = 0; return '방탄모'; }
    if (G.ATT[kind]) { const i = P.spare.indexOf(kind); if (i < 0 || !put(kind)) return ''; P.spare.splice(i, 1); return aname(kind); }
    const wi = P.weapons.indexOf(kind);
    if (wi < 0 || !loose(kind)) return '';
    if (G.dropGun) { if (!G.dropGun(kind)) return ''; known[kind] = false; return wname(kind); }      // items.js가 맡으면 탄창의 탄과 부품을 단 채로 내려놓는다
    if (!put(kind, { rounds: 0 })) return '';
    if (wi === P.cur) G.setWeapon(P.cur + 1);                 // 든 총을 버리면 다른 총을 먼저 든다
    const hand = P.weapons[P.cur];
    P.weapons.splice(wi, 1); P.cur = Math.max(0, P.weapons.indexOf(hand));
    giveBack(kind, P.mags[kind] || 0); delete P.mags[kind];
    const a = P.att && P.att[kind];
    if (a) { for (const p of PARTS) if (a[p[0]]) { if (P.spare.length < room4()) P.spare.push(a[p[0]]); else put(a[p[0]]); } delete P.att[kind]; }
    known[kind] = false;
    return wname(kind);
  }
  G.invDrop = (kind) => drop(kind) !== '';

  /* ── 화면 ── 근처 · 배낭 · 장비 세 구역. 줄마다 하는 일이 하나 있고(E·Enter·단추), X나 오른쪽 클릭은 버리기, 끌어서 다른 구역에 놓을 수도 있다.
     가리키거나 고른 물건은 옆에 비교 카드가 뜬다 */
  G.invOpen = false;
  const H = G.HUDK, COARSE = H.COARSE, key = H.key, code = (a, d) => { const c = G.KEY && G.KEY[a]; return (Array.isArray(c) ? c[0] : c) || d; };
  const root = document.createElement('section'), box = {}, sec = {}, cnt = {}, sig = { near: '', bag: '', gear: '' };
  let built = false, live = null, tipEl = null, hpEl = null, zoneEl = null, pressing = false, acc = 0, sayT = 0, hot = '', byMouse = false, movedAt = -9e9;
  const typing = (e) => { const t = e.target; return !!t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable); };
  const usable = () => (G.state === 'play' || G.state === 'room') && !G.inVR && P.alive && !P.down;
  const HELP = () => (COARSE ? '눌러서 쓰기 · 길게 눌러 끌면 옮기기' : '[' + key('use') + '] 쓰기·달기·줍기   [X] 버리기   끌어서 옮기기');

  const CSS = `
#inv{position:fixed;inset:0;overflow:auto;color:var(--hud);display:grid;gap:.6rem;align-items:start;font-variant-numeric:tabular-nums;font-size:var(--t2);line-height:1.35;user-select:none;-webkit-user-select:none;
  grid-template-columns:minmax(0,15rem) minmax(0,20.4rem) minmax(0,1fr) minmax(0,25.5rem);grid-template-rows:auto minmax(0,1fr);
  padding:calc(env(safe-area-inset-top,0px) + .75rem) max(1rem,env(safe-area-inset-right,0px)) calc(env(safe-area-inset-bottom,0px) + .75rem) max(1rem,env(safe-area-inset-left,0px));
  background:linear-gradient(90deg,rgba(10,18,22,.55),rgba(10,18,22,.18) 50%,rgba(10,18,22,.55))}
#inv:focus{outline:none}
.iv-head,.iv-sec{background:rgba(10,18,22,.92)}
.iv-head{grid-column:1/-1;display:flex;align-items:center;gap:1rem;padding:.35rem .45rem .35rem .9rem;min-height:2.6rem;box-sizing:border-box}
.iv-head h2{margin:0;font-weight:800;font-size:var(--t4);line-height:1.1}
.iv-hp{display:flex;align-items:center;gap:.45rem;font-family:var(--num);font-size:var(--t3);font-weight:700}
.iv-hp i{width:6rem;height:.5rem;background:rgba(238,243,241,.2)}.iv-hp u{display:block;height:100%;background:var(--hud)}
.iv-hp.low u{background:repeating-linear-gradient(90deg,var(--danger) 0 .4rem,transparent .4rem .55rem)}
.iv-zone{font-family:var(--num);font-size:var(--t1);font-weight:600;color:var(--dim);white-space:nowrap}
.iv-say{margin:0;flex:1;min-width:0;font-weight:700;text-align:right;color:var(--dim);white-space:pre-wrap}
.iv-say.on{color:var(--hud)}
#inv kbd{font-family:var(--num);font-size:.74em;font-weight:700;border:1px solid rgba(238,243,241,.55);border-radius:.18rem;padding:0 .38em;background:#0c1418;color:var(--hud)}
.iv-sec{display:flex;flex-direction:column;min-height:0;max-height:100%;border-top:2px solid rgba(238,243,241,.55)}
.iv-sec>h3{margin:0;padding:.5rem .75rem .35rem;font-size:var(--t3);font-weight:800;display:flex;justify-content:space-between;align-items:baseline}
.iv-sec>h3 span{font-family:var(--num);font-size:var(--t1);font-weight:600;color:var(--dim)}
.iv-gear{grid-column:4}
.iv-body{overflow:hidden auto;scrollbar-gutter:stable;padding:0 .6rem .7rem;min-height:0;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(238,243,241,.4) transparent}
.iv-body h4{margin:.7rem .15rem .3rem;font-size:var(--t1);font-weight:800;color:var(--dim);display:flex;justify-content:space-between}
.iv-body h4:first-child{margin-top:0}
.iv-body h4 span{font-family:var(--num);font-weight:600}
.iv-it{border:1px solid transparent;cursor:grab}
.iv-it:focus{outline:none}
.iv-it.hot{border-color:var(--hud);box-shadow:inset 3px 0 0 var(--hud)}
.iv-row{display:grid;grid-template-columns:1.7rem minmax(0,1fr) auto auto;gap:.05rem .55rem;align-items:center;padding:.3rem .45rem;margin-bottom:.22rem;background:rgba(238,243,241,.07);min-height:2.35rem;box-sizing:border-box}
.iv-row.none{background:none;border:1px dashed rgba(238,243,241,.24);cursor:default}.iv-row.none .iv-ic{opacity:.55}.iv-row.none .iv-tx b{color:#c3cdcb;font-weight:700}.iv-row.none .iv-n{color:#c3cdcb;font-family:var(--body);font-size:var(--t1)}.iv-row.none .iv-cap{display:none}
.iv-row.sel{background:rgba(238,243,241,.17)}
.iv-ic{width:1.7rem;height:1.7rem;display:block}
.iv-ic svg{width:100%;height:100%;display:block}
.iv-tx{min-width:0;display:flex;flex-direction:column}
.iv-tx b{font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.iv-tx span{font-size:var(--t1);color:var(--dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.iv-bag .iv-tx span{white-space:normal;word-break:keep-all}
.iv-n{font-family:var(--num);font-weight:700;font-size:var(--t3);text-align:right;white-space:nowrap}
.iv-n small{font-size:var(--t1);font-weight:600;color:var(--dim)}
.iv-cap{display:block;grid-column:2/4;height:.24rem;margin-top:.16rem;background:rgba(238,243,241,.18)}
.iv-cap u{display:block;height:100%;background:var(--hud)}
.iv-cap.seg{-webkit-mask:repeating-linear-gradient(90deg,#000 0 calc(100%/var(--n) - 2px),transparent calc(100%/var(--n) - 2px) calc(100%/var(--n)));mask:repeating-linear-gradient(90deg,#000 0 calc(100%/var(--n) - 2px),transparent calc(100%/var(--n) - 2px) calc(100%/var(--n)))}
.iv-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.22rem}
.iv-two .iv-row{margin:0;grid-template-columns:1.35rem minmax(0,1fr) auto;gap:.05rem .32rem;padding-inline:.4rem}
.iv-two .iv-ic{width:1.35rem;height:1.35rem}
.iv-two .iv-cap{grid-column:2/-1}
.iv-two .iv-bt{display:none}
.iv-two .iv-tx b{font-size:var(--t1)}.iv-two .iv-n{font-size:var(--t2)}.iv-two .iv-n small{font-size:.64rem}
.iv-row.tap{cursor:pointer}.iv-row.tap.sel{background:var(--hud);color:var(--ink)}.iv-row.tap.sel small{color:var(--ink)}.iv-row.tap.sel .iv-cap{background:rgba(10,18,22,.25)}.iv-row.tap.sel .iv-cap u{background:var(--ink)}
.iv-bt{display:flex;gap:.25rem;align-items:center;justify-content:flex-end;grid-row:1/span 2;grid-column:4}
.iv-b{border:1px solid rgba(238,243,241,.5);background:rgba(10,18,22,.35);color:var(--hud);font-weight:700;font-size:var(--t1);line-height:1.2;padding:.3em .6em;min-height:1.65rem;cursor:pointer;white-space:nowrap}
.iv-b:hover:not(:disabled){background:var(--hud);color:var(--ink)}
.iv-b:disabled{opacity:.4;cursor:default;border-style:dashed}
.iv-b.dr{display:grid;place-items:center;width:1.65rem;padding:0;border-color:transparent;opacity:.4}
.iv-b.dr svg{width:1.05rem;height:1.05rem}
.iv-it:hover .iv-b.dr,.iv-it.hot .iv-b.dr{opacity:1;border-color:rgba(238,243,241,.5)}
.iv-b:focus-visible{outline:3px solid var(--steel);outline-offset:1px}
.iv-chip{font-size:var(--t1);font-weight:800;padding:.18em .5em;background:var(--hud);color:var(--ink);white-space:nowrap}
.iv-gun{margin-bottom:.35rem;padding:.4rem .45rem;background:rgba(238,243,241,.07)}
.iv-gun.sel{background:rgba(238,243,241,.17)}
.iv-gun.void{border:1px dashed rgba(238,243,241,.3);background:none;color:var(--dim);cursor:default;display:flex;align-items:center;gap:.6rem;font-weight:700}
.iv-gh{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:.6rem;align-items:center}
.iv-gh .gunsv{display:block;width:5.4rem;height:1.9rem}
.iv-gun .gc{fill:rgba(10,18,22,.62)}.iv-gun .ga{fill:var(--ember)}
.iv-gh kbd{margin-right:.4em}
.iv-gh .iv-bt{grid-column:auto;grid-row:auto}
.iv-tx .num{font-family:var(--num)}
.iv-slots{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.22rem;margin-top:.35rem}
.iv-slot{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 .3rem;align-items:center;min-height:2.2rem;box-sizing:border-box;padding:.15rem .3rem;font-size:var(--t1);line-height:1.2;border:1px dashed rgba(238,243,241,.3);cursor:default}
.iv-slot svg{width:1.25rem;height:1.25rem;display:block}
.iv-slot small{font-size:.92em;font-weight:700;color:var(--dim)}
.iv-slot b{font-weight:800;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:keep-all}
.iv-slot.on{border:1px solid rgba(238,243,241,.55);background:rgba(10,18,22,.45);cursor:grab}
.iv-slot.can{border-color:var(--amber);border-style:solid;cursor:pointer}
.iv-slot.no{border-color:transparent;opacity:.45}
.iv-slot.hot{border-color:var(--hud);border-style:solid}
.iv-empty{margin:.3rem .15rem;color:var(--dim)}
/* 끌기: 놓을 수 있는 곳에 점선 테, 지금 놓일 곳은 굵은 실선 */
#inv.drag,#inv.drag *{cursor:grabbing!important}
#inv.drag .iv-tgt{outline:2px dashed var(--amber);outline-offset:-2px}
#inv.drag .iv-tgt.over{outline:3px solid var(--hud);outline-offset:-3px}
#inv.drag .iv-src{opacity:.4}
.iv-ghost{position:fixed;z-index:3;pointer-events:none;display:flex;align-items:center;gap:.45rem;padding:.3rem .7rem .3rem .4rem;background:var(--hud);color:var(--ink);font-weight:800;box-shadow:0 .4rem 1.2rem rgba(0,0,0,.45);white-space:nowrap}
.iv-ghost .iv-ic{width:1.5rem;height:1.5rem}
.iv-ghost i{font-style:normal;font-weight:700;opacity:.75}
/* 비교 카드 */
.iv-tip{position:fixed;z-index:2;pointer-events:none;width:15.5rem;box-sizing:border-box;padding:.55rem .7rem .65rem;background:rgba(10,18,22,.96);border:1px solid rgba(238,243,241,.45);display:grid;gap:.3rem}
.iv-tip h5{margin:0;font-size:var(--t3);font-weight:800;display:flex;justify-content:space-between;gap:.6rem;align-items:baseline}
.iv-tip h5 span{font-size:var(--t1);font-weight:700;color:var(--dim)}
.iv-tip p{margin:0;font-size:var(--t1);font-weight:600;color:var(--dim);word-break:keep-all}
.iv-tip .gunsv{display:block;width:9rem;height:2.4rem}.iv-tip .gc{fill:rgba(10,18,22,.62)}.iv-tip .ga{fill:var(--ember)}
.iv-tip .cmp{margin-top:.1rem}.iv-tip .cmp>div{grid-template-columns:2.7rem minmax(0,1fr) 2.6rem 2.9rem;gap:.35rem}
@media (max-width:1240px){#inv{grid-template-columns:minmax(0,.8fr) minmax(0,1.1fr) minmax(0,1.35fr);gap:.45rem}.iv-gear{grid-column:3}}
html.bigui .iv-gh .iv-tx span{white-space:normal;word-break:keep-all}
@media (max-width:1240px) and (min-width:621px){html.bigui #inv{grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);grid-template-rows:auto auto minmax(0,1fr)}html.bigui .iv-near{grid-column:1;grid-row:2;max-height:26vh}html.bigui .iv-bag{grid-column:1;grid-row:3}html.bigui .iv-gear{grid-column:2;grid-row:2/4}}      /* 큰 글자: 세 칸이 좁아 글이 잘리므로 두 칸으로(근처 아래에 배낭) */
@media (max-width:900px){.iv-zone,.iv-near .iv-n{display:none}.iv-near .iv-tx b{white-space:normal;word-break:keep-all;font-size:var(--t1)}.iv-body{padding-inline:.4rem}.iv-slots{grid-template-columns:repeat(2,minmax(0,1fr))}.iv-gh .gunsv{width:3.8rem}.iv-tx span.opt{display:none}}
@media (max-height:480px){#inv{padding-block:.35rem}.iv-head{min-height:2.2rem;padding-block:.1rem}.iv-sec>h3{padding:.3rem .6rem .2rem;font-size:var(--t2)}.iv-body h4{margin-top:.4rem}}
@media (max-width:620px){#inv{padding-top:0;grid-template-columns:minmax(0,1fr);grid-template-rows:none;align-content:start}.iv-sec,.iv-gear{grid-column:1;min-height:auto;max-height:none}#inv{grid-auto-rows:max-content}.iv-body{overflow:visible;scrollbar-gutter:auto}.iv-head{position:sticky;top:0;z-index:1;flex-wrap:wrap;padding-top:calc(env(safe-area-inset-top,0px) + .5rem);background:#0c1519}.iv-tx span.opt{display:block}.iv-say{order:5;flex-basis:100%;text-align:left}}
@media (pointer:coarse){.iv-b{min-height:2.4rem;min-width:2.4rem}.iv-b.dr{width:2.4rem}.iv-it:not(.hot) .iv-b.dr{display:none}.iv-slot{min-height:2.6rem}.iv-two .hot .iv-bt{display:flex;grid-column:3;grid-row:1/span 2}.iv-two .hot .iv-n{display:none}.iv-two .hot .iv-cap{grid-column:2/3}.iv-two .iv-row{min-height:2.7rem}}`;

  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt !== undefined) n.textContent = txt; return n; };
  const BOX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 8l8-4 8 4v8l-8 4-8-4z"/></svg>';
  const DROP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 3v11M7 9.5l5 5 5-5M4 20h16"/></svg>';
  function icon(k) { const s = el('span', 'iv-ic'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = (G.icon && G.icon(k)) || BOX; return s; }
  /* 줄·총·부품 자리는 모두 '물건'이다. d: from 있는 곳, k 종류, act·a·b 하는 일. 다시 그린 뒤에도 같은 물건을 찾으려고 key를 단다 */
  function item(n, d) {
    n.classList.add('iv-it'); n.tabIndex = -1;
    for (const k in d) if (d[k] !== undefined) n.dataset[k] = d[k];
    n.dataset.key = [d.from, d.k, d.w, d.s, d.id].join('|');
    return n;
  }
  function btn(label, aria, act, cls) { const n = el('button', cls || 'iv-b', label); n.type = 'button'; n.dataset.act = act; if (aria) n.setAttribute('aria-label', aria); return n; }      // go: 그 줄이 하는 일, drop: 버리기
  const canDrop = () => G.state === 'play' && !P.vehicle;
  function dropBtn(name, off) { const b = btn('', name + ' 버리기', 'drop', 'iv-b dr'); b.innerHTML = DROP; b.title = '버리기 (X)'; b.disabled = !!off || !canDrop(); return b; }
  function row(d, name, note, num, max, buttons, cls) {
    const r = item(el('div', 'iv-row' + (cls ? ' ' + cls : '')), d), t = el('div', 'iv-tx'), b = el('div', 'iv-bt');
    t.appendChild(el('b', '', name));
    if (note) t.appendChild(el('span', 'opt', note));
    for (const x of buttons) if (x) b.appendChild(x);
    r.append(icon(d.k), t);
    const zero = num === '0' && /none/.test(cls || ''), n = el('span', 'iv-n', zero ? '없음' : num); if (zero) max = 0; if (max) n.appendChild(el('small', '', '/' + max)); else if (d.from === 'near') n.appendChild(el('small', '', 'm')); r.append(n, b);
    if (max) { const c = el('i', 'iv-cap' + (max <= 12 ? ' seg' : '')), u = el('u'); c.style.setProperty('--n', max); u.style.width = G.clamp((parseFloat(num) / max) * 100, 0, 100) + '%'; c.appendChild(u); r.appendChild(c); }
    return r;
  }
  const head4 = (f, t, n) => { const h = el('h4', '', t); if (n) h.appendChild(el('span', '', n)); f.appendChild(h); };
  const partsOn = () => { if (G.ATT_ON || P.spare.length) return true; for (const w in P.att) for (const s in P.att[w]) if (P.att[w][s]) return true; return false; };
  const slots = () => (G.slotWeapon ? [1, 2, 3, 4].map((n) => ({ n: n, w: G.slotWeapon(n) || '', name: ['주 무기', '주 무기', '보조 무기', '근접 무기'][n - 1] })) : P.weapons.map((w) => ({ n: G.SLOTS ? G.SLOTS.indexOf(w) + 1 : 0, w: w, name: '' })));
  const ammoName = (w) => { const t = typeOf(w); return t && G.AMMO && G.AMMO[t] ? G.AMMO[t].name : ''; };

  /* 칸이 찬 총을 주울 때 내려놓게 될 총: 든 총이 같은 칸이면 그것, 아니면 그 칸의 첫 총(items.js와 같은 순서) */
  const swapOut = (k) => { const s = G.WEAPONS[k].slot, c = P.weapons[P.cur]; return G.WEAPONS[c].slot === s ? c : s === 'long' && P.weapons.indexOf(P.lastLong) >= 0 ? P.lastLong : P.weapons.find((w) => G.WEAPONS[w].slot === s) || c; };
  function drawNear(f) {
    const L = G.nearLoot || [], O = G.swapOffer;
    let n = 0;
    for (const it of L) {
      if (!it || !it.kind) continue;
      const name = it.name || (G.lootName ? G.lootName(it.kind) : it.kind), mine = !!O && O.kind === it.kind && !!G.takeSwap, far = !mine && !!it.swap && !!G.pickItem, sw = mine || far, can = !!it.held && !!G.pickItem, out = far ? swapOut(it.kind) : O && O.out;
      f.appendChild(row({ from: 'near', k: it.kind, id: it.id, hp: it.hp, act: mine ? 'swap' : far || can ? 'take' : '', a: it.kind, b: it.id }, name, sw ? wname(out) + ' 대신' : it.note || (it.take === true ? '다가가면 줍는다' : ''),
        String(Math.max(1, Math.round(it.dist || 0))), 0, [sw ? btn('바꾸기', name + ', ' + withs(wname(out)) + ' 바꾸기', 'go') : can ? btn('줍기', name + ' 줍기', 'go') : null]));
      n++;
    }
    H.txt(cnt.near, n ? n + '개' : '');
    if (!n) f.appendChild(el('p', 'iv-empty', G.state === 'room' ? '훈련장에는 주울 물자가 없다' : '3 m 안에 물자가 없다'));
  }
  function drawBag(f) {
    head4(f, '탄약');
    if (pooled()) {
      const g = el('div', 'iv-two');
      for (const t of Object.keys(G.AMMO)) { const n = P.pool[t] | 0, nm = G.AMMO[t].name; g.appendChild(row({ from: 'bag', k: H.AMK[t] || 'ammo', a: t }, shortOf(t), typeOf(P.weapons[P.cur]) === t ? '쓰는 탄' : '', String(n), G.AMMO[t].max, [n ? dropBtn(nm) : null], (n ? '' : 'none ') + (typeOf(P.weapons[P.cur]) === t ? 'sel' : ''))); }
      f.appendChild(g);
    } else f.appendChild(row({ from: 'bag', k: 'ammo' }, '탄약', '', P.ammo + '발', 0, [P.ammo >= PACK() ? dropBtn('탄약 ' + PACK() + '발') : null], P.ammo ? '' : 'none'));
    head4(f, '회복');
    for (const r of HEALS) {
      const n = P[r[2]] || 0, M = G.HEAL && G.HEAL[r[0]], on = P.healT > 0 && P.healKind === r[0], u = btn(on ? '멈추기' : '쓰기', r[1] + (on ? ' 멈추기' : ' 쓰기, ' + (M ? M.t : '') + '초'), 'go');
      u.disabled = !M || G.state !== 'play';
      f.appendChild(row({ from: 'bag', k: r[0], act: n ? 'use' : '', a: r[0] }, r[1], healWhat(r[0]), String(n), capOf(r), [n ? u : null, n ? dropBtn(r[1]) : null], on ? 'sel' : n ? '' : 'none'));
    }
    head4(f, '투척');
    const tw = el('div', 'iv-two'); f.appendChild(tw);
    for (const r of THROWS) {
      const n = P[r[2]] || 0, on = P.throwKind === r[0] && n > 0;
      if (r[0] !== 'nade' && !n && (!G.THROW_ON || (r[0] === 'fire' && P.fires === undefined))) continue;
      const t = row({ from: 'bag', k: r[0], act: n && !on ? 'pick' : '', a: r[0] }, r[1], '', String(n), capOf(r), [n ? dropBtn(r[1]) : null], n ? 'tap' + (on ? ' sel' : '') : 'none');      // 줄 자체가 고르기 단추다
      t.setAttribute('role', 'button'); t.setAttribute('aria-pressed', String(on)); tw.appendChild(t);
    }
    const tl = G.toolList ? G.toolList() : [];                    // 도구와 열쇠(cans.js·flare.js·vault.js)
    if (tl.length) head4(f, '도구');
    for (const t of tl) f.appendChild(row({ from: 'bag', k: t.id, act: t.use ? 'tool' : '', a: t.id }, t.name, t.sub, String(t.n), t.max, [t.use ? btn('쓰기', t.name + ' 쓰기', 'go') : null, dropBtn(t.name)], ''));
    if (!partsOn()) return;
    head4(f, '남는 부품', P.spare.length + '/' + room4());
    P.spare.forEach((id, i) => {
      const w = targetFor(id, true);
      f.appendChild(row({ from: 'spare', k: id, id: i, act: w ? 'fit' : '', a: id }, aname(id), w ? '▸ ' + wname(w) : '맞는 총이 없다', '', 0, [w ? btn('달기', aname(id) + ', ' + wname(w) + '에 달기', 'go') : null, dropBtn(aname(id))]));
    });
    if (!P.spare.length) f.appendChild(el('p', 'iv-empty', '남는 부품이 없다'));
  }
  const healWhat = (k) => { const M = G.HEAL && G.HEAL[k]; return !M ? '' : (M.boost ? '활력 +' + M.boost : k === 'bandage' ? '체력 +' + M.hp + ' (' + M.cap + '까지)' : '체력 ' + M.cap + '까지') + ' · ' + M.t.toFixed(1) + '초'; };
  const gearKind = (kind, lv) => (kind === 'vest' ? (lv === 2 ? 'armor' : 'vest' + (lv || 1)) : 'helm' + (lv || 1));
  function drawGear(f) {
    const v = vestLv(), h = P.helmLv || 0, A = G.ARMOR, parts = partsOn(), g2 = el('div', 'iv-two');
    head4(f, '방어구');
    for (const q of [['vest', '방탄조끼', v, P.armor], ['helm', '방탄모', h, P.helm]]) {
      const max = q[2] ? A[q[0]][q[2]].hp : 0;
      g2.appendChild(row({ from: 'gear', k: gearKind(q[0], q[2]), a: q[0], w: q[0] }, q[2] ? q[1] + ' ' + q[2] : q[1], '', q[2] ? String(Math.ceil(q[3])) : '0', max, [q[2] ? dropBtn(q[1]) : null], q[2] ? '' : 'none'));
    }
    f.appendChild(g2);
    head4(f, '무기');
    for (const S of slots()) {
      const w = S.w;
      if (!w) { const n = el('div', 'iv-gun void'); if (!COARSE) n.appendChild(el('kbd', '', key('slot' + S.n))); n.appendChild(document.createTextNode(S.name + ' 없음')); f.appendChild(n); continue; }
      const cur = w === P.weapons[P.cur], W = G.wstat ? G.wstat(w) : G.WEAPONS[w], melee = G.WEAPONS[w].slot === 'melee';
      const g = item(el('div', 'iv-gun' + (cur ? ' sel' : '')), { from: 'gun', k: w, w: w, act: cur ? '' : 'equip', a: w }), top = el('div', 'iv-gh'), t = el('div', 'iv-tx'), b = el('div', 'iv-bt'), nm = el('b'), art = el('span');
      g.setAttribute('role', 'group'); g.setAttribute('aria-label', wname(w) + (cur ? ', 들고 있음' : ''));
      art.innerHTML = G.gunSvg ? G.gunSvg(w) : ''; art.setAttribute('aria-hidden', 'true');
      if (S.n && !COARSE) nm.appendChild(el('kbd', '', S.n > 4 ? String(S.n) : key('slot' + S.n)));
      nm.appendChild(document.createTextNode(wname(w)));
      t.append(nm, el('span', 'num', melee ? '휘두르기 피해 ' + W.dmg : (P.mags[w] || 0) + '/' + W.mag + (ammoName(w) ? ' · ' + ammoName(w) + ' ' + (P.pool[typeOf(w)] | 0) : '')));
      b.appendChild(cur ? el('span', 'iv-chip', '들고 있음') : btn('들기', wname(w) + ' 들기', 'go'));
      if (loose(w)) b.appendChild(dropBtn(wname(w)));
      top.append(art, t, b); g.appendChild(top);
      if (parts && !melee && Object.keys(G.ATT).some((k) => G.ATT[k].fits.indexOf(w) >= 0)) {
        const s = el('div', 'iv-slots'), a = (P.att && P.att[w]) || {};
        for (const p of PARTS) {
          const id = a[p[0]], use = Object.keys(G.ATT).some((k) => G.ATT[k].slot === p[0] && G.ATT[k].fits.indexOf(w) >= 0), sp = id ? '' : P.spare.find((k) => G.ATT[k] && G.ATT[k].slot === p[0] && fits(k, w));
          const n = el('div', 'iv-slot' + (id ? ' on' : sp ? ' can' : use ? '' : ' no'));
          if (id || sp) { item(n, { from: id ? 'att' : 'can', k: id || sp, w: w, s: p[0], act: id ? 'off' : 'fitTo', a: w, b: id ? p[0] : sp }); n.setAttribute('role', 'button'); n.setAttribute('aria-label', wname(w) + ' ' + p[1] + ': ' + (id ? aname(id) + ', 떼기' : '비어 있음, ' + aname(sp) + ' 달기')); }
          if (id) { const ic = el('span'); ic.innerHTML = G.icon(id); n.append(ic, el('b', '', aname(id))); } else n.append(el('small', '', p[1]), el('b', '', sp ? '+ 달기' : ''));
          s.appendChild(n);
        }
        g.appendChild(s);
      }
      f.appendChild(g);
    }
  }

  /* ── 비교 카드 ── */
  const diff = (d, unit) => (Math.abs(d) < 0.5 ? '같다' : (d > 0 ? '▲ ' : '▼ ') + Math.round(Math.abs(d)) + (unit || ''));
  function bars(rows) {                                         // [이름, 값, 견줄 값(없으면 null), 최댓값, 단위]
    const g = el('div', 'cmp');
    for (const r of rows) {
      const n = el('div'), b = el('span', 'cbar'), i = el('i'), u = el('u');
      i.style.width = H.statBar(r[1], r[3]) + '%'; b.appendChild(i);
      if (r[2] !== null) { u.style.left = H.statBar(r[2], r[3]) + '%'; b.appendChild(u); }
      n.append(el('span', '', r[0]), b, el('b', '', Math.round(r[1]) + (r[4] || '')), el('em', r[2] !== null && r[1] > r[2] ? 'up' : '', r[2] === null ? '' : diff(r[1] - r[2], r[4])));
      g.appendChild(n);
    }
    return g;
  }
  const pc = (v) => (v < 1 ? '−' : '+') + Math.round(Math.abs(v - 1) * 100) + '%';
  const partWhat = (A) => [A.zoom && '조준 ' + A.zoom + '배', A.spread && '퍼짐 ' + pc(A.spread), A.kick && '반동 ' + pc(A.kick), A.quiet && '총성 거리 ' + pc(A.quiet), A.mag && '탄창 ' + pc(A.mag)].filter(Boolean).join(' · ');
  const TSUB = { nade: '터지면 둘레 6 m쯤을 다치게 한다', smoke: '짙은 연기로 가려 준다', flash: '본 사람의 눈을 잠깐 멀게 한다', fire: '바닥을 태워 길을 막는다' };
  function fillTip(d) {
    const k = d.k, W = G.WEAPONS[k], A = G.ATT[k], n = tipEl, T = (name, sub) => { const h = el('h5', '', name); h.appendChild(el('span', '', sub || '')); n.appendChild(h); }, p = (s) => { if (s) n.appendChild(el('p', '', s)); };
    n.textContent = '';
    if (W) {
      const own = P.weapons.indexOf(k) >= 0, O = G.swapOffer, held = P.weapons[P.cur];
      let vs = d.from === 'near' ? (O && O.kind === k ? O.out : own ? '' : P.weapons.find((w) => G.WEAPONS[w].slot === W.slot && w === held) || P.weapons.find((w) => w !== k && G.WEAPONS[w].slot === W.slot) || '') : held !== k ? held : '';
      const me = own && G.wstat ? G.wstat(k) : W, B = vs ? (G.wstat ? G.wstat(vs) : G.WEAPONS[vs]) : null, rows = H.STAT.map((s) => [s[0], s[1](me), B ? s[1](B) : null, s[2]]);
      if (W.slot !== 'melee') rows.push(['탄창', me.mag, B && B.mag ? B.mag : null, 80]);
      T(W.name, ammoName(k) || (W.slot === 'melee' ? '근접 무기' : '')); const s = el('span'); s.innerHTML = G.gunSvg ? G.gunSvg(k) : ''; n.append(s, bars(rows)); p(B ? '세로 금과 ▲▼: ' + wname(vs) + '와 견준 값' : '');
    } else if (A) {
      T(A.name, (PARTS.find((q) => q[0] === A.slot) || ['', ''])[1]); p(partWhat(A));
      const w = d.from === 'att' ? '' : targetFor(k, true), on = w && P.att[w] && P.att[w][A.slot];
      if (on) p('지금 ' + wname(w) + ': ' + aname(on) + ' (' + partWhat(G.ATT[on]) + ')');
      p('달 수 있는 총: ' + A.fits.filter((x) => P.weapons.indexOf(x) >= 0).map(wname).join(' · ').replace(/^$/, '가진 총 가운데 없음'));
    } else if (/^(vest\d|armor|helm\d)$/.test(k)) {
      const hm = k[0] === 'h', lv = k === 'armor' ? 2 : +k.slice(4), R = G.ARMOR[hm ? 'helm' : 'vest'][lv], my = hm ? P.helmLv | 0 : vestLv(), M = my ? G.ARMOR[hm ? 'helm' : 'vest'][my] : null, near = d.from === 'near';
      if (!near && !my) return false;
      T((hm ? '방탄모 ' : '방탄조끼 ') + lv + '단계', hm ? '머리' : '몸통');
      n.appendChild(bars([['막음', R.cut * 100, near ? (M ? M.cut * 100 : 0) : null, 60, '%'], ['내구도', near ? R.hp * (d.hp === undefined ? 1 : +d.hp) : hm ? P.helm : P.armor, near ? (hm ? P.helm : P.armor) : null, 150]]));
      if (near) p(my ? '세로 금과 ▲▼: 지금 입은 ' + my + '단계와 견준 값' : '지금은 입은 것이 없다');
    } else if (G.HEAL && G.HEAL[k]) { T(G.HEAL[k].name, '회복'); p(healWhat(k)); if (!COARSE) p('바로 쓰기 ' + key(k) + ' · ' + key('heal') + ' 키를 누르고 있으면 골라 쓴다'); }
    else if (TSUB[k]) { T(THROWS.find((r) => r[0] === k)[1], '투척'); p(TSUB[k]); if (!COARSE) p('던지기 ' + key('throw') + ' · 고르기 ' + key('throwNext')); }
    else if (d.from === 'bag' && d.a && G.AMMO && G.AMMO[d.a]) { const l = P.weapons.filter((w) => typeOf(w) === d.a).map(wname); T(G.AMMO[d.a].name, '탄약'); p(l.length ? '쓰는 총: ' + l.join(' · ') : '이 탄을 쓰는 총이 없다'); p('한 번에 ' + packOf(d.a) + '발씩 버린다'); }
    else return false;
    return true;
  }
  const find = (k) => { if (k) for (const n of root.querySelectorAll('.iv-it')) if (n.dataset.key === k) return n; return null; };
  function tip() {
    const it = drag.on ? null : find(hot);
    if (!it || !fillTip(it.dataset)) { tipEl.hidden = true; return; }
    tipEl.hidden = false;
    const s = it.closest('.iv-sec').getBoundingClientRect(), r = it.getBoundingClientRect(), t = tipEl.getBoundingClientRect(), W = window.innerWidth, room = s.right + 8 + t.width < W, left = s.left - 8 - t.width > 0;
    let x, y = G.clamp(r.top, 8, window.innerHeight - t.height - 8);
    const g0 = sec.bag.getBoundingClientRect().right, g1 = sec.gear.getBoundingClientRect().left;
    if (g1 - g0 >= t.width + 4) x = it.closest('.iv-gear') ? g1 - 6 - t.width : g0 + 6;      // 두 구역 사이의 빈자리에: 다른 물건을 가리지 않는다
    else if (it.closest('.iv-gear') && left) x = s.left - 8 - t.width; else if (room) x = s.right + 8;
    else { x = G.clamp(r.left, 8, W - t.width - 8); y = r.bottom + 6 + t.height < window.innerHeight ? r.bottom + 6 : r.top - 6 - t.height; }
    tipEl.style.left = Math.round(x) + 'px'; tipEl.style.top = Math.round(Math.max(4, y)) + 'px';
  }
  function setHot(it, mouse) {
    const k = it ? it.dataset.key : '';
    byMouse = !!mouse;
    if (k === hot) return;
    const o = find(hot); if (o) o.classList.remove('hot');
    hot = k; if (it) { it.classList.add('hot'); if (G.audio && G.audio.ui && !mouse) G.audio.ui('hover'); }
    tip();
  }

  /* 바뀐 것만 다시 그리려고 구역마다 내용을 한 줄로 적어 견준다 */
  function sigNear() { let s = G.state + (G.swapOffer ? G.swapOffer.kind + G.swapOffer.out : ''); const L = G.nearLoot; if (L) for (const it of L) if (it && it.kind) s += '|' + it.kind + it.name + it.note + Math.round(it.dist || 0) + it.take + !!it.swap + (it.held ? it.id : ''); return s; }
  const sigAll = () => G.state + !!P.vehicle + G.ATT_ON + G.THROW_ON + '|' + P.weapons + P.cur + JSON.stringify(P.mode) + '|' + P.spare + '|' + JSON.stringify(P.att);
  const sigBag = (a) => (G.toolSig ? G.toolSig() : '') + a + '|' + (pooled() ? JSON.stringify(P.pool) : P.ammo) + ',' + P.meds + ',' + P.bandages + ',' + P.drinks + ',' + P.nades + ',' + P.smokes + ',' + P.flashes + ',' + P.fires + P.throwKind + (P.healT > 0 ? P.healKind : '');
  const sigGear = (a) => a + '|' + P.vestLv + ',' + Math.ceil(P.armor) + ',' + P.helmLv + ',' + Math.ceil(P.helm) + '|' + JSON.stringify(P.mags) + (pooled() ? JSON.stringify(P.pool) : '');
  function redraw(k, s, fn) {
    if (sig[k] === s) return false;
    sig[k] = s;
    const f = document.createDocumentFragment(), at = document.activeElement, it = at && box[k].contains(at) ? at.closest('.iv-it') : null, kk = it ? it.dataset.key : '', y = box[k].scrollTop;
    fn(f); box[k].replaceChildren(f); box[k].scrollTop = y;
    const h = find(hot); if (h) h.classList.add('hot'); else if (hot && box[k].dataset.had === hot) hot = '';
    if (kk) (find(kk) || root).focus({ preventScroll: true });
    return true;
  }
  function refresh() {
    const a = sigAll(), hp = Math.ceil(P.hp), z = document.getElementById('zoneTxt');
    const r1 = redraw('near', sigNear(), drawNear), r2 = redraw('bag', sigBag(a), drawBag), r3 = redraw('gear', sigGear(a), drawGear);
    H.txt(hpEl.b, String(hp)); H.pct(hpEl.u, P.hp); H.tog(hpEl.n, 'low', P.hp < 30);
    H.txt(zoneEl, z ? z.textContent : '');
    if (r1 || r2 || r3) tip();
  }
  function say(t) { H.keyed(live, t || HELP()); H.tog(live, 'on', !!t); sayT = t ? 4 : 0; }

  H.invSay = (t) => { if (G.invOpen && live) say(t); };

  /* ── 하는 일 ── */
  function act(d) {
    const a = d.a, b = d.b;
    if (d.act === 'use') { const on = G.healUse && G.healUse(a); say(on ? G.HEAL[a].name + ' 쓰는 중 · 달리거나 쏘면 멈춘다' : ''); }
    else if (d.act === 'tool') say(G.useTool(a) || (G.work ? G.work.name + ' · 그 자리에 서 있어야 한다' : ''));
    else if (d.act === 'pick') { P.throwKind = a; say('투척 · ' + THROWS.find((r) => r[0] === a)[1]); }
    else if (d.act === 'equip') { const i = P.weapons.indexOf(a); if (i >= 0) { G.setWeapon(i); say(wname(a) + ' 들기'); } }
    else if (d.act === 'fit' || d.act === 'fitTo') { const id = d.act === 'fit' ? a : b, w = d.act === 'fit' ? targetFor(id, true) : a; say(w && G.attFit(id, w) ? aname(id) + ' ▸ ' + wname(w) : '달 수 있는 총이 없다'); }
    else if (d.act === 'off') { const id = P.att[a] && P.att[a][b]; say(G.attOff(a, b) ? aname(id) + ' 떼었다' : '배낭이 가득해 뗄 수 없다 · 부품을 하나 버려야 한다'); }
    else if (d.act === 'take') { const n = G.lootName ? G.lootName(a) : a; say(G.pickItem(+b) ? n + ' 주웠다' : n + ' · 지금은 주울 수 없다'); }
    else if (d.act === 'swap') { const O = G.swapOffer; say(O && G.takeSwap() !== false ? O.name + ' ▸ ' + O.outName + ' 바꿨다' : '지금은 바꿀 수 없다'); }
    else return;
    if (G.audio && G.audio.ui) G.audio.ui('click');
    pressing = false; refresh();
  }
  function toss(d) {                                            // 버리기: 단추, X, 오른쪽 클릭, 근처 칸으로 끌기
    let t = '';
    if (d.from === 'near' || d.from === 'can') return;
    if (d.from === 'att') { const a = P.att[d.w], id = a && a[d.s]; if (id && put(id)) { a[d.s] = null; settle(d.w, d.s); t = aname(id); } }
    else t = drop(d.from === 'gear' ? d.a : d.from === 'bag' && d.a && pooled() && G.AMMO[d.a] ? H.AMK[d.a] : d.k);
    say(t ? t + ' 버렸다' : G.state !== 'play' ? '훈련장에서는 버릴 수 없다' : P.vehicle ? '차에서 내려야 버릴 수 있다' : d.from === 'gun' && !loose(d.w) ? '이 무기는 버릴 수 없다' : d.from === 'bag' && !COARSE && d.k === 'ammo' ? '탄약이 모자라다' : '여기에는 버릴 수 없다');
    if (t && G.audio && G.audio.ui) G.audio.ui('click');
    pressing = false; refresh();
  }
  /* 긴 총 두 자루의 칸을 맞바꾼다(1번과 2번) */
  function trade(a, b) {
    const i = P.weapons.indexOf(a), j = P.weapons.indexOf(b), hand = P.weapons[P.cur], was = G.slotWeapon ? G.slotWeapon(1) : '';
    if (i < 0 || j < 0 || i === j) return;
    P.weapons[i] = b; P.weapons[j] = a;
    if (G.slotWeapon && G.slotWeapon(1) === was) { P.weapons[i] = a; P.weapons[j] = b; say('지금은 칸을 바꿀 수 없다'); return; }
    P.cur = P.weapons.indexOf(hand); say(wname(a) + ' ↔ ' + wname(b)); refresh();
  }

  /* ── 끌어서 놓기 ── */
  const drag = { it: null, on: false, id: 0, x: 0, y: 0, timer: 0, list: null, over: null, ghost: null, end: -9e9 };
  function targets(d) {                                         // [놓을 곳, 하는 일 이름, 함수]. 안쪽(총)이 뒤에 온다
    const L = [], guns = root.querySelectorAll('.iv-gun[data-w]'), long = (w) => G.WEAPONS[w].slot === 'long';
    if (d.from === 'near') { if (d.act) for (const k of ['bag', 'gear']) L.push([sec[k], d.act === 'swap' ? '바꾸기' : '줍기', () => act(d)]); return L; }
    if (canDrop() && !(d.from === 'gun' && !loose(d.w))) L.push([sec.near, '버리기', () => toss(d)]);
    if (d.from === 'spare') for (const g of guns) { if (fits(d.k, g.dataset.w) && attOf(g.dataset.w)[G.ATT[d.k].slot] !== d.k) L.push([g, '달기', () => { say(G.attFit(d.k, g.dataset.w) ? aname(d.k) + ' ▸ ' + wname(g.dataset.w) : '달 수 없다'); refresh(); }]); }
    if (d.from === 'att') {
      L.push([sec.bag, '떼기', () => act({ act: 'off', a: d.w, b: d.s })]);
      for (const g of guns) { const w = g.dataset.w; if (w !== d.w && fits(d.k, w) && attOf(w)[d.s] !== d.k) L.push([g, '옮겨 달기', () => { if (P.spare.length < room4() && G.attOff(d.w, d.s) && G.attFit(d.k, w)) say(aname(d.k) + ' ▸ ' + wname(w)); else say('배낭이 가득해 옮길 수 없다'); refresh(); }]); }
    }
    if (d.from === 'gun' && G.slotWeapon && long(d.w)) for (const g of guns) if (g.dataset.w !== d.w && long(g.dataset.w)) L.push([g, '칸 바꾸기', () => trade(d.w, g.dataset.w)]);
    return L;
  }
  function dragStart() {
    const d = drag.it.dataset;
    drag.list = targets(d);
    if (!drag.list.length) { drag.it = null; return; }
    drag.on = true; root.classList.add('drag'); drag.it.classList.add('iv-src');
    for (const t of drag.list) t[0].classList.add('iv-tgt');
    drag.ghost = el('div', 'iv-ghost'); drag.ghost.append(icon(d.k), el('b', '', G.WEAPONS[d.k] ? wname(d.k) : G.ATT[d.k] ? aname(d.k) : (drag.it.querySelector('.iv-tx b') || {}).textContent || ''), el('i')); root.appendChild(drag.ghost);
    tip(); dragMove();
  }
  function dragMove() {
    drag.ghost.style.left = drag.x + 12 + 'px'; drag.ghost.style.top = drag.y + 10 + 'px';
    const at = document.elementFromPoint(drag.x, drag.y);
    let o = null;
    for (const t of drag.list) if (at && t[0].contains(at)) o = t;
    if (!o && at === root) o = drag.list.find((t) => t[0] === sec.near && t[1] === '버리기') || null;      // 판 바깥(경치)에 놓아도 버린다. 끌고 있는 이름표에 '▸ 버리기'가 뜬다
    if (o === drag.over) return;
    if (drag.over) drag.over[0].classList.remove('over');
    drag.over = o; if (o) o[0].classList.add('over');
    drag.ghost.lastChild.textContent = o ? '▸ ' + o[1] : '';
  }
  function dragEnd(ok) {
    clearTimeout(drag.timer);
    const o = drag.over, on = drag.on;
    if (on) {
      root.classList.remove('drag'); drag.ghost.remove(); drag.end = performance.now();
      for (const n of root.querySelectorAll('.iv-tgt,.iv-src')) n.classList.remove('iv-tgt', 'iv-src', 'over');
    }
    drag.it = drag.list = drag.over = drag.ghost = null; drag.on = false; pressing = false;
    if (on && ok && o) o[2]();
  }

  function build() {
    built = true;
    const st = el('style'); st.textContent = CSS; document.head.appendChild(st);
    root.id = 'inv'; root.hidden = true; root.tabIndex = -1;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', '배낭');
    const head = el('header', 'iv-head'), hp = el('span', 'iv-hp'), hb = el('b'), hi = el('i'), hu = el('u'), x = btn('', '배낭 닫기', 'close');
    live = el('p', 'iv-say'); live.setAttribute('role', 'status'); hi.appendChild(hu); hp.append(document.createTextNode('체력'), hi, hb); hp.firstChild.nodeValue = ''; hp.setAttribute('aria-label', '체력'); hpEl = { n: hp, b: hb, u: hu };
    zoneEl = el('span', 'iv-zone');
    if (!COARSE) x.append(el('kbd', '', key('bag')), document.createTextNode(' '));
    x.append(document.createTextNode('닫기'));
    head.append(el('h2', '', '배낭'), hp, zoneEl, live, x); root.appendChild(head);
    for (const s of [['near', '근처'], ['bag', '배낭'], ['gear', '장비']]) {
      const n = (sec[s[0]] = el('section', 'iv-sec iv-' + s[0])), h = el('h3', '', s[1]);
      h.id = 'iv-h-' + s[0]; n.setAttribute('aria-labelledby', h.id); h.appendChild((cnt[s[0]] = el('span')));
      box[s[0]] = el('div', 'iv-body'); n.append(h, box[s[0]]); root.appendChild(n);
    }
    tipEl = el('div', 'iv-tip'); tipEl.hidden = true; root.appendChild(tipEl);
    root.addEventListener('pointerdown', (e) => {               // 누르는 사이에 줄이 새로 그려져 눌림이 사라지지 않게 pressing을 켜 둔다
      pressing = true;
      const it = e.target.closest('.iv-it');
      if (!it || e.target.closest('.iv-b')) return;
      if (e.button === 2) { toss(it.dataset); return; }
      if (e.button !== 0) return;
      drag.it = it; drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; drag.x0 = e.clientX; drag.y0 = e.clientY; drag.touch = e.pointerType === 'touch';
      if (drag.touch) drag.timer = setTimeout(() => { if (drag.it && !drag.on) { setHot(drag.it, false); dragStart(); } }, 300);
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag.it || e.pointerId !== drag.id) return;
      drag.x = e.clientX; drag.y = e.clientY;
      if (drag.on) dragMove(); else if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 6) { if (drag.touch) { clearTimeout(drag.timer); drag.it = null; } else dragStart(); }
    });
    window.addEventListener('pointerup', (e) => { if (drag.it && e.pointerId === drag.id) dragEnd(true); pressing = false; });
    window.addEventListener('pointercancel', (e) => { if (drag.it && e.pointerId === drag.id) dragEnd(false); pressing = false; });
    root.addEventListener('touchmove', (e) => { if (drag.on) e.preventDefault(); }, { passive: false });
    root.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && !drag.on && performance.now() - movedAt < 400) setHot(e.target.closest('.iv-it'), true); });
    root.addEventListener('mousemove', (e) => { movedAt = performance.now(); if (!drag.on && !byMouse) setHot(e.target.closest('.iv-it'), true); });
    for (const k in box) box[k].addEventListener('scroll', () => { if (!tipEl.hidden) tip(); }, { passive: true });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    root.addEventListener('click', (e) => {
      if (performance.now() - drag.end < 60) return;                        // 끌어 놓은 뒤에 따라오는 클릭
      if (e.target === root) { G.toggleInv(false); return; }                // 빈 곳(경치)을 누르면 닫힌다
      const b = e.target.closest('.iv-b'), it = e.target.closest('.iv-it');
      if (b && b.dataset.act === 'close') { G.toggleInv(false); return; }
      if (e.detail > 0) root.focus({ preventScroll: true });                // 마우스로 누른 뒤에는 Space가 그 단추를 다시 누르지 않게
      if (!it) return;
      if (b) { if (!b.disabled) { if (b.dataset.act === 'drop') toss(it.dataset); else act(it.dataset); } return; }
      if (it.classList.contains('iv-slot') || it.classList.contains('tap')) act(it.dataset); else if (COARSE) setHot(it, false);      // 부품 자리는 자리 자체가 단추다. 터치로 줄을 누르면 카드를 보여 준다
    });
    const at = document.getElementById('pause');                            // 멈춤 메뉴보다는 아래에
    document.body.insertBefore(root, at && at.parentNode === document.body ? at : null);
  }

  G.toggleInv = function (on) {
    if (on === undefined) on = !G.invOpen;
    if (on === G.invOpen || (on && (!usable() || G.paused))) return;
    if (on) {
      if (!built) build();
      G.invOpen = true; P.trig = false;
      sig.near = sig.bag = sig.gear = ''; pressing = false; acc = 0; hot = ''; tipEl.hidden = true; say('');
      root.hidden = false; refresh(); root.focus({ preventScroll: true });
      if (document.pointerLockElement) document.exitPointerLock();
    } else {
      if (drag.it) dragEnd(false);
      G.invOpen = false; P.trig = false;
      if (root.contains(document.activeElement)) document.activeElement.blur();
      root.hidden = true;
      if ((G.state === 'play' || G.state === 'room') && P.alive && !G.inVR && !G.paused && !COARSE) G.lockPointer();
    }
    if (G.audio && G.audio.ui) G.audio.ui(on ? 'open' : 'close');
  };

  /* 자판: 위아래는 같은 구역의 줄, 좌우는 구역(총 안에서는 부품 자리)을 옮겨 다닌다 */
  const rowsOf = (k) => Array.from(box[k].querySelectorAll('.iv-it:not(.none)'));
  function go(it) { if (!it) return; it.focus({ preventScroll: true }); it.scrollIntoView({ block: 'nearest' }); setHot(it, false); }
  function move(dx, dy) {
    const at = find(hot), names = ['near', 'bag', 'gear'].filter((k) => rowsOf(k).length);
    if (!names.length) return;
    if (!at) { go(rowsOf(names.indexOf('bag') >= 0 ? 'bag' : names[0])[0]); return; }
    const k = names.find((n) => box[n].contains(at)), L = rowsOf(k), i = L.indexOf(at), r = at.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let best = null, bs = 1e9;
    const scan = (list, far, wd) => { for (const n of list) { if (n === at || n.contains(at) && dx) continue; const q = n.getBoundingClientRect(), x = q.left + q.width / 2 - cx, y = q.top + q.height / 2 - cy, along = dx ? x * dx : y * dy, off = dx ? Math.abs(y) : Math.abs(x); if (along < 4 && !at.contains(n)) continue; const s = Math.max(0, along) + off * (wd || (far ? 1 : 2.2)); if (s < bs) { bs = s; best = n; } } };
    if (dy) { scan(L, false, 0.7); if (!best) best = L[(i + dy + L.length) % L.length]; } else { scan(L, false); if (!best || bs > 260 * (H.rem() / 16) || (best.contains && !best.classList.contains('iv-slot') && !best.closest('.iv-two'))) { const j = names.indexOf(k) + dx; best = null; bs = 1e9; if (names[j]) scan(rowsOf(names[j]), true); } }
    go(best);
  }
  /* 다른 파일의 단축키보다 먼저 받는다. 걷기(WASD)·장전·무기 바꾸기·치료는 그대로 흘려보낸다 */
  window.addEventListener('keydown', (e) => {
    const c = e.code, bag = code('bag', 'KeyI');
    if (typing(e) || (e.ctrlKey && c === bag) || e.metaKey) return;
    const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (!G.invOpen) { if (c === bag && !e.repeat && !e.altKey && usable() && !G.paused && !G.wheelOpen) { eat(); G.toggleInv(true); } return; }
    const it = find(hot), slot = /^Digit([1-3])$/.exec(c);
    if (c === bag || c === 'Escape') { eat(); if (!e.repeat) { if (drag.on) dragEnd(false); else G.toggleInv(false); } }
    else if (c === 'KeyP') { G.paused = true; G.toggleInv(false); G.paused = false; }           // 닫기만 하고(마우스는 풀어 둔 채) 멈춤 메뉴로 넘긴다
    else if (c === 'Tab') { eat(); const L = root.querySelectorAll('.iv-it:not(.none)'), i = Array.prototype.indexOf.call(L, it); if (L.length) go(L[(i + (e.shiftKey ? -1 : 1) + L.length) % L.length]); }
    else if (/^Arrow/.test(c)) { eat(); move(c === 'ArrowLeft' ? -1 : c === 'ArrowRight' ? 1 : 0, c === 'ArrowUp' ? -1 : c === 'ArrowDown' ? 1 : 0); }
    else if (c === 'KeyX' || c === 'Delete') { eat(); if (it && !e.repeat) toss(it.dataset); }
    else if (it && slot && G.slotWeapon && (it.dataset.from === 'spare') && G.slotWeapon(+slot[1])) { eat(); const w = G.slotWeapon(+slot[1]); say(G.attFit(it.dataset.k, w) ? aname(it.dataset.k) + ' ▸ ' + wname(w) : wname(w) + '에는 달 수 없다'); refresh(); }      // 부품을 고른 채 1·2·3: 그 칸의 총에
    else if (c === code('throw', 'KeyT') || c === code('throwNext', 'KeyY') || c === code('ping', 'KeyV')) eat();      // 화면 너머로 던지지 않는다
    else if (c === code('use', 'KeyE') || c === 'Enter') { const b = document.activeElement; if (b && b.tagName === 'BUTTON' && root.contains(b) && c === 'Enter') { e.stopImmediatePropagation(); return; } eat(); if (it && !e.repeat) act(it.dataset); }
    else if (c === 'Space' && document.activeElement && document.activeElement.tagName === 'BUTTON' && root.contains(document.activeElement)) e.stopImmediatePropagation();
  }, true);

  for (const k of ['over', 'title', 'match']) G.on(k, () => { if (G.invOpen) G.toggleInv(false); });
  G.on('tick', (dt) => {
    if ((acc += dt) < 0.2) return;                                          // 1초에 다섯 번
    if (sayT > 0 && (sayT -= acc) <= 0 && live) say('');
    acc = 0;
    if (G.state === 'play' || G.state === 'room') newGuns();
    if (!G.invOpen) return;
    if (!usable()) G.toggleInv(false); else if (!pressing) refresh();
  });

  /* 터치: 화면 단추 하나 */
  const T = document.getElementById('touch');
  if (T) {
    const r = el('div', 'trow'), b = el('button', '', '배낭');
    b.type = 'button'; b.id = 'tInv'; b.setAttribute('aria-haspopup', 'dialog');
    b.addEventListener('click', () => G.toggleInv(true));
    r.appendChild(b); T.insertBefore(r, document.getElementById('tFire'));
  }
})();
