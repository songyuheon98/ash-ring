/* 잿빛 고리 · warm — 시작할 때 셰이더를 한꺼번에 나란히 만든다.
   three.js는 셰이더를 하나 만들 때마다 끝나기를 기다린다(백 개면 십몇 초). 그래서 먼저 한 번 훑으며 모두 맡겨 놓기만 하고(헛걸음),
   그래픽 드라이버가 여러 갈래로 만드는 동안 화면은 멈추지 않는다. 다 되면 다시 훑으며 이미 만들어진 것을 그대로 건넨다.
   G.warm(다 되면 부를 함수, 진행을 알릴 함수(몇 개, 모두)) */
(function () {
  'use strict';
  const G = window.G;
  G.warm = function (done, say, part) {                         // part: 켠 다음에 따로 만들 작은 장면. 있으면 그 재질만 만들고, 그려 보지는 않는다
    const R = G.renderer, scene = part || G.scene, cam = G.camera, gl = R.getContext(), ext = gl.getExtension('KHR_parallel_shader_compile'), t0 = performance.now();
    /* 셰이더마다 오류 기록을 물으면 다 만들어질 때까지 멈춘다. 만드는 중(내 컴퓨터에서 시험할 때)에만 묻는다 */
    if (!/^(localhost|127\.)/.test(location.hostname) || /prod/.test(location.hash)) R.debug.checkShaderErrors = false;
    /* 발자국과 바퀴 자국은 처음 찍힐 때 만들어진다: 섬 밖 먼 곳에 하나씩 찍어 미리 만들어 둔다 */
    const pr = G.printable;
    if (pr) { G.printable = () => true; try { if (G.footprint) G.footprint(9000, 9000, 0, true); if (G.tireMark) G.tireMark(9000, 9000, 0); } catch (e) { G.warmErr = String((e && e.message) || e); } G.printable = pr; }
    /* 깨진 유리 조각도 첫 창이 깨질 때 만들어졌다(그 순간 셰이더를 새로 만드느라 화면이 멈췄다): 섬 밖 바다 밑에 한 번 쏟아 둔다 */
    if (!part) try { if (G.shards) G.shards({ ax: true, a: 9000, b: 9001, f: 9000, y0: -50, y1: -49 }, 9000, -50, 9000, 0, 1); } catch (e) { G.warmErr = String((e && e.message) || e); }
    const own = {}, made = [], W = (G[part ? 'warmedLate' : 'warmed'] = { n: 0, dry: 0, wait: 0, bind: 0, draw: 0, redo: 0 });
    const patch = (n, f) => { own[n] = Object.prototype.hasOwnProperty.call(gl, n) ? gl[n] : null; const o = gl[n].bind(gl); gl[n] = f(o); };
    const unpatch = () => { for (const n in own) { if (own[n]) gl[n] = own[n]; else delete gl[n]; delete own[n]; } };
    /* 모양 없이 재질만 달린 것(묶음)은 compile이 읽다가 멈추므로 잠깐 떼어 둔다. 기다리는 사이에 누가 접속하면 캐릭터가 늘어나므로 그때그때 다시 찾는다 */
    const compile = () => {
      const loose = []; scene.traverse((o) => { if (o.material && !o.geometry) loose.push([o, o.material]); });
      for (const q of loose) q[0].material = undefined;
      try { R.compile(scene, cam); } finally { for (const q of loose) q[0].material = q[1]; }
    };
    const each = (fn) => { const S = new Set(); scene.traverse((o) => { if (o.material && o.geometry) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => S.add(m)); }); S.forEach(fn); };

    function finish() {
      unpatch(); if (part) { done(); return; }
      const t = performance.now();
      /* 모양과 그림도 미리 그래픽 칩에 올려 둔다: 숨겨 둔 것까지 모두 켜서 작은 그림판에 한 번 그리고 되돌린다(처음 보이는 순간 끊기지 않게).
         그림판은 화면과 같은 셰이더를 쓰게 한다(isXRRenderTarget): 안 그러면 쓰지도 않을 셰이더를 백 개 더 만든다 */
      try {
        const hid = [], cull = [], rt = new THREE.WebGLRenderTarget(16, 16, { encoding: THREE.sRGBEncoding }); rt.isXRRenderTarget = true; rt.texture.internalFormat = 'RGBA8';
        scene.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true; } if (o.frustumCulled) { cull.push(o); o.frustumCulled = false; } });
        R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null);
        for (const o of hid) o.visible = false;
        for (const o of cull) o.frustumCulled = true;
        rt.dispose();
      } catch (e) { W.err = String((e && e.message) || e); R.setRenderTarget(null); }
      W.draw = Math.round(performance.now() - t); G.warmMs = Math.round(t - t0); G.warmDrawMs = W.draw;
      done();
    }
    function plain(e) { W.err = String((e && e.message) || e); unpatch(); try { compile(); } catch (x) { W.err += ' / ' + x; } finish(); }

    /* 1. 헛걸음: 프로그램을 모두 맡긴다. 기다리게 만드는 물음에는 빈 답을 준다 */
    try {
      let cur = null; const shaders = new Map();
      patch('createProgram', (o) => () => { cur = { p: o(), src: [], at: [] }; made.push(cur); return cur.p; });
      patch('shaderSource', (o) => (s, t) => { shaders.set(s, t); o(s, t); });
      patch('attachShader', (o) => (p, s) => { cur.src.push(shaders.get(s)); o(p, s); });
      patch('bindAttribLocation', (o) => (p, i, n) => { cur.at.push(i + n); o(p, i, n); });
      patch('getProgramParameter', (o) => (p, e) => (e === gl.ACTIVE_UNIFORMS || e === gl.ACTIVE_ATTRIBUTES ? 0 : e === gl.LINK_STATUS || e === gl.VALIDATE_STATUS ? true : o(p, e)));
      patch('getProgramInfoLog', () => () => ''); patch('getShaderInfoLog', () => () => ''); patch('getShaderParameter', () => () => true); patch('deleteProgram', () => () => {});
      compile(); unpatch();
    } catch (e) { plain(e); return; }
    W.n = made.length; W.dry = Math.round(performance.now() - t0);

    /* 3. 빈칸 채우기: 헛걸음 때 빈 답을 준 '값 자리 목록'만 다시 물어 채워 넣는다. 재질을 처음부터 다시 훑지 않아 훨씬 짧다 */
    function refill() {
      const P = R.info.programs, props = R.properties; if (!P || !P.length || !props) return false;
      const C = P[0].getUniforms().constructor; if (typeof C.seqWithValue !== 'function') return false;
      const mine = new Set(made.map((m) => m.p));             // 이번에 맡긴 것만 다시 묻는다: 나중에 하나씩 만들 때(skins.js) 셰이더 수백 개를 모두 물으면 첫 화면이 1초쯤 멈춘다
      for (const p of P) { if (!mine.has(p.program)) continue; const U = p.getUniforms(), f = new C(gl, p.program); if (!f.seq || !f.map) return false; U.seq = f.seq; U.map = f.map; }
      each((m) => { const q = props.get(m); if (q.currentProgram && q.uniforms) q.uniformsList = C.seqWithValue(q.currentProgram.getUniforms().seq, q.uniforms); });
      return true;
    }
    /* 채우기가 안 되면(three.js가 바뀌었을 때) 재질을 비우고 만들어 둔 것을 차례대로 건넨다. 내용이 다르면 그 자리에서 다시 만든다 */
    function bind() {
      const t1 = performance.now(); W.wait = Math.round(t1 - t0) - W.dry;
      try { if (refill()) { W.bind = Math.round(performance.now() - t1); finish(); return; } } catch (e) { W.refill = String((e && e.message) || e); }
      try {
        patch('deleteProgram', () => () => {}); each((m) => m.dispose()); unpatch();
        let i = 0, cur = null; const fake = new Set();
        const real = { cs: gl.createShader.bind(gl), ss: gl.shaderSource.bind(gl), co: gl.compileShader.bind(gl), at: gl.attachShader.bind(gl), dt: gl.detachShader.bind(gl), li: gl.linkProgram.bind(gl), ba: gl.bindAttribLocation.bind(gl), as: gl.getAttachedShaders.bind(gl) };
        patch('createProgram', (o) => () => { const m = made[i++]; cur = { m: m, p: m ? m.p : o(), sh: [], at: [] }; return cur.p; });
        patch('createShader', () => (type) => { const s = { type: type, src: '' }; fake.add(s); return s; });
        patch('shaderSource', () => (s, t) => { s.src = t; }); patch('compileShader', () => () => {}); patch('attachShader', () => (p, s) => { cur.sh.push(s); });
        patch('bindAttribLocation', () => (p, n, name) => { cur.at.push([n, name]); }); patch('deleteShader', (o) => (s) => { if (!fake.has(s)) o(s); });
        patch('getShaderParameter', (o) => (s, e) => (fake.has(s) ? true : o(s, e))); patch('getShaderInfoLog', (o) => (s) => (fake.has(s) ? '' : o(s)));
        patch('linkProgram', () => (p) => {
          const m = cur.m;
          if (m && m.src.length === cur.sh.length && m.src.every((t, k) => t === cur.sh[k].src) && m.at.join() === cur.at.map((a) => a[0] + a[1]).join()) return;
          W.redo++; for (const s of (m ? real.as(p) || [] : [])) real.dt(p, s);
          for (const s of cur.sh) { const x = real.cs(s.type); real.ss(x, s.src); real.co(x); real.at(p, x); }
          for (const a of cur.at) real.ba(p, a[0], a[1]);
          real.li(p);
        });
        compile();
        W.bind = Math.round(performance.now() - t1);
      } catch (e) { plain(e); return; }
      finish();
    }
    /* 2. 기다림: 다 만들어질 때까지 몇 개나 끝났는지만 가볍게 묻는다 */
    if (!ext) { bind(); return; }
    let left = made.slice(), last = performance.now();
    (function wait() {
      const n = left.length; left = left.filter((m) => !gl.getProgramParameter(m.p, ext.COMPLETION_STATUS_KHR));
      if (left.length !== n) last = performance.now();
      if (say) say(made.length - left.length, made.length);
      /* 셰이더는 다른 실이 만든다. 그동안 노는 본 실로 곧 나올 사람들의 옷·장비·머리 틀을 미리 짓는다(pmpeople.js): 판이 시작된 뒤에 지을 것이 남지 않는다 */
      if (left.length && performance.now() - last < 20000) { try { if (G.PP && G.PP.idle && G.AV && G.AV.all) G.PP.idle(G.isQuest ? 12 : 24, G.AV.all); } catch (e) { console.error('warm 미리 짓기', e); } setTimeout(wait, 4); } else bind();
    })();
  };
})();
