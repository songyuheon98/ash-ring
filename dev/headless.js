// 그림 없이 게임을 돌린다: 브라우저도 그래픽 칩도 없이 Node 안에서 게임 화면 여럿을 켜고 진짜 중계 서버에 붙여 규칙·멀티플레이를 시험한다.
//   const { open } = require('./headless.js');  const w = open({ url: 'http://127.0.0.1:8779/index.html#mute&k=a' });  w.G.tick(performance.now())
// THREE·문서·소리는 '무엇이든 받아 주는 것'(any)으로 바꿔 끼우고, 자리 계산에 쓰는 벡터·쿼터니언·물체 나무만 진짜로 셈한다. 모습은 시험할 수 없다.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');

/* ---- 무엇이든 받아 주는 것 ---- */
function any(seed) {
  const store = Object.assign(Object.create(null), seed);
  const f = function () {};
  return new Proxy(f, {
    get(t, k) {
      if (k in store) return store[k];
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === Symbol.iterator) return function* () {};
      if (typeof k === 'symbol' || k === 'then' || k === 'toJSON') return undefined;
      if (k === 'length' || k === 'count' || k === 'size') return 0;
      if (k === 'forEach' || k === 'map' || k === 'filter') return () => [];
      if (k === 'prototype') return t.prototype;
      return (store[k] = any());
    },
    set(t, k, v) { store[k] = v; return true; },
    has(t, k) { return k in store; },
    deleteProperty(t, k) { delete store[k]; return true; },
    apply() { return any(); },
    construct() { return any(); }
  });
}

/* ---- 진짜로 셈하는 것 ---- */
class Vector3 {
  constructor(x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setScalar(s) { return this.set(s, s, s); } setX(v) { this.x = v; return this; } setY(v) { this.y = v; return this; } setZ(v) { this.z = v; return this; }
  clone() { return new Vector3(this.x, this.y, this.z); } copy(v) { return this.set(+v.x, +v.y, +v.z); }
  add(v) { return this.set(this.x + v.x, this.y + v.y, this.z + v.z); } sub(v) { return this.set(this.x - v.x, this.y - v.y, this.z - v.z); }
  addVectors(a, b) { return this.set(a.x + b.x, a.y + b.y, a.z + b.z); } subVectors(a, b) { return this.set(a.x - b.x, a.y - b.y, a.z - b.z); }
  addScaledVector(v, s) { return this.set(this.x + v.x * s, this.y + v.y * s, this.z + v.z * s); } addScalar(s) { return this.set(this.x + s, this.y + s, this.z + s); }
  multiplyScalar(s) { return this.set(this.x * s, this.y * s, this.z * s); } divideScalar(s) { return this.multiplyScalar(1 / s); } multiply(v) { return this.set(this.x * v.x, this.y * v.y, this.z * v.z); }
  negate() { return this.multiplyScalar(-1); } dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  crossVectors(a, b) { return this.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); } cross(v) { return this.crossVectors(this.clone(), v); }
  lengthSq() { return this.dot(this); } length() { return Math.sqrt(this.lengthSq()); } normalize() { return this.multiplyScalar(1 / (this.length() || 1)); } setLength(l) { return this.normalize().multiplyScalar(l); }
  distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); } distanceToSquared(v) { return this.distanceTo(v) ** 2; }
  lerp(v, a) { return this.set(this.x + (v.x - this.x) * a, this.y + (v.y - this.y) * a, this.z + (v.z - this.z) * a); } lerpVectors(a, b, k) { return this.copy(a).lerp(b, k); }
  angleTo(v) { return Math.acos(Math.max(-1, Math.min(1, this.dot(v) / (this.length() * v.length() || 1)))); }
  applyQuaternion(q) { const x = this.x, y = this.y, z = this.z, ix = q.w * x + q.y * z - q.z * y, iy = q.w * y + q.z * x - q.x * z, iz = q.w * z + q.x * y - q.y * x, iw = -q.x * x - q.y * y - q.z * z; return this.set(ix * q.w + iw * -q.x + iy * -q.z - iz * -q.y, iy * q.w + iw * -q.y + iz * -q.x - ix * -q.z, iz * q.w + iw * -q.z + ix * -q.y - iy * -q.x); }
  applyEuler(e) { return this.applyQuaternion(new Quaternion().setFromEuler(e)); } applyAxisAngle(a, t) { return this.applyQuaternion(new Quaternion().setFromAxisAngle(a, t)); }
  applyMatrix4(m) { const e = m.elements, x = this.x, y = this.y, z = this.z; return e ? this.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]) : this; }
  transformDirection(m) { const e = m.elements, x = this.x, y = this.y, z = this.z; return this.set(e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z).normalize(); }
  setFromMatrixPosition(m) { return this.set(m.elements[12], m.elements[13], m.elements[14]); } setFromMatrixColumn(m, i) { return this.set(m.elements[i * 4], m.elements[i * 4 + 1], m.elements[i * 4 + 2]); }
  setFromSphericalCoords(r, p, t) { const s = Math.sin(p) * r; return this.set(s * Math.sin(t), Math.cos(p) * r, s * Math.cos(t)); }
  applyMatrix3() { return this; } applyNormalMatrix() { return this; } project() { return this; } unproject() { return this; } toArray() { return [this.x, this.y, this.z]; } fromArray(a, o) { o = o || 0; return this.set(a[o], a[o + 1], a[o + 2]); } fromBufferAttribute(a, i) { return a && a.getX ? this.set(a.getX(i) || 0, a.getY(i) || 0, a.getZ(i) || 0) : this.set(0, 0, 0); } equals(v) { return this.x === v.x && this.y === v.y && this.z === v.z; }
  min(v) { return this.set(Math.min(this.x, v.x), Math.min(this.y, v.y), Math.min(this.z, v.z)); } max(v) { return this.set(Math.max(this.x, v.x), Math.max(this.y, v.y), Math.max(this.z, v.z)); } clampLength(a, b) { const l = this.length() || 1; return this.multiplyScalar(Math.max(a, Math.min(b, l)) / l); }
}
class Vector2 { constructor(x, y) { this.x = x || 0; this.y = y || 0; } set(x, y) { this.x = x; this.y = y; return this; } copy(v) { return this.set(v.x, v.y); } clone() { return new Vector2(this.x, this.y); } length() { return Math.hypot(this.x, this.y); } }
class Quaternion {
  constructor(x, y, z, w) { this.isQuaternion = true; this.x = x || 0; this.y = y || 0; this.z = z || 0; this.w = w === undefined ? 1 : w; }
  set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; } copy(q) { return this.set(q.x, q.y, q.z, q.w); } clone() { return new Quaternion(this.x, this.y, this.z, this.w); } identity() { return this.set(0, 0, 0, 1); }
  setFromEuler(e) { const c1 = Math.cos(e.x / 2), c2 = Math.cos(e.y / 2), c3 = Math.cos(e.z / 2), s1 = Math.sin(e.x / 2), s2 = Math.sin(e.y / 2), s3 = Math.sin(e.z / 2), p = e.order === 'YXZ' ? [1, 1, -1, -1] : e.order === 'ZXY' ? [-1, 1, 1, -1] : [1, -1, 1, -1]; const a = s1 * c2 * c3, b = c1 * s2 * s3, c = c1 * s2 * c3, d = s1 * c2 * s3, g = c1 * c2 * s3, h = s1 * s2 * c3, i = c1 * c2 * c3, j = s1 * s2 * s3; return e.order === 'YXZ' ? this.set(a + b, c - d, g - h, i + j) : e.order === 'ZXY' ? this.set(a - b, c + d, g + h, i - j) : e.order === 'ZYX' ? this.set(a - b, c + d, g - h, i + j) : this.set(a + b, c - d, g + h, i - j); }
  setFromAxisAngle(a, t) { const s = Math.sin(t / 2); return this.set(a.x * s, a.y * s, a.z * s, Math.cos(t / 2)); }
  multiply(q) { return this.multiplyQuaternions(this, q); } premultiply(q) { return this.multiplyQuaternions(q, this); }
  multiplyQuaternions(a, b) { return this.set(a.x * b.w + a.w * b.x + a.y * b.z - a.z * b.y, a.y * b.w + a.w * b.y + a.z * b.x - a.x * b.z, a.z * b.w + a.w * b.z + a.x * b.y - a.y * b.x, a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z); }
  invert() { return this.set(-this.x, -this.y, -this.z, this.w); } conjugate() { return this.invert(); } normalize() { const l = Math.hypot(this.x, this.y, this.z, this.w) || 1; return this.set(this.x / l, this.y / l, this.z / l, this.w / l); }
  slerp(q, k) { const s = this.x * q.x + this.y * q.y + this.z * q.z + this.w * q.w < 0 ? -1 : 1; return this.set(this.x + (s * q.x - this.x) * k, this.y + (s * q.y - this.y) * k, this.z + (s * q.z - this.z) * k, this.w + (s * q.w - this.w) * k).normalize(); } slerpQuaternions(a, b, k) { return this.copy(a).slerp(b, k); }
  dot(q) { return this.x * q.x + this.y * q.y + this.z * q.z + this.w * q.w; } length() { return Math.sqrt(this.dot(this)); } equals(q) { return this.x === q.x && this.y === q.y && this.z === q.z && this.w === q.w; }
  angleTo(q) { return 2 * Math.acos(Math.min(1, Math.abs(this.x * q.x + this.y * q.y + this.z * q.z + this.w * q.w))); }
  setFromUnitVectors(a, b) { const r = a.dot(b) + 1; if (r < 1e-6) return this.set(0, 1, 0, 0); return this.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x, r).normalize(); }
  setFromRotationMatrix(m) { const e = m.elements, t = e[0] + e[5] + e[10]; if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); return this.set((e[6] - e[9]) * s, (e[8] - e[2]) * s, (e[1] - e[4]) * s, 0.25 / s); } if (e[0] > e[5] && e[0] > e[10]) { const s = 2 * Math.sqrt(1 + e[0] - e[5] - e[10]); return this.set(0.25 * s, (e[4] + e[1]) / s, (e[8] + e[2]) / s, (e[6] - e[9]) / s); } if (e[5] > e[10]) { const s = 2 * Math.sqrt(1 + e[5] - e[0] - e[10]); return this.set((e[4] + e[1]) / s, 0.25 * s, (e[9] + e[6]) / s, (e[8] - e[2]) / s); } const s = 2 * Math.sqrt(1 + e[10] - e[0] - e[5]); return this.set((e[8] + e[2]) / s, (e[9] + e[6]) / s, 0.25 * s, (e[1] - e[4]) / s); }
}
class Matrix4 {
  constructor() { this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  identity() { this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; return this; } copy(m) { this.elements = m.elements.slice(); return this; } clone() { return new Matrix4().copy(this); }
  compose(p, q, s) { const x2 = q.x * 2, y2 = q.y * 2, z2 = q.z * 2, xx = q.x * x2, xy = q.x * y2, xz = q.x * z2, yy = q.y * y2, yz = q.y * z2, zz = q.z * z2, wx = q.w * x2, wy = q.w * y2, wz = q.w * z2; this.elements = [(1 - yy - zz) * s.x, (xy + wz) * s.x, (xz - wy) * s.x, 0, (xy - wz) * s.y, (1 - xx - zz) * s.y, (yz + wx) * s.y, 0, (xz + wy) * s.z, (yz - wx) * s.z, (1 - xx - yy) * s.z, 0, p.x, p.y, p.z, 1]; return this; }
  multiplyMatrices(a, b) { const x = a.elements, y = b.elements, r = new Array(16); for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) r[c * 4 + i] = x[i] * y[c * 4] + x[i + 4] * y[c * 4 + 1] + x[i + 8] * y[c * 4 + 2] + x[i + 12] * y[c * 4 + 3]; this.elements = r; return this; }
  multiply(m) { return this.multiplyMatrices(this, m); } premultiply(m) { return this.multiplyMatrices(m, this); }
  decompose(p, q, s) { const e = this.elements; p.set(e[12], e[13], e[14]); const sx = Math.hypot(e[0], e[1], e[2]) || 1, sy = Math.hypot(e[4], e[5], e[6]) || 1, sz = Math.hypot(e[8], e[9], e[10]) || 1; s.set(sx, sy, sz); const m = new Matrix4(); m.elements = [e[0] / sx, e[1] / sx, e[2] / sx, 0, e[4] / sy, e[5] / sy, e[6] / sy, 0, e[8] / sz, e[9] / sz, e[10] / sz, 0, 0, 0, 0, 1]; q.setFromRotationMatrix(m); return this; }
  invert() { const p = new Vector3(), q = new Quaternion(), s = new Vector3(); this.decompose(p, q, s); q.invert(); const r = new Matrix4().compose(new Vector3(), q, new Vector3(1 / s.x, 1 / s.y, 1 / s.z)); const t = p.negate().applyMatrix4(r); this.elements = r.elements; this.elements[12] = t.x; this.elements[13] = t.y; this.elements[14] = t.z; return this; }
  makeRotationFromEuler(e) { return this.compose(new Vector3(), new Quaternion().setFromEuler(e), new Vector3(1, 1, 1)); } makeRotationFromQuaternion(q) { return this.compose(new Vector3(), q, new Vector3(1, 1, 1)); } makeRotationY(a) { return this.makeRotationFromEuler({ x: 0, y: a, z: 0, order: 'XYZ' }); } makeRotationX(a) { return this.makeRotationFromEuler({ x: a, y: 0, z: 0, order: 'XYZ' }); } makeRotationZ(a) { return this.makeRotationFromEuler({ x: 0, y: 0, z: a, order: 'XYZ' }); }
  makeTranslation(x, y, z) { this.identity(); this.setPosition(x, y, z); return this; } makeScale(x, y, z) { this.identity(); this.elements[0] = x; this.elements[5] = y; this.elements[10] = z; return this; } setPosition(x, y, z) { if (x && x.x !== undefined) { y = x.y; z = x.z; x = x.x; } this.elements[12] = x; this.elements[13] = y; this.elements[14] = z; return this; }
  lookAt() { return this; } makeBasis() { return this; } extractRotation(m) { return this.copy(m); } scale(v) { const e = this.elements; for (let i = 0; i < 3; i++) { e[i] *= v.x; e[4 + i] *= v.y; e[8 + i] *= v.z; } return this; } toArray(a, o) { a = a || []; for (let i = 0; i < 16; i++) a[(o || 0) + i] = this.elements[i]; return a; } fromArray(a, o) { for (let i = 0; i < 16; i++) this.elements[i] = a[(o || 0) + i]; return this; } determinant() { return 1; } makeOrthographic() { return this; } makePerspective() { return this; }
}
class Matrix3 { constructor() { this.elements = [1, 0, 0, 0, 1, 0, 0, 0, 1]; } getNormalMatrix() { return this; } setFromMatrix4() { return this; } copy() { return this; } }
class Euler {
  constructor(x, y, z, o) { this._x = x || 0; this._y = y || 0; this._z = z || 0; this._o = o || 'XYZ'; this.on = null; }
  get x() { return this._x; } set x(v) { this._x = v; if (this.on) this.on(); } get y() { return this._y; } set y(v) { this._y = v; if (this.on) this.on(); } get z() { return this._z; } set z(v) { this._z = v; if (this.on) this.on(); } get order() { return this._o; } set order(v) { this._o = v; if (this.on) this.on(); }
  set(x, y, z, o) { this._x = x; this._y = y; this._z = z; if (o) this._o = o; if (this.on) this.on(); return this; } copy(e) { return this.set(e.x, e.y, e.z, e.order); } clone() { return new Euler(this._x, this._y, this._z, this._o); }
  setFromQuaternion(q, o) { const m = new Matrix4().makeRotationFromQuaternion(q).elements, c = (v) => Math.max(-1, Math.min(1, v)); this._o = o || this._o; if (this._o === 'YXZ') { this._x = Math.asin(-c(m[9])); this._y = Math.atan2(m[8], m[10]); this._z = Math.atan2(m[1], m[5]); } else { this._y = Math.asin(c(m[8])); this._x = Math.atan2(-m[9], m[10]); this._z = Math.atan2(-m[4], m[0]); } if (this.on) this.on(); return this; }
}
let uid = 1;
class Object3D {
  constructor() {
    this.id = uid++; this.name = ''; this.position = new Vector3(); this.scale = new Vector3(1, 1, 1); this.up = new Vector3(0, 1, 0); this.children = []; this.parent = null; this.visible = true; this.userData = {}; this.matrix = new Matrix4(); this.matrixWorld = new Matrix4(); this.matrixAutoUpdate = true; this.renderOrder = 0; this.frustumCulled = true; this.layers = any();
    const q = new Quaternion(), e = new Euler(), me = this; let from = 'q';
    e.on = () => { q.setFromEuler(e); };
    const set0 = q.set; q.set = function (x, y, z, w) { set0.call(q, x, y, z, w); if (from === 'q') { from = 'e'; const on = e.on; e.on = null; e.setFromQuaternion(q, e.order); e.on = on; from = 'q'; } return q; };
    e.on = () => { if (from === 'e') return; from = 'e'; q.setFromEuler(e); from = 'q'; };
    this.quaternion = q; this.rotation = e;
  }
  add() { for (const c of arguments) { if (c.parent && c.parent.remove) c.parent.remove(c); c.parent = this; this.children.push(c); } return this; } attach(c) { return this.add(c); }
  remove() { for (const c of arguments) { const i = this.children.indexOf(c); if (i >= 0) { this.children.splice(i, 1); c.parent = null; } } return this; } removeFromParent() { if (this.parent) this.parent.remove(this); return this; } clear() { this.children.length = 0; return this; }
  traverse(f) { f(this); for (const c of this.children) if (c.traverse) c.traverse(f); } traverseVisible(f) { if (this.visible) { f(this); for (const c of this.children) if (c.traverseVisible) c.traverseVisible(f); } }
  updateMatrix() { this.matrix.compose(this.position, this.quaternion, this.scale); } updateWorldMatrix(p) { if (p && this.parent && this.parent.updateWorldMatrix) this.parent.updateWorldMatrix(true); if (this.matrixAutoUpdate) this.updateMatrix(); if (this.parent && this.parent.matrixWorld) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); }
  updateMatrixWorld() { this.updateWorldMatrix(true); } getWorldPosition(v) { this.updateWorldMatrix(true); return v.setFromMatrixPosition(this.matrixWorld); } getWorldQuaternion(q) { this.updateWorldMatrix(true); this.matrixWorld.decompose(new Vector3(), q, new Vector3()); return q; } getWorldScale(v) { return v.set(1, 1, 1); }
  getWorldDirection(v) { this.updateWorldMatrix(true); const e = this.matrixWorld.elements, s = this.isCamera ? -1 : 1; return v.set(e[8] * s, e[9] * s, e[10] * s).normalize(); } localToWorld(v) { this.updateWorldMatrix(true); return v.applyMatrix4(this.matrixWorld); } worldToLocal(v) { this.updateWorldMatrix(true); return v.applyMatrix4(this.matrixWorld.clone().invert()); }
  lookAt() {} rotateX(a) { this.rotation.x += a; return this; } rotateY(a) { this.rotation.y += a; return this; } rotateZ(a) { this.rotation.z += a; return this; } translateX(a) { this.position.x += a; return this; } translateY(a) { this.position.y += a; return this; } translateZ(a) { this.position.z += a; return this; } getObjectByName(n) { let r; this.traverse((o) => { if (!r && o.name === n) r = o; }); return r; }
  clone() { return new this.constructor(this.geometry, this.material); } copy() { return this; } raycast() {} applyMatrix4() { return this; } setRotationFromQuaternion(q) { this.quaternion.copy(q); }
}
class Mesh extends Object3D { constructor(g, m) { super(); this.isMesh = true; this.geometry = g || any(); this.material = m || any(); } }
class InstancedMesh extends Mesh { constructor(g, m, n) { super(g, m); this.count = n || 0; this.isInstancedMesh = true; this.instanceMatrix = { array: new Float32Array((n || 1) * 16), needsUpdate: false, setUsage() { return this; }, updateRange: {}, count: n || 0 }; this.instanceColor = null; } setMatrixAt(i, m) { this.instanceMatrix.array.set(m.elements, i * 16); } getMatrixAt(i, m) { for (let k = 0; k < 16; k++) m.elements[k] = this.instanceMatrix.array[i * 16 + k]; } setColorAt() { this.instanceColor = this.instanceColor || any(); } computeBoundingSphere() {} dispose() {} }
class Camera extends Object3D { constructor() { super(); this.isCamera = true; this.fov = 72; this.aspect = 1; this.near = 0.05; this.far = 5000; this.projectionMatrix = new Matrix4(); this.projectionMatrixInverse = new Matrix4(); this.matrixWorldInverse = new Matrix4(); this.zoom = 1; } updateProjectionMatrix() {} setViewOffset() {} clearViewOffset() {} getEffectiveFOV() { return this.fov; } setFocalLength() {} }
class PCamera extends Camera { constructor(f, a, n, r) { super(); this.fov = f; this.aspect = a; this.near = n; this.far = r; } }
class Color {
  constructor(r, g, b) { this.r = this.g = this.b = 1; if (r !== undefined) this.set(r, g, b); }
  set(r, g, b) { if (r instanceof Color) return this.copy(r); if (g !== undefined) { this.r = r; this.g = g; this.b = b; } else if (typeof r === 'number') this.setHex(r); return this; } setHex(h) { this.r = ((h >> 16) & 255) / 255; this.g = ((h >> 8) & 255) / 255; this.b = (h & 255) / 255; return this; } setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; } setHSL(h, s, l) { this.r = this.g = this.b = l; return this; } getHSL(o) { o = o || {}; o.h = 0; o.s = 0; o.l = this.r; return o; } setScalar(v) { this.r = this.g = this.b = v; return this; } setStyle() { return this; }
  copy(c) { this.r = +c.r; this.g = +c.g; this.b = +c.b; return this; } clone() { return new Color().copy(this); } lerp(c, k) { this.r += (c.r - this.r) * k; this.g += (c.g - this.g) * k; this.b += (c.b - this.b) * k; return this; } lerpColors(a, b, k) { return this.copy(a).lerp(b, k); } multiplyScalar(s) { this.r *= s; this.g *= s; this.b *= s; return this; } multiply(c) { this.r *= c.r; this.g *= c.g; this.b *= c.b; return this; } add(c) { this.r += c.r; this.g += c.g; this.b += c.b; return this; } offsetHSL() { return this; } getHex() { return 0; } getHexString() { return '000000'; } getStyle() { return '#000'; } convertSRGBToLinear() { return this; } convertLinearToSRGB() { return this; } toArray(a, o) { a = a || []; o = o || 0; a[o] = this.r; a[o + 1] = this.g; a[o + 2] = this.b; return a; } equals() { return false; }
}
class BufferAttribute { constructor(a, n) { this.array = a; this.itemSize = n; this.count = a ? a.length / n : 0; this.needsUpdate = false; this.updateRange = {}; } getX(i) { return this.array[i * this.itemSize]; } getY(i) { return this.array[i * this.itemSize + 1]; } getZ(i) { return this.array[i * this.itemSize + 2]; } getW(i) { return this.array[i * this.itemSize + 3]; } setX(i, v) { this.array[i * this.itemSize] = v; return this; } setY(i, v) { this.array[i * this.itemSize + 1] = v; return this; } setZ(i, v) { this.array[i * this.itemSize + 2] = v; return this; } setXY(i, x, y) { this.setX(i, x); this.setY(i, y); return this; } setXYZ(i, x, y, z) { this.setX(i, x); this.setY(i, y); this.setZ(i, z); return this; } setXYZW() { return this; } setUsage() { return this; } clone() { return new BufferAttribute(this.array.slice(), this.itemSize); } copyArray(a) { this.array.set(a); return this; } copy() { return this; } }
/* 도형: 자리 자료를 세 점짜리 하나로 때운다(그리지 않으니 모양은 필요 없다) */
class Geo {
  constructor() { this.attributes = {}; this.index = null; this.groups = []; this.userData = {}; this.morphAttributes = {}; this.boundingSphere = { center: new Vector3(), radius: 1, clone() { return this; } }; this.boundingBox = { min: new Vector3(-1, -1, -1), max: new Vector3(1, 1, 1), getCenter: (v) => v.set(0, 0, 0), getSize: (v) => v.set(1, 1, 1) }; this.drawRange = { start: 0, count: Infinity }; this.isBufferGeometry = true; this.instanceCount = 0; }
  setAttribute(k, a) { this.attributes[k] = a; return this; } getAttribute(k) { return this.attributes[k]; } deleteAttribute(k) { delete this.attributes[k]; return this; } hasAttribute(k) { return k in this.attributes; } setIndex(a) { this.index = Array.isArray(a) ? new BufferAttribute(new Uint32Array(a), 1) : a; return this; } getIndex() { return this.index; }
  translate() { return this; } rotateX() { return this; } rotateY() { return this; } rotateZ() { return this; } scale() { return this; } applyMatrix4() { return this; } applyQuaternion() { return this; } center() { return this; } lookAt() { return this; } computeVertexNormals() { if (this.attributes.position && !this.attributes.normal) this.attributes.normal = new BufferAttribute(new Float32Array(this.attributes.position.array.length), 3); return this; } computeBoundingSphere() {} computeBoundingBox() {} computeTangents() {} normalizeNormals() {} dispose() {} addGroup() {} clearGroups() {} setDrawRange() {} setFromPoints() { return this; }
  toNonIndexed() { const g = this.clone(); if (this.index) { const ix = this.index.array; for (const k in this.attributes) { const a = this.attributes[k], n = a.itemSize, o = new a.array.constructor(ix.length * n); for (let i = 0; i < ix.length; i++) for (let j = 0; j < n; j++) o[i * n + j] = a.array[ix[i] * n + j]; g.attributes[k] = new BufferAttribute(o, n); } } g.index = null; return g; }
  clone() { const g = new Geo(); for (const k in this.attributes) g.attributes[k] = this.attributes[k].clone ? this.attributes[k].clone() : this.attributes[k]; g.index = this.index ? new BufferAttribute(this.index.array.slice(), 1) : null; g.parameters = this.parameters; return g; } copy(g) { Object.assign(this, g.clone()); return this; }
}
class Shape3 extends Geo { constructor() { super(); this.parameters = {}; const n = 4; this.attributes.position = new BufferAttribute(new Float32Array(n * 3), 3); this.attributes.normal = new BufferAttribute(new Float32Array(n * 3), 3); this.attributes.uv = new BufferAttribute(new Float32Array(n * 2), 2); this.index = new BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1); } }
class Poly3 extends Shape3 { constructor() { super(); const n = 60, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const y = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - y * y); a[i * 3] = Math.cos(i * 2.4) * r; a[i * 3 + 1] = y; a[i * 3 + 2] = Math.sin(i * 2.4) * r; } this.attributes.position = new BufferAttribute(a, 3); this.attributes.normal = new BufferAttribute(a.slice(), 3); this.attributes.uv = new BufferAttribute(new Float32Array(n * 2), 2); this.index = null; } }
class Material { constructor(o) { this.color = new Color(); this.emissive = new Color(0, 0, 0); this.map = null; this.opacity = 1; this.transparent = false; this.userData = {}; this.uniforms = {}; this.defines = {}; for (const k in o || {}) this[k] = k === 'color' || k === 'emissive' ? new Color(o[k]) : o[k]; } dispose() {} clone() { return Object.assign(new Material(), this); } onBeforeCompile() {} customProgramCacheKey() { return ''; } }
class Texture { constructor(i) { this.image = i || {}; this.offset = new Vector2(); this.repeat = new Vector2(1, 1); this.center = new Vector2(); this.rotation = 0; this.needsUpdate = false; this.userData = {}; } dispose() {} clone() { return new Texture(this.image); } }

function makeThree() {
  const K = { DataArrayTexture: class DataArrayTexture extends Texture { constructor(d, w, h, n) { super({ data: d, width: w, height: h, depth: n }); } }, Vector3, Vector2, Quaternion, Matrix3, Matrix4, Euler, Object3D, Group: class Group extends Object3D {}, Scene: class Scene extends Object3D { constructor() { super(); this.isScene = true; } }, Bone: class Bone extends Object3D {}, Mesh, SkinnedMesh: class SkinnedMesh extends Mesh { bind() {} }, Points: class Points extends Mesh {}, Line: class Line extends Mesh {}, LineSegments: class LineSegments extends Mesh {}, LOD: class LOD extends Object3D {}, Sprite: class Sprite extends Object3D { constructor(m) { super(); this.material = m || any(); this.center = new Vector2(0.5, 0.5); } }, InstancedMesh, Camera, PerspectiveCamera: PCamera, OrthographicCamera: Camera, Color, BufferAttribute, Float32BufferAttribute: class extends BufferAttribute { constructor(a, n) { super(a instanceof Float32Array ? a : new Float32Array(a), n); } }, InstancedBufferAttribute: BufferAttribute, BufferGeometry: Geo, InstancedBufferGeometry: Geo, Texture, MathUtils: { clamp: (v, a, b) => Math.max(a, Math.min(b, v)), lerp: (a, b, k) => a + (b - a) * k, degToRad: (d) => (d * Math.PI) / 180 }, REVISION: '149' };
  for (const n of ['DirectionalLight', 'HemisphereLight', 'AmbientLight', 'PointLight', 'SpotLight']) K[n] = class extends Object3D { constructor(c) { super(); this.color = new Color(c); this.groundColor = new Color(); this.intensity = 1; this.shadow = any(); this.target = new Object3D(); } };
  return new Proxy(K, { get(t, k) { if (k in t) return t[k]; if (typeof k !== 'string') return undefined; if (/hedronGeometry$/.test(k)) return (t[k] = Poly3); if (/Geometry$/.test(k)) return (t[k] = Shape3); if (/Material$/.test(k)) return (t[k] = Material); if (/Texture$/.test(k)) return (t[k] = Texture); return (t[k] = /^[A-Z][a-z]/.test(k) && !/(Mapping|Filter|Wrapping|Encoding|Side|Blending|Format|Type|Usage|Factor|Shadow|Shadows|Equation|Depth|Map)$/.test(k) ? any() : any()); }, set(t, k, v) { t[k] = v; return true; } });
}

/* ---- 문서 ---- */
function makeDoc(win) {
  const ids = {};
  function el(tag) {
    const L = {}, kids = [];
    const ctx = any({ getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(4, (w | 0) * (h | 0) * 4)), width: w, height: h }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(4, (w | 0) * (h | 0) * 4)), width: w, height: h }), measureText: (s) => ({ width: String(s).length * 8 }) });
    const kid = new Proxy(kids, { get(t, k) { return typeof k === 'string' && /^\d+$/.test(k) && !(k in t) ? el() : t[k]; } });
    const e = { tagName: String(tag || 'div').toUpperCase(), hidden: false, textContent: '', innerHTML: '', value: '', className: '', style: any(), dataset: {}, width: 300, height: 150, clientWidth: 960, clientHeight: 540, disabled: false, checked: false, children: kid, childNodes: kid, parentNode: null, attrs: {},
      classList: { s: new Set(), add(...a) { a.forEach((c) => this.s.add(c)); }, remove(...a) { a.forEach((c) => this.s.delete(c)); }, toggle(c, v) { if (v === undefined) v = !this.s.has(c); v ? this.s.add(c) : this.s.delete(c); return v; }, contains(c) { return this.s.has(c); } },
      addEventListener(t, f) { (L[t] = L[t] || []).push(f); }, removeEventListener() {}, dispatchEvent(ev) { (L[ev.type] || []).forEach((f) => f(ev)); return true; }, click() { this.dispatchEvent({ type: 'click', preventDefault() {}, stopPropagation() {}, target: this }); },
      after(...a) { const q = e.parentNode; if (q && q.insertBefore) { const i = q.childNodes ? Array.prototype.indexOf.call(q.childNodes, e) : -1; a.forEach((c) => q.insertBefore(c, i >= 0 && q.childNodes[i + 1] ? q.childNodes[i + 1] : null)); } }, before(...a) { const q = e.parentNode; if (q && q.insertBefore) a.forEach((c) => q.insertBefore(c, e)); }, replaceChildren(...a) { kids.length = 0; a.forEach((c) => e.appendChild(c)); },
      appendChild(c) { kids.push(c); if (c && typeof c === 'object') c.parentNode = e; return c; }, insertBefore(c, b) { const i = kids.indexOf(b); kids.splice(i < 0 ? kids.length : i, 0, c); c.parentNode = e; return c; }, removeChild(c) { const i = kids.indexOf(c); if (i >= 0) kids.splice(i, 1); return c; }, remove() { if (e.parentNode) e.parentNode.removeChild(e); }, append(...a) { a.forEach((c) => e.appendChild(c)); }, prepend(...a) { a.forEach((c) => e.appendChild(c)); }, replaceChildren(...a) { kids.length = 0; a.forEach((c) => e.appendChild(c)); },
      setAttribute(k, v) { e.attrs[k] = v; }, getAttribute(k) { return e.attrs[k] === undefined ? null : e.attrs[k]; }, removeAttribute(k) { delete e.attrs[k]; }, hasAttribute(k) { return k in e.attrs; }, querySelector() { return el(); }, querySelectorAll() { return new Proxy([], { get(t, k) { return typeof k === 'string' && /^\d+$/.test(k) && !(k in t) ? el() : t[k]; } }); }, closest() { return el(); }, contains() { return false; }, matches() { return false; }, focus() {}, blur() {}, getContext: () => ctx, toDataURL: () => 'data:,', getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540, right: 960, bottom: 540, x: 0, y: 0 }), requestPointerLock() {}, scrollIntoView() {}, setPointerCapture() {}, insertAdjacentHTML() {}, animate: () => any(), offsetWidth: 100, offsetHeight: 40 };
    Object.defineProperty(e, 'textContent', { get: () => e._t || '', set: (v) => { e._t = String(v); kids.length = 0; } });
    Object.defineProperty(e, 'nextSibling', { get: () => null }); Object.defineProperty(e, 'nextElementSibling', { get: () => null }); Object.defineProperty(e, 'firstChild', { get: () => kids[0] || el() }); Object.defineProperty(e, 'lastChild', { get: () => kids[kids.length - 1] || el() }); Object.defineProperty(e, 'firstElementChild', { get: () => kids[0] || el() }); Object.defineProperty(e, 'lastElementChild', { get: () => kids[kids.length - 1] || el() }); Object.defineProperty(e, 'parentElement', { get: () => e.parentNode || (e.parentNode = el()) });
    return new Proxy(e, { get(t, k) { return k in t ? t[k] : undefined; }, set(t, k, v) { t[k] = v; return true; } });
  }
  const html = fs.readFileSync(path.join(win.ROOT, 'page.html'), 'utf8'), has = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g), (m) => m[1])), root = el('body');
  const D = el('document');
  Object.assign(D, { body: root, head: el('head'), documentElement: el('html'), hidden: false, visibilityState: 'visible', pointerLockElement: null, readyState: 'complete', fonts: { check: () => true, ready: Promise.resolve(), load: () => Promise.resolve([]) }, hasFocus: () => false, exitPointerLock() {},
    getElementById: (i) => (ids[i] ? ids[i] : has.has(i) ? ((ids[i] = el('div')), root.appendChild(ids[i]), ids[i]) : null), createElement: el, createElementNS: (n, t) => el(t), createTextNode: (s) => { const e = el('#text'); e.textContent = s; return e; }, createDocumentFragment: () => el('fragment'), querySelector: () => el(), querySelectorAll: () => [] });
  return D;
}

/* 게임 화면 하나를 켠다. o: { url, root 작업 폴더, store 세션 저장(새로고침 흉내), patch(src, 파일) 원본을 바꿔 끼우기, extra [더 넣을 파일] } */
function open(o) {
  o = o || {};
  const root = o.root || ROOT, u = new URL(o.url || 'http://127.0.0.1:8779/index.html#mute'), errs = [], L = {}, timers = new Set(), socks = new Set();
  const store = (m) => ({ getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } });
  const w = { ROOT: root, errs: errs, THREE: makeThree(), innerWidth: 960, innerHeight: 540, devicePixelRatio: 1, performance: performance, navigator: { userAgent: 'headless', getGamepads: () => [], language: 'ko' }, location: { href: u.href, hash: u.hash, search: u.search, hostname: u.hostname, host: u.host, protocol: u.protocol, pathname: u.pathname, reload() {} }, history: { replaceState(a, b, h) { const i = String(h).indexOf('#'); if (i >= 0) w.location.hash = String(h).slice(i); } }, localStorage: store({}), sessionStorage: store(o.store || {}), crypto: globalThis.crypto,
    addEventListener(t, f) { (L[t] = L[t] || []).push(f); }, removeEventListener() {}, dispatchEvent(ev) { (L[ev.type] || []).forEach((f) => f(ev)); return true; }, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }), getComputedStyle: () => any(), requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    setTimeout: (f, ms, ...a) => { const t = setTimeout(() => { timers.delete(t); if (!w.closed) try { f(...a); } catch (e) { errs.push('timer ' + (e.stack || e)); } }, ms); timers.add(t); return t; }, clearTimeout: (t) => { clearTimeout(t); timers.delete(t); }, setInterval: (f, ms) => { const t = setInterval(() => { if (!w.closed) try { f(); } catch (e) { errs.push('interval ' + (e.stack || e)); } }, ms); timers.add(t); return t; }, clearInterval: (t) => { clearInterval(t); timers.delete(t); }, queueMicrotask: queueMicrotask,
    console: { log() {}, info() {}, debug() {}, warn: (...a) => { (w.warns = w.warns || []).push(a.join(' ').slice(0, 200)); }, error: (...a) => { errs.push(a.map((e) => (e && e.stack) || e).join(' ').slice(0, 600)); } }, URL: URL, URLSearchParams: URLSearchParams, Blob: Blob, Response: Response, DecompressionStream: DecompressionStream, createImageBitmap: () => Promise.resolve({ width: 512, height: 512, close() {} }), Image: class { }, Event: class { constructor(t, i) { this.type = t; Object.assign(this, i); } preventDefault() {} stopPropagation() {} }, AudioContext: any(), OfflineAudioContext: any(), TextEncoder: TextEncoder, TextDecoder: TextDecoder,
    Path2D: class { constructor() { return any(); } }, DOMMatrix: class { constructor() { return any(); } }, WebSocket: class extends WebSocket { constructor(url) { super(String(url).replace(/^(wss?:\/\/[^/]+).*/, '$1/ws')); socks.add(this); this.addEventListener('close', () => socks.delete(this)); } }, fetch: () => Promise.reject(new Error('no fetch')), alert() {}, confirm: () => false };
  w.KeyboardEvent = w.MouseEvent = w.Event; w.window = w.self = w.globalThis = w; w.webkitAudioContext = undefined;
  w.document = makeDoc(w);
  const names = Object.keys(w).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k) && k !== 'ROOT' && k !== 'errs');      // 따로 만든 전역(vm 문맥)은 이름 찾기가 수십 배 느려서, 바깥 이름을 함수의 인자로 넘긴다
  const html = fs.readFileSync(path.join(root, 'page.html'), 'utf8'), files = Array.from(html.matchAll(/<script src="(js\/[^"]+)"/g), (m) => m[1]).concat(o.extra || []);
  for (const f of files) {
    let s = fs.readFileSync(path.join(root, f), 'utf8');
    if (o.patch) s = o.patch(s, f);
    const nm = w.G ? names.concat('G') : names;                   // 자료 파일(pfrf00.js …)은 G를 그대로 부른다
    try { vm.compileFunction(s, nm, { filename: f }).apply(w, nm.map((k) => w[k])); } catch (e) { errs.push('load ' + f + ' ' + (e.stack || e)); if (!o.loose) throw e; }
  }
  if (!o.full) for (const k of ['cullInstances', 'cullWorld', 'updateTerrain', 'cullStatic', 'updateGrass', 'updateWater', 'updateFlora', 'updateBirds', 'updateRain', 'updateRender', 'updateBoard', 'updateLobby', 'updateMap', 'updateLod', 'updateAmbient', 'updateBody']) w.G[k] = () => {};      // 그림에만 쓰는 일은 건너뛴다(full이면 모두 한다)
  w.close = () => { w.closed = true; for (const f of L.pagehide || []) try { f({}); } catch (e) { /* 넘긴다 */ } for (const t of timers) { clearTimeout(t); clearInterval(t); } for (const s of socks) try { s.close(); } catch (e) { /* 이미 닫힘 */ } };
  w.setHidden = (v) => { w.document.hidden = v; w.document.dispatchEvent(new w.Event('visibilitychange')); };
  return w;
}
module.exports = { open: open, any: any };
if (require.main === module) (async () => { const t = performance.now(), w = open({ loose: false }); while (!w.G.tick) await new Promise((r) => setTimeout(r, 50)); console.log('열림', Math.round(performance.now() - t), 'ms', w.G.state, w.G.bots.length, w.errs.length); const t1 = performance.now(); for (let i = 0; i < 60; i++) w.G.tick(performance.now() + i * 16); console.log('틱', ((performance.now() - t1) / 60).toFixed(2), 'ms', w.errs.slice(0, 3)); process.exit(0); })();
