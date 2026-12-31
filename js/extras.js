// Second pass: golf cart and gang pickers, drop-off stations, range hands, tracers, parties, day and night, rain, decks and lights.
import * as THREE from './three.js';
import { mesh, merge, box, cyl, cap, sph, tor, vmat, vmat2, clamp, lerp, rand, pick, smooth, canvasTex, sign } from './gfx.js';
import { groundY, LEFT, BAY0, BAYW, DISP, STATIONS } from './world.js';
import { MENU, MARKET } from './data.js';
import { REST, SPECIALS } from './balls.js';
import { business, IN, OUT } from './biz.js';
import { makePerson, walkPose, standPose, bendPose, sitPose, swingPose, setGolf, dropPerson, colour, STRIDE } from './people.js';
import { put } from './props.js';
import { sfx, setMotor, snd } from './sound.js';
import { arm } from './view.js';

const $ = id => document.getElementById(id);
export function install(G) {
  const { P, W, B, V, scene, rig, cam, neck, ext, hooks } = G, S = () => G.S(), K = () => G.K(), Z = business(G);

  // ================= things built with the range
  let stations = [];
  const plate = yd => new THREE.Mesh(new THREE.PlaneGeometry(.40, .84), new THREE.MeshLambertMaterial({ map: canvasTex(128, 268, (x, w, h) => { x.fillStyle = '#1f3d2e'; x.fillRect(0, 0, w, h); x.fillStyle = '#f4efe0'; x.textAlign = 'center'; x.font = '700 62px Geist, Arial, sans-serif'; x.fillText(yd, w / 2 + 4, 86); x.font = '600 22px Geist, Arial, sans-serif'; x.fillText('YARDS', w / 2 + 4, 118); x.fillStyle = '#c8ffe0'; x.beginPath(); x.moveTo(w / 2 - 22, 160); x.lineTo(w / 2 + 30, 160); x.lineTo(w / 2 + 4, 194); x.fill(); x.fillStyle = '#f4efe0'; x.font = '600 21px Geist, Arial, sans-serif'; x.fillText('DROP', w / 2 + 4, 226); x.fillText('BALLS', w / 2 + 4, 249); }) }));
  function menuBoards(g, lv) { // two lit boards over the snack bar's kitchen
    const L = MENU.filter(m => m[2] <= lv), food = L.filter(m => !/water|soda|slush|beer/i.test(m[0])), drink = L.filter(m => !food.includes(m)); [['DRINKS', drink, 1.35], ['KITCHEN', food, -1.35]].forEach(([t, l, dx]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .86), new THREE.MeshBasicMaterial({ map: canvasTex(456, 206, (x, w, h) => { x.fillStyle = '#15191b'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffc24b'; x.font = '700 26px Geist, Arial, sans-serif'; x.fillText(t, 18, 34); const two = l.length > 5, ro = two ? Math.ceil(l.length / 2) : l.length, fs = 20; l.forEach(([n, v], i) => { const cx = two && i >= ro ? w / 2 + 8 : 18, y = 64 + (i % ro) * 27; x.fillStyle = '#f1eee4'; x.font = `500 ${fs}px Geist, Arial, sans-serif`; x.fillText(n, cx, y); x.textAlign = 'right'; x.fillText('$' + v, two ? cx + w / 2 - 34 : w - 18, y); x.textAlign = 'left'; }); }) })); m.material.color.setScalar(.8); m.position.set(dx, 2.28, 10.66); m.rotation.y = Math.PI; g.add(m); });
    const s = sign('THE 19TH HOLE', 2.6, .34, { bg: '#25272a', fg: '#ffe2b0', size: .78 }); s.position.set(0, 2.81, 7.55); s.rotation.y = Math.PI; g.add(s);
  }
  W.extra = (g, st) => {
    const n = st.ground, bayR = W.bayR, w = bayR - BAY0; stations = STATIONS.slice(0, st.drops); W.rounds = [];
    // drop-offs: low cylinders with a light line; the return pipe is buried
    for (const a of stations) { let y = -99; for (let k = 0; k < 9; k++) y = Math.max(y, groundY(a.x + (k && Math.cos(k) * 1.25), a.z + (k && Math.sin(k) * 1.25)) - (k ? .045 : 0)); a.y = y; W.rounds.push([a.x, a.z, .8]); const s = plate(a.yd); s.position.set(a.x + 1.14, y + 2.32, a.z - .32); const b = s.clone(); b.position.z = a.z - .38; b.rotation.y = Math.PI; g.add(s, b); }
    if (stations.length) g.add(put('drop', stations.map(s => [s.x, s.y, s.z]), { far: 1 }));
    if (st.bar >= 5) menuBoards(g, st.bar); if (st.tracer) traceScreens(g, st); if (st.ads) banners(g, st);
    // party bunting and balloons
    const D = [], c = ['#b3312a', '#e6b52a', '#2d5ea8', '#efece2', '#2c7a55'], ph = 2.86; for (let i = 0; i * .42 < w; i++) { const x = BAY0 + i * .42, sag = Math.sin((x - BAY0) / 6 * Math.PI) ** 2 * .35; D.push([new THREE.ConeGeometry(.13, .28, 3), c[i % 5], [x, ph - sag, .5], [Math.PI, 0, 0], [1, 1, .12]]); }
    for (let i = 0; i <= n; i += 2) for (let k = 0; k < 4; k++) D.push([sph(.17, 18, 14), c[(i + k) % 5], [BAY0 + i * BAYW + (k - 1.5) * .2, ph + .05 + (k % 2) * .24, .42], [0, 0, 0], [1, 1.2, 1]]); 
    W.party = mesh(D); W.party.visible = !!party.on; g.add(W.party);
  };

  // ================= golf cart
  let cart = null, wheel = null, wheels = [], drums = [], cartFill = null, spd = 0, steer = 0; const seat = new THREE.Vector3(-.34, 1.5, .28);
  const TOP = [8.5, 10.7, 13, 15.2], PULL = [4.5, 6, 7.8, 10], GANG = [0, 1, 3, 5], CAP = [500, 800, 1500, 2600];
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
  ext.enter = () => { const s = S(); if (!cart || G.mode === 'cart') return; P.x = s.cart.x; P.z = s.cart.z; P.yaw = s.cart.yaw; P.lookX = 0; P.pitch = G.tall ? -.56 : -.14; spd = 0; s.carry += s.cartLoad || 0; s.cartLoad = 0; onCart(true); rig.add(cart); cart.position.set(0, 0, 0); cart.rotation.set(0, 0, 0); for (const h of wheel.children) h.visible = true; ext.fill(s.carry / ext.cartCap); if (!s.drove) { s.drove = 1; G.hint('Left thumb: push up to drive, sideways to steer. Drive over balls to collect them.', 7); } btns(true); };
  ext.leave = () => { const s = S(); if (G.mode !== 'cart') return; s.cart = { x: P.x, z: P.z, yaw: P.yaw }; s.cartLoad = s.carry; s.carry = 0; onCart(false); const c = Math.cos(P.yaw), n = Math.sin(P.yaw); P.x -= 1.5 * c; P.z += 1.5 * n; P.vx = P.vz = 0; P.pitch = P.rest(); G.collide(P.r); park(); setMotor(-1); btns(true); };
  ext.lean = [.34, .55, -1.15]; // held upright, the view sits over the front of the cart so the pickers are in sight
  ext.drive = dt => {
    const [ix, iy] = G.input(), lv = K().motor, max = TOP[lv], tgt = iy < 0 ? -iy * max : -iy * 3; spd += clamp(tgt - spd, -(Math.abs(tgt) < Math.abs(spd) ? 8 : 4.5) * dt, (tgt > spd && spd >= 0 ? PULL[lv] : 8) * dt); steer += (ix - steer) * Math.min(1, dt * 6);
    P.yaw -= steer * clamp(spd / 3.2, -1, 1) * (1.15 + .12 * lv) * dt; G.hitWall = false; P.x -= Math.sin(P.yaw) * spd * dt; P.z -= Math.cos(P.yaw) * spd * dt; G.collide(P.r); const fl = drums.length ? 2.8 : 1.4, qx = P.x - Math.sin(P.yaw) * fl, qz = P.z - Math.cos(P.yaw) * fl, ox = qx - clamp(qx, LEFT + .3, W.right - .3), oz = qz - Math.max(qz, -W.len + .3); if (ox || oz) { P.x -= ox; P.z -= oz; G.hitWall = true; } if (G.hitWall && Math.abs(spd) > 2.4) spd *= .7; P.sp = Math.abs(spd);
    P.y = P.z > -4.6 ? 0 : groundY(P.x, P.z); const fd = drums.length ? 2.4 : 1.6, fx = P.x - Math.sin(P.yaw) * fd, fz = P.z - Math.cos(P.yaw) * fd, sl = Math.atan2((fz > -4.6 ? 0 : groundY(fx, fz)) - P.y, fd); ext.sl = lerp(ext.sl || 0, sl, Math.min(1, dt * 6));
    rig.position.set(P.x, P.y, P.z); rig.rotation.y = P.yaw; cart.rotation.set(ext.sl, 0, steer * clamp(spd / 8, -1, 1) * .02); wheel.rotation.z = -steer * 1.3; for (const d of drums) d.rotation.x -= spd * dt / .21; for (const w of wheels) w.rotation.x -= spd * dt / .235;
    P.lookT = (P.lookT || 0) + dt; if (P.lookT > 1.3 && P.sp > 1) P.lookX = (P.lookX || 0) * Math.exp(-dt * 2.5); const j = Math.min(1.3, P.sp / 8.5) * .008; ext.jt = (ext.jt || 0) + dt * P.sp * 3;
    const T = G.tall ? ext.lean : [0, 0, 0]; neck.position.set(seat.x + T[0], seat.y + T[1] + ext.sl * .3 + Math.sin(ext.jt) * j, seat.z + T[2]); neck.rotation.set(0, P.lookX || 0, 0); cam.rotation.set(P.pitch + ext.sl, 0, 0); setMotor(Math.min(1.4, P.sp / 8.5));
    const t = v3.set(rand(-.5, .5) * (drums.length || 1), .5, drums.length ? -2 : .3); rig.localToWorld(t); V.hand[0] = t.x; V.hand[1] = t.y; V.hand[2] = t.z;
  };
  const v3 = new THREE.Vector3(); ext.key = k => { if (k === 'e') G.mode === 'cart' ? ext.leave() : cartNear() && ext.enter(); if (k === 'n' && over()) sleep(); };
  const cartNear = () => cart && G.mode === 'walk' && Math.hypot(P.x - S().cart.x, P.z - S().cart.z) < 3.6;
  let bKey = ''; function btns(force) { const l = []; if (G.mode === 'cart') l.push(['Get out', ext.leave, 'x']); else if (cartNear()) l.push(['Drive', ext.enter, 'cart']); if (over()) l.push(['Go home', sleep, 'moon']); const k = l.map(x => x[0]).join(); if (k === bKey && !force) return; bKey = k; $('acts').replaceChildren(...l.map(([t, f, i]) => { const b = document.createElement('button'); b.className = 'hb'; b.innerHTML = `<svg><use href="#i-${i}"/></svg>`; b.append(t); G.tap(b, f); return b; })); }

  // ================= drop-off stations
  ext.nearestDrop = () => { let b = { x: DISP.x, z: DISP.z - 1.5 }, d = Math.hypot(P.x - b.x, P.z - b.z); for (const s of stations) { const e = Math.hypot(P.x - s.x, P.z - s.z); if (e < d) { d = e; b = s; } } return b; };
  let recT = 0;
  function drops(dt) {
    const s = S(); s.transit = s.transit || []; for (const t of s.transit) t.t -= dt;
    for (const st of stations) if (s.carry > 0 && Math.hypot(P.x - st.x, P.z - st.z) < (G.mode === 'cart' ? 4.4 : K().tool >= 3 ? 3.4 : 2.6)) { const n = s.carry; s.carry = 0; G.gearFill(); pipe(n, st); G.pour(n, [st.x, st.y + .8, st.z]); if (n > 4) G.note('info', 'On the way to the dispenser', `${n.toLocaleString('en-US')} balls`); if (!s.sent) { s.sent = 1; G.hint('The pipe sends these back to the dispenser for you.', 5); } }
    const f = s.transit[0]; if (f && f.t <= 0 && s.stock < K().dispCap) { recT += dt * Math.max(60, f.n); const n = Math.min(Math.floor(recT), f.n, K().dispCap - s.stock); if (n > 0) { recT -= n; f.n -= n; s.stock += n; W.setStock(s.stock / K().dispCap); } if (f.n <= 0) s.transit.shift(); }
  }
  const pipe = (n, st) => { const q = S().transit, l = q[q.length - 1], t = 3 - st.z / 14; if (l && t - l.t < 1.2) l.n += n; else q.push({ n, t }); };

  // helpers keep the dispenser about three quarters full and leave the rest to you, so the grass never gets stripped bare
  const enough = () => { const s = S(); let n = s.stock; for (const t of s.transit || []) n += t.n; return n >= K().dispCap * .75; };

  // ================= range hands
  const hands = [];
  function crew() { const n = S().up.hand || 0; while (hands.length < n) { const p = makePerson({ v: [0, 4, 2][hands.length], shirt: '#b5532a', pant: '#4a4234', hat: '#1f3d2e', golfer: false }); scene.add(p.g); hands.push({ p, x: DISP.x - 2 - hands.length, z: -3, yaw: 0, n: 0, tgt: -1, t: 0, bend: 0 }); } }
  const BEND = .62;
  function crewUpdate(dt) {
    const rest = enough();
    for (const h of hands) {
      const s = S(); h.t += dt; if (rest && h.n < 60 && h.bend <= 0) { standPose(h.p, h.t); h.p.g.position.set(h.x, h.z > -4.6 ? 0 : groundY(h.x, h.z), h.z); continue; } if (h.bend > 0) { h.bend -= dt; bendPose(h.p, 1 - h.bend / BEND); continue; }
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

  // ================= robot pickers: drive tidy rows over the thickest patch, then empty at the nearest drop-off
  const bots = G.bots = [], CELLW = 13;
  function fleet() {
    const lv = K().robot, n = lv >= 4 ? 2 : lv ? 1 : 0; while (bots.length < n) bots.push({ x: DISP.x + 3.2 + bots.length * 2.4, z: -4.2 - bots.length * 1.6, yaw: 0, v: 0, n: 0, way: [], home: false, stuck: 0, px: 0, pz: 0, cell: -1 });
    for (const r of bots) { if (r.g) { r.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); r.g.removeFromParent(); } const g = r.g = new THREE.Group(), k = lv >= 2 ? 3 : 1, t = put('tow'); t.scale.x = k > 1 ? 1 : .42; g.add(put('robot'), t); r.wh = []; r.dr = []; r.k = k;
      for (const x of [-.40, .40]) for (const z of [-.37, .37]) { const w = put('rwheel', [x, .165, z]); g.add(w); r.wh.push(w); } for (let i = 0; i < k; i++) { const x = (i - (k - 1) / 2) * 1.08, z = 1.6 + (i % 2 ? 0 : k > 1 ? .18 : 0), d = put('drum', [x, .215, z]); g.add(put('gang', [x, 0, z]), d); r.dr.push(d); }
      const f = r.fill = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.0225, 1), new THREE.MeshStandardMaterial({ color: 0xf0efe9, roughness: .4 }), 70 * k), o = new THREE.Object3D(); for (let i = 0; i < 70 * k; i++) { const c = i % k; o.position.set((c - (k - 1) / 2) * 1.08 + rand(-.42, .42), .43 + i / (70 * k) * .14, 2.13 + (c % 2 ? 0 : k > 1 ? .18 : 0) + rand(-.14, .14)); o.updateMatrix(); f.setMatrixAt(i, o.matrix); } f.count = 0; f.frustumCulled = false; g.add(f); scene.add(g); }
    return n;
  }
  function plan(r) { // count balls in squares of the range and take the best one for the drive
    const nx = Math.ceil((W.right - LEFT) / CELLW), nz = Math.ceil(W.len / CELLW), c = new Uint16Array(nx * nz); for (let i = 0; i < B.st.length; i++) if (B.st[i] === REST && !B.type[i]) { const a = (B.px[i * 3] - LEFT) / CELLW | 0, b = -B.px[i * 3 + 2] / CELLW | 0; if (a >= 0 && a < nx && b >= 0 && b < nz) c[b * nx + a]++; }
    let best = 0, bi = -1; for (let i = 0; i < c.length; i++) { const x = LEFT + (i % nx + .5) * CELLW, z = -((i / nx | 0) + .5) * CELLW, d = Math.hypot(x - r.x, z - r.z), s = c[i] / (18 + d) * (Math.hypot(x - P.x, z - P.z) < 9 ? .3 : 1); if (bots.some(o => o !== r && o.cell === i)) continue; if (s > best) { best = s; bi = i; } } r.cell = bi; r.way = []; if (bi < 0) return;
    const w = (r.k * 1.08) * .92, x0 = LEFT + (bi % nx) * CELLW, z0 = -(bi / nx | 0) * CELLW, L = Math.max(2, Math.round(CELLW / w)), near = r.z > z0 - CELLW / 2, order = []; for (let i = 0; i < L; i++) order.push(i % 2 ? L - 1 - (i >> 1) : i >> 1); // far-apart rows give it room to turn
    let up = near; for (const i of order) { const x = clamp(x0 + (i + .5) * CELLW / L, LEFT + 1.8, W.right - 1.8), a = clamp(z0 - .5, -W.len + 3, -4), b = clamp(z0 - CELLW + .5, -W.len + 3, -4); r.way.push(...(up ? [[x, a], [x, b]] : [[x, b], [x, a]])); up = !up; }
  }
  const rcap = () => 160 * (K().robot >= 2 ? 3 : 1);
  function robots(dt) {
    if (!bots.length) return; const s = S(), rest = enough(), top = K().robot >= 3 ? 3.2 : 2;
    for (const r of bots) {
      if (r.n >= rcap()) r.home = true; let tgt;
      if (r.home) { let b = { x: DISP.x + .4, z: DISP.z - 3.4 }, d = Math.hypot(r.x - b.x, r.z - b.z); for (const st of stations) { const e = Math.hypot(r.x - st.x, r.z - st.z); if (e < d) { d = e; b = { x: st.x, z: st.z, st }; } } tgt = [b.x, b.z]; if (d < (b.st ? 2.3 : 1.2)) { tgt = null; r.v = 0; r.out = (r.out || 0) + dt * (K().robot >= 3 ? 170 : 90); const n = Math.min(Math.floor(r.out), r.n, b.st ? 1e9 : K().dispCap - s.stock); if (n > 0) { r.out -= n; r.n -= n; if (b.st) { pipe(n, b.st); B.toss([r.x, r.g.position.y + .6, r.z], [b.x, b.st.y + .8, b.z]); } else { s.stock += n; W.setStock(s.stock / K().dispCap); } } if (r.n <= 0) { r.home = false; r.way = []; r.out = 0; } } }
      else if (!rest) { if (!r.way.length) { if ((r.think = (r.think || 0) - dt) <= 0) { r.think = 1.5; plan(r); } } tgt = r.way[0]; if (tgt && Math.hypot(tgt[0] - r.x, tgt[1] - r.z) < 1.1) { r.way.shift(); tgt = r.way[0]; } }
      const want = tgt ? Math.atan2(-(tgt[0] - r.x), -(tgt[1] - r.z)) : r.yaw, e = Math.atan2(Math.sin(want - r.yaw), Math.cos(want - r.yaw)), sp = tgt ? top * Math.max(.3, Math.cos(e)) : 0; r.v += clamp(sp - r.v, -3 * dt, 1.8 * dt); r.yaw += clamp(e * 2.6, -1.25, 1.25) * dt * Math.min(1, r.v + .25) * (tgt ? 1 : 0);
      r.x -= Math.sin(r.yaw) * r.v * dt; r.z -= Math.cos(r.yaw) * r.v * dt; r.x = clamp(r.x, LEFT + 1.2, W.right - 1.2); r.z = clamp(r.z, -W.len + 1.2, -2); for (const [a, b, c, d] of W.rects) { const q = .62; if (r.x > a - q && r.x < c + q && r.z > b - q && r.z < d + q) { const m = [r.x - a + q, c + q - r.x, r.z - b + q, d + q - r.z], k = m.indexOf(Math.min(...m)); if (k === 0) r.x = a - q; else if (k === 1) r.x = c + q; else if (k === 2) r.z = b - q; else r.z = d + q; } }
      for (const [a, b, q] of W.rounds) { const dx = r.x - a, dz = r.z - b, d = Math.hypot(dx, dz), m = q + .7; if (d < m && d > .01) { r.x = a + dx / d * m; r.z = b + dz / d * m; } }
      r.stuck += dt; if (r.stuck > 3) { if (tgt && Math.hypot(r.x - r.px, r.z - r.pz) < .8) { r.way.shift(); r.yaw += rand(.8, 1.6); } r.stuck = 0; r.px = r.x; r.pz = r.z; }
      const y = groundY(r.x, r.z), sn = Math.sin(r.yaw), cs = Math.cos(r.yaw), g = r.g, ft = groundY(r.x - sn, r.z - cs), bk = groundY(r.x + sn * 1.7, r.z + cs * 1.7); g.position.set(r.x, y, r.z); g.rotation.set(Math.atan2(ft - bk, 2.7), r.yaw, Math.atan2(groundY(r.x + cs * .8, r.z - sn * .8) - groundY(r.x - cs * .8, r.z + sn * .8), 1.6), 'YXZ');
      for (const w of r.wh) w.rotation.x -= r.v * dt / .165; for (const d of r.dr) d.rotation.x -= r.v * dt / .21;
      if (r.v > .2 && !r.home) { const hw = r.k * .54 + .1, R = hw + 2.2, cp = rcap(); for (let i = 0; i < B.st.length; i++) if (B.st[i] === REST && !B.type[i]) { const dx = B.px[i * 3] - r.x, dz = B.px[i * 3 + 2] - r.z; if (dx > R || dx < -R || dz > R || dz < -R) continue; const f = dx * sn + dz * cs, l = dx * cs - dz * sn; if (f > 1.15 && f < 2.1 && Math.abs(l) < hw && r.n < cp) { B.remove(i); r.n++; } } }
      r.fill.count = Math.round(r.n / rcap() * r.fill.instanceMatrix.count);
    }
  }

  // ================= people who make the place feel busy: friends on the sofas, the golf pro, the bar staff
  const seats = [], coaches = []; let barman = null, seatT = 0;
  const helper = (o, was) => was || { p: makePerson({ golfer: false, ...o }), t: rand(0, 9) };
  function staff() {
    const k = K(); for (const h of [...coaches, barman]) if (h) scene.remove(h.p.g);
    for (let i = 0; i < k.pros; i++) { const c = coaches[i] = helper({ v: i ? 0 : 2, shirt: i ? '#23457c' : '#1f4a38', pant: '#cfc9ba', hat: '#eeeeea' }, coaches[i]); c.p.golfer = true; c.p.g.position.set(W.lessonX + i * 5.7 + 3.05, .05, .75); c.p.g.rotation.y = -1.35; scene.add(c.p.g); }
    if (k.bar >= 5) { barman = helper({ v: 1, shirt: '#24272c', pant: '#23262d', hat: '#25262a' }, barman); barman.p.golfer = true; barman.p.g.position.set(.7, .03, 8.75); barman.p.g.rotation.y = Math.PI; scene.add(barman.p.g); }
  }
  function busy(dt) {
    for (const h of [...coaches, barman]) if (h && h.p.g.parent) { h.t += dt; standPose(h.p, h.t); }
    for (let i = seats.length - 1; i >= 0; i--) { const s = seats[i]; if (s.g.free || !G.golfers.includes(s.g)) { scene.remove(s.p.g); dropPerson(s.p); seats.splice(i, 1); } else { s.t += dt; sitPose(s.p, s.t); } }
    if ((seatT -= dt) > 0) return; seatT = .7; const max = Math.min(9, 2 + (K().bays * (party.on ? .6 : .3) | 0)); if (seats.length >= max) return;
    const c = G.golfers.filter(g => g.st === 'golf' && g.bay >= 0 && !seats.some(s => s.g === g) && (g.y > 1 || Math.hypot(P.x - g.x, P.z - g.z) > 9)); if (!c.length) return; const g = pick(c), p = makePerson({ golfer: true }), x = BAY0 + BAYW * (g.bay % K().perDeck); p.on = false; p.g.position.set(x + pick([1.1, 1.68]), (g.bay >= K().perDeck ? 3.5 : 0) + .045, 5.3); p.g.rotation.y = Math.PI + rand(-.25, .25); scene.add(p.g); seats.push({ g, p, t: rand(0, 9) });
  }

  // ================= shot tracing: the screens in the bays show the last shot; nothing is drawn in the sky
  const TW = 160, TH = 92, sc = document.createElement('canvas'); sc.width = TW * 8; sc.height = TH * 4; const sx = sc.getContext('2d'), sT = new THREE.CanvasTexture(sc); sT.colorSpace = THREE.SRGBColorSpace; sT.generateMipmaps = false; sT.minFilter = THREE.LinearFilter; const sM = new THREE.MeshBasicMaterial({ map: sT }); sM.userData.keep = 1; sM.color.setScalar(.92);
  const shots = []; let shotT = 0, fresh = false;
  function tile(id, pts, yd, mph) { // the view from behind the ball: sky, grass, the flight and the distance
    const X = id % 8 * TW, Y = (id >> 3) * TH, hz = Y + TH * .52; sx.save(); sx.beginPath(); sx.rect(X, Y, TW, TH); sx.clip(); const g = sx.createLinearGradient(0, Y, 0, Y + TH); g.addColorStop(0, '#16324d'); g.addColorStop(.5, '#5f93b8'); g.addColorStop(.52, '#3d6b38'); g.addColorStop(1, '#1c3a20'); sx.fillStyle = g; sx.fillRect(X, Y, TW, TH);
    sx.strokeStyle = '#ffffff2e'; sx.lineWidth = 1; for (const d of [46, 92, 137, 183]) { const y = hz + 1.6 / (d + 5) * 330; sx.beginPath(); sx.moveTo(X, y); sx.lineTo(X + TW, y); sx.stroke(); }
    if (pts && pts.length > 1) { sx.strokeStyle = '#ffffff'; sx.lineWidth = 3; sx.lineJoin = 'round'; sx.beginPath(); pts.forEach(([x, y, z], i) => { const f = 118 / (z + 5), px = X + TW * .56 + x * f, py = hz - (y - 1.7) * f; i ? sx.lineTo(px, py) : sx.moveTo(px, py); }); sx.stroke(); }
    sx.fillStyle = '#0a1013c8'; sx.fillRect(X, Y, 66, TH); sx.fillStyle = '#fff'; sx.font = '700 30px Geist, Arial, sans-serif'; sx.fillText(yd === undefined ? '--' : String(yd), X + 8, Y + 36); sx.fillStyle = '#9fe8c0'; sx.font = '600 11px Geist, Arial, sans-serif'; sx.fillText('YARDS', X + 9, Y + 51); sx.fillStyle = '#ffffffc0'; sx.fillText(mph ? mph + ' mph' : 'Ready', X + 9, Y + 77); sx.restore();
  }
  for (let i = 0; i < 32; i++) tile(i, [[0, 0, 0], [1, 14, 60], [2, 21, 110], [2, 12, 150], [2, 0, 168]], 120 + i * 37 % 90, 90 + i * 13 % 50);
  function traceScreens(g, st) { const P3 = [], UV = [], I = []; for (const id of st.list) { const c = id % 16, x = BAY0 + BAYW * c + 2.42, y = (id > 15 ? 3.5 : 0) + 2.53, u = id % 8 / 8, v = 1 - (id >> 3) / 4, e = .004; for (const s of [1, -1]) { const k = P3.length / 3; P3.push(x - .455 * s, y - .262, .62 + .027 * s, x + .455 * s, y - .262, .62 + .027 * s, x + .455 * s, y + .262, .62 + .027 * s, x - .455 * s, y + .262, .62 + .027 * s); UV.push(u + e, v - .25 + e, u + .125 - e, v - .25 + e, u + .125 - e, v - e, u + e, v - e); I.push(k, k + 1, k + 2, k, k + 2, k + 3); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); q.setIndex(I); g.add(new THREE.Mesh(q, sM)); }
  ext.onHit = (i, g, q, sp) => { if (!K().tracer || i < 0 || g.bay < 0) return; const o = shots.find(s => s.bay === g.bay); if (o) shots.splice(shots.indexOf(o), 1); shots.push({ i, bay: g.bay, x: B.px[i * 3], z: B.px[i * 3 + 2], y: g.y, mph: Math.round(sp * 2.237), p: [[0, .09, 0]], t: 0, age: 0 }); };
  function tracers(dt) {
    if (!K().tracer) return; for (let n = shots.length - 1; n >= 0; n--) { const s = shots[n], j = s.i * 3; s.age += dt; if ((s.t -= dt) > 0) continue; s.t = .12; const down = B.st[s.i] !== 1 || (s.age > .5 && B.px[j + 1] - groundY(B.px[j], B.px[j + 2]) < .12); if (B.st[s.i]) s.p.push([B.px[j] - s.x, B.px[j + 1] - s.y, s.z - B.px[j + 2]]); if (down || s.age > 9) { const e = s.p[s.p.length - 1]; tile(s.bay, s.p, Math.round(Math.hypot(e[0], e[2]) / .9144), s.mph); fresh = true; shots.splice(n, 1); } }
    if (fresh && (shotT -= dt) <= 0 && P.z > -48) { shotT = .6; fresh = false; sT.needsUpdate = true; }
  }

  // ================= the stray finder: a small pin over every stray ball, with the distance to the nearest ones
  const pins = [], pv = new THREE.Vector3(), pinBox = document.createElement('div'); pinBox.id = 'pins'; $('hud').prepend(pinBox); let strayL = [], strayN = 0;
  function finder(dt) {
    const on = K().tracer >= 2; pinBox.hidden = !on; if (!on) return; if ((strayN -= dt) <= 0) { strayN = .3; strayL = []; for (let i = 0; i < B.st.length; i++) if (B.type[i] && (B.st[i] === REST || B.st[i] === 2)) strayL.push([Math.hypot(B.px[i * 3] - P.x, B.px[i * 3 + 2] - P.z), i]); strayL.sort((a, b) => a[0] - b[0]); }
    cam.updateWorldMatrix(true, false); const w = $('stage').clientWidth, h = $('stage').clientHeight, inv = cam.matrixWorldInverse.copy(cam.matrixWorld).invert(), f = 1 / Math.tan(cam.fov * Math.PI / 360); while (pins.length < strayL.length) { const e = document.createElement('div'); e.className = 'pin'; e.append(document.createElement('i'), document.createElement('b')); pinBox.append(e); pins.push(e); }
    let side = false; pins.forEach((e, n) => { const o = strayL[n], i = o && o[1]; if (!o || !B.type[i] || o[0] < 3.2) { e.hidden = true; return; } pv.set(B.px[i * 3], B.px[i * 3 + 1] + .35, B.px[i * 3 + 2]).applyMatrix4(inv); let x = pv.x / Math.max(.1, -pv.z) * f / cam.aspect, y = pv.y / Math.max(.1, -pv.z) * f, off = pv.z > -.1 || Math.abs(x) > .94;
      if (off) { if (side || n > 1) { e.hidden = true; return; } side = true; x = (pv.x > 0 ? 1 : -1) * .9; y = .02; } e.hidden = false; e.classList.toggle('off', off); e.classList.toggle('far', !off && n > 2); e.style.transform = `translate(${(x * .5 + .5) * w}px,${(-clamp(y, -.8, .7) * .5 + .5) * h}px)`; const c = SPECIALS[B.type[i] - 1].c; if (e._c !== c) e.firstChild.style.background = e._c = c; const t = Math.round(o[0] / .9144) + ' yd'; if (e._t !== t) e.lastChild.textContent = e._t = t; });
  }

  // ================= sponsors: banners on the nets, and later a big name over the bays
  const SPON = [['LAKEVIEW DAIRY', '#1d5fa8', '#ffffff'], ['SUMMIT CREDIT UNION', '#0f3d2e', '#f3d27a'], ['BIRDIE COLA', '#c2221c', '#ffffff'], ['PINE & IRON GOLF', '#1b1e20', '#e9c37a'], ['BLUE HERON INN', '#23456e', '#f1ead8'], ['ALPINE TIRES', '#f0b916', '#17191a'], ['NORTH SHORE DENTAL', '#f4f2ea', '#1b6b8f'], ['FAIRWAY COFFEE', '#4a2c18', '#f6e5c4'], ['CEDAR HARDWARE', '#a83a1c', '#fff3dc'], ['LAKE CITY MOTORS', '#17324a', '#ffffff']];
  function banners(g, st) {
    const R = W.right, L = W.len, put1 = (n, x, z, ry, k = 1) => { const [t, bg, fg] = SPON[n % SPON.length], m = sign(t, 6.4 * k, 1.35 * k, { bg, fg, size: .5 }), y = Math.max(groundY(x - (ry ? 0 : 2.6), z), groundY(x, z - 2.6), groundY(x, z + 2.6)); m.material.side = THREE.DoubleSide; m.position.set(x, y + 1.0 + .7 * k, z); m.rotation.y = ry; g.add(m); };
    const l = Math.PI / 2; [[0, LEFT + .16, -27, l], [1, R - .16, -24, -l], [2, LEFT + .16, -63, l], [3, R - .16, -58, -l]].forEach(b => put1(...b)); if (st.ads > 1) { [[4, LEFT + .16, -45, l], [5, R - .16, -41, -l], [6, LEFT + .16, -99, l], [7, R - .16, -92, -l]].forEach(b => put1(...b)); for (const x of [-16, 0, 16]) put1(8 + (x + 16) / 16, x, -L + .2, 0, 1.6); }
    if (st.ads > 2) { const top = st.upper > 0, x = (BAY0 + W.bayR) / 2 + (top ? (st.ground - st.upper) * BAYW / 2 : 0), y = (top ? 3.5 : 0) + 4.35; for (const s of [1, -1]) { const m = sign('BIRDIE COLA GOLF PARK', 13, 1.15, { bg: '#c2221c', fg: '#ffffff', size: .72, res: 3 }); m.position.set(x, y, .92 + s * .07); m.rotation.y = s > 0 ? 0 : Math.PI; m.material.emissive = new THREE.Color('#ffffff'); m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = .28; g.add(m); } const D = [[new THREE.BoxGeometry(13.1, 1.22, .12), '#1b1e20', [x, y, .92]]]; for (const q of [-5, -1.7, 1.7, 5]) D.push([new THREE.BoxGeometry(.08, .7, .08), '#1b1e20', [x + q, y - .8, .98]]); g.add(mesh(D)); }
  }

  // ================= people on the putting course
  const putters = [];
  function puttUpdate(dt) {
    const lv = K().putt, want = lv && !shut() && wet < .5 ? [0, 3, 6][lv] : 0; while (putters.length < want) { const h = W.holes[putters.length * 2 % W.holes.length]; const p = makePerson({ golfer: true }); scene.add(p.g); putters.push({ p, h: putters.length * 2 % W.holes.length, x: h[0] + rand(.8, 1.8), z: h[2] + rand(-1, 1), t: rand(0, 6), st: 1, w: rand(2, 8), yaw: 0 }); } while (putters.length > want) { const q = putters.pop(); scene.remove(q.p.g); dropPerson(q.p); }
    for (const q of putters) { q.t += dt; const h = W.holes[q.h % W.holes.length]; if (!h) continue; if (q.st) { const a = Math.atan2(h[0] - q.x, h[2] - q.z); q.yaw = a - Math.PI / 2; setGolf(q.p, q.st === 1); q.st === 1 ? swingPose(q.p, 0, Math.sin(q.t * 2.2) * .5 || .01) : standPose(q.p, q.t); if ((q.w -= dt) <= 0) { if (q.st === 1) { q.st = 2; q.w = rand(1.5, 4); } else { q.st = 0; q.h = (q.h + 1 + (Math.random() * 2 | 0)) % W.holes.length; const n = W.holes[q.h], r = rand(0, 6.28), d = rand(1, 2.2); q.tx = clamp(n[0] + Math.cos(r) * d, W.puttC[0] - 4.6, W.puttC[0] + 4.6); q.tz = n[2] + Math.sin(r) * d; } } }
      else { const dx = q.tx - q.x, dz = q.tz - q.z, d = Math.hypot(dx, dz), v = 1.1 * dt; if (d < v) { q.st = 1; q.w = rand(4, 9); } else { q.x += dx / d * v; q.z += dz / d * v; q.yaw = Math.atan2(dx, dz); } setGolf(q.p, false); walkPose(q.p, q.t * 1.1 / STRIDE * 6.2832); }
      q.p.g.position.set(q.x, groundY(q.x, q.z) + .05, q.z); q.p.g.rotation.y = q.yaw; }
  }

  // ================= parties
  const party = { on: false, t: 0, next: 150, soon: false, dry: false, name: '', kind: 0 };
  // name, how much they eat, how big the bonus is, and the marketing it takes to attract them
  const EVENTS = [['Birthday party', 2.4, 1, 0], ['Company outing', 2.8, 1, 0], ['League night', 1.5, 1, 0], ['High school team', 1.5, .9, 0], ['Charity shootout', 1.8, 1.3, 1], ['Bachelor party', 3, 1.2, 1], ['Wedding party', 2.8, 1.4, 2], ['College tryouts', 1.4, 1.4, 2], ['TV crew visit', 1.6, 1.8, 3], ['Long drive contest', 1.8, 2, 4]];
  const gap = (a, b) => Math.max(27, rand(a, b) * Z.market()[2]); ext.replan = () => { party.next = Math.min(party.next, gap(150, 230)); };
  const bonus = () => Math.round(K().bays * 18 * K().ball * Z.market()[4] * EVENTS[party.kind][2] / 5) * 5;
  function parties(dt) {
    const s = S(); if (party.on) {
      party.t -= dt; if (s.stock < 20 && !party.dry) { party.dry = true; G.toast('The dispenser ran dry. No party bonus.', 'alert'); sfx.no(); }
      if (party.t <= 0 || shut()) { party.on = false; W.party.visible = false; ext.pace = ext.pay = ext.eat = 1; party.next = gap(170, 260); if (!party.dry) { G.earn(bonus(), false, 'event'); s.parties = (s.parties || 0) + 1; sfx.horn(); G.note('party', `${party.name} over. You kept up!`, `$${bonus()} bonus`, 5000); } else G.toast(`${party.name} over.`, 'party'); }
    } else if (K().bays >= 6 && s.tut > 2) {
      party.next -= dt; if (party.next < 25 && !party.soon) { if (s.hour > closeAt() - 2.6) { party.next = 60; return; } party.soon = true; { const l = EVENTS.filter(e => e[3] <= Z.get().mk), e = pick(l); party.kind = EVENTS.indexOf(e); party.name = e[0]; } sfx.horn(); G.note('party', `${party.name} on the way. Stock up!`, 'In 25 seconds', 5000); }
      if (party.next <= 0) { party.soon = false; party.on = true; party.t = 75; party.dry = false; W.party.visible = true; ext.pace = 1.7; ext.pay = 1.25; ext.eat = EVENTS[party.kind][1]; for (const g of G.golfers) if (Math.random() < .5) g.eats = true; sfx.horn(); G.note('party', `${party.name}! Golfers pay 25% extra. Keep the dispenser stocked for 75 seconds.`, `$${bonus()} bonus`, 7000); }
    }
    ext.arrive = (party.on ? .35 : 1) * Z.market()[3] * (wet > .4 && !K().roof ? 2.4 : 1) * (K().bays > 16 ? .4 : K().bays > 12 ? .65 : 1);
  }

  // ================= day, night, rain
  const HOUR = 40; let wet = 0, timeT = 0, told = false; const closeAt = () => K().lights ? 22.5 : 19, shut = () => S().hour >= closeAt(), over = () => shut(); ext.closed = shut; ext.closeAt = closeAt; ext.wet = () => wet;
  // two busy spells a day: lunch and after work
  const hump = (h, c, w) => Math.max(0, 1 - ((h - c) / w) ** 2); let busyT = 0; const rushAt = h => 1 + .45 * hump(h, 12.3, 1.3) + .65 * hump(h, 17.6, 1.7);
  const RN = 420, rp = new Float32Array(RN * 6), rg = new THREE.BufferGeometry(); for (let i = 0; i < RN; i++) { const x = rand(-9, 9), y = rand(0, 9), z = rand(-9, 9); rp.set([x, y, z, x + .02, y + .42, z], i * 6); } rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xc9d6de, transparent: true, opacity: .4 })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  let mood = 0; const newDay = s => { s.food = s.lessons = 0; mood = busyT = 0; s.rain = s.day > 1 && Math.random() < .3 ? [rand(10, 15), rand(2, 4)] : null; s.dayStart = { e: s.stats.earned, b: s.stats.balls, g: s.stats.golfers, l: s.stats.lost }; };
  function day(dt) {
    const s = S(); if (!s.dayStart) newDay(s); const lim = closeAt() + 1.1; if (s.hour < lim) s.hour += dt / HOUR;
    const w = s.rain && s.hour > s.rain[0] && s.hour < s.rain[0] + s.rain[1] ? 1 : 0; if (w && wet === 0 && !s.rainTold) { s.rainTold = s.day; G.toast(K().roof ? 'Rain. The covered bays keep golfers dry.' : 'Rain. Fewer golfers come until it stops.'); } wet = clamp(wet + Math.sign(w - wet) * dt * .25, 0, 1); if (Math.abs(w - wet) < .01) wet = w;
    if ((timeT -= dt) <= 0) { timeT = .25; W.setTime(s.hour, wet); const h = Math.floor(s.hour), m = Math.floor((s.hour % 1) * 6) * 10; let t = `Day ${s.day}, ${(h + 11) % 12 + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; if (party.on) t = `${party.name}: ${Math.ceil(party.t)}s`; else if (party.soon) t = `${party.name} in ${Math.ceil(party.next)}s`; else if (shut()) t = `Day ${s.day}, closed`; const c = $('clock'); c.hidden = false; c.textContent = t; c.classList.toggle('party', party.on || party.soon); btns(); snd.night = s.hour > 20; }
    ext.rush = rushAt(s.hour); if (!shut() && s.tut > 2 && busyT < 1 && s.hour > 11.4 && s.hour < 13) { busyT = 1; G.toast('Lunch rush. Golfers go through balls faster.'); }
    if (!shut() && s.tut > 2) { const m = s.hour > 19.6 ? 2 : s.hour > 16.6 ? 1 : 0; if (m > mood) { if (mood || s.hour < 17.2 || m === 2) G.toast(m > 1 ? 'Evening crowd. More laughing than aiming, watch for shanks.' : 'After-work rush. More balls, wilder shots.'); mood = m; } }
    if (shut() && !told) { told = true; G.hint('Closed for the night. Clear the grass while it is quiet, or go home.', 7); }
    rain.visible = wet > .1; if (rain.visible) { rain.material.opacity = .42 * wet; rain.position.set(rig.position.x, rig.position.y, rig.position.z); for (let i = 0; i < RN; i++) { const o = i * 6 + 1; let y = rp[o] - dt * 13; if (y < 0) y += 9; rp[o] = y; rp[o + 3] = y + .42; } rg.attributes.position.needsUpdate = true; }
  }
  const dv = document.createElement('div'); dv.id = 'day'; dv.hidden = true; $('stage').append(dv);
  function sleep() {
    const s = S(), d = s.dayStart, n = v => Math.round(v).toLocaleString('en-US'), usd = v => (v < 0 ? '−$' : '$') + n(Math.abs(v)); let night = 0, cap = K().dispCap;
    const c = Math.min((s.up.hand || 0) * 130 + [0, 130, 330, 500, 850][s.up.robot || 0], cap * .75 - s.stock); if (c > 0) for (let i = 0; i < B.st.length && night < c; i++) if (B.st[i] === REST && !B.type[i]) { B.remove(i); night++; } s.stock += night;
    // regulars who come before you do: they buy from what is in the dispenser and leave the balls on the grass
    const early = Math.floor(s.stock * rand(.34, .46) / 10) * 10, ev = Math.round(early * K().ball * .85); if (early) { s.stock -= early; B.scatter(early); G.earn(ev, true, 'early'); } W.setStock(s.stock / cap);
    const lost = s.stats.lost - d.l, r = Z.close(lost), el = (t, x, c) => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; }, dl = el('dl'), row = (a, b, q) => { const e = el('div', '', q); e.append(el('dt', a), el('dd', b)); dl.append(e); };
    for (const [k, t] of IN) if (r.day[k]) row(k === 'early' ? `Early birds, ${early} balls` : k === 'club' ? `Dues from ${n(r.members - r.joined)} members` : t, usd(r.day[k])); for (const [k, t] of OUT) if (r.day[k]) row(t, usd(-r.day[k])); row('Profit', usd(r.inc - r.out), 'sum');
    const many = (v, a, b) => `${n(v)} ${v === 1 ? a : b}`, facts = [`${many(s.stats.balls - d.b, 'ball', 'balls')} picked up${night ? `, ${n(night)} more overnight` : ''}`, `${many(s.stats.golfers - d.g, 'bucket', 'buckets')} sold`]; if (lost) facts.push(`${many(lost, 'golfer', 'golfers')} gave up waiting`); if (r.joined) facts.push(r.joined > 0 ? many(r.joined, 'new member', 'new members') : `${many(-r.joined, 'member', 'members')} left`);
    s.day++; s.hour = 8; s.rainTold = 0; newDay(s); told = false; party.next = gap(110, 190); party.soon = false; const b = el('button', 'Open up for day ' + s.day); b.className = 'btn big'; b.onclick = () => { dv.hidden = true; G.busy = false; if (r.note) G.toast(r.note, 'alert', 5000); }; G.hint('', 0); const card = el('div', '', 'score'), st = el('div', '', 'stars'), rt = el('div', '', 'rate'); st.style.setProperty('--p', r.rate / 5 * 100 + '%'); rt.append(st, el('b', r.rate.toFixed(1)), el('span', 'guest rating')); card.append(el('h1', `Day ${s.day - 1} done`), rt, dl, el('p', facts.join(', ') + '.')); dv.replaceChildren(card, b); dv.scrollTop = 0; dv.hidden = false; G.busy = true; timeT = 0; G.persist();
  }

  ext.sleep = sleep; ext.over = over;

  // ================= wiring
  hooks.start.push(() => { const s = S(); if (G.mode === 'cart') onCart(false); if (s.inCart) { s.cartLoad = s.carry; s.carry = 0; s.inCart = false; s.cart = { x: s.x, z: s.z, yaw: s.yaw }; P.x -= 1.5 * Math.cos(P.yaw); P.z += 1.5 * Math.sin(P.yaw); G.collide(P.r); } buildCart(); for (const h of hands) { scene.remove(h.p.g); dropPerson(h.p); } hands.length = 0; crew(); Object.assign(party, { on: false, soon: false }); ext.pace = ext.pay = ext.eat = 1; party.next = gap(130, 190); for (const q of putters) { scene.remove(q.p.g); dropPerson(q.p); } putters.length = 0; Z.start(); for (const s of seats) { scene.remove(s.p.g); dropPerson(s.p); } seats.length = 0; for (const r of bots) r.g.removeFromParent(); bots.length = 0; fleet(); staff(); mood = 0; if (W.party) W.party.visible = false; wet = 0; told = false; timeT = 0; ext.rush = rushAt(s.hour); W.setTime(s.hour, 0); shots.length = 0; sT.needsUpdate = true; btns(true); });
  hooks.build.push(id => { if (id === 'cart' || id === 'att') buildCart(); if (['club', 'merch', 'putt', 'ads', 'boss'].includes(id)) Z.bought(id); if (id === 'cart') { S().cart = { x: -27, z: -7, yaw: 0 }; if (G.mode !== 'cart') park(); G.hint('Your cart is parked on the grass in front of the pro shop.', 7); } if (id === 'drop') { const a = STATIONS[S().up.drop - 1]; G.hint(`The new drop-off is the white drum beside the ${a.yd} yard target.`, 6); } if (id === 'hand') crew(); if (id === 'robot') { fleet(); if (S().up.robot === 1) G.hint('Your robot heads for the thickest patch of balls and empties itself at the nearest drop-off.', 7); } if (['robot', 'pro', 'pro2', 'bar', 'bays', 'floor'].includes(id)) staff(); if (id === 'motor' && S().up.motor === 1) G.hint('Your cart is faster now. Mind the drop-offs.', 5); if (id === 'tracer') G.hint(S().up.tracer > 1 ? 'Every stray ball now has a pin with its distance.' : 'The screens over the bays show every shot and how far it went.', 6); if (id === 'putt' && S().up.putt === 1) G.hint('The putting green is on the lake side, just past the net by the pro shop.', 7); if (id === 'floor' && S().up.floor === 1) G.hint('Golfers take the stairs at the far end up to the new floor.', 6); if (id === 'boss' && S().up.boss === 1) G.hint('Your manager keeps the range earning while the game is closed.', 6); if (id === 'pro' && S().up.pro === 1) G.hint('The lesson bay is at the far end of the tee line. The first student is on the way.', 7); if (id === 'lights') { told = false; timeT = 0; } });
  hooks.save.push(s => { s.inCart = G.mode === 'cart'; for (const h of hands) s.field += h.n; for (const r of bots) s.field += r.n; });
  hooks.update.push(dt => { drops(dt); crewUpdate(dt); robots(dt); busy(dt); tracers(dt); finder(dt); puttUpdate(dt); parties(dt); day(dt); Z.update(dt); });
}
