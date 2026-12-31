// Small helpers: merged coloured meshes, seeded random numbers, textures, signs.
import * as THREE from './three.js';

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), N3 = new THREE.Matrix3(), V = new THREE.Vector3();
// parts: [geometry, colour, [x,y,z], [rx,ry,rz], [sx,sy,sz]] -> one geometry with vertex colours
export function merge(parts) {
  const pos = [], nor = [], col = [], idx = [];
  for (const [g, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]] of parts) {
    M.compose(P.set(...p), Q.setFromEuler(E.set(...r)), S.set(...s)); N3.getNormalMatrix(M); C.set(c);
    const base = pos.length / 3, gp = g.attributes.position, gn = g.attributes.normal;
    for (let i = 0; i < gp.count; i++) {
      V.fromBufferAttribute(gp, i).applyMatrix4(M); pos.push(V.x, V.y, V.z);
      V.fromBufferAttribute(gn, i).applyMatrix3(N3).normalize(); nor.push(V.x, V.y, V.z);
      col.push(C.r, C.g, C.b);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i));
    else for (let i = 0; i < gp.count; i++) idx.push(base + i);
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  o.setIndex(idx); return o;
}
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, n = 12, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
export const cap = (r, l, n = 8) => new THREE.CapsuleGeometry(r, l, 4, n);
export const sph = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
export const tor = (r, t, a = 6, b = 20, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc);

export const vmat = new THREE.MeshLambertMaterial({ vertexColors: true });
export const vmat2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
export function mesh(parts, mat = vmat, cast = true, recv = true) {
  const m = new THREE.Mesh(merge(parts), mat); m.castShadow = cast; m.receiveShadow = recv; return m;
}

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function sign(text, w, h, o = {}) {
  const k = 256 / Math.max(w, h) * (o.res || 1.5);
  const t = canvasTex(Math.round(w * k), Math.round(h * k), (x, W, H) => {
    x.fillStyle = o.bg || '#f6f5ef'; x.fillRect(0, 0, W, H);
    if (o.stripe) { x.fillStyle = o.stripe; x.fillRect(0, H * .84, W, H * .16); }
    x.fillStyle = o.fg || '#16211a'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let fs = H * (o.size || .62); x.font = `700 ${fs}px Geist, Arial, sans-serif`;
    const tw = x.measureText(text).width; if (tw > W * .9) { fs *= W * .9 / tw; x.font = `700 ${fs}px Geist, Arial, sans-serif`; }
    x.fillText(text, W / 2, H * (o.stripe ? .45 : .54));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t })); m.receiveShadow = true; return m;
}
// Tileable value noise, four independent channels
export function noiseTex(n, oct, seed) {
  const r = rng(seed), d = new Uint8Array(n * n * 4);
  for (let ch = 0; ch < 4; ch++) {
    const acc = new Float32Array(n * n); let amp = 1, tot = 0;
    for (let o = 0; o < oct; o++) {
      const f = 4 << o; if (f > n) break; const g = new Float32Array(f * f).map(() => r());
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = x / n * f, v = y / n * f, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
        const i1 = (i + 1) % f, j1 = (j + 1) % f;
        acc[y * n + x] += amp * lerp(lerp(g[j * f + i], g[j * f + i1], a), lerp(g[j1 * f + i], g[j1 * f + i1], a), b);
      }
      tot += amp; amp *= .62;
    }
    for (let i = 0; i < n * n; i++) d[i * 4 + ch] = clamp((acc[i] / tot - .5) * 1.7 + .5, 0, 1) * 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export function disposeTree(o) {
  o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material && m.material !== vmat && m.material !== vmat2 && !m.material.userData.keep) { m.material.map?.dispose(); m.material.dispose(); } });
  o.removeFromParent();
}
