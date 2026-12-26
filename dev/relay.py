# 잿빛 고리 멀티플레이 중계(WebSocket, 표준 라이브러리만 사용). 판정은 하지 않는다. 하는 일은 넷이다.
#   1. 같은 방에 있는 사람들 사이에서 메시지를 전한다(방 코드가 없으면 열린 방 하나를 같이 쓴다).
#   2. 자리 메시지(s, B)는 받는 사람마다 거리에 맞춰 솎고 1초에 서른 번까지 한 덩어리(S)로 묶어 보낸다.
#   3. 판을 굴리는 방장이 끊기거나 멈추면(1.2초) 판 안의 다른 사람에게 바로 넘긴다.
#   4. 판 도중에 끊긴 사람의 자리를 60초 동안 비워 둔다. 같은 열쇠로 돌아오면 같은 번호를 돌려준다.
import asyncio, base64, hashlib, json, re, struct, sys, time

GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'
VER = 3               # 메시지 규약의 판 번호(net.js의 N.VER와 같아야 한 방에 모인다)
MAXP = 64             # 서버 전체에서 받는 사람 수
MAXMSG = 1 << 18      # 메시지 하나의 최대 크기
KEEP = 60.0           # 끊긴 사람의 자리를 비워 두는 시간(초). 헤드셋에서 새로 고치면 다시 여는 데만 30초 가까이 걸린다. js/net4.js의 HOLD와 같은 값
STALL = 1.2           # 방장에게서 이만큼 소식이 없으면 넘긴다(초)
rooms = {}            # 방 열쇠(코드/판 번호) -> Room
state = {'next': 1, 'task': None}

ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
VAL = {c: i for i, c in enumerate(ALPHA)}
PACKED = re.compile(r'^[A-Za-z0-9_-]+$')
CODE = re.compile(r'^[A-Z0-9]{1,8}$')
# 자리 한 줄의 길이: 첫 글자 여섯 비트(1 온전한 줄, 2 높이, 4 고개, 8 상태, 16 차, 32 체력)로 정해진다(net2.js와 같다)
LEN = [(13 if m & 1 else 8 + (2 if m & 2 else 0)) + (1 if m & 4 else 0) + (3 if m & 8 else 0) + (12 if m & 16 else 0) + (2 if m & 32 else 0) for m in range(64)]
# 서버만 하는 말. 접속한 화면이 이런 말을 보내면 버린다(고장 난 화면 하나가 남의 방장·번호·사람 목록을 바꾸지 못하게)
SERVER_ONLY = {'rv', 'welcome', 'join', 'leave', 'host', 'full', 'ver', 'away', 'rejoin', 'S'}
# 판 밖(개인 대기실)의 사람도 들어야 하는 말. 나머지는 판 안에서 나온 것이면 판 안의 사람에게만 간다
TO_ALL = {'name', 'start', 'end', 'dead', 'won', 'live', 'nohost', 'seat', 'rm', 'count', 'hi', 'left', 'in'}


class Peer:
    def __init__(self, pid, writer):
        self.id, self.w = pid, writer
        self.name, self.look, self.lv, self.v, self.key = '플레이어 %d' % pid, None, 1, 1, ''
        self.room = None
        self.deck = self.inm = self.alive = self.hid = False
        self.x = self.z = 0.0          # 몸이 있는 자리
        self.vx = self.vz = 0.0        # 보고 있는 자리(관전할 때는 몸과 다르다)
        self.vt = 0.0
        self.foc, self.fob, self.ft = (), (), 0.0
        self.n, self.st = 0, 0.0        # st: 이때까지는 갑판의 늦은 자리를 버린다
        self.out, self.outb, self.k = [], [], ''
        self.gone = None
        self.last = time.monotonic()
        self.tok, self.tokb = 600.0, 600000.0
        self.drops = 0
        self.hi = False                 # 인사(hi)를 받았다

    def card(self):
        return {'id': self.id, 'name': self.name, 'look': self.look, 'lv': self.lv, 'v': self.v, 'away': 1 if self.gone else 0}


class Room:
    def __init__(self, code, ver):
        self.code, self.ver, self.peers = code, ver, {}
        self.host, self.live, self.hb, self.timer, self.fl = None, False, 0.0, None, 0.0
        self.bots, self.bt, self.bn = {}, '', 0          # 봇마다 마지막 온전한 줄의 자리
        self.gave = 0.0                                  # 방장이 '넘기겠다'고 한 때


def frame(payload, op=1):
    n = len(payload)
    if n < 126:
        head = bytes([0x80 | op, n])
    elif n < 65536:
        head = bytes([0x80 | op, 126]) + struct.pack('>H', n)
    else:
        head = bytes([0x80 | op, 127]) + struct.pack('>Q', n)
    return head + payload


def pack(obj):
    return frame(json.dumps(obj, separators=(',', ':'), ensure_ascii=False, allow_nan=False).encode('utf-8'))


def push(p, data):
    w = p.w
    if w is None or p.gone:
        return
    try:
        if w.transport.get_write_buffer_size() > (1 << 20):      # 너무 밀린 접속은 끊는다
            w.close()
        else:
            w.write(data)
    except Exception:
        pass


def broadcast(room, obj, skip=None, only=None):
    data = pack(obj)
    for pid, p in list(room.peers.items()):
        if pid != skip and (only is None or only(p)):
            push(p, data)


def log(text):
    print(text)
    sys.stdout.flush()


# ---- 자리 메시지 ----
def tier(d2):                      # 거리에 따라 몇 번에 한 번 보내는가(0이면 온전한 줄만)
    return 1 if d2 < 22500 else 2 if d2 < 90000 else 4 if d2 < 360000 else 0


def flush(room):
    room.timer = None
    room.fl = time.monotonic()
    for p in room.peers.values():
        if not p.out and not p.outb:
            continue
        s = '{"t":"S"'
        if p.out:
            s += ',"a":"' + ''.join(p.out) + '"'
            p.out = []
        if p.outb:
            s += ',"h":"' + room.bt + '","b":"' + ''.join(p.outb) + '"'
            p.outb = []
        push(p, frame((s + '}').encode('ascii')))


def later(room):
    if room.timer is None:
        # 앞서 보낸 지 충분히 지났으면 바로 보낸다. 사람이 많을 때만 모인다: 적을 때 기다리게 하면 그만큼 늦고 들쭉날쭉해 보인다
        n, loop = len(room.peers), asyncio.get_event_loop()
        wait = (0.004 if n <= 6 else 0.016 if n <= 16 else 0.03) - (time.monotonic() - room.fl)
        room.timer = loop.call_later(wait, flush, room) if wait > 0.002 else loop.call_soon(flush, room)


def relay_state(me, d):
    p, f, q, room = d.get('p'), d.get('f', 0), d.get('q'), me.room
    try:
        x, z = float(p[0]), float(p[2])
        if not (-1e5 < x < 1e5 and -1e5 < z < 1e5):
            return
        me.x, me.z = x, z
        mask = VAL[q[2]]
        if len(q) != 2 + LEN[mask] or not PACKED.match(q):
            return
    except (TypeError, ValueError, IndexError, KeyError, OverflowError):
        return
    f = f if isinstance(f, int) else 0
    if f & 16 and me.inm and time.monotonic() < me.st:      # 출격 알림과 엇갈려 온 갑판의 마지막 자리: 버린다
        return
    fresh = me.inm and me.alive and time.monotonic() < me.st      # 막 출격했다: 갑판을 떠나며 보낸 빈 줄 때문에 '쓰러진 사람'으로 치지 않는다(이때 끊겨도 자리를 지킨다)
    me.deck, me.alive, me.hid = bool(f & 16), bool(f & 4) or fresh, bool(f & 16384)
    me.inm = not me.deck
    me.n += 1
    n, key, now = me.n, mask & 1, time.monotonic()
    line = ALPHA[(me.id >> 6) & 63] + ALPHA[me.id & 63] + q
    if key:
        me.k = line                      # 마지막 온전한 줄: 새로 온 사람에게 바로 준다
    for r in room.peers.values():
        if r is me or r.gone or r.hid:
            continue
        if me.deck:                          # 갑판: 갑판에 있는 사람에게는 모두, 개인 대기실에서 내려다보는 사람에게는 드물게
            if r.inm or not (r.deck or key or n % 3 == 0):
                continue
        else:
            if not r.inm and r.id != room.host:
                continue
            if not key and r.id != room.host:
                if r.vt < now:
                    r.vx, r.vz = r.x, r.z
                k = tier((r.vx - x) ** 2 + (r.vz - z) ** 2)
                if k != 1 and r.ft > now and me.id in r.foc:
                    k = 1
                if k == 0 or n % k:
                    continue
        r.out.append(line)
    later(room)


def relay_bots(me, d):
    """방장이 보낸 봇들의 자리: 줄마다 갈라서 받는 사람에게 가까운 것만 자주 보낸다."""
    room, a, h = me.room, d.get('a'), d.get('h')
    if not isinstance(a, str) or not isinstance(h, str) or len(h) != 2 or not PACKED.match(h) or (a and not PACKED.match(a)):
        return
    room.hb = time.monotonic()
    if any(p.outb for p in room.peers.values()):      # 앞 덩어리가 아직 안 나갔으면 먼저 보낸다(시각이 다르다)
        if room.timer:
            room.timer.cancel()
        flush(room)
    rows, i, n = [], 0, len(a)
    while i < n:
        m = VAL[a[i + 1]] if i + 1 < n else 0
        j = i + 1 + LEN[m]
        if j > n:
            return
        b = VAL[a[i]]
        if m & 1:
            room.bots[b] = (((VAL[a[i + 3]] << 12) | (VAL[a[i + 4]] << 6) | VAL[a[i + 5]]) / 64.0 - 2048, ((VAL[a[i + 6]] << 12) | (VAL[a[i + 7]] << 6) | VAL[a[i + 8]]) / 64.0 - 2048)
        rows.append((b, m & 1, a[i:j]))
        i = j
    room.bt, now = h, time.monotonic()
    room.bn += 1
    c = room.bn
    for r in room.peers.values():
        if r is me or r.gone or r.hid or not r.inm:
            continue
        if r.vt < now:
            r.vx, r.vz = r.x, r.z
        fob = r.fob if r.ft > now else ()
        for b, key, line in rows:
            if not key:
                q = room.bots.get(b)
                if q is None:
                    continue
                k = tier((r.vx - q[0]) ** 2 + (r.vz - q[1]) ** 2)
                if k != 1 and b in fob:
                    k = 1
                if k == 0 or (c + b) % k:
                    continue
            r.outb.append(line)
    later(room)


# ---- 방장 ----
def fit(room, skip=None):
    """판을 이어 굴릴 수 있는 사람: 판 안에 있고, 화면이 켜져 있고, 방금까지 소식이 있던 사람. 살아서 뛰는 사람이 먼저다."""
    now = time.monotonic()
    c = [p for p in room.peers.values() if p is not skip and not p.gone and p.inm and not p.hid and now - p.last < 1.6]
    return min(c, key=lambda p: (not p.alive, p.id)) if c else None


def set_host(room, p):
    room.host, room.hb = (p.id if p else None), time.monotonic()
    if p:
        broadcast(room, {'t': 'host', 'id': p.id})


def new_host(room):
    p = fit(room) if room.live else None
    if p is None:
        c = [q for q in room.peers.values() if not q.gone]
        p = min(c, key=lambda q: (q.hid, q.id)) if c else None
    set_host(room, p)


# ---- 들고 나기 ----
def free_id():
    used = {i for r in rooms.values() for i in r.peers}
    while True:
        i = state['next']
        state['next'] = i % 4000 + 1
        if i not in used:
            return i


def room_for(code, ver):
    k = '%s/%d' % (code, ver)
    if k not in rooms:
        rooms[k] = Room(code, ver)
    return rooms[k]


def enter(me, code, back=False):
    room = room_for(code, me.v)
    if not back and room.peers and all(p.gone for p in room.peers.values()):      # 모두 끊긴 채 남은 판: 새로 온 사람에게는 빈 방이다
        for p in room.peers.values():
            p.room = None
        room.peers.clear()
        room.live, room.host, room.bots = False, None, {}
    me.room = room
    room.peers[me.id] = me
    if room.host is None or room.host not in room.peers:
        set_host(room, me)
    elif back and room.host == me.id and room.live and fit(room, me):      # 방장이 끊겼다 돌아왔다: 그사이의 판은 다른 사람이 굴린다
        set_host(room, fit(room, me))
    m = {'t': 'welcome', 'id': me.id, 'host': room.host, 'rv': VER, 'room': code, 'live': 1 if room.live else 0, 're': 1 if back else 0,
         'now': int(time.monotonic() * 1000), 'peers': [p.card() for p in room.peers.values() if p is not me]}
    if me.v < VER:                       # 예전 판의 화면이 열려 있다: 사람 이름 자리로 새로고침을 권한다
        m['peers'].append({'id': 0, 'name': '새로고침하세요(새 판)', 'look': None, 'lv': 1})
    push(me, pack(m))
    asyncio.get_running_loop().call_later(8, tell_ver, me, room)      # 섬을 짓느라 인사가 늦은 화면을 예전 판으로 잘못 알리지 않게 조금 두고 본다
    if back:
        broadcast(room, {'t': 'rejoin', 'id': me.id}, me.id)
    else:
        broadcast(room, dict(me.card(), t='join'), me.id)
    log('%s %s [%s] (%d명)' % ('~' if back else '+', me.name, code or '열린 방', len(room.peers)))


def tell_ver(me, room):
    if me.room is not room or me.gone:
        return
    others = [r for r in rooms.values() if r is not room and r.code == room.code and r.peers]
    if others:
        push(me, pack({'t': 'ver', 'n': sum(len(r.peers) for r in others)}))
        for r in others:
            broadcast(r, {'t': 'ver', 'n': len(room.peers)})


def leave(me, why='-'):
    room = me.room
    if room is None or room.peers.get(me.id) is not me:
        return
    del room.peers[me.id]
    me.room = None
    broadcast(room, {'t': 'leave', 'id': me.id})
    if room.host == me.id:
        new_host(room)
    if not room.peers:
        if room.timer:
            room.timer.cancel()
        rooms.pop('%s/%d' % (room.code, room.ver), None)
        for r in rooms.values():                 # 다른 판의 화면이 모두 떠났다: 새로고침 안내를 거둔다
            if r.code == room.code and room.ver != r.ver:
                broadcast(r, {'t': 'ver', 'n': 0})
    log('%s %s (%d명)' % (why, me.name, len(room.peers)))


def dropped(me):
    """접속이 끊겼다. 판 안에서 뛰던 사람이면 자리를 60초 비워 둔다."""
    room = me.room
    if room is None:
        return
    if room.live and me.inm and me.alive and me.key and len(room.peers) > 1:
        me.gone, me.w = time.monotonic(), None
        me.out, me.outb = [], []
        broadcast(room, {'t': 'away', 'id': me.id}, me.id)
        p = fit(room, me) if room.host == me.id else None
        if p:                            # 이어받을 사람이 없으면 방장 자리도 비워 두고 기다린다
            set_host(room, p)
        log('? %s 끊김, %d초 기다린다' % (me.name, KEEP))
    else:
        leave(me)


async def watch():
    """멈춘 방장을 찾아 넘기고, 돌아오지 않는 사람의 자리를 치운다."""
    last = time.monotonic()
    while True:
        await asyncio.sleep(0.25)
        now = time.monotonic()
        held, last = now - last - 0.25, now
        for room in list(rooms.values()):
            if held > 0.2:               # 이 서버가 멈칫했다(컴퓨터가 바쁘다): 와 있는 소식을 아직 못 읽었을 뿐이니 방장이 멈춘 것으로 치지 않는다
                room.hb += held
                continue
            for p in list(room.peers.values()):
                if p.gone and now - p.gone > KEEP:
                    leave(p, 'x')
            if room.live and room.host is not None and now - room.hb > STALL:
                h = room.peers.get(room.host)
                p = fit(room, h)
                if p is not None:
                    log('! 방장 %s 멈춤 → %s' % (h.name if h else '?', p.name))
                    set_host(room, p)


# ---- 웹소켓 ----
async def read_text(reader, writer):
    while True:
        h = await reader.readexactly(2)
        op, n = h[0] & 0x0F, h[1] & 0x7F
        if n == 126:
            n = struct.unpack('>H', await reader.readexactly(2))[0]
        elif n == 127:
            n = struct.unpack('>Q', await reader.readexactly(8))[0]
        if n > MAXMSG:
            return None
        mask = await reader.readexactly(4) if h[1] & 0x80 else None
        data = await reader.readexactly(n)
        if mask and n:                    # 네 바이트씩 되풀이되는 가림을 큰 수의 XOR 한 번으로 벗긴다
            k = (mask * (n // 4 + 1))[:n]
            data = (int.from_bytes(data, 'big') ^ int.from_bytes(k, 'big')).to_bytes(n, 'big')
        if op == 8:
            return None
        if op == 9:
            writer.write(frame(bytes(data), 10))
        elif op == 1:
            return data.decode('utf-8', 'ignore')


def small(v, lo, hi):
    return isinstance(v, int) and not isinstance(v, bool) and lo <= v <= hi


def hello(me, d):
    """{ t: 'hi', v 판 번호, key 돌아올 때 쓸 열쇠, room 방 코드 }. 비워 둔 자리의 열쇠와 맞으면 그 자리로 돌려보낸다."""
    me.hi = True
    me.v = d.get('v') if small(d.get('v'), 1, 999) else 1
    key, code = d.get('key'), d.get('room')
    me.key = key if isinstance(key, str) and 12 <= len(key) <= 40 else ''
    code = code if isinstance(code, str) and CODE.match(code) else ''
    if me.key:
        for room in rooms.values():
            for old in list(room.peers.values()):
                if old.key == me.key and old is not me and room.ver == me.v:
                    if old.w is not None:             # 반쯤 끊긴 예전 접속이 남아 있다
                        try:
                            old.w.close()
                        except Exception:
                            pass
                    for a in ('id', 'name', 'look', 'lv', 'inm', 'alive', 'deck', 'x', 'z'):
                        setattr(me, a, getattr(old, a))
                    old.room = None
                    enter(me, room.code, True)
                    return
    enter(me, code)


def tell_host(me, d):                        # 방장도 알아야 그 둘레의 봇을 자주 보낸다
    h = me.room.peers.get(me.room.host)
    if h and h is not me:
        d['id'] = me.id
        push(h, pack(d))


def route(me, d, text):
    room, t = me.room, d.get('t')
    if not isinstance(t, str) or len(t) > 12 or t in SERVER_ONLY:
        return
    if t == 'hi':                                # 늦은 인사: 섬을 짓느라 1초 넘게 멈춘 화면이다. 열린 방에 잠깐 넣어 둔 것을 제 방·제 자리로 옮긴다
        if not me.hi:
            leave(me, '>')
            me.deck = me.inm = me.alive = False
            hello(me, d)
        return
    if t == 's':
        relay_state(me, d)
        return
    if t == 'B':
        if room.host == me.id:
            relay_bots(me, d)
        return
    if t == 'rt':                                # 왕복 시간 재기: 그대로 돌려준다(s는 서버 시계, ms)
        c = d.get('c')
        push(me, pack({'t': 'rt', 'c': c if isinstance(c, (int, float)) else 0, 's': int(time.monotonic() * 1000)}))
        return
    if t == 'name':
        me.name = (str(d.get('name', '')).strip()[:16]) or me.name
        look, lv = d.get('look'), d.get('lv')
        if isinstance(look, list) and len(look) <= 24 and all(small(v, 0, 255) for v in look):      # 뜻은 모른다: 모르는 번호도 그대로 전한다
            me.look = look
        if small(lv, 1, 99):
            me.lv = lv
        d = dict(me.card(), t='name')
    elif t == 'vp':                              # 관전: 몸이 아니라 보고 있는 자리를 기준으로 받는다
        try:
            me.vx, me.vz, me.vt = float(d['x']), float(d['z']), time.monotonic() + 3
        except (KeyError, TypeError, ValueError):
            return
        tell_host(me, d)
        return
    elif t == 'foc':                             # 조준경으로 보고 있는 상대: 멀어도 자주 받는다
        i, b = d.get('i'), d.get('b')
        me.foc = tuple(i[:8]) if isinstance(i, list) else ()
        me.fob = tuple(b[:8]) if isinstance(b, list) else ()
        me.ft = time.monotonic() + 1.5
        tell_host(me, d)
        return
    elif t == 'idle':
        me.deck = me.inm = me.alive = False
        return
    elif t == 'room':
        code = d.get('code')
        code = code if isinstance(code, str) and CODE.match(code) else ''
        if code != room.code:
            leave(me, '>')
            me.deck = me.inm = me.alive = False
            enter(me, code)
        return
    elif t == 'claim':
        # 판이 굴러가는데 방장이 멀쩡하면(방금까지 봇을 보내 왔다) 빼앗지 못한다: 지금 방장이 누구인지만 다시 알려 준다
        h = room.peers.get(room.host)
        if room.host != me.id and (not room.live or h is None or h.gone or h.hid or not h.inm or time.monotonic() - room.hb > 0.5 or time.monotonic() - room.gave < 2):
            set_host(room, me)
        else:
            push(me, pack({'t': 'host', 'id': room.host}))
        return
    elif t == 'nohost' and room.host == me.id and room.live:      # 방장이 스스로 내려놓는다: 서버가 바로 다음 사람을 정한다. 마땅한 사람이 없으면 판 안의 화면들이 정하게 알린다
        room.gave = time.monotonic()
        p = fit(room, me)
        if p is not None:
            set_host(room, p)
            return
    elif t == 'nohost' and room.host != me.id and room.host is not None:      # 이미 내려놓은 사람이 한 번 더 말했다: 새 방장을 흔들지 않는다
        return
    elif t == 'start':
        if room.host != me.id:
            return
        if d.get('to') is None:
            room.live, room.hb, room.bots, room.bn = True, time.monotonic() + 6, {}, 0       # 판을 짓는 동안(물자·봇)은 넉넉히 기다린다
            me.inm, me.deck, me.alive, me.st = True, False, True, time.monotonic() + 2
            for p in room.peers.values():
                if p.deck:
                    p.inm, p.deck, p.alive, p.st = True, False, True, time.monotonic() + 2
        else:
            p = room.peers.get(d.get('to'))
            if p:
                p.inm, p.deck, p.alive, p.st = True, False, True, time.monotonic() + 2
                p.out.extend(q.k for q in room.peers.values() if q is not p and q.k and q.inm)
                later(room)
    elif t == 'end':
        if room.host != me.id:
            return
        room.live = False
        for p in list(room.peers.values()):
            p.inm = p.alive = False
            if p.gone:
                leave(p, 'x')
    elif t == 'dead':
        i = d.get('for') if room.host == me.id else None
        p = room.peers.get(i) if i is not None else me
        if p:
            p.alive = False
    d['id'] = me.id
    if 'for' in d and room.host != me.id:         # 남을 대신하는 말은 방장만 한다
        return
    to = d.get('to')
    if to is not None:
        p = room.peers.get(to) if isinstance(to, int) else None
        if p is None:
            return
        if p.gone:                               # 끊긴 사람이 맞았다: 몸은 방장이 대신 맡는다
            h = room.peers.get(room.host)
            if h and t in ('hit', 'rev'):
                d['for'] = to
                push(h, pack(d))
        else:
            push(p, pack(d))
    elif t == 'shot':
        far = 900.0 * 900.0
        broadcast(room, d, me.id, lambda p: p.deck == me.deck and (p.inm or p.deck) and (me.deck or ((p.vx if p.vt > me.last else p.x) - me.x) ** 2 + ((p.vz if p.vt > me.last else p.z) - me.z) ** 2 < far))
    elif t not in TO_ALL and (me.inm or me.deck):
        early = me.id == room.host and not room.live      # 방장이 '시작'보다 먼저 보내는 것(비행선의 항로): 아직 갑판에 있는 사람들이 받아야 함께 탄다
        broadcast(room, d, me.id, lambda p: (p.inm and not me.deck) or p.id == room.host or (me.deck and p.deck) or (early and p.deck))
    else:
        broadcast(room, d, me.id)


async def ws_session(reader, writer, headers):
    origin = headers.get('origin', '')           # 다른 사이트의 페이지가 이 서버의 방에 끼어들지 못하게. 브라우저가 아닌 시험 도구는 origin을 보내지 않는다
    if origin and origin.partition('//')[2] != headers.get('host', ''):
        writer.write(b'HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n')
        return
    key = headers.get('sec-websocket-key', '')
    acc = base64.b64encode(hashlib.sha1((key + GUID).encode()).digest()).decode()
    writer.write(('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: %s\r\n\r\n' % acc).encode())
    if sum(1 for r in rooms.values() for p in r.peers.values() if not p.gone) >= MAXP:
        writer.write(pack({'t': 'full'}))
        return
    try:                                         # 짧은 메시지를 모으지 않고 바로 보낸다
        import socket
        writer.get_extra_info('socket').setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
    except Exception:
        pass
    if state['task'] is None or state['task'].done():
        state['task'] = asyncio.ensure_future(watch())
    me = Peer(free_id(), writer)
    writer.write(pack({'t': 'rv', 'v': VER}))    # 새 판의 화면은 이것을 보고 인사(hi)를 보낸다. 예전 판은 모르는 말이라 넘기고 welcome을 기다린다
    first = None
    try:
        nxt = asyncio.ensure_future(read_text(reader, writer))
        done, _ = await asyncio.wait({nxt}, timeout=1.0)
        if done:
            first = nxt.result()
            if first is None:
                return
            try:
                d = json.loads(first)
            except ValueError:
                d = {}
            if isinstance(d, dict) and d.get('t') == 'hi':
                hello(me, d)
                first = None
        if me.room is None:
            enter(me, '')
        while True:
            if first is not None:
                text, first = first, None
            else:
                text = await (nxt if nxt is not None and not done else read_text(reader, writer))
                nxt, done = None, True
            if text is None:
                break
            now = time.monotonic()                # 한 사람이 쏟아붓는 양을 묶는다(1초에 메시지 400개·200 KB까지, 잠깐은 더)
            me.tok = min(900.0, me.tok + (now - me.last) * 400) - 1
            me.tokb = min(1200000.0, me.tokb + (now - me.last) * 200000) - len(text)
            me.last = now
            if me.tok < 0 or me.tokb < 0:
                me.drops += 1
                if me.drops > 4000:
                    break
                continue
            try:
                d = json.loads(text, parse_constant=lambda c: 0)      # NaN·Infinity는 0으로 읽는다
            except (ValueError, RecursionError):
                continue
            if isinstance(d, dict) and me.room is not None:
                try:
                    route(me, d, text)
                except (TypeError, KeyError, ValueError, AttributeError, OverflowError, RecursionError) as e:
                    log('나쁜 메시지 %s: %r' % (me.name, e))
            elif me.room is None:                 # 같은 열쇠로 새 접속이 들어와 자리를 넘겨줬다
                break
    except (asyncio.IncompleteReadError, ConnectionError, OSError):
        pass
    finally:
        dropped(me)
