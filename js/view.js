// What you see of yourself: arms, bucket, tools.
import * as THREE from './three.js';
import { clamp } from './gfx.js';
import { put, PM, PM2 } from './props.js';

const V3 = THREE.Vector3;
// an arm whose closed fist sits at pos, wrapped round an axis (toward the index finger), forearm running toward 'elbow'
export function arm(side, pos, axis, elbow, s = 1) {
  const m = put('arm' + side, null, { cast: false }), q = m.geometry.attributes.position; if (!m.geometry.userData.long) { m.geometry.userData.long = 1; for (let i = 0; i < q.count; i++) { const z = q.getZ(i); if (z > .2) q.setZ(i, z + (z - .2) * 1.5); } } // longer forearm, so its end stays out of the wide view
  const y = new V3(...axis).normalize(), z = new V3(...elbow); z.addScaledVector(y, -z.dot(y)).normalize(); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3().crossVectors(y, z), y, z)); m.position.set(...pos); m.scale.setScalar(s); m.name = 'hand'; return m;
}
const ballG = new THREE.IcosahedronGeometry(.0214, 2), ballM = new THREE.MeshStandardMaterial({ color: 0xf0efe9, roughness: .38 });
export function createView(rig, cam) {
  const V = { bob: 0, act: 0, run: 0 }, vm = new THREE.Group(); cam.add(vm); V.vm = vm; vm.scale.setScalar(.92);
  const right = new THREE.Group(), left = new THREE.Group(), low = new THREE.Group(); vm.add(right, left); rig.add(low); V.low = low;
  let drums = [], fillMax = 0, fillOf = null; const RP = new V3(.27, -.27, -.5), LP = new V3(-.4, -.45, -.8), g1 = (n, at) => put(n, at, { cast: false, dbl: 1 });
  function fillBalls(parent, w0, w1, y0, y1, n, square) {
    fillMax = n; fillOf = new THREE.InstancedMesh(ballG, ballM, n); const o = new THREE.Object3D(), c = new THREE.Color(); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const t = i / n, w = w0 + (w1 - w0) * t; let x, z; if (square) { x = (r() * 2 - 1) * w * square; z = (r() * 2 - 1) * w; } else { const a = i * 2.4, d = Math.sqrt(((i * .618) % 1)) * w; x = Math.cos(a) * d; z = Math.sin(a) * d; } o.position.set(x, y0 + (y1 - y0) * t + r() * .012, z); o.rotation.set(r() * 6, r() * 6, 0); o.updateMatrix(); fillOf.setMatrixAt(i, o.matrix); const k = .84 + r() * .16; fillOf.setColorAt(i, c.setRGB(k, k, k * (r() < .2 ? .72 : .97))); }
    fillOf.count = 0; fillOf.frustumCulled = false; parent.add(fillOf);
  }
  V.set = (tool, carry) => {
    for (const g of [right, left, low]) { g.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); g.clear(); } V.tool = tool; drums = []; fillOf = null; fillMax = 0;
    if (tool >= 3) {
      const w = tool === 3 ? 1.3 : 2.6; low.add(g1(tool === 3 ? 'roller1' : 'roller2')); for (let h = 0; h < tool - 2; h++) { const d = g1('rdrum'); d.position.set(tool === 3 ? 0 : (h - .5) * 1.3, .172, -1.85); low.add(d); drums.push(d); }
      low.add(arm('L', [-.24, 1.13, -.39], [1, 0, -.05], [-.22, -.34, 1]), arm('R', [.24, 1.13, -.39], [-1, 0, -.05], [.22, -.34, 1])); fillBalls(low, .13, .13, 0, .1, 130, w * .8 / 2 / .13 * .95); fillOf.position.set(0, .345, -1.43);
    } else {
      if (carry) {
        const n = ['', 'bucket1', 'bucket2', 'basket', 'hopper'][carry], k = [1, 1, 1.25, 1.05, .95][carry], c = new THREE.Group(); c.add(g1(n)); c.scale.setScalar(k); left.add(c); carry < 3 ? fillBalls(c, .085, .118, -.09, .12, 110) : fillBalls(c, .11, .11, -.1, .12, carry === 4 ? 230 : 150, carry === 4 ? 2.7 : 1.35);
        left.add(arm('L', [0, k * (carry < 3 ? .282 : .285), 0], [1, 0, .1], [-.12, -.42, 1]));
      }
      if (tool === 0) right.add(arm('R', [.02, -.02, .02], [-.72, .62, -.2], [.28, -.42, 1]));
      if (tool === 1) right.add(g1('tube'), arm('R', [0, 0, 0], [0, .966, .257], [.22, -.5, 1]));
      if (tool === 2) right.add(g1('scoop'), arm('R', [0, -.03, -.028], [0, -.73, -.683], [.25, -.6, 1]));
    }
  };
  V.setFill = f => { if (fillOf) fillOf.count = f > 0 ? Math.max(1, Math.round(clamp(f, 0, 1) * fillMax)) : 0; };
  V.kick = () => { V.act = 1; };
  const tmp = new V3(); V.hand = [0, 0, 0];
  const RT = new V3(.175, -.47, -.76), LT = new V3(-.2, -.71, -1.06);
  V.update = (dt, speed, pitch, yawRate, tall) => {
    const R = tall ? RT : RP, L = tall ? LT : LP, w = tall ? Math.tan(tall * Math.PI / 360) / .781 : 1; // tall: the vertical view angle; hands keep their place on the screen
    V.run += (clamp((speed - 5.4) / 2, 0, 1) - V.run) * Math.min(1, dt * 7); V.bob += dt * speed * (2.05 - .45 * V.run); V.act = Math.max(0, V.act - dt * (V.tool === 1 ? 6 : 4)); const b = Math.min(1, speed / 4) * (1 + 1.5 * V.run), s = Math.sin(V.bob), c = Math.cos(V.bob * 2), k = Math.sin(V.act * Math.PI);
    V.lag = (V.lag || 0) + ((clamp(yawRate, -3, 3) * .02) - (V.lag || 0)) * Math.min(1, dt * 9);
    right.position.set(R.x * w + s * .012 * b + V.lag, R.y * w + (V.tool ? 0 : .055) + c * .01 * b - k * (V.tool === 1 ? .13 : .1) - .03 * V.run, R.z - k * (V.tool === 0 ? .2 : V.tool === 2 ? .14 : .02) + s * .05 * V.run);
    right.rotation.set((V.tool === 0 ? .1 - k * .5 : V.tool === 2 ? -k * .28 + .1 : .05) + .12 * V.run, .12, 0);
    left.position.set(L.x * w + s * .012 * b + V.lag, L.y * w + c * .012 * b - k * .012 - .02 * V.run, L.z - s * .03 * V.run); left.rotation.set(.05 * c * V.run + (tall ? clamp(-pitch, 0, .7) : 0), .1, s * .03 * b); // upright, so you look down into the bucket
    for (const d of drums) d.rotation.x -= speed * dt / .165; low.position.y = c * .004 * b;
    if (V.tool >= 3) low.localToWorld(tmp.set((Math.random() - .5) * .7, .36, -1.45)); else left.localToWorld(tmp.set(0, .1, 0)); V.hand[0] = tmp.x; V.hand[1] = tmp.y; V.hand[2] = tmp.z;
  };
  return V;
}
