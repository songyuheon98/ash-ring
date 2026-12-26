/* 모든 시험을 돌린다: node dev/test/all.mjs [fast] [--jobs=3]   (fast: 온 판과 VR은 뺀다)
   서버는 알아서 켜고 끈다. 시험끼리는 서로 기대지 않아서 한꺼번에 셋씩 돌린다(메모리가 모자라면 --jobs=1). 사진은 shots/에 남는다 */
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = dirname(dirname(dirname(fileURLToPath(import.meta.url)))), A = process.argv.slice(2), PORT = 8778, URL0 = 'http://127.0.0.1:' + PORT + '/', JOBS = Number((A.find((a) => a.startsWith('--jobs=')) || '').slice(7)) || 3;
const T = [['match', 'mute'], ['vr', 'mute-quest-pump'], ['people', 'mute-quest'], ['people', 'mute'], ['roofs', 'mute'], ['places', 'mute'], ['boot', 'mute']].filter((t) => !A.includes('fast') || !/match|vr/.test(t[0]));      // 오래 걸리는 것부터
const srv = spawn(process.platform === 'win32' ? 'python' : 'python3', ['-X', 'utf8', join(ROOT, 'dev', 'serve.py'), '127.0.0.1', String(PORT), '--plain'], { stdio: 'ignore' }); let up = false;
for (let i = 0; i < 50 && !up; i++) { await new Promise((r) => setTimeout(r, 200)); try { up = (await fetch(URL0)).ok; } catch {} }
if (!up) { console.log('서버를 켜지 못했다(파이썬 3.8 이상이 있어야 한다)'); srv.kill(); process.exit(2); }
let bad = 0;
const run = ([f, h]) => new Promise((done) => {
  const t = Date.now(), c = spawn(process.execPath, [join(ROOT, 'dev', 'run.mjs'), join(ROOT, 'dev', 'test', f + '.js'), '--hash=' + h, '--timeout=560', '--url=' + URL0]); let s = ''; c.stdout.on('data', (d) => { s += d; }); c.stderr.on('data', (d) => { s += d; });
  c.on('close', (code) => { if (code) bad++; console.log((code ? '실패  ' : '통과  ') + f + ' (' + h + ', ' + Math.round((Date.now() - t) / 1000) + '초)\n' + s.trim().split('\n').slice(0, code ? 20 : 3).map((l) => '      ' + l.slice(0, 260)).join('\n')); done(); });
});
await Promise.all(Array.from({ length: JOBS }, async () => { while (T.length) await run(T.shift()); }));
srv.kill(); console.log(bad ? '\n실패 ' + bad + '건' : '\n모두 통과'); process.exit(bad ? 1 : 0);
