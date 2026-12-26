/* 잿빛 고리 · pfcast — 스물여덟 사람의 대표 모습. 얼굴 번호(look.face) → 그 사람다운 머리·살빛·눈·화장·수염·장신구
   { hat 머리 모양, hair 머리 색, skin 살빛, iris 눈 색(이름, 짝눈은 [오른쪽, 왼쪽]), make 화장 이름, beard 수염 카드(−1 없음, 0 까칠한, 1 짧은 턱수염, 2 콧수염, 3 턱 끝), acc 장신구 }
   iris와 beard는 게임이 여기서 바로 읽는다. make는 그림에 구워져 있어 여기 것은 이름뿐이다. hat은 pfrh1.js의 cast가 있으면 그것이 이긴다(pfrhair.js).
   pfhead.js 다음에 싣는다. 설명은 docs/face-data.md */
(function () {
  'use strict';
  const G = window.G; if (!G || !G.PF) return;
  const P = (ko, hat, hair, skin, iris, make, beard, acc) => ({ ko: ko, hat: hat, hair: hair, skin: skin, iris: iris, make: make, beard: beard, acc: acc });
  const C = G.PF.CAST = {
    /* ── 여성 하나 ── */
    0:  P('푸른 잿빛 눈, 옅은 미소', 5, 0x5a402c, 0xf0c8a0, 'bluegrey', 'clear', -1, 0),
    4:  P('동그란 순한 눈, 애교살', 30, 0x4a3022, 0xf0c8a0, 'brown', 'coral', -1, 0),
    6:  P('산뜻한 얼굴, 볼에 반창고', 7, 0x33261d, 0xe6bb94, 'light', 'bare', -1, 0),
    7:  P('맑고 조용한 인상', 13, 0x2a211b, 0xf0c8a0, 'light', 'clear', -1, 0),
    10: P('서늘한 짝눈, 좁은 턱', 26, 0x211c1b, 0xf0c8a0, ['brown', 'grey'], 'cat', -1, 0),
    15: P('우아한 도시형 얼굴', 29, 0x1f1916, 0xe6bb94, 'brown', 'classic', -1, 20),
    16: P('웃는 눈매, 은빛 가닥', 5, 0x5e5850, 0xe6bb94, 'dark', 'rose', -1, 20),
    17: P('외꺼풀, 길고 올라간 눈', 6, 0x1c1614, 0xe6bb94, 'dark', 'shade', -1, 0),
    /* ── 여성 둘 ── */
    2:  P('초록 눈, 우아한 눈썹', 32, 0x33211a, 0xd8a47c, 'green', 'rose', -1, 20),
    8:  P('높은 광대, 눈 밑 점', 12, 0x9c7848, 0xf0c8a0, 'green', 'clear', -1, 0),
    18: P('초록 눈, 주근깨', 31, 0x7c4028, 0xf0c8a0, 'green', 'bare', -1, 0),
    19: P('개암빛 눈, 입가의 점', 22, 0x33211a, 0xc08a5e, 'hazel', 'coral', -1, 20),
    22: P('환하고 넓은 미소', 10, 0x2a211b, 0xc08a5e, 'dark', 'coral', -1, 0),
    24: P('길고 우아한 얼굴', 25, 0x1a1714, 0x6b4a32, 'dark', 'coral', -1, 0),
    26: P('따뜻한 미소, 눈 밑 점', 9, 0x1e1612, 0xa9744f, 'dark', 'shade', -1, 20),
    /* ── 남성 하나 ── */
    1:  P('단정한 정통 미남', 18, 0x1c1512, 0xf0c8a0, 'brown', 'fresh', -1, 0),
    3:  P('부드럽고 다정한 눈', 34, 0x4a3020, 0xf0c8a0, 'light', 'fresh', -1, 0),
    11: P('짙은 눈썹, 단단한 턱', 33, 0x1c1512, 0xd8a47c, 'dark', 'shadow', -1, 0),
    12: P('처진 눈, 보조개', 27, 0x3a2a20, 0xe6bb94, 'brown', 'clean', -1, 0),
    14: P('은발, 짧은 턱수염', 19, 0x96918a, 0xe6bb94, 'dark', 'beard', -1, 0),
    20: P('졸린 듯 느긋한 외꺼풀', 21, 0x1c1512, 0xf0c8a0, 'brown', 'fresh', -1, 0),
    27: P('잿빛 눈, 턱 끝 수염', 19, 0x4a3628, 0xf0c8a0, 'grey', 'beard', -1, 0),
    /* ── 남성 둘 ── */
    5:  P('호박색 눈, 곧은 코', 18, 0x2a1c14, 0xd8a47c, 'amber', 'shadow', -1, 0),
    9:  P('깎은 듯한 얼굴, 잿빛 눈', 21, 0xa8845a, 0xf0c8a0, 'grey', 'clean', -1, 0),
    13: P('까칠한 수염, 거친 매력', 4, 0x4a3426, 0xe6bb94, 'hazel', 'stubble', -1, 0),
    21: P('높은 광대, 도톰한 입술', 33, 0x1a1714, 0x6b4a32, 'dark', 'clean', -1, 0),
    23: P('푸른 눈, 눈썹의 흉터', 34, 0x5c3a24, 0xe6bb94, 'blue', 'fresh', -1, 0),
    25: P('깊고 짙은 눈, 단정한 수염', 19, 0x1a1714, 0xc08a5e, 'dark', 'beard', -1, 0)
  };
  /* 대표 모습 그대로의 차림(사진관·꾸미기 화면·봇). more로 옷 따위를 덧붙인다 */
  G.PF.castLook = (id, more) => { const c = C[id] || C[0]; return Object.assign({ face: id | 0, sex: G.FACE_SEX[id | 0], hat: c.hat, hair: c.hair, skin: c.skin, acc: c.acc }, more); };
})();
