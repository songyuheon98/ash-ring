# page.html(뼈대 없는 원본)을 감싸 두 파일을 만든다
#   index.html  : 헤드셋·로컬 서버용 완성본
#   dev-xr.html : 개발 시험용. 퀘스트 3 에뮬레이터(IWER)를 먼저 넣어 PC 브라우저에서 VR 코드를 돌려 본다
import io, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lines = io.open(os.path.join(root, 'page.html'), encoding='utf-8').read().splitlines()
is_head = lambda l: l.startswith(('<meta', '<title', '<link'))
head = '\n'.join(l for l in lines if is_head(l))
body = '\n'.join(l for l in lines if not is_head(l))
# 주소에 #pump가 있으면 화면 갱신 신호(requestAnimationFrame)를 손으로 넘긴다: 브라우저 창이 가려져 프레임이 오지 않을 때도
# window.__pump(프레임 수)로 VR 세션을 굴릴 수 있다(예: dev-xr.html#mute-pump)
PUMP = ('<script>if (/pump/i.test(location.hash)) (function () { var q = [], id = 0, now = performance.now();'
        ' performance.now = function () { return now; };'      # 시계도 프레임에 맞춰 간다(프레임 하나에 16.7 ms): 에뮬레이터가 이 시계로 프레임 시각을 매긴다
        ' window.requestAnimationFrame = function (cb) { q.push([++id, cb]); return id; };'
        ' window.cancelAnimationFrame = function (i) { q = q.filter(function (x) { return x[0] !== i; }); };'
        ' window.__pump = function (n, dt) { for (var k = 0; k < (n || 1); k++) { var run = q; q = []; now += dt || 16.7; for (var j = 0; j < run.length; j++) run[j][1](now); } return q.length; }; })();</script>\n')
# 주소에 #quest가 있으면 헤드셋 브라우저인 척한다: 가벼운 표(G.isQuest)로 도는 모습과 삼각형 수를 PC에서 본다(예: dev-xr.html#mute-quest)
QUEST = ('<script>if (/quest/i.test(location.hash)) Object.defineProperty(navigator, "userAgent", { value: navigator.userAgent + " OculusBrowser/38.0 Quest 3S", configurable: true });</script>\n')
EMU = (QUEST + PUMP + '<script src="https://cdn.jsdelivr.net/npm/iwer@2.0.1/build/iwer.min.js"></script>\n'
       '<script>if (!/studio/.test(location.hash) || /quest/i.test(location.hash)) { window.xrDevice = new IWER.XRDevice(IWER.metaQuest3); xrDevice.installRuntime(); }</script>\n')
def write(name, extra):
    out = '<!doctype html>\n<html lang="ko">\n<head>\n' + head + '\n</head>\n<body>\n' + body.replace('<script src="https://cdnjs', extra + '<script src="https://cdnjs', 1) + '\n</body>\n</html>\n'
    io.open(os.path.join(root, name), 'w', encoding='utf-8', newline='\n').write(out)
    print(name, len(out))
# 사람만 보는 스튜디오(주소에 studio, 개발용)는 dev-xr.html에만 있다: main.js 대신 studio.js를 싣고, 준비 함수의 주인을 알 수 있게 G.on을 감싼다. 게임의 파일(page.html, index.html, js)에는 한 줄도 들어가지 않는다
STU = ('<script>if (/studio/.test(location.hash)) (function () { var EV = (G.EV = {}), on = G.on; G.on = function (k, fn) { (EV[k] = EV[k] || []).push(fn); fn.at = (document.currentScript || {}).src; on(k, fn); }; })();</script>')
CORE, MAIN = '<script src="js/core.js"></script>', '<script src="js/main.js"></script>'
assert body.count(CORE) == 1 and body.count(MAIN) == 1
write('index.html', '')
body = body.replace(CORE, CORE + STU).replace(MAIN, """<script>document.write('<script src="js/' + (/studio/.test(location.hash) ? 'studio' : 'main') + '.js"><\\/script>');</script>""")
write('dev-xr.html', EMU)
