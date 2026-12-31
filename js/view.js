// What you see of yourself: arms, bucket, tools.
import * as THREE from './three.js';
import { clamp } from './gfx.js';
import { put, PM, PM2 } from './props.js';
import { groundY } from './world.js';

const V3 = THREE.Vector3, gy = (x, z) => z > -4.6 ? 0 : groundY(x, z);
// an arm whose closed fist sits at pos, wrapped round an axis (toward the index finger), forearm running toward 'elbow'
export function arm(side, pos, axis, elbow, s = 1) {
  const m = put('arm' + side, null, { cast: false }), q = m.geometry.attributes.position; if (!m.geometry.userData.long) { m.geometry.userData.long = 1; for (let i = 0; i < q.count; i++) { const z = q.getZ(i); if (z > .2) q.setZ(i, z + (z - .2) * 1.5); } } // longer forearm, so its end stays out of the wide view
  turnArm(m, new V3(...axis), new V3(...elbow)); m.position.set(...pos); m.scale.setScalar(s); m.name = 'hand'; return m;
}
const aM = new THREE.Matrix4(), aX = new V3(); function turnArm(m, y, z) { y.normalize(); z.addScaledVector(y, -z.dot(y)).normalize(); m.quaternion.setFromRotationMatrix(aM.makeBasis(aX.crossVectors(y, z), y, z)); }
const ballG = new THREE.IcosahedronGeometry(.0214, 2), ballM = new THREE.MeshStandardMaterial({ color: 0xf0efe9, roughness: .38 });
export function createView(rig, cam) {
  const V = { bob: 0, act: 0, run: 0 }, vm = new THREE.Group(); cam.add(vm); V.vm = vm; vm.scale.setScalar(.92);
  const right = new THREE.Group(), left = new THREE.Group(), low = new THREE.Group(), pole = new THREE.Group(); vm.add(right, left); rig.add(low); V.low = low; low.add(pole); let grip = null, keg = null;
  let drums = [], fillMax = 0, fillOf = null; const RP = new V3(.27, -.27, -.5), LP = new V3(-.4, -.45, -.8), g1 = (n, at) => put(n, at, { cast: false, dbl: 1 });
  function fillBalls(parent, w0, w1, y0, y1, n, square) {
    fillMax = n; fillOf = new THREE.InstancedMesh(ballG, ballM, n); const o = new THREE.Object3D(), c = new THREE.Color(); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const t = i / n, w = w0 + (w1 - w0) * t; let x, z; if (square) { x = (r() * 2 - 1) * w * square; z = (r() * 2 - 1) * w; } else { const a = i * 2.4, d = Math.sqrt(((i * .618) % 1)) * w; x = Math.cos(a) * d; z = Math.sin(a) * d; } o.position.set(x, y0 + (y1 - y0) * t + r() * .012, z); o.rotation.set(r() * 6, r() * 6, 0); o.updateMatrix(); fillOf.setMatrixAt(i, o.matrix); const k = .84 + r() * .16; fillOf.setColorAt(i, c.setRGB(k, k, k * (r() < .2 ? .72 : .97))); }
    fillOf.count = 0; fillOf.frustumCulled = false; parent.add(fillOf);
  }
  V.set = (tool, carry) => {
    for (const g of [right, left, low]) { g.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); g.clear(); } pole.clear(); low.rotation.set(0, 0, 0); grip = keg = null; V.tool = tool; drums = []; fillOf = null; fillMax = 0;
    if (tool >= 3) {
      const w = tool === 3 ? 1.3 : 2.6; low.add(g1(tool === 3 ? 'roller1' : 'roller2')); for (let h = 0; h < tool - 2; h++) { const d = g1('rdrum'); d.position.set(tool === 3 ? 0 : (h - .5) * 1.3, .172, -1.85); low.add(d); drums.push(d); }
      low.add(arm('L', [-.24, 1.13, -.39], [1, 0, -.05], [-.22, -.34, 1]), arm('R', [.24, 1.13, -.39], [-1, 0, -.05], [.22, -.34, 1])); fillBalls(low, .13, .13, 0, .1, 130, w * .8 / 2 / .13 * .95); fillOf.position.set(0, .345, -1.43);
    } else {
      if (carry) {
        const n = ['', 'bucket1', 'bucket2', 'basket', 'hopper'][carry], k = [1, 1, 1.25, 1.05, .95][carry], c = new THREE.Group(); c.add(g1(n)); c.scale.setScalar(k); left.add(c); const cg = c.children[0].geometry; cg.computeBoundingBox(); keg = [cg.boundingBox.min.y * k, k * Math.max(-cg.boundingBox.min.z, cg.boundingBox.max.z)]; carry < 3 ? fillBalls(c, .085, .118, -.09, .12, 110) : fillBalls(c, .11, .11, -.1, .12, carry === 4 ? 230 : 150, carry === 4 ? 2.7 : 1.35);
        left.add(arm('L', [0, k * (carry < 3 ? .282 : .285), 0], [1, 0, .1], [-.12, -.42, 1]));
      }
      if (tool === 0) right.add(arm('R', [.02, -.02, .02], [-.72, .62, -.2], [.28, -.42, 1]));
      if (tool) { low.add(pole); pole.add(g1(tool === 1 ? 'tube' : 'scoop')); low.add(grip = arm('R', [0, 0, 0], [0, 1, 0], [0, -.5, 1])); }
    }
  };
  V.setFill = f => { if (fillOf) fillOf.count = f > 0 ? Math.max(1, Math.round(clamp(f, 0, 1) * fillMax)) : 0; };
  V.kick = () => { V.act = 1; };
  const tmp = new V3(); V.hand = [0, 0, 0];
  const under = (x, z) => { const c = Math.cos(rig.rotation.y), s = Math.sin(rig.rotation.y); return gy(rig.position.x + x * c + z * s, rig.position.z - x * s + z * c) - rig.position.y; }; // height of the grass beside you
  const D = new V3(), H = new V3(), SH = [0, new V3(0, -.9659, -.2571), new V3(0, -.6811, -.7322)], LN = [0, .9, 1.17], UPY = new V3(0, 1, 0), bx = new V3(), by = new V3(), mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), e1 = new V3(), e2 = new V3();
  // the shag tube and the scoop: the working end rides on the grass in front of you and the hand holds the other end
  function holdTool(dt, pitch, tall, b, s, k, w) {
    const t = V.tool, d0 = SH[t], L = LN[t], hover = (t === 1 ? .06 * (1 - k) : .022 + .10 * k) + .13 * V.run;
    if (tall) {
      const z = clamp(1.62 / Math.tan(clamp(.45 - pitch, .2, 1.45)), t === 1 ? .72 : .95, t === 1 ? 1.02 : 1.72) + (t === 2 ? .2 * k : 0), x = .25 + s * .02 * b, y = under(x, -z) + hover, dy = Math.min((t === 1 ? .8 : .84) + .1 * clamp(-pitch - .6, 0, 1) - k * .04, y + .97 * L) - y, h = Math.sqrt(L * L - dy * dy), n = Math.hypot(.32 - x, z + .05);
      H.set(x + (.32 - x) / n * h, y + dy, -z + (z + .05) / n * h); D.set(x - H.x, -dy, -z - H.z).divideScalar(L);
    } else {
      const c = Math.cos(pitch), q = Math.sin(pitch), py = (RP.y + Math.cos(V.bob * 2) * .01 * b - k * .06) * .92, pz = (RP.z - k * (t === 2 ? .14 : .02)) * .92; H.set((RP.x + s * .012 * b + V.lag) * .92, 1.66 + py * c - pz * q, py * q + pz * c); D.set(0, d0.y * c - d0.z * q, d0.y * q + d0.z * c); if (D.z > -.2) { D.z = -.2; D.normalize(); }
      const g = under(H.x + D.x * L, H.z + D.z * L) + hover; if (H.y + D.y * L < g) { D.y = Math.max(-.97, (g - H.y) / L); H.y = Math.max(H.y, g - D.y * L); const f = Math.sqrt(1 - D.y * D.y) / Math.hypot(D.x, D.z); D.x *= f; D.z *= f; }
    }
    bx.crossVectors(D, UPY).normalize(); by.crossVectors(bx, D); mA.makeBasis(bx, by, D); e1.set(1, 0, 0); e2.crossVectors(e1, d0); mB.makeBasis(e1, e2, d0).transpose(); pole.quaternion.setFromRotationMatrix(mA.multiply(mB)); pole.position.copy(H);
    grip.position.copy(H).addScaledVector(D, t === 2 ? .04 : 0); grip.scale.set(.92, .92, 1.12); e1.copy(D).multiplyScalar(t === 2 ? 1 : -1); e2.set(.42, .95, .16).sub(H); turnArm(grip, e1, e2);
  }
  const RT = new V3(.175, -.47, -.76), LT = new V3(-.2, -.71, -1.06);
  V.update = (dt, speed, pitch, yawRate, tall) => {
    const R = tall ? RT : RP, L = tall ? LT : LP, w = tall ? Math.tan(tall * Math.PI / 360) / .781 : 1; // tall: the vertical view angle; hands keep their place on the screen
    V.run += (clamp((speed - 5.4) / 2, 0, 1) - V.run) * Math.min(1, dt * 7); V.bob += dt * speed * (2.05 - .45 * V.run); V.act = Math.max(0, V.act - dt * (V.tool === 1 ? 6 : 4)); const b = Math.min(1, speed / 4) * (1 + 1.5 * V.run), s = Math.sin(V.bob), c = Math.cos(V.bob * 2), k = Math.sin(V.act * Math.PI);
    V.lag = (V.lag || 0) + ((clamp(yawRate, -3, 3) * .02) - (V.lag || 0)) * Math.min(1, dt * 9);
    right.position.set(R.x * w + s * .012 * b + V.lag, R.y * w + .055 + c * .01 * b - k * .1 - .03 * V.run, R.z - k * .2 + s * .05 * V.run);
    right.rotation.set(.1 - k * .5 + .12 * V.run, .12, 0); if (grip) holdTool(dt, pitch, tall, b, s, k, w);
    left.position.set(L.x * w + s * .012 * b + V.lag, L.y * w + c * .012 * b - k * .012 - .02 * V.run, L.z - s * .03 * V.run); left.rotation.set(.05 * c * V.run + (tall ? clamp(-pitch, 0, .7) : 0), .1, s * .03 * b); // upright, so you look down into the bucket
    if (keg) { // the bucket never dips into the grass
      const c = Math.cos(pitch), q = Math.sin(pitch), p = left.position, y = 1.66 + (p.y * c - p.z * q) * .92, z = (p.y * q + p.z * c) * .92, up = under(p.x * .92, z) + .03 + keg[1] * .92 * Math.sin(Math.max(0, -pitch - .7)) - keg[0] * .92 - y; if (up > 0) { p.y += up * c / .92; p.z -= up * q / .92; }
    }
    for (const d of drums) d.rotation.x -= speed * dt / .165; if (drums.length) { const f = under(0, -1.85), n = V.tool === 4 ? 1.3 : .65, a = Math.min(1, dt * 12); low.rotation.x += (Math.atan2(f, 1.85) - low.rotation.x) * a; low.rotation.z += (Math.atan2(under(n, -1.85) - under(-n, -1.85), 2 * n) - low.rotation.z) * a; } // rollers follow the slope
    low.position.y = c * .004 * b;
    if (V.tool >= 3) low.localToWorld(tmp.set((Math.random() - .5) * .7, .36, -1.45)); else left.localToWorld(tmp.set(0, .1, 0)); V.hand[0] = tmp.x; V.hand[1] = tmp.y; V.hand[2] = tmp.z;
  };
  return V;
}
