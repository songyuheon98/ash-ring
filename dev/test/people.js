/* 마을 한복판에 봇 여섯을 세우고 무리 사진(shots/people_all.jpg)과 얼굴 사진(shots/people_face.jpg)을 찍는다. 그리는 양이 정해 둔 한도 안인가 */
await ld('boottest'); await bootTest(); const Q = !!G.isQuest, NAME = Q ? 'people_quest' : 'people', P = G.player, wait = (ms) => new Promise((r) => setTimeout(r, ms)), MAX = Q ? { calls: 130, tris: 200000 } : { calls: 260, tris: 600000 };
play(false); G.setSky(0); step(5); const V = G.POI.find((p) => p.id === 'village'); goTo(V.x - 2, V.z + 4, 0, 'rifle'); step(10);
const bs = G.bots.slice(0, 6), e = [P.hx, P.hz], at = (j) => [e[0] - 2.4 + j * 0.96, e[1] - 3.4 - (j % 2) * 0.7];
bs.forEach((b) => { b.drop = b.ride = b.air = b.fall = false; b.hp = 100; b.stun = 9; b._t = 1; });
const hold = () => { bs.forEach((b, j) => { const [x, z] = at(j), w = Math.atan2(e[0] - x, e[1] - z); b.x = x; b.z = z; b.y = G.heightAt(x, z); b.vx = b.vz = 0; b.yaw = b.face = b.dir = b.aimYaw = w; b.stun = 9; if (b.av) b.av.root.rotation.y = w; }); P.hp = 100; };
for (let k = 0; k < (Q ? 420 : 110); k++) { hold(); step(1); if (k % 8 === 0) await wait(Q ? 30 : 60); }
look(e[0], G.heightAt(e[0], e[1] - 4) + 1.35, e[1] - 4); for (let k = 0; k < 40; k++) { hold(); step(1); await wait(25); }
hold(); for (const b of bs) b.av.root.updateMatrixWorld(true);
const inf = G.renderer.info.render, all = snap(1280, 720), calls = inf.calls, tris = inf.triangles, M = []; await pics([['무리', all]], 1, NAME + '_all');
for (const b of bs) {
  const av = b.av, h = new THREE.Vector3().copy(av.T.hed).applyMatrix4(av.root.matrixWorld), q = av.root.rotation.y + 0.35;
  cam2.aspect = 1; cam2.fov = 17; cam2.position.set(h.x + Math.sin(q) * 1.5, h.y + 0.1, h.z + Math.cos(q) * 1.5); cam2.lookAt(h.x, h.y + 0.05, h.z); cam2.updateProjectionMatrix(); cam2.updateMatrixWorld(); G.draw(G.scene, cam2);
  const o = document.createElement('canvas'), c = G.renderer.domElement; o.width = o.height = 560; o.getContext('2d').drawImage(c, 0, 0, c.width, c.height, 0, 0, 560, 560); M.push(['얼굴 ' + av.look.face, o]);
}
await pics(M, 3, NAME + '_face');
if (window.__errs.length) throw new Error(window.__errs.slice(0, 6).join('\n'));
if (calls > MAX.calls || tris > MAX.tris) throw new Error('한도를 넘었다: 그리기 ' + calls + '회(한도 ' + MAX.calls + '), 삼각형 ' + tris + '개(한도 ' + MAX.tris + ')');
return (Q ? '헤드셋 표' : 'PC 표') + ': 그리기 ' + calls + '회, 삼각형 ' + tris + '개, 얼굴 그림 ' + JSON.stringify(G.PFR.mapStat ? G.PFR.mapStat() : 0);
