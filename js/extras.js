// Second pass: golf cart and gang pickers, drop-off stations, range hands, tracers, parties, day and night, rain, decks and lights.
import * as THREE from './three.js';
import { mesh, merge, box, cyl, cap, sph, tor, vmat, vmat2, clamp, lerp, rand, pick, smooth, canvasTex, sign } from './gfx.js';
import { groundY, LEFT, BAY0, BAYW, DISP } from './world.js';
import { REST } from './balls.js';
import { makePerson, walkPose, standPose, bendPose, dropPerson, colour, STRIDE } from './people.js';
import { put } from './props.js';
import { sfx, setMotor, snd } from './sound.js';
import { arm } from './view.js';

const $ = id => document.getElementById(id);
export function install(G) {
  const { P, W, B, V, scene, rig, cam, neck, ext, hooks } = G, S = () => G.S(), K = () => G.K();

  // ================= things built with the range
  let stations = [];
  W.extra = (g, st) => {
    const n = Math.min(st.bays, st.perDeck), bayR = W.bayR, w = bayR - BAY0, top = st.bays > st.perDeck; stations = []; const px = LEFT + 1, pipes = [];
    for (let i = 0; i < st.drops; i++) { // drop-off stations with a return pipe along the fence
      const x = LEFT + 6, z = [-52, -104, -168][i], y = groundY(x, z); stations.push({ x, z }); W.rects.push([x - 1, z - .8, x + 1, z + .8]); const z0 = i ? [-52, -104, -168][i - 1] : -6;
      for (let a = z0; a > z - .1; a -= 4) { const b = Math.max(z, a - 4), ya = groundY(px, a) + .36, yb = groundY(px, b) + .36; pipes.push([px, ya, a, b, yb]); }
      const s = sign('DROP BALLS HERE', 1.5, .36, { bg: '#1c1f1e', fg: '#f3d98a', size: .6, res: .9 }), s2 = s.clone(); s.position.set(x, y + 2.12, z + .70); s2.position.set(x, y + 2.12, z - .70); s2.rotation.y = Math.PI; g.add(s, s2);
    }
    if (stations.length) { g.add(put('station', stations.map(s => [s.x, groundY(s.x, s.z), s.z]), { far: 1 })); const m = put('pipe', pipes.map(p => [0, 0, 0]), { far: 1 }), o = new THREE.Object3D(); pipes.forEach(([x, ya, a, b, yb], i) => { const l = Math.hypot(a - b, yb - ya); o.position.set(x, ya, a); o.rotation.set(Math.atan2(yb - ya, a - b), 0, 0); o.scale.set(1, 1, l + .03); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); g.add(m); }
    // party bunting and balloons
    const D = [], c = ['#b3312a', '#e6b52a', '#2d5ea8', '#efece2', '#2c7a55'], ph = st.roof || top ? 2.95 : 2.7; for (let i = 0; i * .42 < w; i++) { const x = BAY0 + i * .42, sag = Math.sin((x - BAY0) / 6 * Math.PI) ** 2 * .35; D.push([new THREE.ConeGeometry(.13, .28, 3), c[i % 5], [x, ph - sag, -.62], [Math.PI, 0, 0], [1, 1, .12]]); }
    for (let i = 0; i <= n; i += 2) for (let k = 0; k < 4; k++) D.push([sph(.17, 18, 14), c[(i + k) % 5], [BAY0 + i * BAYW + (k - 1.5) * .2, ph + .25 + (k % 2) * .24, -.55], [0, 0, 0], [1, 1.2, 1]]); if (!(st.roof || top)) for (let i = 0; i <= n; i += 2) D.push([cyl(.025, .03, ph, 8), '#5a4632', [BAY0 + i * BAYW, ph / 2, -.62]]);
    W.party = mesh(D); W.party.visible = !!party.on; g.add(W.party);
  };

  // ================= golf cart
  let cart = null, wheel = null, wheels = [], drums = [], cartFill = null, spd = 0, steer = 0; const seat = new THREE.Vector3(-.34, 1.5, .28);
  const GANG = [0, 1, 3, 5], CAP = [500, 800, 1500, 2600];
  function buildCart() {
    if (cart) { cart.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); cart.removeFromParent(); } cart = null; const s = S(); if (!s.up.cart) return;
    const n = GANG[s.up.att || 0], g = cart = new THREE.Group(), gw = 1.08; g.add(put('cart'), put('cartbasket')); drums = []; wheels = [];
    for (const x of [-.57, .57]) for (const z of [-.95, .98]) { const w = put('wheel', [x, .235, z]); g.add(w); wheels.push(w); }
    for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2, x = k * gw, z = -2.45 + Math.abs(k) * .16; g.add(put('gang', [x, 0, z])); const d = put('drum', [x, .215, z]); g.add(d); drums.push(d); }
    if (n) g.add(put('boom', [-.36, 0, 0]), put('boom', [.36, 0, 0]));
    wheel = new THREE.Group(); wheel.add(put('steer', null, { cast: false }), arm('L', [-.183, .02, 0], [0, 1, 0], [-.35, -.55, 1]), arm('R', [.183, .02, 0], [0, 1, 0], [.35, -.55, 1])); wheel.position.set(-.34, 1.09, -.34); wheel.rotation.order = 'YXZ'; wheel.rotation.x = -.5; g.add(wheel); g.add(mesh([[cyl(.018, .018, .34, 8), '#17191a', [-.34, .98, -.48], [.95, 0, 0]]]));
    // balls showing in the front and rear baskets
    const N = 60 + n * 60, o = new THREE.Object3D(); cartFill = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.0225, 2), new THREE.MeshStandardMaterial({ color: 0xf0efe9, roughness: .4 }), N); for (let i = 0; i < N; i++) { if (i % 4 && n) { const k = i % n - (n - 1) / 2; o.position.set(k * gw + rand(-.42, .42), .44 + i / N * .13, -1.92 + Math.abs(k) * .16 + rand(-.15, .15)); } else o.position.set((i % 8 ? -.3 : .3) + rand(-.24, .24), .83 + i / N * .3, rand(1.23, 1.61)); o.updateMatrix(); cartFill.setMatrixAt(i, o.matrix); } cartFill.count = 0; cartFill.frustumCulled = false; g.add(cartFill);
    ext.cartCap = CAP[s.up.att || 0]; ext.tool = n ? { w: gw * n + .6, z0: 1.2, z1: 3.1 } : { reach: 2.7, gap: .13, n: 1 };
    if (G.mode === 'cart') rig.add(cart); else park(); ext.fill((G.mode === 'cart' ? s.carry : s.cartLoad || 0) / ext.cartCap);
  }
  ext.fill = f => { if (cartFill && (G.mode === 'cart' || !ext._f)) cartFill.count = Math.round(clamp(f, 0, 1) * cartFill.instanceMatrix.count); };
  function park() { const c = S().cart || (S().cart = { x: -27, z: -7, yaw: 0 }); scene.add(cart); cart.position.set(c.x, c.z > -4.6 ? 0 : groundY(c.x, c.z), c.z); cart.rotation.set(0, c.yaw, 0); for (const h of wheel.children) if (h.name) h.visible = false; }
  const onCart = on => { V.vm.visible = V.low.visible = !on; P.r = on ? 1.25 : .38; P.h = on ? 2 : 1.8; G.mode = on ? 'cart' : 'walk'; G.gear(); };
  ext.enter = () => { const s = S(); if (!cart || G.mode === 'cart') return; P.x = s.cart.x; P.z = s.cart.z; P.yaw = s.cart.yaw; P.lookX = 0; P.pitch = -.12; spd = 0; s.carry += s.cartLoad || 0; s.cartLoad = 0; onCart(true); rig.add(cart); cart.position.set(0, 0, 0); cart.rotation.set(0, 0, 0); for (const h of wheel.children) h.visible = true; ext.fill(s.carry / ext.cartCap); if (!s.drove) { s.drove = 1; G.hint('Left thumb: push up to drive, sideways to steer. Drive over balls to collect them.', 7); } btns(true); };
  ext.leave = () => { const s = S(); if (G.mode !== 'cart') return; s.cart = { x: P.x, z: P.z, yaw: P.yaw }; s.cartLoad = s.carry; s.carry = 0; onCart(false); const c = Math.cos(P.yaw), n = Math.sin(P.yaw); P.x -= 1.5 * c; P.z += 1.5 * n; P.vx = P.vz = 0; G.collide(P.r); park(); setMotor(-1); btns(true); };
  ext.drive = dt => {
    const [ix, iy] = G.input(), max = 8.5, tgt = iy < 0 ? -iy * max : -iy * 3; spd += clamp(tgt - spd, -(Math.abs(tgt) < Math.abs(spd) ? 8 : 4.5) * dt, (tgt > spd && spd >= 0 ? 4.5 : 8) * dt); steer += (ix - steer) * Math.min(1, dt * 6);
    P.yaw -= steer * clamp(spd / 3.2, -1, 1) * 1.15 * dt; G.hitWall = false; P.x -= Math.sin(P.yaw) * spd * dt; P.z -= Math.cos(P.yaw) * spd * dt; G.collide(P.r); const fl = drums.length ? 2.8 : 1.4, qx = P.x - Math.sin(P.yaw) * fl, qz = P.z - Math.cos(P.yaw) * fl, ox = qx - clamp(qx, LEFT + .3, W.right - .3), oz = qz - Math.max(qz, -W.len + .3); if (ox || oz) { P.x -= ox; P.z -= oz; G.hitWall = true; } if (G.hitWall && Math.abs(spd) > 2.4) spd *= .7; P.sp = Math.abs(spd);
    P.y = P.z > -4.6 ? 0 : groundY(P.x, P.z); const fx = P.x - Math.sin(P.yaw) * 1.6, fz = P.z - Math.cos(P.yaw) * 1.6, sl = Math.atan2((fz > -4.6 ? 0 : groundY(fx, fz)) - P.y, 1.6); ext.sl = lerp(ext.sl || 0, sl, Math.min(1, dt * 6));
    rig.position.set(P.x, P.y, P.z); rig.rotation.y = P.yaw; cart.rotation.set(ext.sl, 0, steer * clamp(spd / 8, -1, 1) * .02); wheel.rotation.z = -steer * 1.3; for (const d of drums) d.rotation.x -= spd * dt / .21; for (const w of wheels) w.rotation.x -= spd * dt / .235;
    P.lookT = (P.lookT || 0) + dt; if (P.lookT > 1.3 && P.sp > 1) P.lookX = (P.lookX || 0) * Math.exp(-dt * 2.5); const j = P.sp / 8.5 * .008; ext.jt = (ext.jt || 0) + dt * P.sp * 3;
    neck.position.set(seat.x, seat.y + ext.sl * .3 + Math.sin(ext.jt) * j, seat.z); neck.rotation.set(0, P.lookX || 0, 0); cam.rotation.set(P.pitch + ext.sl, 0, 0); setMotor(P.sp / 8.5);
    const t = v3.set(rand(-.5, .5) * (drums.length || 1), .5, drums.length ? -2 : .3); rig.localToWorld(t); V.hand[0] = t.x; V.hand[1] = t.y; V.hand[2] = t.z;
  };
  const v3 = new THREE.Vector3(); ext.key = k => { if (k === 'e') G.mode === 'cart' ? ext.leave() : cartNear() && ext.enter(); if (k === 'n' && over()) sleep(); };
  const cartNear = () => cart && G.mode === 'walk' && Math.hypot(P.x - S().cart.x, P.z - S().cart.z) < 3.6;
  let bKey = ''; function btns(force) { const l = []; if (G.mode === 'cart') l.push(['Get out', ext.leave, 'x']); else if (cartNear()) l.push(['Drive', ext.enter, 'cart']); if (over()) l.push(['Go home', sleep, 'moon']); const k = l.map(x => x[0]).join(); if (k === bKey && !force) return; bKey = k; $('acts').replaceChildren(...l.map(([t, f, i]) => { const b = document.createElement('button'); b.className = 'hb'; b.innerHTML = `<svg><use href="#i-${i}"/></svg>`; b.append(t); b.onclick = f; return b; })); }

  // ================= drop-off stations
  ext.nearestDrop = () => { let b = { x: DISP.x, z: DISP.z - 1.5 }, d = Math.hypot(P.x - b.x, P.z - b.z); for (const s of stations) { const e = Math.hypot(P.x - s.x, P.z - s.z); if (e < d) { d = e; b = s; } } return b; };
  let sendT = 0, recT = 0;
  function drops(dt) {
    const s = S(); s.transit = s.transit || []; for (const t of s.transit) t.t -= dt;
    for (const st of stations) if (s.carry > 0 && Math.hypot(P.x - st.x, P.z - st.z) < (G.mode === 'cart' ? 4.4 : 2.6)) { sendT += dt * Math.max(26, G.cap() * .6); const n = Math.min(Math.floor(sendT), s.carry); if (n > 0) { sendT -= n; s.carry -= n; G.gearFill(); pipe(n, st); if (Math.random() < .5) sfx.drop(); if (!s.sent) { s.sent = 1; G.hint('The pipe sends these back to the dispenser for you.', 5); } } }
    const f = s.transit[0]; if (f && f.t <= 0 && s.stock < K().dispCap) { recT += dt * 45; const n = Math.min(Math.floor(recT), f.n, K().dispCap - s.stock); if (n > 0) { recT -= n; f.n -= n; s.stock += n; W.setStock(s.stock / K().dispCap); } if (f.n <= 0) s.transit.shift(); }
  }
  const pipe = (n, st) => { const q = S().transit, l = q[q.length - 1], t = 3 - st.z / 14; if (l && t - l.t < 1.2) l.n += n; else q.push({ n, t }); };

  // ================= range hands
  const hands = [];
  function crew() { const n = S().up.hand || 0; while (hands.length < n) { const p = makePerson({ v: [0, 4, 2][hands.length], shirt: '#b5532a', pant: '#4a4234', hat: '#1f3d2e', golfer: false }); scene.add(p.g); hands.push({ p, x: DISP.x - 2 - hands.length, z: -3, yaw: 0, n: 0, tgt: -1, t: 0, bend: 0 }); } }
  const BEND = .62;
  function crewUpdate(dt) {
    for (const h of hands) {
      const s = S(); h.t += dt; if (h.bend > 0) { h.bend -= dt; bendPose(h.p, 1 - h.bend / BEND); continue; }
      let tx, tz, r = .55; const home = h.n >= 60 || (h.n > 0 && h.tgt === -2);
      if (home) { let b = { x: DISP.x - .2, z: DISP.z - 1.7 }, d = Math.hypot(h.x - b.x, h.z - b.z); for (const st of stations) { const e = Math.hypot(h.x - st.x, h.z - st.z); if (e < d) { d = e; b = { x: st.x, z: st.z, st }; } } tx = b.x; tz = b.z; r = b.st ? 1.5 : .8; if (d < r) { if (b.st) { pipe(h.n, b.st); h.n = 0; h.tgt = -1; } else if (s.stock < K().dispCap) { const n = Math.min(h.n, K().dispCap - s.stock); s.stock += n; h.n -= n; W.setStock(s.stock / K().dispCap); h.tgt = -1; } else { standPose(h.p, h.t); continue; } } }
      else {
        if (h.tgt < 0 || B.st[h.tgt] !== REST) { let b = 1e9; h.tgt = -2; for (let i = 0; i < B.st.length; i++) if (B.st[i] === REST && !B.type[i]) { const d = Math.hypot(B.px[i * 3] - h.x, B.px[i * 3 + 2] - h.z) + (hands.some(o => o !== h && o.tgt === i) ? 99 : 0); if (d < b) { b = d; h.tgt = i; } } if (h.tgt < 0) { standPose(h.p, h.t); h.p.g.position.set(h.x, h.z > -4.6 ? 0 : groundY(h.x, h.z), h.z); continue; } }
        tx = B.px[h.tgt * 3]; tz = B.px[h.tgt * 3 + 2]; if (Math.hypot(tx - h.x, tz - h.z) < r) { B.remove(h.tgt); h.tgt = -1; h.n++; h.bend = BEND; continue; }
      }
      const dx = tx - h.x, dz = tz - h.z, d = Math.hypot(dx, dz) || 1, v = 3.1 * dt, a = Math.atan2(dx, dz); h.x += dx / d * Math.min(v, d); h.z += dz / d * Math.min(v, d); h.yaw += Math.atan2(Math.sin(a - h.yaw), Math.cos(a - h.yaw)) * Math.min(1, dt * 9);
      walkPose(h.p, h.t * 3.1 / STRIDE * 6.2832); h.p.g.position.set(h.x, h.z > -4.6 ? 0 : groundY(h.x, h.z), h.z); h.p.g.rotation.y = h.yaw;
    }
  }

  // ================= ball tracers
  const TN = 30, TP = 44, tp = new Float32Array(TN * TP * 6), tc = new Float32Array(TN * TP * 8), ti = [], trails = []; for (let i = 0; i < TN; i++) for (let k = 0; k < TP - 1; k++) { const a = (i * TP + k) * 2; ti.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 4).setUsage(THREE.DynamicDrawUsage)); tg.setIndex(ti);
  const tm = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); tm.frustumCulled = false; tm.renderOrder = 4; tm.visible = false; scene.add(tm);
  const TC = ['#ffdf2b', '#ff4b3a', '#39c6ff', '#ff62c0', '#7dff5a', '#ffffff'].map(c => new THREE.Color(c)); let slot = 0;
  ext.onHit = (i, g, q) => { if (!K().tracer || i < 0 || q === 0) return; B.trace[i] = slot; trails[slot] = { i, p: [], life: 1, c: TC[g.bay % 6], next: 0, on: true }; slot = (slot + 1) % TN; };
  const e3 = new THREE.Vector3();
  function tracers(dt) {
    if (!K().tracer) { tm.visible = false; return; } tm.visible = true; cam.getWorldPosition(e3); tc.fill(0);
    trails.forEach((t, s) => {
      if (!t || t.life <= 0) return; if (t.on) { if (B.st[t.i] !== 1 || B.trace[t.i] !== s) t.on = false; else { const j = t.i * 3; if (t.p.length > 2 && B.px[j + 1] - groundY(B.px[j], B.px[j + 2]) < .06) t.on = false; if ((t.next -= dt) <= 0) { t.next = .1; t.p.push([B.px[j], B.px[j + 1], B.px[j + 2]]); if (t.p.length > TP) t.p.shift(); } else if (t.p.length > 1) { const l = t.p[t.p.length - 1]; l[0] = B.px[j]; l[1] = B.px[j + 1]; l[2] = B.px[j + 2]; } } } else t.life -= dt * .7;
      const n = t.p.length; for (let k = 0; k < TP; k++) { const a = t.p[Math.min(k, n - 1)], b = t.p[Math.min(k + 1, n - 1)], c = t.p[Math.max(0, Math.min(k, n - 1) - 1)], o = (s * TP + k) * 6, q = (s * TP + k) * 8; if (!a) continue; const dx = b[0] - c[0], dy = b[1] - c[1], dz = b[2] - c[2], vx = a[0] - e3.x, vy = a[1] - e3.y, vz = a[2] - e3.z; let nx = dy * vz - dz * vy, ny = dz * vx - dx * vz, nz = dx * vy - dy * vx; const l = Math.hypot(nx, ny, nz) || 1, w = Math.max(.02, Math.hypot(vx, vy, vz) * .0028) / l; nx *= w; ny *= w; nz *= w; tp[o] = a[0] + nx; tp[o + 1] = a[1] + ny; tp[o + 2] = a[2] + nz; tp[o + 3] = a[0] - nx; tp[o + 4] = a[1] - ny; tp[o + 5] = a[2] - nz; const al = (k < n ? .45 + .55 * k / n : 0) * clamp(t.life, 0, 1); for (const z of [0, 4]) { tc[q + z] = t.c.r; tc[q + z + 1] = t.c.g; tc[q + z + 2] = t.c.b; tc[q + z + 3] = al; } }
    }); tg.attributes.position.needsUpdate = tg.attributes.color.needsUpdate = true;
  }

  // ================= parties
  const party = { on: false, t: 0, next: 150, soon: false, dry: false, name: '' };
  const bonus = () => Math.round(K().bays * 18 * K().ball / 5) * 5;
  function parties(dt) {
    const s = S(); if (party.on) {
      party.t -= dt; if (s.stock < 20 && !party.dry) { party.dry = true; G.toast('The dispenser ran dry. No party bonus.'); sfx.no(); }
      if (party.t <= 0 || shut()) { party.on = false; W.party.visible = false; ext.pace = 1; ext.pay = 1; party.next = rand(170, 260); if (!party.dry) { G.earn(bonus()); s.parties = (s.parties || 0) + 1; sfx.horn(); G.toast(`${party.name} over. You kept up! Bonus: $${bonus()}`, true, 5000); } else G.toast(`${party.name} over.`); }
    } else if (K().bays >= 6 && s.tut > 2) {
      party.next -= dt; if (party.next < 25 && !party.soon) { if (s.hour > closeAt() - 2.6) { party.next = 60; return; } party.soon = true; party.name = pick(['Birthday party', 'Company outing', 'League night', 'High school team']); sfx.horn(); G.toast(`${party.name} arriving in 25 seconds. Stock up!`, true, 5000); }
      if (party.next <= 0) { party.soon = false; party.on = true; party.t = 75; party.dry = false; W.party.visible = true; ext.pace = 1.55; ext.pay = 1.25; sfx.horn(); G.hint(`${party.name}! Golfers pay 25% extra. Keep the dispenser stocked for 75 seconds to earn a $${bonus()} bonus.`, 6); }
    }
    ext.arrive = (party.on ? .3 : 1) * (wet > .4 && !K().roof ? 2.4 : 1) * (K().bays > 12 ? .5 : 1);
  }

  // ================= day, night, rain
  const HOUR = 40; let wet = 0, timeT = 0, told = false; const closeAt = () => K().lights ? 22.5 : 19, shut = () => S().hour >= closeAt(), over = () => shut(); ext.closed = shut;
  const RN = 420, rp = new Float32Array(RN * 6), rg = new THREE.BufferGeometry(); for (let i = 0; i < RN; i++) { const x = rand(-9, 9), y = rand(0, 9), z = rand(-9, 9); rp.set([x, y, z, x + .02, y + .42, z], i * 6); } rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xc9d6de, transparent: true, opacity: .4 })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  const newDay = s => { s.rain = s.day > 1 && Math.random() < .3 ? [rand(10, 15), rand(2, 4)] : null; s.dayStart = { e: s.stats.earned, b: s.stats.balls, g: s.stats.golfers, l: s.stats.lost }; };
  function day(dt) {
    const s = S(); if (!s.dayStart) newDay(s); const lim = closeAt() + 1.1; if (s.hour < lim) s.hour += dt / HOUR;
    const w = s.rain && s.hour > s.rain[0] && s.hour < s.rain[0] + s.rain[1] ? 1 : 0; if (w && wet === 0 && !s.rainTold) { s.rainTold = s.day; G.toast(K().roof ? 'Rain. The covered bays keep golfers dry.' : 'Rain. Fewer golfers come until it stops.'); } wet = clamp(wet + Math.sign(w - wet) * dt * .25, 0, 1); if (Math.abs(w - wet) < .01) wet = w;
    if ((timeT -= dt) <= 0) { timeT = .25; W.setTime(s.hour, wet); const h = Math.floor(s.hour), m = Math.floor((s.hour % 1) * 6) * 10; let t = `Day ${s.day}, ${(h + 11) % 12 + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; if (party.on) t = `${party.name}: ${Math.ceil(party.t)}s`; else if (party.soon) t = `${party.name} in ${Math.ceil(party.next)}s`; else if (shut()) t = `Day ${s.day}, closed`; const c = $('clock'); c.hidden = false; c.textContent = t; c.classList.toggle('party', party.on || party.soon); btns(); snd.night = s.hour > 20; }
    if (shut() && !told) { told = true; G.hint('Closed for the night. Clear the grass while it is quiet, or go home.', 7); }
    rain.visible = wet > .1; if (rain.visible) { rain.material.opacity = .42 * wet; rain.position.set(rig.position.x, rig.position.y, rig.position.z); for (let i = 0; i < RN; i++) { const o = i * 6 + 1; let y = rp[o] - dt * 13; if (y < 0) y += 9; rp[o] = y; rp[o + 3] = y + .42; } rg.attributes.position.needsUpdate = true; }
  }
  const dv = document.createElement('div'); dv.id = 'day'; dv.hidden = true; $('stage').append(dv);
  function sleep() {
    const s = S(), d = s.dayStart, n = v => Math.round(v).toLocaleString('en-US'); let night = 0; const c = Math.min((s.up.hand || 0) * 160, K().dispCap - s.stock); if (c > 0) for (let i = 0; i < B.st.length && night < c; i++) if (B.st[i] === REST && !B.type[i]) { B.remove(i); night++; } s.stock += night; W.setStock(s.stock / K().dispCap);
    const lost = s.stats.lost - d.l, el = (t, x) => { const e = document.createElement(t); e.textContent = x; return e; }, dl = el('dl', ''); for (const [a, b] of [['Earned', '$' + n(s.stats.earned - d.e)], ['Balls picked up', n(s.stats.balls - d.b)], ['Buckets sold', n(s.stats.golfers - d.g)], ['Golfers who gave up', n(lost)], ...(night ? [['Picked up overnight by your crew', n(night)]] : [])]) { const r = el('div', ''); r.append(el('dt', a), el('dd', b)); dl.append(r); }
    s.day++; s.hour = 8; s.rainTold = 0; newDay(s); told = false; party.next = rand(110, 190); party.soon = false; const b = el('button', 'Open up for day ' + s.day); b.className = 'btn big'; b.onclick = () => { dv.hidden = true; G.busy = false; }; G.hint('', 0); dv.replaceChildren(el('h1', `Day ${s.day - 1} done`), dl, b); dv.hidden = false; G.busy = true; timeT = 0; G.persist();
  }

  ext.sleep = sleep; ext.over = over;

  // ================= wiring
  hooks.start.push(() => { const s = S(); if (G.mode === 'cart') onCart(false); if (s.inCart) { s.cartLoad = s.carry; s.carry = 0; s.inCart = false; s.cart = { x: s.x, z: s.z, yaw: s.yaw }; P.x -= 1.5 * Math.cos(P.yaw); P.z += 1.5 * Math.sin(P.yaw); G.collide(P.r); } buildCart(); for (const h of hands) { scene.remove(h.p.g); dropPerson(h.p); } hands.length = 0; crew(); Object.assign(party, { on: false, soon: false, next: 150 }); ext.pace = ext.pay = 1; if (W.party) W.party.visible = false; wet = 0; told = false; timeT = 0; W.setTime(s.hour, 0); trails.length = 0; btns(true); });
  hooks.build.push(id => { if (id === 'cart' || id === 'att') buildCart(); if (id === 'cart') { S().cart = { x: -27, z: -7, yaw: 0 }; if (G.mode !== 'cart') park(); G.hint('Your cart is parked on the grass in front of the pro shop.', 7); } if (id === 'hand') crew(); if (id === 'lights') { told = false; timeT = 0; } });
  hooks.save.push(s => { s.inCart = G.mode === 'cart'; for (const h of hands) s.field += h.n; });
  hooks.update.push(dt => { drops(dt); crewUpdate(dt); tracers(dt); parties(dt); day(dt); });
}
