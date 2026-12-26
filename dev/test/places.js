/* 여섯 곳에 서서 사진을 찍는다 → shots/places.jpg */
await ld('boottest'); await bootTest({ ui: true }); play(false); alone(); const L = [];
const S = [['돌담 마을', 'village', [16, 30], 200, 'rifle'], ['항구', 'port', [-10, 34], 200, 'smg'], ['읍내', 'town', [4, 40], 190, 'rifle'], ['비행장', 'air', [30, 50], 220, 'dmr'], ['아파트 단지', 'apt', [30, 34], 225, 'rifle'], ['재오름 분화구', 'crater', [0, 60], 180, 'sniper']];
for (const [name, id, d, f, w] of S) { goTo(id, d, f * Math.PI / 180, w); step(30); L.push([name, snap(800, 450)]); }
const r = await pics(L, 2, 'places');
if (window.__errs.length) throw new Error(window.__errs.slice(0, 6).join('\n'));
return r + ' · 이름 붙은 장소 ' + G.POI.length + '곳';
