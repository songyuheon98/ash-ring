// 브라우저 탭 하나와 함께 뛸 손님들: 그림 없는 진짜 게임 화면(headless.js)을 켜서 갑판에 서 있다가, 출격하면 브라우저의 사람 둘레를 돌며 뛰고 쏜다.
//   node dev/guests.js [주소=http://127.0.0.1:8779/index.html] [사람 수=2] [초=240] [root=작업 폴더] [r=방 코드] [still] [boss]
//   still: 가만히 서 있는다 / boss: 손님이 먼저 출격시킨다(브라우저는 손님이 굴리는 판에 들어간다)
//   브라우저에서 js/nettest.js를 넣고 await netCompare() 하면 손님의 세계와 견준다
const path = require('path'), { open } = require('./headless.js'), A = process.argv.slice(2), val = (k) => (A.find((a) => a.startsWith(k + '=')) || '').slice(k.length + 1), nums = A.filter((a) => /^\d+$/.test(a)).map(Number);
const URL0 = A.find((a) => a.startsWith('http')) || 'http://127.0.0.1:8779/index.html', N = nums[0] || 2, SEC = nums[1] || 240, ROOT = val('root') ? path.resolve(val('root')) : path.resolve(__dirname, '..'), W = [];
function guest(i) {
  const w = open({ root: ROOT, url: URL0 + '#mute&k=g' + i + (val('r') ? '&r=' + val('r') : ''), store: {}, extra: ['js/nettest.js'] }), G = w.G;
  G.lockPointer = () => {}; G.profile.name = ['바람개비', '조약돌', '두루미', '감자'][i % 4]; G.net.name = G.profile.name; G.net.hello(); W.push(w); w.t = 0;
}
/* 하나씩 켠다: 게임을 읽는 동안 멈춘 틈에 앞 손님의 연결이 굳지 않게 한다 */
(function next(i) { if (i >= N) return; guest(i); const t = setInterval(() => { if (W[i].G.net.on) { clearInterval(t); next(i + 1); } }, 200); })(0);
const say = (s) => console.log(((performance.now() / 1000) | 0) + 's ' + s);
let was = '';
setInterval(() => {
  for (let i = 0; i < W.length; i++) {
    const w = W[i], G = w.G, P = G.player; if (!G.tick) continue;      // 얼굴 자료를 푸는 동안은 아직 없다
    try { w.G.tick(performance.now()); } catch (e) { say('오류 ' + String(e.stack || e).slice(0, 300)); }
    if (G.net.on && G.state === 'title' && !w.tried) { w.tried = 1; G.enterRoom(false); }
    if (G.state === 'room' && A.includes('boss') && i === 0 && G.others.filter((o) => o.room).length >= N) { if (!(w.t++ % 60) && !G.net.live) G.roomAct(); }
    if (G.state === 'room' && G.net.live && !G.net.wantJoin && !G.net.inMatch && !(w.j = (w.j || 0) + 1, w.j % 60)) G.roomAct();
    if (G.state !== 'play') continue;
    const o = G.others.find((p) => p.alive && !W.some((q) => q.G.net.id === p.id)); P.hp = 100;
    if (!o) continue;
    const t = performance.now() / 1000 + i * 2, a = A.includes('still') ? i * 1.5 + 0.8 : t * 0.7, r = 7 + i * 2, x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r;
    if (P.ride && !o.air && G.jumpShip) G.jumpShip(true);
    if (!P.ride && !o.air) { P.air = P.glide = P.deploy = false; P.vy = 0; G.placePlayer(x, z, Math.atan2(o.x - x, o.z - z)); P.air = P.glide = P.deploy = false; P.crouch = (t % 9) < 2; }
  }
  const s = W.map((w) => w.G.state + (w.G.net.isHost ? '*' : '') + w.G.others.length).join(' ');
  if (s !== was) { was = s; say(s); }
  for (const w of W) while (w.errs.length) say('오류 ' + w.G.net.id + ' ' + String(w.errs.shift()).slice(0, 300));
}, 33);
setTimeout(() => { for (const w of W) w.close(); say('끝'); process.exit(0); }, SEC * 1000);
