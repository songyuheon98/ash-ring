# 잿빛 고리를 퀘스트 3 브라우저에서 열 수 있게 HTTPS로 내보낸다.
#   python serve_quest.py            -> 이 PC의 내부망(Wi-Fi) 주소 하나에만 연다
#   python serve_quest.py 주소 포트  -> 주소와 포트를 직접 정한다
# 게임 파일(index.html, style.css, js/*.js)만 내보내고 그 밖의 파일은 보여 주지 않는다.
import http.server, ipaddress, os, re, socket, ssl, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CERT = os.path.join(ROOT, 'dev', 'cert.pem')
KEY = os.path.join(ROOT, 'dev', 'key.pem')
NOCERT = '인증서가 없다. 먼저 만든다: python -X utf8 dev/make_cert.py'
ALLOW = re.compile(r'^/(index[.]html|style[.]css|hud[.]css|js/[a-z0-9]+[.]js)?$')

def lan_ip():
    # 같은 공유기에 물린 주소를 고른다: Wi-Fi 어댑터 우선, 그다음 끝이 .1이 아닌 내부망 주소(.1은 대개 가상 어댑터)
    found = []
    try:
        ps = os.path.join(os.environ.get('SystemRoot', 'C:/Windows'), 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
        out = subprocess.check_output([ps, '-NoProfile', '-Command',
            "Get-NetIPAddress -AddressFamily IPv4 | ForEach-Object { $_.IPAddress + '|' + $_.InterfaceAlias }"], timeout=20)
        for line in out.decode('utf-8', 'ignore').splitlines():
            if '|' in line:
                ip, alias = line.strip().split('|', 1)
                found.append((ip, alias.lower()))
    except Exception:
        pass
    if not found:
        found = [(i[4][0], '') for i in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)]
    ok = []
    for ip, alias in found:
        a = ipaddress.ip_address(ip)
        if a.is_private and not a.is_link_local and not a.is_loopback:
            ok.append((ip, alias))
    wifi = [ip for ip, alias in ok if 'wi-fi' in alias or 'wlan' in alias]
    real = [ip for ip, alias in ok if not ip.endswith('.1')]
    return (wifi or real or [ip for ip, alias in ok] or ['127.0.0.1'])[0]

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)
    def send_head(self):                       # GET과 HEAD가 모두 여기를 지난다
        if not ALLOW.match(self.path.split('?')[0]):
            self.send_error(404)
            return None
        return super().send_head()
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def log_message(self, fmt, *args):
        pass

def main():
    host = sys.argv[1] if len(sys.argv) > 1 else lan_ip()
    port = int(sys.argv[2]) if len(sys.argv) > 2 else 8443
    if not (os.path.exists(CERT) and os.path.exists(KEY)):
        sys.exit(NOCERT)
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(CERT, KEY)
    httpd = http.server.ThreadingHTTPServer((host, port), Handler)
    httpd.socket = ctx.wrap_socket(httpd.socket, server_side=True)
    print('잿빛 고리 서버가 켜졌습니다. 끄려면 Ctrl+C.')
    print('퀘스트 3 브라우저 주소창에 입력:  https://%s:%d/' % (host, port))
    print('처음 열면 인증서 경고가 뜹니다. "고급" -> "계속 진행"을 누르세요.')
    sys.stdout.flush()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass

if __name__ == '__main__':
    main()
