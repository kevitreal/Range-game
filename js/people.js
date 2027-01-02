// Golfers and range hands: bodies modelled in Blender, posed here with a small skeleton, drawn as instances.
import * as THREE from './three.js';
import { pick, rand, clamp, lerp, smooth } from './gfx.js';
import { pack, propU, ROOM } from './props.js';

const SKIN = [[1, .97, .95], [.95, .86, .78], [.74, .56, .45], [.5, .34, .26], [.27, .17, .125]], hex = (...a) => a.map(h => { const c = new THREE.Color(h).multiplyScalar(1.75); return [c.r, c.g, c.b]; });
const SHIRT = hex('#eceae4', '#23457c', '#8e2723', '#2f6b5a', '#24272c', '#c98f3c', '#6f93bd', '#b86478', '#4d6b9a', '#7d9a6a', '#d8d2c2', '#3a3f4a'), PANT = hex('#a8946f', '#23262d', '#54585f', '#cfc9ba', '#2e3b52', '#6a5b47'), CAP = hex('#eeeeea', '#1b2740', '#7d2420', '#25262a', '#cbbd9c', '#1f4a38'), HAIR = hex('#2a1c13', '#4a3020', '#17130f', '#7c5b34', '#8a8882');
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, UP = new V3(0, 1, 0), FWD = new V3(0, 0, 1);
export const STRIDE = 1.62, CONTACT = 1.32, crowd = { ready: null, list: [], group: new THREE.Group() };
let H = null; const VAR = [], TW = 256, MAXI = 18;
const mat = (c, f) => { const m = new THREE.Matrix4(); return m; };

// ---------- poses
const v = (x, y, z) => new V3(x, y, z), basis = (x, y, z) => new THREE.Matrix4().makeBasis(x, y, z), qB = (x, y, z) => new Q4().setFromRotationMatrix(basis(x, y, z));
const eul = (x, y, z, o = 'YXZ') => new Q4().setFromEuler(new THREE.Euler(x, y, z, o));
const key = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const p0 = K[Math.max(0, i - 1)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(K.length - 1, i + 2)], u = clamp((t - p1[0]) / (p2[0] - p1[0]), 0, 1), h = p2[0] - p1[0]; return p1.slice(1).map((a, k) => { const b = p2[k + 1], m1 = i > 0 ? (b - p0[k + 1]) / (p2[0] - p0[0]) * h : (b - a), m2 = i < K.length - 2 ? (p3[k + 1] - a) / (p3[0] - p1[0]) * h : (b - a), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * b + (u3 - u2) * m2; }); };
const D2R = Math.PI / 180;

class Rig {
  constructor(d) { this.J = {}; for (const k in d.J) this.J[k] = v(...d.J[k]); this.g = {}; for (const s of 'LR') this.g[s] = { p: v(...d.grip[s].p), ax: v(...d.grip[s].ax), pn: v(...d.grip[s].pn) }; const J = this.J; this.l1 = J.foreL.distanceTo(J.armL); this.l2 = J.handL.distanceTo(J.foreL); this.t1 = J.shinL.distanceTo(J.thighL); this.t2 = J.footL.distanceTo(J.shinL); this.leg = this.t1 + this.t2; this.k = J.chest.y / 1.18; }
  begin() { this.R = {}; this.P = {}; }
  bone(n, par, q) { const p = this.J[n].clone().sub(this.J[par]).applyQuaternion(this.R[par]).add(this.P[par]); this.R[n] = q; this.P[n] = p; return p; }
  trunk(off, qh, qc, qhead) {
    const s = (a, b, t) => a.clone().slerp(b, t); this.R.hips = qh; this.P.hips = this.J.hips.clone().add(off);
    this.bone('spine1', 'hips', s(qh, qc, .3)); this.bone('spine2', 'spine1', s(qh, qc, .66)); this.bone('chest', 'spine2', qc); this.bone('neck', 'chest', s(qc, qhead, .5)); this.bone('head', 'neck', qhead);
  }
  two(a, b, c, S, T, fwd, restF) { // two-bone chain from S to T, bending so the middle joint moves along fwd
    const J = this.J, l1 = J[b].distanceTo(J[a]), l2 = J[c].distanceTo(J[b]), d = T.clone().sub(S), L = clamp(d.length(), .05, (l1 + l2) * .9995); d.normalize(); const ca = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), hinge = d.clone().cross(fwd).normalize(), side = hinge.clone().cross(d).normalize();
    const e = S.clone().addScaledVector(d, l1 * ca).addScaledVector(side, l1 * Math.sqrt(1 - ca * ca)), t = S.clone().addScaledVector(d, L);
    const fr = (dir, hz) => { const x = dir.clone().normalize(), z = hz.clone().addScaledVector(x, -hz.dot(x)).normalize(), y = z.clone().cross(x); return qB(x, y, z); };
    const d1 = J[b].clone().sub(J[a]).normalize(), d2 = J[c].clone().sub(J[b]).normalize(), h0 = d1.clone().cross(restF).normalize(), h1 = d2.clone().cross(restF).normalize();
    this.P[a] = S.clone(); this.R[a] = fr(e.clone().sub(S), hinge).multiply(fr(d1, h0).invert()); this.P[b] = e; this.R[b] = fr(t.clone().sub(e), hinge).multiply(fr(d2, h1).invert()); return t;
  }
  shoulder(s, q) { this.bone('clav' + s, 'chest', q || this.R.chest.clone()); return this.J['arm' + s].clone().sub(this.J['clav' + s]).applyQuaternion(this.R['clav' + s]).add(this.P['clav' + s]); }
  hold(s, axis, palm) { // hand rotation so the closed fist wraps an axis (toward the index finger) with the palm facing 'palm'
    const g = this.g[s], f = (a, p) => { const x = a.clone().normalize(), y = p.clone().addScaledVector(x, -p.dot(x)).normalize(); return qB(x, y, x.clone().cross(y)); }; return f(axis, palm).multiply(f(g.ax, g.pn).invert());
  }
  arm(s, W, qHand, elbow) { const S = this.shoulder(s), t = this.two('arm' + s, 'fore' + s, 'hand' + s, S, W, elbow, FWD.clone().negate()); this.P['hand' + s] = t; this.R['hand' + s] = qHand; }
  hang(s, sw, out, bend) { // relaxed arm in the chest frame
    const S = this.shoulder(s), sg = s === 'L' ? 1 : -1, q = this.R.chest, yaw = new Q4().setFromAxisAngle(UP, Math.atan2(v(0, 0, 1).applyQuaternion(q).x, v(0, 0, 1).applyQuaternion(q).z)), dir = a => v(sg * Math.sin(out), -Math.cos(a), Math.sin(a)).normalize().applyQuaternion(yaw), e = S.clone().addScaledVector(dir(sw), this.l1), w = e.clone().addScaledVector(dir(sw + bend), this.l2);
    const back = v(sg * .25, 0, -1).applyQuaternion(yaw); this.arm(s, w, new Q4(), back); const ax = v(0, -.25, 1).applyQuaternion(yaw), pn = v(-sg, 0, .1).applyQuaternion(yaw); this.R['hand' + s] = this.hold(s, ax, pn);
  }
  legs(s, foot, yaw, lift, kneeF) { // foot: ankle ground point, lift: heel lift angle about the toe
    const J = this.J, sg = s === 'L' ? 1 : -1, qy = eul(0, yaw, 0), toe = J['toe' + s].clone().sub(J['foot' + s]).setX(0); toe.y = -J['foot' + s].y + .015; const an = v(foot.x, J['foot' + s].y + (foot.y || 0), foot.z); let q = qy.clone();
    if (lift > 0) { const pv = an.clone().add(toe.clone().applyQuaternion(qy)), ql = qy.clone().multiply(eul(lift, 0, 0)); an.copy(pv).sub(toe.clone().applyQuaternion(ql)); q = ql; } else if (lift < 0) q = qy.clone().multiply(eul(lift, 0, 0));
    const S = J['thigh' + s].clone().sub(J.hips).applyQuaternion(this.R.hips).add(this.P.hips); this.P['foot' + s] = this.two('thigh' + s, 'shin' + s, 'foot' + s, S, an, (kneeF || v(sg * .12, 0, 1)).clone().applyQuaternion(qy), FWD); this.R['foot' + s] = q;
  }
  write(A, o, B, club, bucket) { // 3x4 matrices per bone
    const m = new THREE.Matrix4(), n = new THREE.Matrix4(); B.forEach((b, i) => {
      if (b === 'club' || b === 'bucket') { const c = b === 'club' ? club : bucket; c ? m.copy(c) : m.makeScale(0, 0, 0); } else { m.makeRotationFromQuaternion(this.R[b]).setPosition(this.P[b]); n.makeTranslation(-this.J[b].x, -this.J[b].y, -this.J[b].z); m.multiply(n); }
      const e = m.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) A[o + i * 12 + r * 4 + c] = e[c * 4 + r];
    });
  }
}
// butt end of the club, shaft direction, face direction: x toward the target, y up, z toward the ball
const BUTT = [[0, .035, .80, .40], [.35, -.33, .84, .42], [.65, -.50, 1.24, .24], [.86, -.44, 1.50, .06], [1.02, -.36, 1.60, -.05], [1.12, -.42, 1.42, .05], [1.2, -.40, 1.18, .20], [1.27, -.17, .90, .35], [1.32, .07, .82, .40], [1.4, .38, .95, .40], [1.5, .52, 1.26, .22], [1.62, .42, 1.52, .02], [1.8, .24, 1.62, -.06], [2.5, .23, 1.60, -.05], [2.85, .15, 1.18, .30], [3.2, .035, .80, .40]];
const SHAFT = [[0, .02, -.80, .60], [.35, -1, -.02, .12], [.65, -.30, .92, -.24], [.86, .45, .86, -.30], [1.02, .95, .12, -.22], [1.12, .35, .86, -.42], [1.2, -.62, .60, -.45], [1.27, -.90, -.36, .12], [1.32, -.02, -.80, .60], [1.4, .90, -.34, .22], [1.5, .55, .78, -.20], [1.62, -.25, .85, -.50], [1.8, -.62, .20, -.72], [2.5, -.62, .16, -.72], [2.85, .1, .5, .3], [3.2, .02, -.80, .60]];
const FACE = [[0, 1, 0, 0], [.35, .1, .3, 1], [.65, .5, .2, .8], [.86, .1, .3, .9], [1.02, .1, .7, .7], [1.12, .1, .3, .9], [1.2, .2, .4, .9], [1.27, .4, .2, .9], [1.32, 1, 0, 0], [1.4, .3, .4, -.8], [1.5, -.6, .3, -.7], [1.62, -.8, .1, -.5], [1.8, -.6, -.5, .4], [2.5, -.6, -.5, .4], [2.85, .3, -.4, .5], [3.2, 1, 0, 0]];
//           pelvis yaw, chest yaw, bend, side bend, sway x, drop, head yaw
const BODY = [[0, 0, -2, 33, 6, 0, .045, 0], [.35, -14, -34, 34, 4, -.01, .05, 18], [.65, -30, -66, 34, 2, -.02, .05, 34], [1.02, -42, -92, 32, 0, -.02, .05, 52], [1.12, -18, -76, 33, 4, .03, .07, 44], [1.2, 6, -44, 34, 9, .06, .065, 26], [1.32, 36, 8, 33, 15, .09, .03, -8], [1.5, 68, 62, 26, 14, .11, .01, -28], [1.8, 88, 104, 8, 6, .13, 0, -20], [2.5, 88, 102, 6, 5, .13, 0, -12], [2.85, 40, 40, 20, 4, .06, .02, -10], [3.2, 0, -2, 33, 6, 0, .045, 0]];
function swing(r, t, wag) {
  const k = r.k, b = key(BODY, t), [bx, by, bz] = key(BUTT, t), s = v(...key(SHAFT, t)).normalize(), f0 = v(...key(FACE, t)); if (wag) { s.applyAxisAngle(FWD, wag * .07); }
  r.begin(); const f = f0.addScaledVector(s, -f0.dot(s)).normalize(), bend = b[2] * D2R, hy = b[0] * D2R, cy = b[1] * D2R, tilt = v(1, 0, 0), qBend = new Q4().setFromAxisAngle(tilt, bend), side = new Q4().setFromAxisAngle(FWD, b[3] * D2R);
  const qh = new Q4().setFromAxisAngle(tilt, bend * .5).multiply(eul(0, hy, 0)), qc = side.clone().multiply(qBend).multiply(eul(0, cy, 0)), qhd = side.clone().slerp(new Q4(), .5).multiply(new Q4().setFromAxisAngle(tilt, bend * 1.05)).multiply(eul(.02, cy + b[6] * D2R, 0)).multiply(eul(.16, 0, 0));
  r.trunk(v(b[4], -b[5] * k - .01, -.10 * Math.sin(bend) - .03), qh, qc, qhd);
  const H0 = v(bx, by * (.12 + .88 * k), bz), at = { L: .055, R: .145 }, W = {}, qH = {}; for (const c of 'LR') { qH[c] = r.hold(c, s, c === 'L' ? f.clone().negate() : f); W[c] = v(0, 0, 0); }
  const off = c => r.g[c].p.clone().sub(r.J['hand' + c]).applyQuaternion(qH[c]), S = { L: r.shoulder('L'), R: r.shoulder('R') }, max = (r.l1 + r.l2) * .992;
  for (let i = 0; i < 6; i++) for (const c of 'LR') { W[c].copy(H0).addScaledVector(s, at[c]).sub(off(c)); const d = W[c].clone().sub(S[c]), l = d.length(); if (l > max) H0.addScaledVector(d, -(l - max) / l); }
  if (t < 1.36) { W.L.copy(H0).addScaledVector(s, at.L).sub(off('L')); const d = W.L.clone().sub(S.L), l = d.length(), mn = (r.l1 + r.l2) * lerp(.965, .93, smooth(.7, 1.02, t) * (1 - smooth(1.05, 1.2, t))); if (l < mn) H0.addScaledVector(d, (mn - l) / l * .8); }
  for (const c of 'LR') { W[c].copy(H0).addScaledVector(s, at[c]).sub(off(c)); const e = c === 'L' ? v(.5 - .3 * smooth(1.4, 1.7, t), -1, -.35) : v(-.35, -1, -.45); r.arm(c, W[c], qH[c], e.applyQuaternion(eul(0, cy * .6, 0))); }
  const w = .165 * k, up = smooth(1.3, 1.75, t) * (1 - smooth(2.5, 3.1, t)), back = smooth(.3, 1, t) * (1 - smooth(1.05, 1.25, t));
  r.legs('L', v(w + .02, 0, 0), .32 + up * .25, 0, v(.1 - .5 * back, 0, 1)); r.legs('R', v(-w - .02 + .05 * up, 0, 0), -.12 + up * 1.15, up * 1.12 + .25 * smooth(1.2, 1.34, t) * (1 - up), v(-.1 + .3 * up, 0, 1));
  const y = s.clone().negate(), z = f.clone().cross(y).normalize(), x = y.clone().cross(z); return basis(x, y, z).setPosition(H0);
}
function foot(ph) { const S = STRIDE; ph = ((ph % 1) + 1) % 1; if (ph < .6) { const u = ph / .6; return [S * (.3 - .6 * u), 0, u > .62 ? (u - .62) / .38 * .62 : u < .16 ? -(1 - u / .16) * .3 : 0]; } const u = (ph - .6) / .4, e = u * u * (3 - 2 * u); return [S * (-.3 + .6 * e), .045 * Math.sin(Math.PI * u) + .03 * Math.sin(Math.PI * Math.min(1, u * 1.6)), u < .55 ? .62 * (1 - u / .55) : -(u - .55) / .45 * .3]; }
function walk(r, ph, load) {
  const a = ph * 2 * Math.PI, sw = Math.cos(a), L = foot(ph), R = foot(ph + .5); r.begin(); const drop = .028 + .02 * (1 + Math.cos(a * 2 - .35)) / 2 * 1.4;
  r.trunk(v(.018 * Math.sin(a), -drop, .0), eul(.03, -.13 * sw, .04 * Math.sin(a)), eul(.07, .13 * sw, -.03 * Math.sin(a)), eul(.03, .02 * sw, 0));
  r.hang('L', load ? .04 : -.42 * sw + .06, load ? .2 : .1, load ? .1 : .32 + .22 * Math.max(0, -sw)); r.hang('R', .42 * sw + .06, .1, .32 + .22 * Math.max(0, sw));
  r.legs('L', v(.085, L[1], L[0]), .07, L[2]); r.legs('R', v(-.085, R[1], R[0]), -.07, R[2]);
}
function idle(r, u, load) {
  const a = u * 2 * Math.PI, s = Math.sin(a), b = Math.sin(a * 2 + 1); r.begin(); r.trunk(v(.028 * s, -.018, 0), eul(.0, .04 * s, -.03 * s), eul(.02 + .008 * b, .09 * Math.sin(a + .6), .02 * s), eul(.03 + .05 * b, .45 * Math.sin(a + 1.2), 0)); r.hang('L', .03 + .02 * b, load ? .2 : .13, .2); r.hang('R', .05 - .02 * b, .13, .28); r.legs('L', v(.11, 0, .02), .2, 0); r.legs('R', v(-.12, 0, -.03), -.22, 0);
}
function bend(r, u) { // stoop and pick a ball off the grass with the right hand
  const k = Math.sin(u * Math.PI), e = k * k * (3 - 2 * k); r.begin(); r.trunk(v(0, -.02 - .30 * e, -.16 * e), eul(.75 * e, .1 * e, 0), eul(1.35 * e, .35 * e, 0), eul(.95 * e, .1 * e, 0)); r.hang('L', .05 + .25 * e, .2, .15); const S = r.shoulder('R'), t = v(-.10, .13, .48), a = v(-.27, .84, .1), W = a.lerp(t, e); r.arm('R', W, r.hold('R', v(.3, -.5 * e - .2, 1), v(.8, -.6 * e, -.2)), v(-.6, .2, -1)); r.legs('L', v(.1, 0, .13 * 1), .1, 0); r.legs('R', v(-.11, 0, -.16), -.15, .5 * e);
}
function sit(r, u) { // on a sofa, leaning back a little, looking out at the range
  const a = u * 2 * Math.PI, s = Math.sin(a), b = Math.sin(a * 2 + 1), k = r.k; r.begin(); r.trunk(v(0, -(r.J.hips.y - .60), 0), eul(-.10, .03 * s, 0), eul(-.16 + .02 * b, .10 * Math.sin(a + .6), .02 * s), eul(.02 + .06 * b, .5 * Math.sin(a + 1.2), 0));
  for (const c of 'LR') { const g = c === 'L' ? 1 : -1, S = r.shoulder(c), W = v(g * .20, .68, .34 + (c === 'L' ? .04 : -.02)); r.arm(c, W, r.hold(c, v(-g * .5, -.05, 1), v(g * .15, -1, 0)), v(g * .7, -.4, -1)); r.legs(c, v(g * (.13 + .03 * s * (c === 'L' ? 1 : 0)), 0, .56 + (c === 'L' ? .05 : -.03)), g * .16, 0, v(g * .08, .8, 1)); }
}
// clip table: [frames, builder]
const FR = 40, CL = { swing: [Math.round(3.24 * FR), (r, i) => swing(r, i / FR, 0)], wag: [24, (r, i) => swing(r, 0, Math.sin(i / 24 * 6.283))], walk: [36, (r, i) => walk(r, i / 36)], walkB: [36, (r, i) => walk(r, i / 36, 1)], idle: [96, (r, i) => idle(r, i / 96)], idleB: [96, (r, i) => idle(r, i / 96, 1)], bend: [24, (r, i) => bend(r, i / 23)], sit: [96, (r, i) => sit(r, i / 96)] }; let total = 0; for (const k in CL) { CL[k].push(total); total += CL[k][0]; }

function bake(d) {
  const r = new Rig(d), B = H.bones, W = B.length * 3, A = new Float32Array(W * 4 * total); for (const k in CL) { const [n, f, o] = CL[k]; for (let i = 0; i < n; i++) { const club = f(r, i), hb = new THREE.Matrix4(), g = r.g.L, p = g.p.clone().sub(r.J.handL).applyQuaternion(r.R.handL).add(r.P.handL); hb.makeTranslation(p.x, p.y - .012, p.z); r.write(A, (o + i) * W * 4, B, club || null, hb); } }
  const T = new Uint16Array(A.length); for (let i = 0; i < A.length; i++) T[i] = THREE.DataUtils.toHalfFloat(A[i]); const t = new THREE.DataTexture(T, W, total, THREE.RGBAFormat, THREE.HalfFloatType); t.needsUpdate = true; return t;
}
const HEAD = `attribute vec4 bI,bW;attribute vec4 rg;attribute vec4 aA;attribute vec3 cSkin,cTop,cLeg,cHat,cHair;uniform highp sampler2D uB;varying vec3 vT;varying float vRg;
mat4 bM(float b){int y=int(aA.x),x=int(b*255.+.5)*3;vec4 a=texelFetch(uB,ivec2(x,y),0),c=texelFetch(uB,ivec2(x+1,y),0),d=texelFetch(uB,ivec2(x+2,y),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
mat4 skinM(){return bM(bI.x)*bW.x+bM(bI.y)*bW.y+bM(bI.z)*bW.z+bM(bI.w)*bW.w;}`;
const inject = (s, tex, depth) => {
  s.uniforms.uB = { value: tex }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', `mat4 sM=skinM();vec3 transformed=(sM*vec4(position,1.)).xyz;int rr=int(rg.x*255.+.5);if((rr==7&&aA.y<.5)||(rr==8&&aA.z<.5))transformed=vec3(0.);vRg=float(rr);vT=rr==1?cSkin:rr==2?cTop:rr==3?cLeg:rr==4?cHat:rr==5?cHair:vec3(1.);`);
  if (!depth) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mat3(skinM())*normal);');
};
export const peopleMats = [];
async function load() {
  const base = new URL('../assets/', import.meta.url).href, [j, b] = await pack('people'); H = j;
  const TL = new THREE.TextureLoader(), tex = (n, c) => TL.loadAsync(base + n).then(t => { t.flipY = false; t.anisotropy = 4; if (c) t.colorSpace = THREE.SRGBColorSpace; return t; });
  await Promise.all(j.v.map(async (d, vi) => {
    const [col, nra] = await Promise.all([tex(`p_${d.k}_col.webp`, 1), tex(`p_${d.k}_nra.webp`)]), bt = bake(d), S = VAR[vi] = { d, bt, lod: [] };
    d.lod.forEach((l, li) => {
      const g = new THREE.BufferGeometry(), at = (T, o, n, it, nm = true) => new THREE.BufferAttribute(new T(b, o, n * it), it, nm);
      g.setAttribute('position', at(Int16Array, l.pos, l.n, 4)); g.setAttribute('normal', at(Int8Array, l.nrm, l.n, 4)); g.setAttribute('uv', at(Uint16Array, l.uv, l.n, 2)); g.setAttribute('bI', at(Uint8Array, l.bi, l.n, 4)); g.setAttribute('bW', at(Uint8Array, l.bw, l.n, 4)); g.setAttribute('rg', at(Uint8Array, l.rg, l.n, 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, l.ix, l.i), 1));
      const m = new THREE.MeshStandardMaterial({ map: col, normalMap: nra, roughness: .85, metalness: 0 });
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, { uNight: propU.uNight, uRoom: propU.uRoom }); inject(s, bt); s.vertexShader = s.vertexShader.replace('varying float vRg;', 'varying float vRg;varying vec3 vWp;').replace('#include <project_vertex>', 'vWp=(instanceMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>'); s.vertexShader = s.vertexShader.replace('mat4 sM=skinM();vec3 transformed=(sM*vec4(position,1.)).xyz', `mat4 sM=skinM();vec3 transformed=(sM*vec4(position*${H.q.toFixed(2)},1.)).xyz`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT;varying float vRg;uniform float uNight;' + ROOM).replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=vT;float pAO=texture2D(normalMap,vMapUv).b;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vRg<1.5?.52:vRg>6.5?.35:vRg>4.5?.6:.9;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRg>6.5?.55:0.;')
          .replace('#include <normal_fragment_maps>', `vec3 mN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;mN.y=-mN.y;mN.z=sqrt(max(.05,1.-dot(mN.xy,mN.xy)));normal=normalize(tbn*mN);`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*room(uNight)*pAO;').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=pAO;reflectedLight.indirectSpecular*=pAO*.7;reflectedLight.directDiffuse*=mix(1.,pAO,.35);');
      };
      const im = new THREE.InstancedMesh(g, m, MAXI), dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = s => { inject(s, bt, 1); s.vertexShader = s.vertexShader.replace('vec4(position,1.)', `vec4(position*${H.q.toFixed(2)},1.)`); }; im.customDepthMaterial = dm;
      im.A = {}; for (const [n, k] of [['aA', 4], ['cSkin', 3], ['cTop', 3], ['cLeg', 3], ['cHat', 3], ['cHair', 3]]) { const a = im.A[n] = new THREE.InstancedBufferAttribute(new Float32Array(MAXI * k), k); if (n === 'aA') a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); }
      im.count = 0; im.frustumCulled = false; im.castShadow = im.receiveShadow = true; crowd.group.add(im); S.lod.push(im); peopleMats.push(m);
    });
  }));
}
crowd.ready = load();

// ---------- one person
export function makePerson(o = {}) {
  for (const k of ['shirt', 'pant', 'hat']) if (typeof o[k] === 'string') o[k] = colour(o[k]);
  const vi = o.v ?? (Math.random() * 5 | 0), dark = vi === 0 ? pick([2, 3, 4]) : vi === 2 || vi === 4 ? pick([0, 1]) : pick([0, 0, 1, 2]);
  const g = new THREE.Group(), P = { g, v: vi, golfer: o.golfer !== false, on: false, f: 0, skin: SKIN[dark], top: o.shirt || pick(SHIRT), leg: o.pant || pick(PANT), hat: o.hat || pick(CAP), hair: vi === 1 ? HAIR[4] : dark > 1 ? HAIR[2] : pick(HAIR.slice(0, 4)), ph: Math.random() }; g.scale.setScalar(rand(.97, 1.04)); crowd.list.push(P); return P;
}
export const colour = (...h) => hex(...h)[0];
const set = (p, c, i) => { const k = CL[c]; p.f = k[2] + (i | 0) % k[0]; };
export function walkPose(p, t) { const u = t / 6.2832; set(p, p.golfer ? 'walk' : 'walkB', (u - Math.floor(u)) * 36); }
export function standPose(p, t) { const u = t / 5.2 + p.ph; set(p, p.golfer ? 'idle' : 'idleB', (u - Math.floor(u)) * 96); }
export function sitPose(p, t) { const u = t / 7 + p.ph; set(p, 'sit', (u - Math.floor(u)) * 96); }
export function bendPose(p, k) { set(p, 'bend', clamp(k, 0, 1) * 23); }
export function setGolf(p, on) { p.on = on; }
export function swingPose(p, t, wag = 0) { if (wag) set(p, 'wag', ((Math.asin(clamp(wag, -1, 1)) / 6.283 + 1) % 1) * 24); else set(p, 'swing', clamp(t * FR, 0, CL.swing[0] - 1)); }
const cp = new V3(), cd = new V3(), pp = new V3(), M = new THREE.Matrix4();
export function drawPeople(cam, far = 1) {
  if (!VAR.length) return; cam.getWorldPosition(cp); cam.getWorldDirection(cd); for (const S of VAR) if (S) for (const l of S.lod) l.count = 0;
  for (const p of crowd.list) {
    if (!p.g.parent) continue; const S = VAR[p.v]; if (!S) continue; p.g.getWorldPosition(pp); const d = pp.distanceTo(cp); if (d > 9 && (pp.x - cp.x) * cd.x + (pp.y - cp.y) * cd.y + (pp.z - cp.z) * cd.z < -6) continue; const im = S.lod[d > 13 * far ? 1 : 0], i = im.count; if (i >= MAXI) continue; im.count++;
    p.g.updateMatrix(); im.setMatrixAt(i, p.g.matrix); const A = im.A; A.aA.setXYZW(i, p.f, p.on ? 1 : 0, p.golfer ? 0 : 1, 0); A.cSkin.setXYZ(i, ...p.skin); A.cTop.setXYZ(i, ...p.top); A.cLeg.setXYZ(i, ...p.leg); A.cHat.setXYZ(i, ...p.hat); A.cHair.setXYZ(i, ...p.hair);
  }
  for (const S of VAR) if (S) for (const l of S.lod) { l.visible = l.count > 0; if (l.count) { l.instanceMatrix.needsUpdate = true; for (const k in l.A) l.A[k].needsUpdate = true; } }
}
export function dropPerson(p) { const i = crowd.list.indexOf(p); if (i >= 0) crowd.list.splice(i, 1); }
