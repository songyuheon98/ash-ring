# 잿빛 고리 서버: 게임 파일과 멀티플레이 중계를 한 포트로 내보낸다.
#   python serve.py                          -> 이 PC의 Wi-Fi 주소, 8443번, HTTPS (퀘스트 3·다른 PC가 접속). 처음 한 번은 make_cert.py로 인증서를 만든다
#   python serve.py 127.0.0.1 8777 --plain   -> 인증서 없이 이 PC 안에서만 (개발용)
import asyncio, os, re, ssl, sys
from serve_quest import CERT, KEY, NOCERT, lan_ip
from relay import ws_session, MAXP

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALLOW = re.compile(r'^/(index[.]html|dev-xr[.]html|style[.]css|hud[.]css|js/[a-z0-9]+[.]js)?$')
TYPES = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8'}
MISSING = b'HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: keep-alive\r\n\r\n'
SHOTS = None                                   # 개발용(--plain으로 127.0.0.1에서만): 페이지가 보낸 렌더 화면을 shots/에 저장한다(창이 가려져 화면 캡처가 안 될 때. dbg.js save)
SHOT_NAME = re.compile(r'^[a-z0-9_-]{1,40}$')
HERE = ()                                      # 화면을 받을 때 믿는 주소: 이 PC의 이 서버가 내보낸 페이지뿐

async def save_shot(reader, writer, target, headers):
    q = dict(p.partition('=')[::2] for p in target.partition('?')[2].split('&') if p)
    name, n = q.get('n', ''), int(headers.get('content-length', '0') or 0)
    host, origin = headers.get('host', ''), headers.get('origin', '')
    if SHOTS is None or host not in HERE or (origin and origin.partition('//')[2] not in HERE) or not SHOT_NAME.match(name) or n <= 0 or n > (8 << 20):
        writer.write(b'HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n')
        return False
    body = await reader.readexactly(n)
    os.makedirs(SHOTS, exist_ok=True)
    with open(os.path.join(SHOTS, name + '.jpg'), 'wb') as f:
        f.write(body)
    writer.write(b'HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: keep-alive\r\n\r\nok')
    await writer.drain()
    return True

async def serve_file(writer, path):
    if not ALLOW.match(path):
        writer.write(MISSING)
        return
    rel = 'index.html' if path == '/' else path[1:]
    try:
        with open(os.path.join(ROOT, *rel.split('/')), 'rb') as f:
            body = f.read()
    except OSError:
        writer.write(MISSING)
        return
    kind = TYPES.get(os.path.splitext(rel)[1], 'application/octet-stream')
    head = 'HTTP/1.1 200 OK\r\nContent-Type: %s\r\nContent-Length: %d\r\nCache-Control: no-store\r\nConnection: keep-alive\r\n\r\n' % (kind, len(body))
    writer.write(head.encode() + body)
    await writer.drain()

async def handle(reader, writer):
    # 한 연결로 파일 여러 개를 이어서 보낸다(연결을 매번 새로 열면 브라우저 쪽 소켓이 모자랄 수 있다)
    try:
        while True:
            line = await asyncio.wait_for(reader.readline(), 30)
            if not line:
                break
            parts = line.decode('latin1').split()
            headers = {}
            while True:
                h = await asyncio.wait_for(reader.readline(), 15)
                if h in (b'\r\n', b'\n', b''):
                    break
                k, _, v = h.decode('latin1').partition(':')
                headers[k.strip().lower()] = v.strip()
            if len(parts) < 2:
                break
            path = parts[1].split('?')[0]
            if headers.get('upgrade', '').lower() == 'websocket' and path == '/ws':
                await ws_session(reader, writer, headers)
                break
            if parts[0] == 'POST' and path == '/shot':
                if not await save_shot(reader, writer, parts[1], headers):
                    break
                continue
            await serve_file(writer, path)
            if headers.get('connection', '').lower() == 'close':
                break
    except (asyncio.TimeoutError, asyncio.IncompleteReadError, ConnectionError, OSError, ValueError, ssl.SSLError):
        pass
    finally:
        try:
            writer.close()
        except Exception:
            pass

async def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    plain = '--plain' in sys.argv
    host = args[0] if args else lan_ip()
    port = int(args[1]) if len(args) > 1 else 8443
    ctx = None
    if plain and host in ('127.0.0.1', 'localhost'):
        global SHOTS, HERE
        SHOTS = os.path.join(ROOT, 'shots')
        HERE = ('127.0.0.1:%d' % port, 'localhost:%d' % port)
    if not plain:
        if not (os.path.exists(CERT) and os.path.exists(KEY)):
            sys.exit(NOCERT)
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ctx.load_cert_chain(CERT, KEY)
    server = await asyncio.start_server(handle, host, port, ssl=ctx)
    print('잿빛 고리 서버가 켜졌습니다(멀티플레이 포함, 최대 %d명). 끄려면 Ctrl+C.' % MAXP)
    print('접속 주소:  %s://%s:%d/' % ('http' if plain else 'https', host, port))
    if not plain:
        print('처음 열면 인증서 경고가 뜹니다. "고급" -> "계속 진행"을 누르세요.')
    sys.stdout.flush()
    async with server:
        await server.serve_forever()

if __name__ == '__main__':
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
