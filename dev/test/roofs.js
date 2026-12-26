/* 건물 지붕에 높은 데서 떨어져 본다: 하나도 뚫고 들어가면 안 된다 */
await ld('boottest'); await bootTest({ ui: true }); const P = G.player, list = []; let n = 0;
play(false); alone();
const step50 = (k) => { let t = window.__t0 || performance.now(); for (let i = 0; i < k; i++) { t += 50; G.tick(t); } window.__t0 = t; };
const rd = G.renderer.render, dr = G.draw; G.renderer.render = () => {}; G.draw = null;
for (let i = 0; i < G.blds.length && n < 70; i += 5) {
  const b = G.blds[i], x = (b.x0 + b.x1) / 2 + 0.4, z = (b.z0 + b.z1) / 2 + 0.3, top = G.standAt(x, z, 999);
  if (!(top - G.heightAt(x, z) > 2.4)) continue;
  n++; goTo(x, z, 0, 'rifle', top + 26); Object.assign(P, { air: true, glide: false, deploy: false, vy: -21, vx: 0, vz: 0 }); G.rig.position.y = P.y = top + 26; step50(50);
  if (P.y < top - 0.8) list.push([Math.round(x), Math.round(z), +(P.y - top).toFixed(2)]);
  P.hp = 100; if (G.state !== 'play') { play(false); alone(); }
}
G.renderer.render = rd; G.draw = dr;
if (list.length) throw new Error('지붕을 뚫었다: ' + JSON.stringify(list.slice(0, 8)));
if (window.__errs.length) throw new Error(window.__errs.slice(0, 6).join('\n'));
return '건물 ' + G.blds.length + '채 가운데 ' + n + '채의 지붕에 떨어져 보았다. 뚫은 곳 0';
