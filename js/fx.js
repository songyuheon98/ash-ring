/* 잿빛 고리 · fx — 떠오르는 피해 숫자, 상대 총구 불꽃, 탄피, 발자국·바퀴 자국, 유리 조각, 조준경 반짝임(착탄·탄흔·먼지·궤적은 fx2.js) */
(function () {
  'use strict';
  const G = window.G, NN = 10, NF = 8;
  const d = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const nums = [], flashes = [];
  let ni = 0, fi = 0;

  /* 부드러운 둥근 점(입자·먼지·연기)과 여섯 갈래 총구 불꽃 그림. 처음 부를 때 한 번만 만든다 */
  let softT = null, flashT = null;
  G.softTex = function () {
    if (softT) return softT;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return (softT = new THREE.CanvasTexture(c));
  };
  G.flashTex = function () {
    if (flashT) return flashT;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 62);
    gr.addColorStop(0, 'rgba(255,252,236,1)'); gr.addColorStop(0.22, 'rgba(255,220,150,0.95)'); gr.addColorStop(0.55, 'rgba(255,150,60,0.32)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {                              // 길고 짧은 갈래가 번갈아 뻗는다
      const L = i % 2 ? 44 : 62, w = i % 2 ? 6 : 9, lg = g.createLinearGradient(0, 0, L, 0);
      lg.addColorStop(0, 'rgba(255,240,200,0.95)'); lg.addColorStop(1, 'rgba(255,150,60,0)');
      g.save(); g.translate(64, 64); g.rotate((i / 6) * 6.2832 + 0.3);
      g.fillStyle = lg; g.beginPath(); g.moveTo(0, -w); g.lineTo(L, 0); g.lineTo(0, w); g.closePath(); g.fill(); g.restore();
    }
    flashT = new THREE.CanvasTexture(c);
    flashT.encoding = THREE.sRGBEncoding;
    return flashT;
  };

  /* 탄피: 내 총의 배출구에서 오른쪽 위로 튀어나와 땅에서 한두 번 튀고 눕는다. 4초 뒤 사라진다.
     [굵기 배율, 길이 배율, 색] 산탄총은 붉은 탄피 */
  const NS = 24, shells = [], SHELL = { pistol: [0.85, 0.72, 0xc9a24a], smg: [0.85, 0.72, 0xc9a24a], rifle: [1, 1, 0xc9a24a], sniper: [1.2, 1.45, 0xc9a24a], shotgun: [2.1, 1.9, 0xb8342a] };
  const sv = new THREE.Vector3(), sd = new THREE.Vector3(), sq = new THREE.Quaternion(), tint = new THREE.Color();
  let shellMesh, si = 0;
  G.ejectShell = function (id) {
    const S = SHELL[id] || SHELL.rifle, s = shells[si], P = G.player;
    G.gun.updateWorldMatrix(true, false);
    G.gun.localToWorld(sv.set(0.03, 0.045, id === 'pistol' ? -0.09 : id === 'shotgun' ? -0.03 : -0.12));
    G.gun.getWorldQuaternion(sq);
    sd.set(1, 0.85, 0.3).applyQuaternion(sq).normalize();      // 총의 오른쪽 위, 조금 뒤로
    const sp = 1.9 + Math.random() * 0.9;
    Object.assign(s, { on: true, x: sv.x, y: sv.y, z: sv.z, vx: sd.x * sp + (P.vx || 0) * 0.9, vy: sd.y * sp, vz: sd.z * sp + (P.vz || 0) * 0.9,
      rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6, wx: (Math.random() - 0.5) * 34, wy: Math.random() * 16, wz: (Math.random() - 0.5) * 34,
      t: 0, s: S[0], l: S[1], rest: false, hops: 0 });
    shellMesh.setColorAt(si, tint.setHex(S[2])); shellMesh.instanceColor.needsUpdate = true;
    si = (si + 1) % NS;
  };

  G.initFx = function () {
    for (let i = 0; i < NN; i++) {                              // 피해 숫자
      const cv = document.createElement('canvas');
      cv.width = 128; cv.height = 64;
      const t = new THREE.CanvasTexture(cv);
      t.encoding = THREE.sRGBEncoding;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, fog: false, toneMapped: false }));
      s.visible = false; s.renderOrder = 60;
      G.scene.add(s); nums.push({ s: s, g: cv.getContext('2d'), t: t, life: 0 });
    }
    const fm = new THREE.SpriteMaterial({ map: G.flashTex(), color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });   // 네모가 아니라 갈래진 불꽃
    for (let i = 0; i < NF; i++) {                              // 상대 총구 불꽃
      const s = new THREE.Sprite(fm.clone());
      s.visible = false; s.scale.setScalar(0.55);
      G.scene.add(s); flashes.push({ s: s, life: 0 });
    }
    shellMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.026, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }), NS);
    shellMesh.frustumCulled = false; shellMesh.castShadow = false;
    for (let i = 0; i < NS; i++) { shellMesh.setMatrixAt(i, ZERO); shellMesh.setColorAt(i, tint.setHex(0xc9a24a)); shells.push({ on: false }); }
    G.scene.add(shellMesh);
  };

  G.damageNumber = function (x, y, z, dmg, head) {
    const o = nums[ni], g = o.g, txt = String(Math.round(dmg)) + (head ? '!' : '');     // 머리 명중은 색 말고도 느낌표와 큰 글씨로 알린다
    ni = (ni + 1) % NN;
    g.clearRect(0, 0, 128, 64);
    g.font = '800 ' + (head ? 52 : 40) + "px 'Martian Mono', Consolas, monospace"; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 6; g.strokeStyle = 'rgba(10,18,22,0.85)'; g.strokeText(txt, 64, 34, 120);
    g.fillStyle = head ? (G.opt.cvd ? '#ffd23f' : '#ff8a5c') : '#eef3f1'; g.fillText(txt, 64, 34, 120);
    o.t.needsUpdate = true;
    o.s.position.set(x, y + 0.25, z); o.s.visible = true; o.life = 0.8;
  };
  G.botFlash = function (x, y, z) {
    const o = flashes[fi];
    fi = (fi + 1) % NF;
    o.s.position.set(x, y, z); o.s.material.rotation = Math.random() * 3; o.s.visible = true; o.life = 0.06;
    o.s.scale.setScalar((0.5 + Math.random() * 0.25) * (1 + 0.6 * (G.nightK || 0)) * Math.max(1, Math.hypot(x - G.player.hx, z - G.player.hz) / 70));      // 멀리서도 번쩍임이 한 점으로 사라지지 않게
  };

  /* 유리 조각: 깨진 창에서 쏟아져 나와 빙글 돌며 떨어지고, 땅(집 안이면 바닥)에 닿으면 납작하게 누웠다가 스러진다. 조각마다 크기가 다르다 */
  const NSH = G.isQuest ? 36 : 64, shardS = [];
  let shardM = null, shI = 0;
  function mkShards() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.5, 0, 0.45, -0.35, 0, -0.4, -0.3, 0], 3));
      g.computeVertexNormals();
      shardM = new THREE.InstancedMesh(g, new THREE.MeshPhongMaterial({ color: 0xbfd9e6, specular: 0xffffff, shininess: 90, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }), NSH);
      shardM.frustumCulled = false; shardM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < NSH; i++) { shardM.setMatrixAt(i, ZERO); shardS.push({ t: 9 }); }
      G.scene.add(shardM); shardM.visible = false;
  }
  G.on('init', () => { if (!shardM) mkShards(); });             // 첫 유리에서 끊기지 않게 셰이더를 시작할 때 함께 만든다(warm.js)
  G.shards = function (p, hx, hy, hz, nx, nz) {
    if (!shardM) mkShards();
    shardM.visible = true;
    const cnt = G.isQuest ? 12 : 20, tx = p.ax ? 1 : 0, tz = p.ax ? 0 : 1, cu = (p.a + p.b) / 2;
    for (let k = 0; k < cnt; k++) {
      const s = shardS[shI]; shI = (shI + 1) % NSH;
      const u = cu + (Math.random() - 0.5) * (p.b - p.a) * 0.9, v = p.y0 + Math.random() * (p.y1 - p.y0), w = Math.random() < 0.5 ? 0.6 : 0;   // 반쯤은 맞은 자리 가까이에서
      s.x = (p.ax ? u : p.f) * (1 - w) + hx * w; s.y = v * (1 - w) + hy * w; s.z = (p.ax ? p.f : u) * (1 - w) + hz * w;
      const back = Math.random() < 0.38, sp = back ? -(0.3 + Math.random() * 0.9) : 1 + Math.random() * 2.6;    // 셋에 하나꼴은 이쪽으로 떨어져 벽을 따라 쏟아진다
      s.vx = nx * sp + tx * (Math.random() - 0.5) * 1.6; s.vz = nz * sp + tz * (Math.random() - 0.5) * 1.6; s.vy = back ? Math.random() * 0.6 : 0.4 + Math.random() * 1.8;
      s.rx = Math.random() * 6; s.ry = Math.random() * 6; s.rz = Math.random() * 6;
      s.wx = (Math.random() - 0.5) * 18; s.wy = (Math.random() - 0.5) * 18; s.wz = (Math.random() - 0.5) * 18;
      s.sz = 0.035 + Math.random() * 0.07; s.t = 0; s.rest = false;
    }
  };
  /* 발자국: 모래사장·흙길·다진 마당·분화구 재를 밟으면 군화 자국(앞바닥과 뒤꿈치, 가로 홈)이 찍혀 30초 남았다가 15초에 걸쳐 흐려진다.
     풀밭은 풀에 가려 찍지 않고, 집 바닥·부두·물속에도 찍지 않는다. 누가 어디로 지나갔는지 보인다 */
  const NFP = G.isQuest ? 70 : 150, FPL = 45, fpAge = new Float32Array(NFP).fill(999), fpCol = new THREE.Color();
  let fpM = null, fpI = 0;
  G.printable = function (x, z) {
    const h = G.heightAt(x, z);
    if (h < 0.08 || G.floorAt(x, z) > h + 0.05) return false;
    return h < 1.3 || G.pathK(x, z) > 0.4 || G.flatW(x, z) > 0.45 || G.crater(x, z) < 46;
  };
  G.footprint = function (x, z, yaw, left) {
    if (!G.printable(x, z)) return;
    if (!fpM) {
      const c = document.createElement('canvas'); c.width = 64; c.height = 128;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.filter = 'blur(2px)';                 // 모래가 눌린 자국처럼 가장자리를 흐리게
      g.beginPath(); g.ellipse(32, 38, 21, 33, 0, 0, 6.2832); g.fill(); g.beginPath(); g.ellipse(32, 99, 16, 21, 0, 0, 6.2832); g.fill();
      g.globalCompositeOperation = 'destination-out'; g.filter = 'blur(1px)'; g.fillStyle = 'rgba(0,0,0,0.6)';
      for (let y = 12; y < 70; y += 9) g.fillRect(10, y, 44, 3);
      for (let y = 85; y < 118; y += 9) g.fillRect(14, y, 36, 3);
      const geo = new THREE.PlaneGeometry(0.13, 0.3); geo.rotateX(-Math.PI / 2); geo.rotateY(Math.PI);          // 앞꿈치가 +z(걷는 쪽)
      const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0x7a6a52, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      mat.onBeforeCompile = (sh) => {                          // 자국마다의 진하기(instanceColor.r)를 투명도로 쓴다
        sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_INSTANCING_COLOR\ndiffuseColor.a *= vColor.r; diffuseColor.rgb = diffuse;\n#endif');
      };
      fpM = new THREE.InstancedMesh(geo, mat, NFP);
      fpM.frustumCulled = false; fpM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); fpM.renderOrder = 1;
      for (let i = 0; i < NFP; i++) { fpM.setMatrixAt(i, ZERO); fpM.setColorAt(i, fpCol.setRGB(0, 0, 0)); }
      G.scene.add(fpM);
    }
    const i = fpI; fpI = (fpI + 1) % NFP;
    d.position.set(x, G.heightAt(x, z) + 0.015, z); d.rotation.set(0, yaw + (left ? 0.07 : -0.07), 0); d.scale.set(left ? -1 : 1, 1, 1); d.updateMatrix();
    fpM.setMatrixAt(i, d.matrix); const a0 = G.wetK && G.wetK.value > 0 ? 0.6 : 0.42; fpM.setColorAt(i, fpCol.setRGB(a0, a0, a0)); fpAge[i] = 0;
    fpM.instanceMatrix.needsUpdate = true; fpM.instanceColor.needsUpdate = true;
  };
  /* 바퀴 자국: 사륜차가 발자국이 남는 땅(모래·흙길·마당·재)을 달리면 뒷바퀴 둘이 1.2 m마다 자국 띠(사선 무늬 홈)를 이어 찍는다. 발자국처럼 흐려진다 */
  const NTR = G.isQuest ? 120 : 300, trAge = new Float32Array(NTR).fill(999);
  let trM = null, trI = 0;
  G.tireMark = function (x, z, yaw, len) {
    len = len || 1.3;
    if (!G.printable(x, z)) return;
    if (!trM) {
      const c = document.createElement('canvas'); c.width = 64; c.height = 256;
      const g = c.getContext('2d'); g.filter = 'blur(1.5px)'; g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(6, 0, 52, 256);
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.55)';
      for (let y = -16; y < 272; y += 22) { g.save(); g.translate(18, y); g.rotate(-0.5); g.fillRect(-14, -3, 28, 6); g.restore(); g.save(); g.translate(46, y + 11); g.rotate(0.5); g.fillRect(-14, -3, 28, 6); g.restore(); }   // 엇갈린 사선 홈
      const tex = new THREE.CanvasTexture(c); tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 2);
      const geo = new THREE.PlaneGeometry(0.24, 1.3); geo.rotateX(-Math.PI / 2);                         // 1.2 m 간격보다 조금 길게(굽은 길에서도 이어진다)
      const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0x6e604a, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      mat.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_INSTANCING_COLOR\ndiffuseColor.a *= vColor.r; diffuseColor.rgb = diffuse;\n#endif');
      };
      trM = new THREE.InstancedMesh(geo, mat, NTR);
      trM.frustumCulled = false; trM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); trM.renderOrder = 1;
      for (let i = 0; i < NTR; i++) { trM.setMatrixAt(i, ZERO); trM.setColorAt(i, fpCol.setRGB(0, 0, 0)); }
      G.scene.add(trM);
    }
    const i = trI; trI = (trI + 1) % NTR;
    /* 띠(1.3 m)는 앞뒤 끝의 땅 높이대로 기울인다: 평평하게 두면 비탈에서 양 끝이 땅속에 묻혀 가운데만 보였다 */
    const ex = Math.sin(yaw) * len / 2, ez = Math.cos(yaw) * len / 2, hA = G.heightAt(x + ex, z + ez), hB = G.heightAt(x - ex, z - ez);
    d.position.set(x, Math.max((hA + hB) / 2, G.heightAt(x, z)) + 0.02, z); d.rotation.order = 'YXZ'; d.rotation.set(-Math.atan2(hA - hB, len), yaw, 0);
    d.scale.set(1, 1, len / 1.3); d.updateMatrix(); d.rotation.order = 'XYZ';
    trM.setMatrixAt(i, d.matrix); const a0 = G.wetK && G.wetK.value > 0 ? 0.6 : 0.42; trM.setColorAt(i, fpCol.setRGB(a0, a0, a0)); trAge[i] = 0;
    trM.instanceMatrix.needsUpdate = true; trM.instanceColor.needsUpdate = true;
  };
  function updateTracks(dt) {
    if (!trM) return;
    let ch = false;
    for (let i = 0; i < NTR; i++) {
      if (trAge[i] > FPL) continue;
      trAge[i] += dt;
      if (trAge[i] > FPL - 15) {
        ch = true;
        if (trAge[i] > FPL) trM.setMatrixAt(i, ZERO); else { const k = ((FPL - trAge[i]) / 15) * 0.42; trM.setColorAt(i, fpCol.setRGB(k, k, k)); }
      }
    }
    if (ch) { trM.instanceColor.needsUpdate = true; trM.instanceMatrix.needsUpdate = true; }
  }
  function updatePrints(dt) {
    updateTracks(dt);
    if (!fpM) return;
    let ch = false;
    for (let i = 0; i < NFP; i++) {
      if (fpAge[i] > FPL) continue;
      fpAge[i] += dt;
      if (fpAge[i] > FPL - 15) {
        ch = true;
        if (fpAge[i] > FPL) fpM.setMatrixAt(i, ZERO); else { const k = ((FPL - fpAge[i]) / 15) * 0.42; fpM.setColorAt(i, fpCol.setRGB(k, k, k)); }
      }
    }
    if (ch) { fpM.instanceColor.needsUpdate = true; fpM.instanceMatrix.needsUpdate = true; }
  }
  function updateShards(dt) {
    if (!shardM) return;
    let any = false;
    for (let i = 0; i < NSH; i++) {
      const s = shardS[i];
      if (s.t >= 2.4) continue;
      any = true; s.t += dt;
      if (!s.rest) {
        s.vy -= 9.8 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.rx += s.wx * dt; s.ry += s.wy * dt; s.rz += s.wz * dt;
        const fl = G.floorAt(s.x, s.z) + 0.004;
        if (s.y < fl) { s.y = fl; s.rest = true; s.rx = -1.5708; s.ry = 0; }        // 납작하게 눕는다
      }
      const k = s.t >= 2.4 ? 0 : s.t > 1.9 ? 1 - (s.t - 1.9) / 0.5 : 1;
      if (k <= 0) { shardM.setMatrixAt(i, ZERO); continue; }
      d.position.set(s.x, s.y, s.z); d.rotation.set(s.rx, s.ry, s.rz); d.scale.setScalar(s.sz * k); d.updateMatrix(); shardM.setMatrixAt(i, d.matrix);
    }
    if (any || shardM.userData.dirty) { shardM.instanceMatrix.needsUpdate = true; shardM.userData.dirty = any; if (!any) shardM.visible = false; }
  }
  /* 저격수 조준경 반짝임: 저격총을 든 봇이 나를 겨누고 싸우는 중이면 그 조준경이 12~260 m에서 반짝인다(멀어도 같은 크기로 보이게).
     어디서 노리는지 알려 주는 경고. 벽 뒤에서는 가려진다 */
  const glints = [];
  let glintT = null;
  function glintTex() {                                        // 흰 심과 가로·세로로 길게 뻗은 빛살(✦): 밝은 하늘 앞에서도 알아보게
    if (glintT) return glintT;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 40);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,240,0.9)'); r.addColorStop(1, 'rgba(255,250,220,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    for (const hz of [true, false]) {
      const lg = hz ? g.createLinearGradient(0, 0, 128, 0) : g.createLinearGradient(0, 0, 0, 128);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,1)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lg; if (hz) g.fillRect(0, 61, 128, 6); else g.fillRect(61, 0, 6, 128);
    }
    return (glintT = new THREE.CanvasTexture(c));
  }
  function updateGlints(now) {
    const P = G.player;
    let n = 0;
    if (G.state === 'play' && P.alive) for (const b of G.bots) {
      if (n >= 4) break;
      if (!b.alive || b.down || b.weapon !== 'sniper' || !b.aim || b.mode !== 'fight' || !b.target || !b.target.isPlayer) continue;
      const d = Math.hypot(b.x - P.hx, b.z - P.hz);
      if (d > 260 || d < 12) continue;
      let s = glints[n];
      if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex(), color: 0xffffff, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.renderOrder = 3; glints.push(s); G.scene.add(s); }   // 재 폭풍 벽(renderOrder 2)보다 나중에: 먼저 그리면 벽의 안개가 덧칠돼 거의 안 보였다   // 보통 섞기: 밝은 배경에서도 심이 하얗게 덮인다(더하기 섞기는 묻혔다)
      const k = 0.6 + 0.4 * Math.abs(Math.sin(now * 6 + b.id));
      s.visible = true; s.material.opacity = k; s.scale.setScalar(d * 0.09 * (0.8 + 0.4 * k));           // 화면에서 4~6° 크기(흰 심이 몇 픽셀에 그치면 눈에 띄지 않았다)
      s.position.set(b.x + Math.sin(b.yaw) * 0.35, b.y + (b.crouch ? 1.05 : 1.62), b.z + Math.cos(b.yaw) * 0.35);
      n++;
    }
    for (let i = n; i < glints.length; i++) glints[i].visible = false;
  }
  G.updateFx = function (dt) {
    const P = G.player;
    updateShards(dt); updatePrints(dt); updateGlints(G.now || 0);
    for (const o of nums) {
      if (o.life <= 0) continue;
      o.life -= dt; o.s.position.y += dt * 0.9;
      const k = 0.035 * Math.max(4, Math.hypot(o.s.position.x - P.hx, o.s.position.z - P.hz));     // 멀어도 같은 크기로 보이게
      o.s.scale.set(k * 2, k, 1); o.s.material.opacity = Math.min(1, o.life * 3);
      if (o.life <= 0) o.s.visible = false;
    }
    for (const o of flashes) if (o.life > 0 && (o.life -= dt) <= 0) o.s.visible = false;
    let moved = false;
    for (let i = 0; i < NS; i++) {
      const s = shells[i];
      if (!s.on) continue;
      moved = true; s.t += dt;
      if (!s.rest) {
        s.vy -= 9.8 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
        s.rx += s.wx * dt; s.ry += s.wy * dt; s.rz += s.wz * dt;
        const fl = G.floorAt(s.x, s.z) + 0.006 * s.s;
        if (s.y < fl) {                                         // 땅에 닿았다: 세게 떨어졌으면 튀고, 아니면 옆으로 눕는다
          s.y = fl;
          if (s.vy < -1.1 && s.hops < 2) { s.vy *= -0.3; s.vx *= 0.5; s.vz *= 0.5; s.wx *= 0.4; s.wz *= 0.4; s.hops++; if (s.hops === 1 && G.audio.clink) G.audio.clink(9, 0); }
          else { s.rest = true; s.rx = 1.5708; s.rz = 0; }
        }
      }
      const k = s.t > 3.5 ? 1 - (s.t - 3.5) / 0.5 : 1;
      if (k <= 0 || s.y < -50) { s.on = false; shellMesh.setMatrixAt(i, ZERO); continue; }
      d.position.set(s.x, s.y, s.z); d.rotation.set(s.rx, s.ry, s.rz); d.scale.set(s.s * k, s.l * k, s.s * k); d.updateMatrix();
      shellMesh.setMatrixAt(i, d.matrix);
    }
    if (moved || shellMesh.userData.dirty) { shellMesh.instanceMatrix.needsUpdate = true; shellMesh.userData.dirty = moved; }
  };
  G.resetFx = function () {
    for (let i = 0; i < NS; i++) { shells[i].on = false; shellMesh.setMatrixAt(i, ZERO); }
    shellMesh.instanceMatrix.needsUpdate = true;
    if (G.resetFx2) G.resetFx2();                              // 탄흔·먼지·궤적
    if (shardM) { for (let i = 0; i < NSH; i++) { shardS[i].t = 9; shardM.setMatrixAt(i, ZERO); } shardM.instanceMatrix.needsUpdate = true; }
    if (fpM) { fpAge.fill(999); for (let i = 0; i < NFP; i++) fpM.setMatrixAt(i, ZERO); fpM.instanceMatrix.needsUpdate = true; }
    if (trM) { trAge.fill(999); for (let i = 0; i < NTR; i++) trM.setMatrixAt(i, ZERO); trM.instanceMatrix.needsUpdate = true; }
    if (G.resetGlass) G.resetGlass();                          // 깨진 창유리를 되돌린다
  };
})();
