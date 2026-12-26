/* 게임이 오류 없이 켜져 대기실까지 가는가 */
const errs = window.__errs || [];
if (G.state !== 'title') throw new Error('대기실이 아니다: ' + G.state);
if (errs.length) throw new Error(errs.slice(0, 6).join('\n'));
return '대기실까지 열렸다. 셰이더 준비 ' + Math.round(G.warmMs) + ' ms';
