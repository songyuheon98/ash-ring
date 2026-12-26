/* 잿빛 고리 · ambient — 비와 등대, 주변 소리: 바람·파도·비·새·밤벌레, 내 발소리와 가까운 상대의 발소리, 낮은 체력의 심장 소리 */
(function () {
  'use strict';
  const G = window.G, P = G.player;

  /* 비(날씨 '비 오는 날'): 눈 둘레 14 m 기둥 안에서 빗줄기가 떨어진다. 집·창고 지붕 아래(건물 자리 안)에는 내리지 않는다 */
  const RN = G.isQuest ? 360 : 800, RR = 14, RH = 12, cam = new THREE.Vector3();
  let rain = null, rp = null, rv = null, roofed = false, boltT = 10, flashT = 0, baseExp = 0;
  /* 번개: 비 오는 날 15~40초마다 하늘이 두 번 번쩍이고(밝기를 잠깐 올린다), 1~3초 뒤 천둥이 울린다.
     머리에 쓴 화면에서 갑자기 번쩍이면 눈이 부시므로 VR에서는 더 약하게 */
  function lightning(dt, on) {
    const R = G.renderer;
    if (!on) { if (flashT > 0) { flashT = 0; R.toneMappingExposure = baseExp; } return; }
    if ((boltT -= dt) <= 0) {
      boltT = 15 + Math.random() * 25;
      if (flashT <= 0) baseExp = R.toneMappingExposure;
      flashT = 0.34;
      if (G.audio.thunder) G.audio.thunder(1 + Math.random() * 2);
    }
    if (flashT > 0) {
      flashT -= dt;
      const k = flashT <= 0 ? 0 : flashT > 0.26 ? 1 : flashT > 0.18 ? 0.2 : flashT > 0.08 ? 0.7 : 0.1;
      R.toneMappingExposure = baseExp * (1 + k * (G.inVR ? 0.25 : 0.55));
    }
  }
  /* 건물 자리 안인가. 섬 전체의 건물을 빗방울마다 훑지 않도록, 눈 둘레 30 m에 걸친 것만 추려 두고 본다(8 m 움직일 때마다 다시 추린다) */
  const close = [];
  let cx = 1e9, cz = 1e9, fn = -1;
  function gather() {
    if (fn === G.footprints.length && Math.hypot(cam.x - cx, cam.z - cz) < 8) return;
    cx = cam.x; cz = cam.z; fn = G.footprints.length; close.length = 0;
    for (const f of G.footprints) if (f.x1 > cx - 30 && f.x0 < cx + 30 && f.z1 > cz - 30 && f.z0 < cz + 30) close.push(f);
  }
  const under = (x, z) => { for (let i = 0; i < close.length; i++) { const f = close[i]; if (x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) return true; } return false; };
  function drop(i, any) {
    let x = 0, z = 0, k = 0;
    do { const a = Math.random() * 6.2832, r = Math.sqrt(Math.random()) * RR; x = cam.x + Math.cos(a) * r; z = cam.z + Math.sin(a) * r; } while (under(x, z) && ++k < 4);
    rp[i * 3] = x; rp[i * 3 + 1] = under(x, z) ? -999 : cam.y + (any ? (Math.random() - 0.35) * RH : RH * 0.6 + Math.random() * RH * 0.4); rp[i * 3 + 2] = z;
    rv[i] = 8.5 + Math.random() * 3;
  }
  /* 빗방울이 떨어진 자리에 번지는 물결 고리: 눈 둘레 7 m 안의 땅·물에 1초에 220개(Quest 90개). 땅이 기운 만큼 눕히고,
     지붕 밑(건물 자리)에는 생기지 않는다. 고리는 0.35초 동안 커지며 흐려진다 */
  const SN = G.isQuest ? 28 : 64, SR = 7, SLIFE = 0.35;
  let rings = null, rAge = null, rPos = null, rQ = null, rNext = 0, rAcc = 0;
  const qq = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), nn = new THREE.Vector3(), mm = new THREE.Matrix4(), pp = new THREE.Vector3(), ss = new THREE.Vector3(), cc = new THREE.Color();
  function splashes(dt, on) {
    if (!rings) {
      if (!on) return;
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 17, 32, 32, 31);
      grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(0.55, 'rgba(255,255,255,0.95)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
      const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
      rings = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), SN);
      rings.frustumCulled = false; rings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      rAge = new Float32Array(SN).fill(9); rPos = new Float32Array(SN * 3); rQ = new Float32Array(SN * 4);
      for (let i = 0; i < SN; i++) { rings.setMatrixAt(i, mm.makeScale(0, 0, 0)); rings.setColorAt(i, cc.setRGB(0, 0, 0)); }
      G.scene.add(rings);
    }
    rings.visible = on;
    if (!on) return;
    rAcc += dt * (G.isQuest ? 90 : 220);
    for (let tries = 0; rAcc >= 1 && tries < 24; tries++) {
      rAcc--;
      const a = Math.random() * 6.2832, r = Math.sqrt(Math.random()) * SR, x = cam.x + Math.cos(a) * r, z = cam.z + Math.sin(a) * r;
      if (under(x, z)) continue;
      const h = G.heightAt(x, z), i = rNext; rNext = (rNext + 1) % SN;
      if (h < 0) { rPos[i * 3 + 1] = 0.015; nn.set(0, 1, 0); }                     // 바다·물가: 물 위에 번진다
      else { rPos[i * 3 + 1] = h + 0.03; nn.set(G.heightAt(x - 0.4, z) - G.heightAt(x + 0.4, z), 0.8, G.heightAt(x, z - 0.4) - G.heightAt(x, z + 0.4)).normalize(); }
      rPos[i * 3] = x; rPos[i * 3 + 2] = z; qq.setFromUnitVectors(UP, nn); qq.toArray(rQ, i * 4); rAge[i] = 0;
    }
    if (rAcc > 1) rAcc = 0;
    for (let i = 0; i < SN; i++) {
      if (rAge[i] >= SLIFE) continue;
      rAge[i] += dt;
      const k = Math.min(1, rAge[i] / SLIFE), e = 1 - (1 - k) * (1 - k), sc = 0.05 + 0.22 * e;
      pp.set(rPos[i * 3], rPos[i * 3 + 1], rPos[i * 3 + 2]); qq.fromArray(rQ, i * 4); ss.set(sc, 1, sc);
      rings.setMatrixAt(i, k >= 1 ? mm.makeScale(0, 0, 0) : mm.compose(pp, qq, ss));
      const v = 0.44 * Math.pow(1 - k, 1.5); rings.setColorAt(i, cc.setRGB(v * 0.9, v * 0.95, v));
    }
    rings.instanceMatrix.needsUpdate = true; rings.instanceColor.needsUpdate = true;
  }
  /* 등대 불빛(맑은 낮이 아니면): 등롯방에서 빛줄기 두 갈래가 마주 보고 천천히 돌며 둘레를 훑고, 끝으로 갈수록 흐려진다.
     빛줄기가 이쪽을 지날 때 등불이 번쩍 밝아진다(멀리서 보는 등대의 깜빡임) */
  let beam = null, glow = null;
  const lv = new THREE.Vector3();
  function lighthouse(dt) {
    const L = G.LAMP || (G.poiById && G.poiById.light), on = G.skyIdx !== 0;
    if (!L || (!beam && !on)) return;
    if (!beam) {
      const g = new THREE.CylinderGeometry(0.35, 6, 80, 16, 1, true);
      g.translate(0, -40, 0); g.rotateZ(Math.PI / 2);                            // 좁은 끝이 등롯방, 넓은 끝이 80 m 밖(+x 쪽)
      const p = g.attributes.position, col = [];
      for (let i = 0; i < p.count; i++) { const k = Math.pow(1 - Math.min(1, Math.hypot(p.getX(i), p.getY(i)) / 80), 1.6); col.push(k, k, k); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const mat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, vertexColors: true, transparent: true, opacity: 0.085, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const b1 = new THREE.Mesh(g, mat), b2 = new THREE.Mesh(g, mat);
      b2.rotation.y = Math.PI; b1.frustumCulled = b2.frustumCulled = false;
      beam = new THREE.Group(); beam.add(b1, b2); beam.position.set(L.x, G.LAMP ? L.y : L.y + 15.2, L.z);
      glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.softTex(), color: 0xffe2a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      glow.position.copy(beam.position);
      G.scene.add(beam, glow);
    }
    beam.visible = glow.visible = on;
    if (!on) return;
    beam.rotation.y += dt * 0.4;
    G.camera.getWorldPosition(lv);
    const dx = lv.x - L.x, dz = lv.z - L.z, dl = Math.hypot(dx, dz) || 1, th = beam.rotation.y;
    const face = Math.abs((Math.cos(th) * dx - Math.sin(th) * dz) / dl), k = 0.3 + 0.7 * Math.pow(face, 10);   // 빛줄기 방향과 나를 향한 방향이 겹칠수록 밝다
    glow.material.opacity = k; glow.scale.setScalar(4 + 6 * k);
  }

  G.updateRain = function (dt) {
    lighthouse(dt);
    const S = G.SKIES[G.skyIdx], on = !!(S && S.rain) && (G.state === 'play' || G.state === 'over' || G.state === 'lobby');
    G.camera.getWorldPosition(cam);
    if (on) gather();
    roofed = on && under(cam.x, cam.z);
    lightning(dt, on && !G.paused);
    splashes(dt, on || !!(S && S.drizzle) && (G.state === 'play' || G.state === 'over' || G.state === 'lobby'));
    if (!on) { if (rain) rain.visible = false; return; }
    if (!rain) {
      /* 빗줄기 하나: 엇갈린 가는 띠 두 장(어느 쪽에서 봐도 보인다). 바람에 살짝 기울어 있다 */
      const w = 0.008, L = 0.62, sl = 0.06, pos = [];
      for (const ax of [[1, 0], [0, 1]]) {
        const dx = ax[0] * w, dz = ax[1] * w;
        pos.push(-dx, 0, -dz, dx, 0, dz, dx + sl, L, dz, -dx, 0, -dz, dx + sl, L, dz, -dx + sl, L, -dz);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      rain = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xd6dee3, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide }), RN);
      rain.frustumCulled = false; rain.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.scene.add(rain);
      rp = new Float32Array(RN * 3); rv = new Float32Array(RN);
      const m = rain.instanceMatrix.array;
      for (let i = 0; i < RN; i++) { m.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], i * 16); drop(i, true); }
    }
    rain.visible = true;
    const m = rain.instanceMatrix.array;
    for (let i = 0; i < RN; i++) {
      const f = rv[i] * dt;
      rp[i * 3 + 1] -= f; rp[i * 3] -= f * 0.09;
      if (rp[i * 3 + 1] < cam.y - 6 || Math.abs(rp[i * 3] - cam.x) > RR * 1.3 || Math.abs(rp[i * 3 + 2] - cam.z) > RR * 1.3) drop(i, false);
      m[i * 16 + 12] = rp[i * 3]; m[i * 16 + 13] = rp[i * 3 + 1]; m[i * 16 + 14] = rp[i * 3 + 2];
    }
    rain.instanceMatrix.needsUpdate = true;
  };

  /* ---- 소리의 자리 ---- 방향만 묻는 옛 부름(G.panTo)이 어느 자리를 물었는지 소리 믹서에 알려 준다: 그래야 앞뒤와 실제 거리까지 살릴 수 있다 */
  const pan0 = G.panTo;
  G.panTo = function (x, z) { const v = pan0(x, z); if (G.audio.note) G.audio.note(x, z, v); return v; };

  /* 발밑의 재질. fx의 G.surfaceAt이 있으면 따르고, 없으면 땅 높이·집·길로 어림한다 */
  function surf(x, y, z) {
    if (G.surfaceAt) return G.surfaceAt(x, y, z);
    if (G.SHIP && y > G.SHIP.y - 2) return 'metal';
    const h = G.heightAt(x, z);
    if (h < 0.02 && y < 0.12) return 'water';
    if (y > h + 0.5) return 'wood';
    for (let i = 0; i < G.houses.length; i++) { const k = G.houses[i]; if (Math.abs(x - k.cx) < k.w / 2 && Math.abs(z - k.cz) < k.d / 2) return 'stone'; }
    return h < 1.25 ? 'sand' : G.pathK && G.pathK(x, z) > 0.4 ? 'dirt' : 'grass';
  }
  G.audio.mySurf = () => surf(P.hx, P.y, P.hz);
  const stride = (v) => 0.72 + v * 0.19;                       // 빨리 갈수록 보폭이 길다

  /* ---- 남의 발소리 ---- 뛰면 42 m, 걸으면 20 m, 숙이면 9 m, 엎드리면 6 m까지 들린다. 누구의 발소리인지 가리지 않는다(분대원은 조금 작게) */
  const at = { x: 0, y: 0, z: 0 };
  function steps(b, dt) {
    const v = b.speed || 0;
    if (!b.alive || v < 0.5 || b.air || b.hide || b.ride || b.veh >= 0) return;
    const dx = b.x - P.hx, dz = b.z - P.hz, d2 = dx * dx + dz * dz, run = v > 4.4;
    if (d2 > 1764) return;
    const low = b.prone ? 6 : b.crouch || b.down ? 9 : run ? 42 : 20, dy = b.y + 1.4 - P.hy, d = Math.sqrt(d2 + dy * dy);
    b.fs = (b.fs || 0) + v * dt;
    if (b.fs < (b.prone ? 0.7 : b.down ? 0.8 : stride(v))) return;
    b.fs = 0;
    if (d > low) return;
    at.x = b.x; at.y = b.y + 0.2; at.z = b.z;
    const A = G.audio;
    if (b.prone || b.down) { if (A.rustle) A.rustle(d, at); return; }
    A.stepSnd(surf(b.x, b.y + 0.02, b.z), run, d, at, (b.crouch ? 0.45 : 1) * (G.mate && G.mate(b, P) ? 0.6 : 1));
  }

  /* 상대가 하는 일의 소리: 장전(24 m), 회복(15 m), 뛰어내린 착지(34 m). 틈을 귀로 알아챌 수 있다. 상태가 바뀌는 순간만 본다 */
  function deeds(b) {
    const A = G.audio, dx = b.x - P.hx, dz = b.z - P.hz, d2 = dx * dx + dz * dz;
    if (!b.alive || d2 > 1200 || b.hide || b.ride) { if (b.sndH) b.sndH = false; b.sndR = false; b.sndY = -99; return; }
    const d = Math.sqrt(d2 + (b.y + 1 - P.hy) * (b.y + 1 - P.hy)), rl = b.reloadT > 0, hl = b.healT > 0;
    at.x = b.x; at.y = b.y + 1.1; at.z = b.z;
    if (rl !== !!b.sndR) { b.sndR = rl; A.botReload(b.weapon, rl ? 'out' : 'bolt', d, at); if (rl) b.sndI = b.reloadT * 0.45; }
    else if (rl && b.sndI > 0 && b.reloadT < b.sndI) { b.sndI = 0; A.botReload(b.weapon, 'in', d, at); }
    if (hl !== !!b.sndH) { b.sndH = hl; if (hl) A.botHeal(b.healK || b.healKind || 'bandage', d, at); else if (d < 16) A.stop('bheal', 0.15); }
    if (b.air) { if (!(b.sndY > b.y)) b.sndY = b.y; }
    else if (b.sndY > -50) { const drop = b.sndY - b.y; b.sndY = -99; if (drop > 0.7) { at.y = b.y + 0.2; A.botLand(G.clamp(drop / 7, 0.1, 1), d, at); } }
  }
  /* 남이 모는 탈것: 170 m 안에서 가장 가까운 것 하나의 엔진을 들려준다(내가 타고 있으면 내 엔진이 맡는다) */
  let car = null, carT = 0;
  const cars = (v) => !!v && !v.dead && (!!v.driver || v.remote || Math.abs(v.speed) > 1) && v.driver !== P;
  function traffic(dt) {
    const A = G.audio, L = G.vehicles;
    if (!L || !A.vehicle || P.vehicle) { car = null; return; }
    if ((carT -= dt) <= 0) {
      carT = 0.3;
      let bd = car && cars(car) ? Math.hypot(car.x - P.hx, car.z - P.hz) * 0.75 : 170, best = bd < 170 * 0.75 ? car : null;
      if (!best) bd = 170;
      for (let i = 0; i < L.length; i++) { const v = L[i]; if (v === best || !cars(v)) continue; const d = Math.hypot(v.x - P.hx, v.z - P.hz); if (d < bd) { bd = d; best = v; } }
      if (car && !best) A.vehicle(car.kind, false, 0, 0);
      car = best;
    }
    if (car) A.vehicle(car.kind || 'fourby', true, car.speed, Math.max(3.2, Math.hypot(car.x - P.hx, car.z - P.hz)));
  }

  let acc = 0, birdT = 3, gust = 0.5, skyN = -1, sort = 'day', wasAir = false, fall = 0;
  G.updateAmbient = function (dt) {
    const A = G.audio, s = G.state;
    if (!A.ctx && !A.M) return;
    if (A.update) A.update(dt);
    const S = G.SKIES[G.skyIdx], play = s === 'play' || s === 'over' || s === 'lobby', on = !G.paused;
    if (skyN !== G.skyIdx) {                                  // 하늘에 따라 우는 것이 다르다: 낮의 새, 저녁과 밤의 벌레, 비 오는 날에는 조용하다
      skyN = G.skyIdx; const n = (S && S.name) || '';
      sort = S && S.rain ? 'rain' : (S && S.night) || /밤/.test(n) ? 'night' : /녘|저녁|노을/.test(n) ? 'dusk' : 'day';
    }
    const gh = G.heightAt(P.hx, P.hz), above = P.hy - Math.max(gh, 0), storm = G.stormK || 0, inside = A.roof ? 0.32 : 1, low = above < 14;
    const rain = on && S && (S.rain || S.drizzle) && play, wet = S && S.rain ? 1 : S && S.drizzle ? S.drizzle * 0.7 : 0, r2 = roofed || A.roof;
    if (A.rainLevel) A.rainLevel(rain ? wet * (r2 ? 0.03 : 0.11) * G.clamp(1.3 - above / 60, 0.25, 1) : 0, rain && r2 ? wet : 0);   // 지붕 밑에서는 빗소리가 먹먹하고 지붕을 두드리는 소리가 난다
    /* 파도: 땅이 낮을수록(바닷가) 크고, 높이 떠 있으면 아득하다 */
    const sea = G.clamp(1 - gh / 9, 0, 1) * G.clamp(1 - above / 45, 0.15, 1) * 0.16 * (1 - storm * 0.6) * inside * G.clamp(1.3 - (G.coastR(Math.atan2(P.hz, P.hx)) - Math.hypot(P.hx, P.hz)) / 260, 0, 1);      // 섬 안쪽의 못가와 강가는 땅이 낮아도 파도 소리가 나지 않는다
    const PS = G.alive && G.alive.sound && G.alive.sound.on && !G.alive.sound.mute ? G.alive.sound.amb : null;      // 가까운 파도와 풀벌레는 자리 있는 소리(placesnd.js)가 맡는다: 그때 여기 것은 먼바다의 낮은 울림만 남기고 벌레는 쉰다
    A.seaLevel(G.paused || s === 'over' ? 0 : Math.max(sea * (PS && PS.surf.v > 0 ? 0.55 : 1), above > 40 && s !== 'title' && s !== 'room' ? 0.02 : 0));
    /* 바람: 높은 곳일수록 세고, 몇 초에 걸쳐 세졌다 잦아든다. 나뭇잎이 함께 쓸린다. 저녁과 밤에는 풀벌레가 운다 */
    gust += (G.noise2((G.now || 0) * 0.22, 7.3) - gust) * Math.min(1, dt * 1.5);
    const land = play && on && !P.air ? 1 : 0;
    if (A.wind) A.wind(land * (0.1 + 0.3 * G.clamp(gh / 45, 0, 1) + 0.16 * (sort === 'rain' ? 1 : 0) + 0.2 * storm) * (0.45 + 1.1 * gust) * inside);
    if (A.leaves) A.leaves(land * G.clamp((gh - 1.5) / 4, 0, 1) * (0.25 + 1.3 * gust * gust) * (1 - storm) * inside);
    if (A.bugs) A.bugs(land && low ? (sort === 'night' ? 1 : sort === 'dusk' ? 0.55 : 0) * G.clamp((gh - 1) / 3, 0, 1) * (1 - storm) * (A.roof ? 0.4 : 1) * (PS && PS.bug.v > 0 ? 0 : 1) : 0);
    if (A.heartbeat) A.heartbeat(s === 'play' && on && P.alive ? (P.down ? 0.8 : P.hp < 35 ? 0.2 + 0.8 * (1 - P.hp / 35) : 0) : 0);
    if (s === 'room' && A.ship && !(G.flight && G.flight.vis)) A.ship(on ? 0.07 : 0); else if (wasRoom && A.ship) A.ship(0);
    wasRoom = s === 'room';
    if ((s !== 'play' && s !== 'room') || G.paused) return;
    const own = !A.extStep;                                    // 움직임을 맡은 파일이 발소리를 직접 부르면 여기서는 쉰다
    if (own && !P.air && !P.vehicle && P.speed > 0.8) {
      acc += P.speed * dt * (P.crouch ? 0.6 : 1);
      if (acc > stride(P.speed)) { acc = 0; A.stepSnd(A.mySurf(), P.speed > 4.4, 0, 0); }
    } else acc = 1;
    if (P.air) { wasAir = true; fall = Math.min(fall, P.vy || 0); }
    else if (wasAir) { wasAir = false; if (!A.extLand && fall < -3.2 && !P.vehicle && A.landSnd) A.landSnd(G.clamp((-fall - 2) / 11, 0.15, 1)); fall = 0; }      // 땅에 내려선 소리
    if (s !== 'play') return;
    const L = G.bots;
    for (let i = 0; i < L.length; i++) { steps(L[i], dt); if (A.botReload) deeds(L[i]); }
    traffic(dt);
    if (G.net && G.net.on && G.others) for (let i = 0; i < G.others.length; i++) { steps(G.others[i], dt); if (A.botReload) deeds(G.others[i]); }
    if ((birdT -= dt) <= 0) {                                 // 폭풍 밖에서는 가끔 새가 운다: 바닷가 갈매기, 뭍의 새, 밤의 부엉이
      const day = sort === 'day' || sort === 'dusk';
      birdT = sort === 'night' ? 14 + Math.random() * 20 : 2.5 + Math.random() * 7;
      if (!low || storm > 0 || sort === 'rain') return;
      if (gh > 3) { if (day) A.chirp(); else A.chirp('owl'); } else if (day && gh > -6 && Math.random() < 0.5) A.chirp('gull');
    }
  };
  let wasRoom = false;
})();
