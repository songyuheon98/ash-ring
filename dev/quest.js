// 헤드셋(메타 퀘스트) 브라우저에 떠 있는 게임 페이지를 PC에서 들여다보는 도구. USB로 연결하고 아래를 먼저 해 둔다:
//   adb reverse tcp:8777 tcp:8777                              (헤드셋의 localhost:8777 -> PC 개발 서버)
//   adb forward tcp:9222 localabstract:chrome_devtools_remote  (헤드셋 브라우저의 개발자 도구 통로)
// 쓰는 법: node quest.js pages | eval "<식>" | watch <초> | reload     (Node 22 이상, 추가 설치 없음)
const PORT = process.env.QUEST_PORT || 9222, cmd = process.argv[2] || 'pages', arg = process.argv[3] || '';

async function pages() {
  const r = await fetch('http://127.0.0.1:' + PORT + '/json');
  return (await r.json()).filter((p) => p.type === 'page');
}
function open(url) {
  return new Promise((res, rej) => {
    const ws = new WebSocket(url), wait = new Map(), on = [];
    let id = 0;
    ws.onopen = () => res({
      send: (method, params) => new Promise((ok, no) => { const i = ++id; wait.set(i, [ok, no]); ws.send(JSON.stringify({ id: i, method, params: params || {} })); }),
      on: (fn) => on.push(fn), close: () => ws.close()
    });
    ws.onerror = (e) => rej(new Error('연결 실패: ' + (e.message || url)));
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && wait.has(m.id)) { const [ok, no] = wait.get(m.id); wait.delete(m.id); if (m.error) no(new Error(m.error.message)); else ok(m.result); }
      else for (const fn of on) fn(m);
    };
  });
}
(async () => {
  const list = await pages();
  if (cmd === 'pages') { list.forEach((p, i) => console.log(i, p.id, p.url, '|', p.title)); if (!list.length) console.log('(열린 페이지 없음)'); return; }
  if (cmd === 'close') { const p = list[+arg]; if (p) { await fetch('http://127.0.0.1:' + PORT + '/json/close/' + p.id); console.log('closed', arg, p.url); } return; }   // 탭 닫기(번호는 pages에 나온 순서)
  const page = process.env.QUEST_PAGE ? list[+process.env.QUEST_PAGE] : list.find((p) => /:8777\//.test(p.url)) || list[0];   // QUEST_PAGE=번호로 탭을 고를 수 있다
  if (!page) { console.log('게임 페이지를 찾지 못했다'); process.exit(1); }
  const c = await open(page.webSocketDebuggerUrl);
  if (cmd === 'eval' || cmd === 'act') {                       // act: 사람이 누른 것처럼 실행한다(VR 시작처럼 사용자 동작이 필요한 일)
    const r = await c.send('Runtime.evaluate', { expression: arg, returnByValue: true, awaitPromise: true, userGesture: cmd === 'act' });
    console.log(r.exceptionDetails ? 'EXCEPTION ' + JSON.stringify(r.exceptionDetails.exception || r.exceptionDetails.text) : typeof r.result.value === 'string' ? r.result.value : JSON.stringify(r.result.value));
  } else if (cmd === 'reload') { await c.send('Page.reload', { ignoreCache: true }); console.log('reloaded', page.url); }
  else if (cmd === 'watch') {
    c.on((m) => {
      if (m.method === 'Runtime.consoleAPICalled') console.log('[' + m.params.type + ']', m.params.args.map((a) => a.value !== undefined ? a.value : a.description).join(' '));
      else if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; console.log('[exception]', (d.exception && d.exception.description) || d.text, d.url ? d.url.split('/').pop() + ':' + d.lineNumber : ''); }
      else if (m.method === 'Log.entryAdded') console.log('[log:' + m.params.entry.level + ']', m.params.entry.text, m.params.entry.url || '');
    });
    await c.send('Runtime.enable'); await c.send('Log.enable');
    await new Promise((r) => setTimeout(r, (+arg || 10) * 1000));
  }
  c.close();
})().catch((e) => { console.log('ERROR', e.message); process.exit(1); });
