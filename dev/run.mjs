/* 창 없는 크롬으로 게임을 열고, 그 안에서 시험 스크립트를 돌린다. 소리는 늘 꺼져 있다.
     먼저 개발 서버를 켠다:  python -X utf8 dev/serve.py 127.0.0.1 8777 --plain
     node dev/run.mjs dev/test/boot.js [--page=index.html] [--hash=mute] [--size=1280x720] [--timeout=300] [--url=http://localhost:8777/] [--shot=화면.jpg] [--log]
   스크립트는 페이지 안에서 도는 async 함수의 몸통이다. 마지막에 return 한 값이 찍히고, console.error와 페이지 오류도 함께 찍힌다. --shot은 끝난 뒤의 화면(메뉴까지)을 사진으로 남긴다.
   Node 22 이상, 추가 설치 없음. 크롬이 다른 자리에 있으면 환경 변수 CHROME에 실행 파일의 자리를 적는다 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const A = process.argv.slice(2), opt = Object.fromEntries(A.filter((a) => a.startsWith('--')).map((a) => { const [k, ...v] = a.slice(2).split('='); return [k, v.length ? v.join('=') : true]; })), [file] = A.filter((a) => !a.startsWith('--'));
if (!file) { console.log('node dev/run.mjs <스크립트.js> [--page=index.html] [--hash=mute] [--size=1280x720] [--timeout=300] [--url=http://localhost:8777/]'); process.exit(2); }
const hash = opt.hash || 'mute'; if (!/mute/.test(hash)) { console.log('hash에는 mute가 있어야 한다(시험하는 동안 소리가 나지 않게)'); process.exit(2); }
const base = String(opt.url || 'http://localhost:8777/').replace(/\/?$/, '/'), page = opt.page || (/studio|quest/.test(hash) ? 'dev-xr.html' : 'index.html');      // 스튜디오와 가짜 헤드셋은 dev-xr.html에만 있다
const url = base + page + '?r=' + Date.now() + '#' + hash, [W, H] = String(opt.size || '1280x720').split('x').map(Number), LIM = Number(opt.timeout || 300) * 1000;
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => p && existsSync(p));
if (!exe) { console.log('크롬을 찾지 못했다. 환경 변수 CHROME에 실행 파일의 자리를 적어 준다'); process.exit(2); }
try { const r = await fetch(base + 'index.html'); if (!r.ok) throw new Error(r.status); } catch (e) { console.log(base + ' 에 서버가 없다. 먼저 켠다: python -X utf8 dev/serve.py 127.0.0.1 8777 --plain'); process.exit(2); }
const dir = mkdtempSync(join(tmpdir(), 'ashring-')), gpu = process.platform === 'win32' ? ['--use-angle=d3d11'] : [];
const ch = spawn(exe, ['--headless=new', '--mute-audio', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-component-update', '--disk-cache-size=1048576', '--disable-background-networking', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', ...gpu, '--enable-gpu', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--window-size=' + W + ',' + H, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
let done = false, gone = false; ch.on('exit', () => { gone = true; });
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const end = async (c) => {                                   // 크롬이 다 닫힌 뒤에 임시 프로필을 지운다
  if (done) return; done = true; for (let i = 0; i < 10 && !gone; i++) await nap(150); try { ch.kill(); } catch {}
  for (let i = 0; i < 20; i++) { try { rmSync(dir, { recursive: true, force: true }); if (!existsSync(dir)) break; } catch {} await nap(300); } process.exit(c); };
const kill = setTimeout(() => { console.log('시간 초과 ' + LIM / 1000 + '초'); end(1); }, LIM);
const ws = await new Promise((r, j) => { let b = ''; ch.stderr.on('data', (d) => { b += d; const m = b.match(/ws:\/\/[^\s]+/); if (m) r(m[0]); }); ch.on('exit', () => j(new Error('크롬이 닫혔다 ' + b.slice(0, 300)))); });
const tab = (await (await fetch('http://127.0.0.1:' + new URL(ws).port + '/json')).json()).find((t) => t.type === 'page'), S = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => S.addEventListener('open', r)); let id = 0; const wait = new Map(), logs = [];
S.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id); return; }
  if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || (m.params.type === 'log' && opt.log))) logs.push(m.params.type + ' ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 600));
  if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 600));
  if (m.method === 'Inspector.targetCrashed') { console.log('페이지가 죽었다'); end(1); } });
const cmd = (method, params = {}) => new Promise((r) => { const n = ++id; wait.set(n, r); S.send(JSON.stringify({ id: n, method, params })); });
const ev = async (code) => { const m = await cmd('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true, userGesture: true }); if (m.error) return { err: m.error.message }; const d = m.result.exceptionDetails; return d ? { err: d.exception?.description || d.text } : { v: m.result.result.value }; };
await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Inspector.enable'); await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
const t0 = Date.now(); await cmd('Page.navigate', { url });
const LD = "window.ld = window.ld || ((f) => new Promise((r, j) => { const s = document.createElement('script'); s.src = 'js/' + f + '.js?' + Date.now(); s.onload = r; s.onerror = () => j(new Error('no ' + f)); document.head.appendChild(s); }));";
const ready = /studio/.test(hash) ? '!!(window.ST && ST.on)' : '!!(window.G && G.tick && G.warmMs !== undefined)';
for (;;) { await nap(150); const r = await ev(ready); if (r.v || done || Date.now() - t0 > LIM) break; }
const tl = Date.now() - t0, r = await ev('(async () => { ' + LD + '\n' + readFileSync(file, 'utf8') + '\n})()');
if (opt.shot) { const c = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 88 }); if (c.result) writeFileSync(String(opt.shot), Buffer.from(c.result.data, 'base64')); }
console.log('여는 데 ' + tl + ' ms, 모두 ' + (Date.now() - t0) + ' ms'); if (r.err) console.log('오류: ' + r.err); if (r.v !== undefined) console.log(typeof r.v === 'string' ? r.v : JSON.stringify(r.v)); if (logs.length) console.log('--- 콘솔 ---\n' + [...new Set(logs)].slice(0, 20).join('\n'));
clearTimeout(kill); S.send(JSON.stringify({ id: ++id, method: 'Browser.close' })); end(r.err || logs.some((l) => l.startsWith('EXC')) ? 1 : 0); await new Promise(() => {});
