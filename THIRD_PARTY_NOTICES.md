# 바깥에서 가져온 것과 그 사용 조건 (Third-party notices)

이 문서에 적은 것 말고는 코드, 그림, 무늬, 표지판, 소리, 음악을 모두 이 게임을 위해 코드로 새로 만들었다. 녹음한 소리는 들어 있지 않고, 이 프로젝트를 위해 찍거나 가져온 사진도 없다.

## 1. 저장소에 들어 있는 것

### three.js r149 (MIT)

라이브러리 파일은 저장소에 없고 cdnjs에서 받는다. 다만 빛과 그림자를 고쳐 쓰는 몇 파일에 three.js의 짧은 셰이더 조각을 고친 것이 들어 있다: `js/render.js`, `js/tex3.js`, `js/inlight.js`, `js/farshade.js`, `js/env2.js`, `js/arms.js`, `js/skins.js`, `js/flora3.js`, `js/pfskin.js`, `js/pfhgen.js`, `js/pfrskin.js`, `js/pfreyes.js`, `js/pfrphoto.js`. 그림 없이 도는 시험(`dev/headless.js`)의 작은 벡터·행렬 클래스도 three.js의 것을 본떠 줄였다.

```
The MIT License

Copyright © 2010-2023 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

### MakeHuman 바탕 그물과 기본 자료 (CC0 1.0)

머리의 그물과 표정의 꼴, 이, 속눈썹의 그물과 그림, 홍채의 결, 살갗 잔무늬의 일부(`js/pfrmesh.js`, `js/pfreyes.js`, `js/pfrf00.js` ~ `js/pfrf27.js`)는 MakeHuman의 base mesh, targets, system assets에서 왔다. 2020년 9월에 CC0 1.0으로 풀린 자료라서 표기할 의무는 없지만 고마움을 담아 적는다. 그 안의 그림(홍채의 결, 속눈썹, 살갗 잔무늬)을 처음에 어떻게 만들었는지는 MakeHuman 쪽에 적혀 있지 않다.

- 권리자(풀릴 때): Data Collection AB, Joel Palmius, Jonas Hauquier. 표정 자료의 많은 부분은 Manuel Bastioni가 처음 만들었다.
- <http://www.makehumancommunity.org>, <https://creativecommons.org/publicdomain/zero/1.0/>

### 그림 AI로 만든 사람 그림

얼굴 28가지와 그 머리카락(`js/pfrf*.js`, `js/pfrp*.js`, `js/pfrlong.js`의 올 그림)은 **글로 쓴 설명에서 그림 AI가 만든 그림**이다. Floot(그림 서비스 fal.ai, 일부는 Google의 그림 AI)로 만들고 스크립트로 고쳤다. 모두 실제로 없는 어른이다. 실제 사람의 사진을 쓰지 않았고, 설명에도 실제 사람의 이름을 쓰지 않았다. 닮은 사람이 있다면 우연이다.

AI가 만든 그림에는 저작권이 생기지 않을 수 있다. 이 저장소는 그 그림에 대한 독점 권리를 주장하지 않는다.

### 논문과 공개 자료에서 온 식

짧은 식과 숫자표만 썼고, 코드는 새로 적었다.

- 화면 색조(ACES)의 근사식: Stephen Hill. three.js에 들어 있는 것과 같은 수다(`js/render.js`, `js/pfrskin.js`)
- 되비침이 있는 구석 그늘의 근사식: Jimenez, Wu, Pesce, Jarabo, "Practical Realtime Strategies for Accurate Indirect Occlusion", 2016 (`js/post.js`, `js/pfskin.js`, `js/ppbody1.js`)
- 구석 그늘을 재는 방법: McGuire, Mara, Luebke, "Scalable Ambient Obscurance", 2012 (`js/post.js`)
- 바다의 평균 반사율: Bruneton, Neyret, Holzschuch, "Real-time Realistic Ocean Lighting", 2010 (`js/water.js`)
- 살갗 속에서 빛이 번지는 정도: d'Eon, Luebke, "Advanced Techniques for Realistic Real-Time Skin Rendering", GPU Gems 3, 2007 (`js/pfrskin.js`, `js/ppbody1.js`)
- 화면 칸마다 고르게 흩는 난수(interleaved gradient noise): Jorge Jimenez, SIGGRAPH 2014 'Advances in Real-Time Rendering in Games' 강연 (`js/post.js`, `js/flora3.js`, `js/pfhat.js`)
- 두 덩어리를 부드럽게 잇는 최솟값(polynomial smooth minimum): Inigo Quilez의 글로 널리 알려진 식 (`js/ppbody0.js`)
- 화면색을 빛의 세기로 바꾸는 세제곱 근사식: chilliant의 글 'sRGB Approximations for HLSL'(2012)로 널리 알려진 식 (`js/gunatt.js`)
- 난수 mulberry32: Tommy Ettinger, 퍼블릭 도메인 (`js/core.js`)
- 셰이더의 한 줄 난수 `fract(sin(…) * 43758.5453)`: 지은이를 알 수 없이 널리 쓰이는 관용구

## 2. 켤 때 다른 서버에서 받는 것 (저장소에 없다)

| 이름 | 받는 곳 | 조건 | 권리자 |
|---|---|---|---|
| three.js r149 | cdnjs.cloudflare.com | MIT | Copyright © 2010-2023 three.js authors |
| IWER 2.0.1 (`dev-xr.html`만 쓰는 가짜 헤드셋) | cdn.jsdelivr.net | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| Gasoek One | Google Fonts | SIL OFL 1.1 | Copyright 2022 The Gasoek Project Authors (<https://github.com/JAMO-TYPEFACE/Gasoek>) |
| Gothic A1 | Google Fonts | SIL OFL 1.1 | (C) Copyright HanYang I&C Co.,Ltd. All rights reserved. |
| Martian Mono | Google Fonts | SIL OFL 1.1 | Copyright 2021 The Martian Mono Project Authors (<https://github.com/evilmartians/mono>) |

## 3. 상표

Meta Quest는 Meta Platforms, Inc.의 상표다. 어느 기기에서 돌아가는지 알리려고 이름만 적었다. 이 프로젝트는 Meta를 비롯해 위에 적은 어느 회사·단체와도 관계가 없다. 게임에 나오는 총, 회사, 가게, 장소의 이름은 모두 지어낸 것이다. 실제 이름과 비슷한 것이 있다면 우연이다.
