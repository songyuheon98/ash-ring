/* 잿빛 고리 · pmhook — 새 사람들의 재질이 모두 거치는 곳: G.PP.hook(mat). pprig.js 다음, 재질을 만드는 pp*·pf* 파일보다 먼저 읽는다.
   구름 그림자와 비 오는 날의 어두움(render.js의 G.cloudify), 젖은 옷(INFO 10), 몸 가장자리의 테(INFO 12~15: 우리 편 표시, 적 윤곽 강조)를 끼운다.
   사람마다 다른 값은 모두 뼈 그림의 INFO 칸에서 읽으므로 재질과 셰이더는 여럿이 함께 쓴다. 같은 재질을 두 번 넣어도 한 번만 고친다 */
(function () {
  'use strict';
  const G = window.G, PP = G.PP, DONE = new WeakSet(), RIMK = (PP.rimU = { value: 1 }), KEYU = (PP.keyU = { value: new THREE.Vector4(0, 1, 0, 0) });      // keyU: 인물 조명(대기실·우승 장면, lobby.js의 G.portraitLight) [채움빛, 해의 세기, 뒤에서 오는 가장자리 빛]
  const VS = 'varying vec4 pmMark;\nvarying vec2 pmWet;', FS = VS + '\n#ifndef PM_EDGE\n#define PM_EDGE 0.12\n#endif\nuniform float pmRimK;\nuniform vec4 pmKey;';
  /* 가장자리일수록 밝다. 옷 주름 그림이 아니라 몸의 모양(vNormal)으로 셈해야 주름마다 희끗해지지 않는다. 가까이서는 잘 보이므로 약하게, 3~16 m에서 차츰 세진다(예전 '적 윤곽 강조'와 같은 셈) */
  const KEY = 'if (pmKey.x > 0.001) { vec3 pmV = normalize(vViewPosition), pmN = normalize(vNormal); if (dot(pmN, pmV) < 0.0) pmN = -pmN; /* 머리카락 카드는 앞뒤가 섞여 있어 gl_FrontFacing으로 뒤집으면 검은 머리에 잿빛 얼룩이 진다 */ float pmE = 1.0 - clamp(dot(pmN, pmV), 0.0, 1.0), pmL = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); outgoingLight = outgoingLight * pmKey.y + diffuseColor.rgb * mix(vec3(0.84, 1.0, 1.24), vec3(0.98, 1.0, 1.03), clamp(0.5 + 0.9 * dot(pmN, vec3(0.45, 0.62, 0.64)), 0.0, 1.0)) * (pmKey.x * (0.35 + 0.65 * clamp(0.4 + 0.6 * dot(pmN, vec3(0.51, 0.28, 0.81)), 0.0, 1.0))); outgoingLight += vec3(1.0, 0.95, 0.87) * (min(PM_EDGE, 0.012 + 0.9 * pmL) + diffuseColor.rgb) * (pmKey.z * pmE * pmE * pmE * smoothstep(-0.1, 0.7, dot(pmN, vec3(0.63, 0.57, -0.53)))); }\n';
  const RIM = KEY + 'if (pmMark.a > 0.003) { float pmF = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normalize(vNormal))), 0.0, 1.0), 4.0); outgoingLight += pmMark.rgb * (pmMark.a * pmRimK * clamp(PM_EDGE / 0.12, 0.15, 1.0) * mix(0.3, 1.0, smoothstep(3.0, 16.0, length(vViewPosition))) * pmF); }\n#include <output_fragment>';
  function patch(sh) {
    if (sh.vertexShader.indexOf('pmMark') >= 0) return;
    sh.uniforms.pmRimK = RIMK; sh.uniforms.pmKey = KEYU;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VS)
      .replace('#include <project_vertex>', '#ifdef USE_SKINNING\n{ mat4 pmI = getBoneMatrix(39.0); pmMark = pmI[3]; pmWet = pmI[2].zw; }\n#else\npmMark = vec4(0.0); pmWet = vec2(0.0);\n#endif\n#include <project_vertex>');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FS)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= 1.0 - 0.5 * pmWet.x;')
      .replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\ndiffuseColor.rgb *= 1.0 - 0.3 * pmWet.x;').replace('#include <output_fragment>', RIM);
  }
  PP.hook = function (mat) {
    if (!mat || DONE.has(mat)) return mat; DONE.add(mat);
    const prev = mat.onBeforeCompile, k0 = mat.customProgramCacheKey();
    mat.onBeforeCompile = function (sh, r) { prev.call(mat, sh, r); patch(sh); };
    if (G.cloudify) G.cloudify(mat);
    mat.customProgramCacheKey = () => k0 + '|pm' + (G.cloudify ? '|cloud' : '');
    return mat;
  };
})();
