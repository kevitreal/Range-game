// Every golf ball: flight with drag and lift, bounce, roll, and drawing.
import * as THREE from './three.js';
import { clamp, lerp, rand, smooth } from './gfx.js';
import { groundY, LEFT, AREAS } from './world.js';

export const MAX = 7000, R = .0225;
export const FREE = 0, FLY = 1, ROLL = 2, REST = 3, GRAB = 4;
// The strays that come over from the course next door
export const SPECIALS = [
  { n: 'Neon yellow', v: 4, w: 20, c: '#e8f531' }, { n: 'Sunset orange', v: 4, w: 20, c: '#ff7a1f' }, { n: 'Hot pink', v: 5, w: 16, c: '#ff4f9a' }, { n: 'Matte blue', v: 7, w: 12, c: '#2f6fe0' },
  { n: 'Country club logo', v: 10, w: 9, c: '#ffffff', s: '#1f7a44' }, { n: 'Soccer pattern', v: 14, w: 7, c: '#ffffff', s: '#111111' }, { n: 'Tour premium', v: 18, w: 6, c: '#fbfbff', s: '#1a1a1a' }, { n: 'Birthday ball', v: 24, w: 4, c: '#c9a2ff', s: '#ffe14a' },
  { n: 'Signed by the club pro', v: 50, w: 2.4, c: '#ffffff', s: '#1b3fae' }, { n: '1970s wound ball', v: 85, w: 1.4, c: '#e9d9ae', s: '#7b2230' }, { n: 'Antique gutty', v: 180, w: .7, c: '#8a6a44', s: '#4a3622' }, { n: 'Gold trophy ball', v: 400, w: .3, c: '#ffc400', s: '#fff3b0' }];

export function createBalls(scene, W) {
  const px = new Float32Array(MAX * 3), v = new Float32Array(MAX * 3), st = new Uint8Array(MAX), type = new Uint8Array(MAX), spin = new Float32Array(MAX * 2), age = new Float32Array(MAX), stay = new Float32Array(MAX), trace = new Int8Array(MAX).fill(-1);
  const col = new Float32Array(MAX * 3), str = new Float32Array(MAX * 3), kind = new Float32Array(MAX);
  const from = new Float32Array(MAX * 3), free = []; for (let i = MAX - 1; i >= 0; i--) { free.push(i); px[i * 3 + 1] = -99; }
  const g = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(px, 3).setUsage(THREE.DynamicDrawUsage), aC = new THREE.BufferAttribute(col, 3), aS = new THREE.BufferAttribute(str, 3), aK = new THREE.BufferAttribute(kind, 1);
  g.setAttribute('position', aP); g.setAttribute('bc', aC); g.setAttribute('sc', aS); g.setAttribute('kind', aK);
  const U = { uF: { value: 500 }, uMin: { value: 3 }, uSun: { value: new THREE.Vector3() }, uSC: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uT: { value: 0 }, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 1 } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 bc,sc;attribute float kind;uniform float uF,uMin,uT;varying vec3 vB,vS;varying float vPx,vD,vK,vR;
    void main(){vec4 m=modelViewMatrix*vec4(position,1.);float z=-m.z;float r=${R}*(kind>1.5?1.15:1.);float px=2.*r*uF/z;float want=max(px,uMin*(kind>1.5?1.5:1.)*clamp(1.35-z/260.,.55,1.));
    vPx=want;vD=z;vB=bc;vS=sc;vK=kind;vR=fract(position.x*7.1+position.z*3.7);
    float re=want*z/(2.*uF);m.xyz*=1.-min(.3,2.6*re/max(.6,cameraPosition.y-position.y));
    gl_Position=projectionMatrix*m;gl_PointSize=want*2.+(kind>1.5?want*1.6:0.);}`,
    fragmentShader: `varying vec3 vB,vS;varying float vPx,vD,vK,vR;uniform vec3 uSun,uSC,uAmb,fogColor;uniform float uT,fogNear,fogFar;
    void main(){float sc=vK>1.5?3.6:2.;vec2 p=(gl_PointCoord*2.-1.)*sc;p.y=-p.y;float d=length(p);vec4 o=vec4(0.);float aa=min(.5,2./vPx);
    if(mod(vK,2.)<.5){vec2 q=(p-vec2(.25,-.82))/vec2(1.25,.5);o=vec4(0.,0.,0.,.5*smoothstep(1.,.35,length(q)));}
    if(vK>1.5){float tw=.5+.5*sin(uT*3.5+vR*6.3);float ray=max(0.,1.-abs(p.x)*14.)*max(0.,1.-abs(p.y)/3.4)+max(0.,1.-abs(p.y)*14.)*max(0.,1.-abs(p.x)/3.4);float glow=max(0.,1.-d/3.4);o=mix(o,vec4(mix(vB,vec3(1.),.6)*1.5,1.),clamp(ray*tw*.8+glow*glow*.35*tw,0.,1.));}
    float a=1.-smoothstep(1.-aa,1.+aa,d);
    if(a>0.){vec3 n=vec3(p,sqrt(max(0.,1.-d*d)));vec3 b=vB;
      if(vPx>7.){float an=vR*6.283;vec3 ax=normalize(vec3(cos(an),sin(an)*.8,.45));float t=abs(dot(n,ax));if(vS.r>=0.)b=mix(b,vS,smoothstep(.17,.13,t));
        if(vPx>16.){vec2 u=vec2(atan(n.x,n.z),asin(clamp(n.y,-1.,1.)))*4.2;u.x+=step(1.,mod(u.y,2.))*.5;float dm=length(fract(u)-.5);b*=.9+.1*smoothstep(.2,.42,dm);}}
      vec3 l=b*(uSC*max(0.,dot(n,uSun)*.8+.2)+uAmb*(.62+.38*n.y));o=mix(o,vec4(l,1.),a);}
    if(o.a<.02)discard;o.rgb=mix(o.rgb,fogColor,smoothstep(fogNear,fogFar,vD)*.8);gl_FragColor=o;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); pts.frustumCulled = false; pts.renderOrder = 1; scene.add(pts);
  const C = new THREE.Color();
  const B = { px, v, st, type, trace, age, U, resting: 0, flying: 0, onHit: null, onPlayer: null, player: null };
  const setCol = (i, t) => {
    if (t) { const s = SPECIALS[t - 1]; C.set(s.c); C.toArray(col, i * 3); if (s.s) { C.set(s.s); C.toArray(str, i * 3); } else str[i * 3] = -1; }
    else { const y = i % 5 === 0; col[i * 3] = y ? .86 : .9; col[i * 3 + 1] = y ? .8 : .9; col[i * 3 + 2] = y ? .42 : .87; str[i * 3] = .55; str[i * 3 + 1] = .03; str[i * 3 + 2] = .025; }
    aC.needsUpdate = aS.needsUpdate = true;
  };
  B.add = (t = 0) => { if (!free.length) return -1; const i = free.pop(); type[i] = t; setCol(i, t); age[i] = 0; stay[i] = 0; trace[i] = -1; return i; };
  B.remove = i => { st[i] = FREE; px[i * 3 + 1] = -99; free.push(i); trace[i] = -1; };
  B.place = (x, z, t = 0) => { const i = B.add(t); if (i < 0) return i; px[i * 3] = x; px[i * 3 + 2] = z; px[i * 3 + 1] = groundY(x, z) + R; st[i] = REST; kind[i] = t ? 2 : 0; aK.needsUpdate = true; return i; };
  // back = backspin lift, side = curve
  B.launch = (x, y, z, vx, vy, vz, back, side, t = 0) => { const i = B.add(t); if (i < 0) return i; const j = i * 3; px[j] = x; px[j + 1] = y; px[j + 2] = z; v[j] = vx; v[j + 1] = vy; v[j + 2] = vz; spin[i * 2] = back; spin[i * 2 + 1] = side; st[i] = FLY; kind[i] = t ? 3 : 1; aK.needsUpdate = true; return i; };
  B.grab = i => { st[i] = GRAB; own[i] = 0; age[i] = 0; from.set(px.subarray(i * 3, i * 3 + 3), i * 3); kind[i] = 1; aK.needsUpdate = true; };
  // spread balls the way a day of golf leaves them: most of them gathered in the target areas
  const WT = [.16, .40, .17, .13, .09, .10, .10, .08]; B.gather = 0;
  const lands = () => AREAS.filter(a => a.need <= W.land); B.hash = i => ((i * .6180339) % 1);
  const settle = (a, h) => a.r * .5 * (.30 + .8 * h) / PULL[B.gather]; // how far from the middle a ball comes to rest
  B.scatter = n => {
    const A = lands(), tot = A.reduce((s, a) => s + WT[AREAS.indexOf(a)], 0), share = [.62, .70, .77, .84][B.gather];
    for (let k = 0; k < n; k++) {
      let x, z; if (Math.random() < share) { let r = Math.random() * tot, i = 0; while (i < A.length - 1 && (r -= WT[AREAS.indexOf(A[i])]) > 0) i++; const a = A[i], d = Math.random() < .8 ? settle(a, Math.random()) * Math.sqrt(Math.random()) * 1.25 : a.r * rand(.3, 1.05), t = rand(0, 6.283); x = a.gx + Math.cos(t) * d; z = a.gz + Math.sin(t) * d * .8; }
      else { const u = Math.pow(Math.random(), 1.35); x = (LEFT + W.right) / 2 + rand(-1, 1) * ((W.right - LEFT) / 2 - 1.5) * Math.min(1, .45 + u); z = -(4 + u * (W.len * .82)); }
      if (B.place(clamp(x, LEFT + 1, W.right - 1), clamp(z, -W.len + 1, -2)) < 0) break;
    }
  };
  B.wake = () => { for (let i = 0; i < MAX; i++) if (st[i] === REST) { const a = areaAt(px[i * 3], px[i * 3 + 2]); if (a) { st[i] = ROLL; v[i * 3] = v[i * 3 + 1] = v[i * 3 + 2] = 0; } } };
  const areaAt = (x, z) => { for (const a of AREAS) if (a.need <= W.land) { const dx = x - a.x, dz = z - a.z; if (dx * dx + dz * dz < a.r * a.r) return a; } return null; };
  const PULL = [1.0, 1.35, 1.65, 2.0];
  // a ball tossed from the hands into a drop-off, just for show
  const dest = new Float32Array(MAX * 3), own = new Uint8Array(MAX);
  B.toss = (a, b) => { const i = B.add(); if (i < 0) return; for (let k = 0; k < 3; k++) { px[i * 3 + k] = from[i * 3 + k] = a[k] + rand(-.1, .1); dest[i * 3 + k] = b[k] + rand(-.16, .16) * (k !== 1); } st[i] = GRAB; own[i] = 1; age[i] = rand(-.12, 0); kind[i] = 1; aK.needsUpdate = true; };
  B.clear = () => { for (let i = 0; i < MAX; i++) if (st[i]) B.remove(i); };

  function step(i, dt) {
    const j = i * 3; let x = px[j], y = px[j + 1], z = px[j + 2], vx = v[j], vy = v[j + 1], vz = v[j + 2];
    if (st[i] === FLY) {
      const s = Math.hypot(vx, vy, vz) + 1e-6, kd = .0187 * .245 * s, kl = .0187 * spin[i * 2] * s, ks = .0187 * spin[i * 2 + 1] * s, h = Math.hypot(vx, vz) + 1e-6;
      vx += (-kd * vx + ks * (-vz) - kl * vy * vx / h) * dt; vy += (-kd * vy + kl * h - 9.81) * dt; vz += (-kd * vz + ks * vx - kl * vy * vz / h) * dt;
      x += vx * dt; y += vy * dt; z += vz * dt;
      const gy = groundY(x, z) + R;
      if (y < gy) {
        y = gy; const imp = -vy; spin[i * 2] *= .3; spin[i * 2 + 1] = 0;
        if (imp > 1.1) { const soft = areaAt(x, z), e = clamp(.42 - imp * .009, .16, .4) * (soft ? .62 : 1); vy = imp * e; const f = soft ? .46 : .62; vx = vx * f + rand(-.25, .25); vz = vz * f + rand(-.25, .25); }
        else { st[i] = ROLL; kind[i] = type[i] ? 2 : 0; aK.needsUpdate = true; vy = 0; }
      }
    } else {
      const a = areaAt(x, z); let fr = 2.6;
      if (a) { const dx = a.gx - x, dz = a.gz - z, D = Math.hypot(dx, dz) + .01, p = PULL[B.gather] * Math.min(1, D / (a.r * .5)) * dt / D; vx += dx * p; vz += dz * p; fr = .30 + .8 * B.hash(i); }
      const s = Math.hypot(vx, vz), d = fr * dt; if (s <= d) { st[i] = REST; vx = vz = 0; } else { vx -= vx / s * d; vz -= vz / s * d; x += vx * dt; z += vz * dt; }
      y = groundY(x, z) + R;
    }
    if (!type[i] || st[i] === ROLL || y < 3) {
      const w = .35; if (x < LEFT + w) { x = LEFT + w; vx = Math.abs(vx) * .12; vz *= .5; } if (x > W.right - w && (!type[i] || z > -W.len)) { x = W.right - w; vx = -Math.abs(vx) * .12; vz *= .5; }
      if (z < -W.len + w) { z = -W.len + w; vz = Math.abs(vz) * .1; vx *= .5; } if (z > -.5 && age[i] > .5) { z = -.5; vz = -Math.abs(vz) * .3; }
    }
    px[j] = x; px[j + 1] = y; px[j + 2] = z; v[j] = vx; v[j + 1] = vy; v[j + 2] = vz;
  }
  B.update = (dt, hand) => {
    let fly = 0, rest = 0; const n = Math.max(1, Math.ceil(dt / .017)), h = dt / n, P = B.player;
    for (let i = 0; i < MAX; i++) {
      const s = st[i]; if (!s) continue;
      if (s === REST) { rest++; continue; }
      age[i] += dt; const j = i * 3;
      if (s === GRAB) {
        const o = own[i], t = clamp(age[i] / (o ? .42 : .22), 0, 1); if (t >= 1) { B.remove(i); continue; }
        for (let k = 0; k < 3; k++) px[j + k] = from[j + k] + ((o ? dest[j + k] : hand[k]) - from[j + k]) * (o ? t : t * t); px[j + 1] += Math.sin(t * 3.14) * (o ? .5 : .12); continue;
      }
      if (s === FLY) fly++; else rest++;
      for (let k = 0; k < n && st[i] !== REST; k++) step(i, h);
      if (P && s === FLY && age[i] > .25) {
        const dx = px[j] - P.x, dy = px[j + 1] - P.y - P.h * .5, dz = px[j + 2] - P.z, sp = Math.hypot(v[j], v[j + 1], v[j + 2]);
        if (sp > 7 && Math.abs(dy) < P.h * .5 && Math.hypot(dx, dz) < P.r + sp * h) { v[j] *= -.2; v[j + 2] *= -.2; v[j + 1] = 2; px[j] += dx * .5; px[j + 2] += dz * .5; B.onPlayer?.(sp); }
      }
    }
    B.flying = fly; B.resting = rest; aP.needsUpdate = true; U.uT.value += dt;
  };
  // the speed that carries a ball to a target: a quick trial flight, halving the guess each time
  const flight = (sp, el, back, drop) => { let x = 0, y = 0, vx = Math.cos(el) * sp, vy = Math.sin(el) * sp; for (let k = 0; k < 220; k++) { const s = Math.hypot(vx, vy), kd = .00458 * s, kl = .0187 * back * s, ax = -kd * vx - kl * vy, ay = -kd * vy + kl * vx - 9.81; vx += ax * .04; vy += ay * .04; x += vx * .04; y += vy * .04; if (y < drop && vy < 0) break; } return x; };
  const speedFor = (d, el, back, drop) => { let a = 6, b = 78; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; flight(m, el, back, drop) < d ? a = m : b = m; } return (a + b) / 2; };
  const bell = () => (Math.random() + Math.random() + Math.random() - 1.5) / .5; // about -3..3
  // Launch towards the range from a bay. skill 0..1, loose 0..1 = how relaxed the crowd is, aim = {x, z, p, d}
  B.hit = (x, y, z, skill, len, aim, loose = 0) => {
    const r = Math.random(); let sp, el, back, dir, side, q = 1; const wide = (1.55 - skill) * (1 + loose * .8);
    if (aim && aim.area && Math.random() < aim.p) { // a club that fits the target
      const d = Math.hypot(aim.x - x, aim.z - z); el = lerp(.86, .27, smooth(18, 205, d)); back = lerp(.23, .15, smooth(30, 200, d)); sp = speedFor(d - 3 - d * .03, el, back, groundY(aim.x, aim.z) - y) * (1 + bell() * .034 * wide);
      dir = Math.atan2(aim.x - x, z - aim.z) + bell() * .034 * wide; side = rand(-.018, .018) * wide;
    } else {
      const club = r < .4 ? 0 : r < .7 ? 1 : r < .9 ? 2 : 3;
      sp = [27, 37, 47, 60][club] * rand(.84 + skill * .08, 1.0); el = [.62, .42, .3, .22][club] * rand(.92, 1.08); back = [.22, .2, .18, .15][club];
      const cap = len < 170 ? 47 : len < 220 ? 56 : 66; sp = Math.min(sp * (len < 170 ? .88 : 1) * (.72 + skill * .36), cap * rand(.85, 1));
      dir = rand(-.17, .17) * wide + Math.atan2((LEFT + W.right) / 2 - x, [70, 95, 120, 140][club]); side = rand(-.045, .045) * wide;
      if (aim && !aim.area && Math.random() < aim.p) dir = Math.atan2(aim.x - x, z - aim.z) + rand(-.07, .07);
    }
    if (Math.random() < clamp(.36 - skill * .22 + loose * .20, .08, .6)) { // the shots nobody films
      const m = Math.random(); q = .3;
      if (m < .27) { sp *= rand(.3, .65); el = rand(.03, .14); back = .02; q = 0; } // topped along the ground
      else if (m < .42) { sp *= rand(.45, .75); el = rand(.7, 1.05); } // popped up
      else if (m < .62) { dir += rand(.35, 1.05); el *= rand(.4, .9); sp *= rand(.5, .92); } // shank, off to the right
      else if (m < .81) { side = -rand(.05, .16); dir += rand(-.12, .18); } // hook
      else { side = rand(.05, .16); dir -= rand(-.12, .18); } // slice
    }
    dir = clamp(dir, -1.1, 1.1);
    const i = B.launch(x, y + R, z, Math.sin(dir) * Math.cos(el) * sp, Math.sin(el) * sp, -Math.cos(dir) * Math.cos(el) * sp, back, side); return [i, q, sp];
  };
  // A shank from the course: comes over the right-hand net and drops near it
  B.stray = (lv, zMax) => {
    let tot = 0; const w = SPECIALS.map((s, i) => { const k = s.w * Math.pow(s.v, lv * .28); tot += k; return k; }); let r = Math.random() * tot, t = 0; while (t < w.length - 1 && (r -= w[t]) > 0) t++;
    const X = W.right + 24, Y = 24, tx = W.right - rand(3, 17), tz = -rand(6, Math.min(W.len - 12, zMax)), T = 1.9; const z0 = tz - rand(-18, 18);
    return [B.launch(X, Y, z0, (tx - X) / T * 1.12, 3.4, (tz - z0) / T * 1.12, 0, 0, t + 1), t];
  };
  return B;
}
