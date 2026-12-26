# 헤드셋이나 다른 PC가 접속할 때 쓸 인증서를 만든다(dev/cert.pem, dev/key.pem).
#   python -X utf8 dev/make_cert.py               -> 이 PC의 내부망(Wi-Fi) 주소로
#   python -X utf8 dev/make_cert.py 192.0.2.10    -> 주소를 직접 정해서
#   python -X utf8 dev/make_cert.py --again       -> 있던 것을 버리고 새로(주소가 바뀌었을 때)
# openssl이 있어야 한다(윈도우에서는 깃을 깔면 함께 들어 있다).
# 두 파일은 만든 PC에만 둔다. 개인 키(key.pem)는 누구에게도 주지 않고 저장소에도 올리지 않는다(.gitignore에 적어 두었다).
import ipaddress, os, shutil, subprocess, sys, tempfile
from serve_quest import CERT, KEY, lan_ip

def find():                                    # openssl의 자리: PATH, 아니면 깃이 깔린 폴더
    p = shutil.which('openssl')
    g = shutil.which('git')
    if not p and g:
        top = os.path.dirname(os.path.dirname(os.path.realpath(g)))
        for r in (top, os.path.dirname(top)):
            for q in ('usr/bin/openssl.exe', 'mingw64/bin/openssl.exe'):
                if not p and os.path.exists(os.path.join(r, *q.split('/'))):
                    p = os.path.join(r, *q.split('/'))
    return p

def main():
    again = '--again' in sys.argv[1:]
    addr = [a for a in sys.argv[1:] if a != '--again']
    try:
        ip = str(ipaddress.ip_address(addr[0])) if addr else lan_ip()
    except ValueError:
        sys.exit('주소가 아니다: %s (예: 192.0.2.10)' % addr[0])
    exe = find()
    if not exe:
        sys.exit('openssl을 찾지 못했다. 깃(git-scm.com)이나 openssl을 깔고 다시 해 본다.')
    if os.path.exists(KEY) and not again:
        sys.exit('인증서가 이미 있다. 새로 만들려면 --again을 붙인다.')
    cnf = ('[req]\ndistinguished_name = dn\nx509_extensions = ext\nprompt = no\n[dn]\nCN = ash-ring\n'
           '[ext]\nsubjectAltName = IP:%s, IP:127.0.0.1, DNS:localhost\nbasicConstraints = critical, CA:FALSE\nextendedKeyUsage = serverAuth\n' % ip)
    fd, tmp = tempfile.mkstemp('.cnf')
    try:
        with os.fdopen(fd, 'w') as f:
            f.write(cnf)
        subprocess.check_output([exe, 'req', '-x509', '-newkey', 'rsa:2048', '-sha256', '-nodes', '-days', '825', '-keyout', KEY, '-out', CERT, '-config', tmp], stderr=subprocess.STDOUT)
    except subprocess.CalledProcessError as e:
        sys.exit(e.output.decode('utf-8', 'replace'))
    finally:
        os.remove(tmp)
    print('만들었다: dev/cert.pem, dev/key.pem (주소 %s, 825일 동안). 이제 python -X utf8 dev/serve.py 로 서버를 켠다.' % ip)

if __name__ == '__main__':
    main()
