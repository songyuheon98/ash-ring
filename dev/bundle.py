# 배포용 묶음: python -X utf8 dev/bundle.py 만들폴더
#   index.html의 script 태그 차례대로 js 파일을 몇 덩어리(js/b1.js …)로 이어 붙인다. 파일 수백 개를 하나씩 받는 것보다 헤드셋에서 빨리 뜬다.
#   자기 파일을 다시 불러 쓰는 것(document.currentScript: 소리를 뒷방에서 만드는 foley.js, foley2.js, doorsnd.js)은 따로 둔다. 원본은 그대로다.
import io, os, re, shutil, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.abspath(sys.argv[1]); MAX = 1100000
rd = lambda p: io.open(p, encoding='utf-8', newline='').read().replace('\r\n', '\n')
html = rd(os.path.join(ROOT, 'index.html')); ANY = re.compile(r'<script\b[^>]*>.*?</script>', re.S); TAG = re.compile(r'<script src="js/([a-z0-9]+)\.js"></script>$')
parts = [(m.start(), m.end(), m.group(0)) for m in ANY.finditer(html)]
names = [TAG.match(p[2]).group(1) for p in parts if TAG.match(p[2])]; assert len(names) == len(set(names)), 'doubled tags'
if os.path.isdir(os.path.join(OUT, 'js')): shutil.rmtree(os.path.join(OUT, 'js'))
os.makedirs(os.path.join(OUT, 'js'))
seq, cur, size = [], [], 0
def flush():
    global cur, size
    if cur: seq.append(('b%d' % (1 + sum(1 for s in seq if s[1])), cur)); cur, size = [], 0
for a, z, t in parts:
    m = TAG.match(t)
    if not m: flush(); seq.append((t, False)); continue                 # 밖에서 받는 것(three.js)과 페이지 안의 짧은 글은 그 차례에 그대로 둔다
    n = m.group(1); s = rd(os.path.join(ROOT, 'js', n + '.js'))
    if 'document.currentScript' in s: flush(); seq.append((n, None)); shutil.copyfile(os.path.join(ROOT, 'js', n + '.js'), os.path.join(OUT, 'js', n + '.js')); continue
    b = len(s.encode('utf-8'))
    if cur and size + b > MAX: flush()
    assert re.match(r'(\s|/\*.*?\*/|//[^\n]*\n)*(\(|window\.)', s, re.S), n + ': starts with something that cannot be joined'
    # 한 파일이 불러오다 실패해도 나머지는 돌아야 한다(따로 있을 때와 같게)
    cur.append('/* ' + n + '.js */\ntry {\n' + s.rstrip() + '\n} catch (e) { setTimeout(function () { throw e; }); }\n'); size += b
flush()
for n, c in seq:
    if c: io.open(os.path.join(OUT, 'js', n + '.js'), 'w', encoding='utf-8', newline='\n').write('\n'.join(c))
gap = ''.join(html[parts[k][1]:parts[k + 1][0]] for k in range(len(parts) - 1)); assert not gap.strip(), 'something between the script tags: ' + gap.strip()[:80]
tags = '\n'.join(n if c is False else '<script src="js/%s.js"></script>' % n for n, c in seq)
io.open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8', newline='\n').write(html[:parts[0][0]] + tags + html[parts[-1][1]:])
for f in ('style.css', 'hud.css', 'THIRD_PARTY_NOTICES.md'):       # 바깥에서 가져온 것의 저작권 표시는 묶음에도 함께 간다
    if os.path.exists(os.path.join(ROOT, f)): shutil.copyfile(os.path.join(ROOT, f), os.path.join(OUT, f))
print(len(names), 'files ->', ' '.join('%s(%d KB)' % (n, os.path.getsize(os.path.join(OUT, 'js', n + '.js')) // 1024) if c is not False else '[' + n[:60] + ']' for n, c in seq))
