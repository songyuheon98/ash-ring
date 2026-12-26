/* 분대전 한 판을 끝까지 굴린다(나는 맞지 않는다). 30초마다 한 줄: 시각, 남은 사람, 단계, … */
await ld('dbg'); await ld('matchtest'); let r = '', n = 0; const t0 = performance.now();
do { r = await matchRun({ squad: true, secs: 960, more: n > 0 }); n++; } while (G.state === 'play' && performance.now() - t0 < 480000 && n < 60);
const errs = window.__errs || [], s = typeof r === 'string' ? r : JSON.stringify(r);
if (errs.length) throw new Error(errs.slice(0, 6).join('\n'));
if (G.matchT < 300) throw new Error('판이 너무 일찍 끝났다: ' + Math.round(G.matchT) + '초');
return '실제 ' + Math.round((performance.now() - t0) / 1000) + '초 동안 게임 시각 ' + Math.round(G.matchT) + '초까지\n' + s.slice(-1200);
