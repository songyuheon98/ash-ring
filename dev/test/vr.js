/* 가짜 헤드셋으로 VR 판을 돌린다: 대기실 → 비행선 → 하늘 → 다섯 장소. 두 눈을 한 번에 그린 것과 따로 그린 것이 같은지, 그리는 양은 얼마인지 본다.
   node dev/run.mjs dev/test/vr.js --hash=mute-quest-pump --timeout=420 */
await ld('vrtest'); const R = G.renderer, gl = R.getContext(), F = G.fastDraw, P = G.player, out = [];
    window.__noDraw = async (n) => { const f = R.render; R.render = () => {}; for (let i = 0; i < n; i++) { __pump(1); if (i % 200 === 0) await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); }); } R.render = f; };
    window.__stand = (id, dx, dz, f) => { const p = G.POI.find((q) => q.id === id); G.placePlayer(p.x + dx, p.z + dz, f || 0); Object.assign(P, { air: false, glide: false, deploy: false, jet: false, thrust: false, vx: 0, vy: 0, vz: 0, hp: 100 }); };
    window.__pair = (name) => {
      const f = R.render; let res = null;
      R.render = function (s, c) {
        const xr = R.xr.enabled && R.xr.isPresenting && s === G.scene;
        if (!xr || res) return f.call(R, s, c);
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, grab = (pair, on) => { F.pair = pair; F.on = on; f.call(R, s, c); const b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return [b, R.info.render.calls, F.two, Math.round(R.info.render.triangles)]; };
        const a = grab(false, false), b = grab(true, true), b2 = grab(true, true), d = (p, q) => { let m = 0, n = 0, l = 0, r = 0; for (let i = 0; i < p.length; i++) { const e = Math.abs(p[i] - q[i]); if (e > m) m = e; if (e > 8) { n++; if ((i >> 2) % w < w / 2) l++; else r++; } } return [m, n, l, r]; };
        let lum = 0; for (let i = 0; i < b[0].length; i += 400) lum += b[0][i]; F.pair = true; F.on = true;
        res = { size: [w, h], off_on: d(a[0], b[0]), on_on: d(b[0], b2[0]), calls: [a[1], b[1]], tris: [a[3], b[3]], two: b[2], lum: Math.round(lum / (b[0].length / 400)), err: gl.getError() };
      };
      __pump(1); R.render = f; out.push(name + ' ' + G.state + ' ' + JSON.stringify(res));
    };
    __pump(2);
    await vr.enter(); window.xrDevice.stereoEnabled = true; await vr.wait(1500); { const c = R.xr.getCamera().cameras; out.push('views ' + c.map((q) => [q.viewport.x, q.viewport.y, q.viewport.z, q.viewport.w].join(',')).join(' | ')); } __pair('menu');
    G.opt.squad = false; G.startSolo(); await vr.wait(3000); __pair('ship');
    await vr.press('right', 'a-button', 200); await vr.wait(6000); __pair('air');
    let n = 0; while (G.matchT < 100 && n < 9000) { await __noDraw(300); n += 300; P.hp = 100; }
    for (const [id, dx, dz, f] of [['village', 6, 10, 2.4], ['port', 0, 0, 1], ['town', 0, 10, 3], ['air', 0, 0, 0], ['apt', 5, 5, 2]]) { __stand(id, dx, dz, f); await vr.wait(1200); P.hp = 100; __pair(id); }
    
/* VR에서 차림을 바꿔도 멈추지 않는가 */
const P0 = G.profile.look.slice(); let ok = 0; for (let k = 0; k < 6; k++) { G.profile.look[8] = (k * 5) % G.LOOKS.outfit.length; G.profile.look[5] = 4 + k * 4; for (const f of (G.EV && G.EV.look) || []) f(); if (G.profileChanged) G.profileChanged(); else if (G.saveProfile) G.saveProfile(); await vr.wait(300); ok++; } G.profile.look = P0;
out.push('look changes ' + ok);
if (vr.errs.length) throw new Error(JSON.stringify(vr.errs.slice(0, 6)));
const bad = out.filter((l) => /"err":[1-9]/.test(l)); if (bad.length) throw new Error('WebGL 오류: ' + bad.join('\n'));
return out.join('\n');
