# 사람: 뼈대, 겉모습, 움직임

게임에 나오는 사람 하나는 세 가지로 이루어진다. **뼈대**(`pprig.js`, `G.RIG`) 하나, 그 뼈대를 함께 쓰는 **겉모습**(`G.PP`) 몇 벌, 뼈를 움직이는 **움직임**(`G.PM`)이다. `pmavatar.js`가 이 셋을 묶어 게임에 세운다. 얼굴과 머리카락의 자료는 [face-data.md](face-data.md)에 있다.

## 1. 뼈대 (`G.RIG`)

- 뿌리 틀: m. 발밑이 원점, +y 위, **+z 앞, +x 그 사람의 왼쪽**이다. 짝을 이룬 것은 언제나 `[오른쪽(−x), 왼쪽(+x)]`이다.
- 키는 1.78 m, 신발 밑창까지 1.805 m다. 여자는 전체를 0.94배로 줄이고, 몸집과 사람마다 조금씩 다르다(`RIG.size(look)`).
- 쉬는 자세: 팔을 옆으로 38°, 팔꿈치를 8° 굽힌 자세다. 옷은 이 자세로 짓는다.
- 치수는 `RIG.BUILD[성별]`에 있다: 엉덩이 0.955, 허벅지 0.435, 정강이 0.43, 위팔 0.298, 아래팔 0.262, 엉덩이에서 눈까지 0.735.

뼈의 번호(`RIG.B`):

| &numsp;번&NoBreak;호&numsp; | &numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;뼈&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp; | &numsp;번&NoBreak;호&numsp; | &numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;뼈&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp; |
|---|---|---|---|
| 0~4 | 골반, 배, 가슴, 목, 머리 | 23~26 | 무릎, 정강이 |
| 5~10 | 빗장뼈, 위팔, 위팔 비틀림 | 27~30 | 발, 발가락 |
| 11~16 | 팔꿈치, 아래팔, 아래팔 비틀림 | 31~34 | 옷자락(앞, 뒤, 오른쪽, 왼쪽) |
| 17~18 | 손 | 35 | 배낭 |
| 19~22 | 허벅지, 허벅지 비틀림 | 36~38 | 덤. 36과 38은 뼈로 쓰지 않고 얼굴과 머리카락의 값을 싣는다 |

- 팔다리의 뼈는 뼈가 뻗는 쪽이 −y이고 굽는 쪽이 +z다. 손은 +z가 손가락, +y가 손등이다.
- 뼈는 마흔이고 행렬은 마흔한 칸을 올린다. 39번과 40번은 뼈가 아니라 셰이더가 읽는 값이다. 39번(`INFO`)에는 팔꿈치·무릎·어깨·엉덩이가 굽은 정도, 숨, 빠르기, 젖음, 맞은 흔적, 표시 색이 들어 있다. 옷의 주름이 이 값을 읽는다.
- 움직임은 뼈를 직접 돌리지 않는다. 관절의 자리(`RIG.Joints`: 골반, 가슴, 머리, 손목, 발목…)를 정하면 `RIG.trunk`, `RIG.arm`, `RIG.leg`, `RIG.write`가 뼈로 푼다.
- 얼굴과 몸이 만나는 목둘레는 `RIG.neck(성별, 각도, out)` 하나로 정한다. 머리와 옷이 모두 이 고리에서 시작한다.

## 2. 겉모습 (`G.PP`)

| &numsp;&numsp;&numsp;&numsp;&numsp;&numsp;함&NoBreak;수&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp; | &numsp;&numsp;&numsp;&numsp;돌&NoBreak;려&NoBreak;주&NoBreak;는&nbsp;것&numsp;&numsp;&numsp;&numsp; | &numsp;&numsp;&numsp;&numsp;&numsp;&numsp;파&NoBreak;일&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp; |
|---|---|---|
| `PP.body(look, q)` | 옷 한 덩어리 + 손 한 덩어리, `hand(p, i, 모양)` | `ppbody*.js`, `pptop*.js`, `pplow*.js`, `pphand.js` |
| `PP.head(look, q)` | 얼굴, 눈, 머리카락과 모자, `helm`, `life` | `pfrhead.js`와 `pf*.js` |
| `PP.gear(look, q, { vest, helm, pack })` | 조끼·방탄모·배낭(0 없음, 1~3단계) 한 덩어리 | `ppgear.js`, `ppgear1.js` |
| `PP.far(look, 장비)` | 온몸 한 덩어리 | `ppfar.js` |
| `PP.mid(look, 장비)` | 머리를 뺀 온몸 한 덩어리(헤드셋) | `ppfar.js` |

- `q`는 0이 자세한 벌, 1이 줄인 벌이다. 모두 `{ parts: [{ geo, mat, order?, shadow? }], dispose }`를 돌려준다.
- 짓는 함수에는 조금씩 짓는 `.steps`(제너레이터)가 함께 있다. 게임은 한 프레임에 PC 1.8 ms, 헤드셋 1 ms까지만 짓는다.
- 옷의 재질은 하나이고 색은 점에 적는다. 주름과 솔기는 `PP.layer`가 켤 때 그리는 512²(헤드셋 256²) 장에 모인다.
- 재질마다 `PP.hook(mat)`(`pmhook.js`)을 불러 구름 그늘, 젖음, 표시 테두리를 넣는다.

## 3. 차림 (`look`)

`look`은 값의 묶음이다. 고를 수 있는 값은 `G.LOOKS`, 이름은 `G.LOOK_COLORS`(`profile.js`, `looks.js`)에 있다.

| &numsp;&numsp;칸&numsp;&numsp;&numsp; | &numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;뜻&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp; | &numsp;&numsp;칸&numsp;&numsp;&numsp; | &numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;뜻&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp; |
|---|---|---|---|
| `jacket` | 웃옷 색 | `outfit` | 웃옷 30가지 |
| `helm` | 헬멧·모자·신발 색 | `bottom` | 하의 14가지 |
| `vest` | 조끼·치마 색 | `shoes` | 신발 9가지 |
| `pack` | 배낭 색 | `face` | 얼굴 28가지. 성별도 얼굴이 정한다(`G.sexOf`) |
| `skin` | 살빛 | `hat` | 머리 모양과 모자 35가지 |
| `hair` | 머리 색. 맨 윗바이트는 끝 색의 번호(`G.HAIR_TIPS`) | `acc` | 장식 30가지 |
| `pants` | 바지 색(0은 옷에 맞춤) | `body` | 몸집 8가지 |

- **새 값은 목록의 맨 뒤에만 더한다.** 저장된 차림은 목록의 차례 번호라서, 가운데에 끼우면 남의 차림이 바뀐다.
- 봇의 차림은 `G.randomLook(번호)`가 뽑는다. 어울리는 옷·바지·신발의 짝은 `looks.js`의 `KIT`에, 얼굴마다의 대표 모습은 `pfcast.js`에 있다. 그림에서 온 머리카락에서는 대표 머리 번호를 `pfrh1.js`의 `cast`가 다시 정한다.

## 4. 세 벌의 겉모습과 바뀌는 때

| &numsp;&numsp;&numsp;&numsp;&numsp; | &numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;PC&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp; | &numsp;&numsp;&numsp;&numsp;&numsp;&numsp;헤&NoBreak;드&NoBreak;셋&numsp;&numsp;&numsp;&numsp;&numsp;&numsp; |
|---|---|---|
| 0번 벌 | 14 m 안, 가까운 여덟까지. `q` 0 | 20 m 안, 가까운 일곱까지. `PP.mid` + 줄인 머리 |
| 1번 벌 | 110 m 안, 스물넷까지. `q` 1 | 3.2 m 안의 가까운 둘(셋째·넷째는 2 m 안). `q` 1 |
| 2번 벌 | 그 밖. `PP.far` | 그 밖. `PP.far` |

- 거리는 `G.LOD`(PC 110, 헤드셋 20)와 `pmavatar.js`의 `NEAR`, `NR`에 있다. 경계에서 깜빡이지 않도록 이미 보이는 벌은 조금 더 오래 둔다.
- 벌은 필요할 때 몸 → 머리 → 장비 차례로 가까운 사람부터 짓는다. 오래 보이지 않은 벌은 버린다.
- 먼 사람은 자세도 드물게 잡는다. PC는 45 m 밖에서 2프레임, 80 m 밖에서 3프레임, 먼 벌은 3·6·12프레임에 한 번이다.
- `G.makeAvatar(웃옷 색, look)`로 만들고 `G.poseAvatar(av, s, dt)`로 움직인다. `G.gearAvatar(av, 조끼, 헬멧, 배낭)`, `G.dropAvatar(av)`도 있다. 지금 보이는 수는 `G.AV.stats()`로 본다.

## 5. 움직임 (`G.PM`)

`G.PM.drive(p, s, dt)`가 자세를 켜켜이 정한다. 차례는 `gait`(서기·걷기·뛰기) → `acts`(몸 전체가 달라지는 동작) → `arms`(총·장전·던지기·치료) → `react`(맞은 충격·반동) → `flow`(바탕의 흐름을 매끄럽게, `pmflow.js`)다.

- 켜 하나는 `(p, m, s, dt)`를 받아 `p.T`(관절의 자리)만 고친다. `m`은 그 사람의 기억이다: 속도 `vx vz v`, 떠 있은 시간 `air`, 큰 상태 `st`, 동작이 덮는 정도 `act`, 총의 자리 `gun`, 두 손의 모양 `grip`.
- 빠르기는 `s`에서 받지 않고 뿌리가 실제로 움직인 거리로 잰다.
- 동작은 `G.PM.MOVES[이름] = { dur, fn }`이다: `prone down situp help air fall hang roll slide vault climb swim seat cheer emote`. 앞의 넷은 `pmacts.js`, 나머지는 `pmacts2.js`에 있다. `dur`은 들어가는 시간(초)이다.
- 두 동작 사이에 거칠 몸짓은 `G.PM.VIA['ground>prone']`처럼 적는다.
- 손의 모양: `open flat grip support wrap fist point`.
- 쓰러지는 몸은 `pmfall.js`, 손에 든 작은 물건은 `pmprops.js`가 맡는다.

## 6. 상태 `s`

게임이 프레임마다 넘기는 값이다. 없는 칸은 하지 않는 것으로 본다.

| &numsp;갈&NoBreak;래&numsp;&numsp; | &numsp;&numsp;&numsp;&numsp;&numsp;&numsp;칸&numsp;&numsp;&numsp;&numsp;&numsp;&numsp; |
|---|---|
| 무기 | `weapon` `weapon2` `aim` `pitch` `reloadT` `reloadMax` `meleeT` `low` `hold` `idle` |
| 자세 | `crouch` `prone` `down` `sit` `lean` `neckY` |
| 이동 | `air` `drop` `glide` `wk` `swim` `swimTop` `climb` `climbTop` `vault` `mantle` `slide` `slideT` `push` |
| 탈것 | `ride` `veh` `drive` |
| 쓰는 일 | `healT` `healMax` `healKind` `throwT` `throwMax` `throwAuto` `revT`(일으키는 중) `revK`(일으켜지는 중) |
| 눈길 | `headYaw` `headPitch` `look` |
| 맞음 | `flinchT` `hitBy` `hitDir` `hitZ` `hitK` `hurt` `hp` `blindT` `alertBy` |
| 몸짓 | `emote` `emoteYaw` `emotePitch` `cheer` `cheerKind` `smile` |
| 그 밖 | `isBot` `vestLv` `helmLv` `packLv` `arms` |

`reloadT` `healT` `throwT` `flinchT` `blindT`는 줄어드는 남은 시간(초)이고 `…Max`는 그 일의 전체 시간이다. `revT`는 거꾸로 늘어나는 지난 시간이다. 동작을 고르는 차례는 `pmacts.js`의 `pick`에 있고, 쓰러짐이 가장 먼저이고 탈것, 담 넘기, 헤엄, 떨어짐, 엎드림의 차례다.

## 7. 맞는 몸 (`pmhit.js`)

- 한 사람은 캡슐 열여덟이다: 머리, 목, 가슴 둘, 배 둘, 그리고 양쪽의 팔 둘, 손, 허벅지, 정강이, 발. 치수는 `G.HITCAPS2[성별]`에 쉬는 자세로 적혀 있다.
- 그 사람의 뼈 행렬로 옮기므로 보이는 자세와 맞는 자리가 같다. 방탄모와 조끼를 쓰면 머리와 몸통의 캡슐이 바뀌고, 몸집에 따라 굵기가 달라진다.
- 옷자락, 배낭, 튀어나온 머리카락은 맞지 않는다.

## 8. 새로 더하기

**옷.** 바탕이 비슷한 옷을 `pptop1.js`(웃옷), `pplow1.js`(바지), `pplow4.js`(신발)에서 찾아 본뜬다.
1. `PP.layer(이름, 가로 m, 세로 m, 그리는 함수, 크기)`로 천의 주름과 솔기를 그린다.
2. `PP.tops[번호]`(바지 `PP.lows`, 신발 `PP.shoes`)에 적는다. `vol(성별)`은 옷의 부피, `lay`는 천, `wv`는 짜임, `base`와 `col`은 색, `extra(C)`는 주머니와 덧댄 판이다.
3. `looks.js`의 `MORE`에 이름을 맨 뒤에 더한다. 봇도 입게 하려면 `KIT`에 짝을 더한다. 줄인 벌과 먼 벌은 저절로 만들어진다.

**모자.** `pfhat.js`의 `HATS`(머리 칸) 또는 `ACCS`(장식 칸)에 번호와 꼴을 더하고, `H.hatCtx` 안에 그 꼴을 빚는 코드를 적는다. 머리카락을 누르는 선은 `rimOf`가 정한다. 먼 벌은 `ppfar.js`의 `HAT`·`ACC`에 비슷한 꼴을 적고, 이름은 `looks.js`에 더한다.

**몸짓.** `emote.js`의 `E`에 `이름: { d: 길이(초), loop?, f(t) { … } }`를 더한다.
1. `f`는 시각 t의 자세를 판 `p`에 적는다: `p.x p.y p.z`(골반), `p.pr p.cr p.hr`(골반·가슴·머리의 각도), `p.smile`.
2. 손은 `hand(손, 세기, [바깥, 위, 앞, 손가락 방향 셋, 손등 방향 셋], 모양, 틀)`, 발은 `foot(발, x, z, 높이, 발끝 각)`이다. 손의 '바깥'은 양쪽 모두 +다.
3. 먼 사람이 대신할 단순한 몸짓을 `KIN`에, 이름과 얻는 조건을 `collect.js`의 `EMOTES`에 적는다.

## 9. 크기의 한도

`G.randomLook`으로 뽑은 여덟 사람을 재면 이렇다(삼각형 / 그리기 횟수).

| &numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp; | &numsp;&numsp;&numsp;&numsp;자&NoBreak;세&NoBreak;한&nbsp;벌&numsp;&numsp;&numsp;&numsp;&numsp; | &numsp;&numsp;&numsp;&numsp;&numsp;줄&NoBreak;인&nbsp;벌&numsp;&numsp;&numsp;&numsp;&numsp;&numsp; | &numsp;&numsp;&numsp;&numsp;&numsp;&numsp;먼&nbsp;벌&numsp;&numsp;&numsp;&numsp;&numsp;&numsp;&numsp; | `PP.mid` |
|---|---|---|---|---|
| 몸 | 13,900~18,100 / 2 | 5,200~6,800 / 2 | 1,150~1,300 / 1(머리까지) | 5,100~5,900 / 1 |
| 머리와 머리카락 | 12,600~18,000 / 4~5 | 4,600~5,900 / 3~5 | | |
| 3단계 장비 | 5,100~6,000 / 1 | 1,600~2,000 / 1 | +330~420 | +1,800~2,000 |

새 옷과 머리는 이 범위 안에 둔다. 화면 전체의 한도는 PC가 그리기 260회·삼각형 60만 개, 헤드셋이 눈마다 130회·20만 개다. `node dev/run.mjs dev/test/people.js`가 여섯 사람을 세워 잰다.
