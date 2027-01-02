import * as THREE from './three.js';
import { clamp, lerp, rand, pick, smooth, sph } from './gfx.js';
import { createWorld, groundY, LEFT, BAY0, BAYW, DISP, BIN, AREAS, BARS } from './world.js';
import { createBalls, SPECIALS, REST, FLY, ROLL } from './balls.js';
import { makePerson, walkPose, standPose, setGolf, swingPose, CONTACT, STRIDE, crowd, drawPeople } from './people.js';
import { createView } from './view.js';
import { SHOP, TOOLS, MENU, LESSON, calc } from './data.js';
import { createStreaks } from './fx.js';
import { sfx, unlock, setSound, snd, pause, setMotor, setWind, puff } from './sound.js';
import { install } from './extras.js';
import { loadLocal, loadCloud, save, holdCloud, code, decode, keep } from './save.js';
import { prog } from './props.js';

const $ = id => document.getElementById(id), stage = $('stage'), money = v => '$' + (v < 100 && v % 1 ? v.toFixed(2) : Math.floor(v).toLocaleString('en-US'));
const opt = Object.assign({ view: 'wide', sens: 1, gfx: 'auto', sound: 1, fps: 0 }, (() => { try { return JSON.parse(localStorage.getItem('range-picker-options')) || {}; } catch { return {}; } })()), keepOpt = () => { try { localStorage.setItem('range-picker-options', JSON.stringify(opt)); } catch { } };
const DROP = { x: DISP.x, z: DISP.z - 1.5 };

// ---------- engine
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(56, 2, .07, 4000), rig = new THREE.Group(), neck = new THREE.Group();
scene.add(rig, crowd.group); rig.add(neck); neck.add(cam); neck.position.y = 1.66;
const W = createWorld(scene, renderer), B = createBalls(scene, W), V = createView(rig, cam), streaks = createStreaks(scene);

// ---------- state
const fresh = () => ({ v: 1, r3: 1, cash: 10, up: {}, stock: 180, field: 950, carry: 0, bag: [], album: {}, tut: 0, day: 1, hour: 9, stats: { balls: 0, earned: 0, golfers: 0, lost: 0 }, x: -17.5, z: -5, yaw: 0 });
let S = fresh(), K = calc(S.up), playing = false, ready = false;
const P = { x: 0, y: 0, z: 0, yaw: 0, pitch: -.12, h: 1.8, r: .38, sp: 0, vx: 0, vz: 0, shake: 0, fov: 56 };
P.rest = () => vh > vw ? -.44 : -.2; // how far down you look by default, so the balls at your feet are in view
B.player = P;
const G = { S: () => S, K: () => K, P, W, B, V, scene, rig, cam, neck, golfers: [], hooks: { update: [], build: [], start: [], save: [] }, mode: 'walk', ext: {}, opt, stam: 1, run: false };
window.__g = G;

function setup(st) {
  S = Object.assign(fresh(), st); S.stats = Object.assign(fresh().stats, S.stats); K = calc(S.up);
  if (st && !st.r3) { S.field = Math.max(S.field, 1250 + 600 * K.land); S.stock = Math.max(S.stock, Math.min(K.dispCap, 260)); } // saves from before the big ball delivery
  if (S.up.bays > 4) { S.up.floor = Math.max(S.up.floor || 0, S.up.bays - 4); S.up.bays = 4; K = calc(S.up); } // the second floor used to be part of the bays
  B.clear(); for (const g of G.golfers) scene.remove(g.p.g); G.golfers.length = 0;
  W.build(K); W.setStock(S.stock / K.dispCap); gear();
  B.gather = K.greens; B.scatter(Math.min(S.field, 6000)); if (!st) for (let i = 0; i < 60; i++) B.place(S.x + rand(-2.6, 3.4), S.z - rand(1.6, 12));
  Object.assign(P, { x: S.x, z: S.z, yaw: S.yaw, pitch: P.rest() });
  for (const i of K.list) if (Math.random() < .88) spawn(i, true);
  for (const f of G.hooks.start) f();
  hud(true);
}
G.setup = setup;
function snapshot() { let n = 0; for (let i = 0; i < B.st.length; i++) if (B.st[i] && !B.type[i] && B.st[i] < 4) n++; S.field = n; S.x = P.x; S.z = P.z; S.yaw = P.yaw; for (const f of G.hooks.save) f(S); return S; }
function gear() { K = calc(S.up); resize(); V.set(S.up.tool || 0, S.up.carry || 0); fillDirty = true; }
let fillDirty = true;
G.gear = gear;

// ---------- money and messages
let gainAcc = 0, gainT = 0;
function earn(v, quiet, cat = 'tips') { if (cat) G.biz.book(cat, v); S.cash += v; S.stats.earned += v; gainAcc += v; gainT = .25; if (!quiet) sfx.cash(); }
// Small see-through notes at the top right that fade away by themselves. Kinds: tip, info, find, sale, party, alert.
function note(kind, t, total, ms) {
  const N = $('notes'), l = N.lastElementChild; if (l && l.dataset.t === t && !total) return; const d = document.createElement('div'); d.className = 'note ' + kind; d.dataset.t = t; d.textContent = t; if (total) { const b = document.createElement('b'); b.textContent = total; d.append(b); }
  N.append(d); while (N.children.length > 3) N.firstElementChild.remove(); setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 450); }, ms || 1900 + t.length * 38);
}
const toast = (t, kind = 'info', ms) => note(kind, t, '', ms);
G.earn = earn; G.toast = toast; G.note = note;

// ---------- golfers
const pool = []; const teeG = sph(.0215, 10, 8), teeM = new THREE.MeshLambertMaterial({ color: 0xf6f6f0 });
const bayX = i => i < 0 ? (W.lessonX || 0) + 1.6 + 5.7 * (-1 - i) : BAY0 + BAYW * ((i % K.perDeck) + .5), bayY = i => i >= K.perDeck ? 3.5 : 0; // bays -1 and -2 are the lesson bays
// how relaxed the crowd is: nobody at lunch, most people by the evening
const looseness = () => smooth(13.5, 21, S.hour); G.loose = looseness;
function spawn(bay, instant) {
  const p = pool.pop() || makePerson(); scene.add(p.g); if (!p.tee) { p.tee = new THREE.Mesh(teeG, teeM); }
  scene.add(p.tee); p.tee.visible = false;
  const g = { p, bay, st: 'walk', path: [], t: rand(0, 6), wait: 0, left: 0, loose: looseness() * rand(.45, 1.15), skill: 0, eats: Math.random() < (.46 + .03 * K.bar) * (G.ext.eat || 1), snack: rand(12, 50), x: rand(-14, -6), z: 24, y: 0, yaw: Math.PI, sp: rand(1.95, 2.5), swing: -rand(0, 3), hit: false, then: 'buy' };
  g.skill = clamp(K.skill + rand(-.25, .3) - .5 * g.loose, 0, 1);
  if (bay < 0) { g.left = 7; g.eats = false; setGolf(p, false); go(g, 'golf'); g.path.unshift([-14.4, 10]); } else if (instant) { g.left = 2 + Math.random() * 14 | 0; tee(g); } else { g.path = [[DISP.x + .3, 5.6 + queue() * .9]]; setGolf(p, false); }
  G.golfers.push(g); return g;
}
const queue = () => G.golfers.filter(g => g.st === 'buy' || g.then === 'buy').length;
function tee(g) { g.st = 'golf'; const x = bayX(g.bay); g.x = x + .35 - .86; g.z = .95; g.y = bayY(g.bay); g.yaw = Math.PI / 2; g.swing = -rand(.4, 2.5); g.hit = false; g.path = []; g.then = null; setGolf(g.p, true); g.p.g.position.set(g.x, g.y + .04, g.z); g.p.tee.position.set(x + .35, g.y + .088, .95); }
function golferUpdate(g, dt) {
  const p = g.p, pg = p.g;
  if (g.st === 'walk') {
    if (g.hold > 0) { g.hold -= dt; g.t += dt; standPose(p, g.t); g.yaw += Math.atan2(Math.sin(-g.yaw), Math.cos(-g.yaw)) * Math.min(1, dt * 7); pg.rotation.y = g.yaw; if (g.hold <= 0) snack(g); return; }
    const w = g.path[0]; if (!w) { if (g.then === 'golf') tee(g); else if (g.then === 'gone') g.st = 'gone'; else { g.st = 'buy'; g.then = null; } return; }
    const dx = w[0] - g.x, dz = w[1] - g.z, d = Math.hypot(dx, dz), s = g.sp * dt; g.y += ((w[2] || 0) - g.y) * Math.min(1, s / Math.max(d, s)); if (d <= s) { g.x = w[0]; g.z = w[1]; if (w[3]) g.hold = w[3]; g.path.shift(); } else { g.x += dx / d * s; g.z += dz / d * s; const a = Math.atan2(dx, dz); g.yaw += Math.atan2(Math.sin(a - g.yaw), Math.cos(a - g.yaw)) * Math.min(1, dt * 8); }
    g.t += dt * g.sp / STRIDE * 6.2832; walkPose(p, g.t); pg.position.set(g.x, g.y, g.z); pg.rotation.y = g.yaw;
  } else if (g.st === 'buy') {
    g.wait += dt; g.yaw += Math.atan2(Math.sin(Math.PI - g.yaw), Math.cos(Math.PI - g.yaw)) * Math.min(1, dt * 6); g.t += dt; standPose(p, g.t); pg.rotation.y = g.yaw;
    if (g.wait > 1.4) {
      const want = [20, 30, 30, 40], n = Math.min(pick(want), Math.floor(S.stock / 20) * 20 || 0);
      if (n >= 20) { S.stock -= n; g.left = n; const v = Math.round(n * K.ball * (G.ext.pay || 1) * 4) / 4; earn(v, false, 'balls'); S.stats.golfers++; W.setStock(S.stock / K.dispCap); go(g, 'golf'); }
      else if (g.wait > 40) { S.stats.lost++; if (lostT <= 0) { lostT = 30; toast('Golfers are leaving. The dispenser is empty.', 'alert'); sfx.no(); } g.left = 0; go(g, 'gone'); }
    }
  } else if (g.st === 'golf') {
    if (g.eats && K.bar && (g.snack -= dt * (G.ext.eat || 1)) <= 0) snack(g);
    g.swing += dt * 1.25 * (G.ext.pace || 1); const t = g.swing; p.tee.visible = t < CONTACT && t > -1.4 && g.left > 0; pg.rotation.y = g.yaw;
    if (t > 0 || !g.posed) { swingPose(p, Math.max(0, t), 0); g.posed = true; } else if (t < -1.9) { setGolf(p, true); swingPose(p, 0, Math.sin(t * 2.1) * .35 * smooth(-1.9, -2.6, t)); } else swingPose(p, 0, Math.sin(t * 5) * smooth(-1.4, -.6, t));
    if (t >= CONTACT && !g.hit) {
      g.hit = true; g.left--; const cart = G.mode === 'cart' && -P.z > 15 && Math.random() < .3;
      const aim = cart ? { x: P.x, z: P.z, p: .6 } : target(g);
      const [i, q, sp] = B.hit(bayX(g.bay) + .35, g.y + .09, .95, g.skill, W.len, aim, g.loose); sfx.hit(Math.hypot(P.x - g.x, P.z)); G.ext.onHit?.(i, g, q, sp);
    }
    if (t > 3.3) { if (g.left <= 0 || (G.ext.closed && G.ext.closed())) { S.stock = Math.min(K.dispCap, S.stock + Math.max(0, g.left)); setGolf(p, false); p.tee.visible = false; if (g.bay < 0) { const v = LESSON[K.pro]; earn(v, false, 'lesson'); S.lessons = (S.lessons || 0) + 1; note('sale', 'Lesson finished', `$${v}`); } else G.biz.leaving(); go(g, 'gone'); } else { g.swing = -rand(2.2, 6.4) / ((G.ext.pace || 1) * (G.ext.rush || 1)); g.hit = false; } }
  }
}
function go(g, then) {
  // everyone uses the walkway behind the sofas; the stairs to the second deck are at the far end
  g.st = 'walk'; g.then = then; const x = bayX(g.bay), y = bayY(g.bay), r = W.bayR, lane = rand(6.4, 7), up = y ? [[r + 2.4, 7, 0], [r + 2.4, 1.6, 0], [r + .86, 1.7, 0], [r + .86, 6.7, y], [r + .86, 7.1, y]] : [];
  const inn = g.bay < -1 ? [[r + 2.35, lane], [r + 2.35, -1.1], [x - 1.2, -1.1], [x - 1.2, .7]] : g.bay < 0 ? [[r + 2.35, lane], [r + 2.35, .7], [x - 1.2, .7]] : [...up, [x - 1.15, y ? 7.1 : lane, y], [x - 1.15, 3, y], [x - .5, 1.6, y]];
  if (then === 'golf') { const b = K.bar && g.eats && Math.random() < .5 ? pick(BARS.filter(b => b[0] <= K.bar)) : null; g.path = [[-14.4, 6.6], ...(b ? [[b[2] + rand(-.5, .5) * b[3], 6.85, 0, 2.4]] : []), ...inn]; }
  else if (g.x > BAY0 - 1) g.path = [...inn.slice(0, -1).reverse(), [-13.8, 7.2, 0], [rand(-16.5, -14), 12, 0], [rand(-14, 6), 26, 0]]; else g.path = [[rand(-15, -11), 26]];
  if (then === 'gone') g.free = true;
}
// golfers play at a target that fits their swing, near ones most of all
const AW = [.17, .40, .16, .12, .08, .09, .10, .09];
function target(g) {
  const x = bayX(g.bay); let tot = 0; const w = W.targets.map(a => { const i = AREAS.indexOf(a), far = smooth(60, 200, a.yd), k = Math.abs(Math.atan2(a.x - x, -a.z)) > .8 ? 0 : AW[i] * lerp(1.25 - far, 1 + .6 * far, g.skill); tot += k; return k; });
  let r = Math.random() * tot, i = 0; while (i < w.length - 1 && (r -= w[i]) > 0) i++; const a = W.targets[i]; return a ? { x: a.x, z: a.z, p: K.aim, area: a } : null;
}
// something from the bar; the menu grows with each upgrade
function snack(g) {
  g.snack = rand(26, 62); const lv = K.bar, late = S.hour > 16.5; if (!lv) return; let tot = 0; const party = G.ext.eat > 1, w = MENU.map(([n, v, l]) => { const k = l > lv ? 0 : n === 'Party platter' ? party ? .8 : .08 : /beer/i.test(n) ? late ? 2.4 : .7 : l === lv ? 1.5 : 1; tot += k; return k; });
  let r = Math.random() * tot, i = 0; while (i < w.length - 1 && (r -= w[i]) > 0) i++; const [n, v] = MENU[i]; earn(v, true, 'food'); S.food = (S.food || 0) + v; if (Math.hypot(P.x - g.x, P.z - g.z) < 24) sfx.till(); if (!S.fed) { S.fed = 1; hint(`First sale at the bar: ${n.toLowerCase()}, $${v}. Not everyone buys, but it adds up.`, 6); } else if (v > 40) note('sale', `${n} for one of the sofas`, `$${v}`);
}
let arr = 2, lostT = 0, lesT = 4;
function golfers(dt) {
  lostT -= dt; arr -= dt; if (arr <= 0) { arr = rand(1.7, 3.6) * (G.ext.arrive || 1); if (!(G.ext.closed && G.ext.closed()) && queue() < 5) { const used = new Set(G.golfers.filter(g => !g.free).map(g => g.bay)), f = []; for (const i of K.list) if (!used.has(i)) f.push(i); if (f.length) spawn(pick(f)); } }
  lesT -= dt; if (lesT <= 0) { lesT = 2; if (K.pro && W.lessonX && !(G.ext.closed && G.ext.closed()) && S.hour < 21) for (let b = -1; b >= -K.pros; b--) if (S.stock >= 7 && !G.golfers.some(g => g.bay === b && !g.free && g.left > 2)) { S.stock -= 7; spawn(b); break; } }
  for (let i = G.golfers.length - 1; i >= 0; i--) { const g = G.golfers[i]; golferUpdate(g, dt); if (g.st === 'gone') { scene.remove(g.p.g, g.p.tee); g.posed = false; pool.push(g.p); G.golfers.splice(i, 1); } }
}
G.spawn = spawn;

// ---------- picking up and dropping off
let pickT = 0, fullT = 0, strayT = 14;
const px = B.px;
function canTake() { return S.carry < G.cap(); }
G.cap = () => G.mode === 'cart' ? G.ext.cartCap : K.cap;
function take(i) {
  if (B.type[i]) { const t = B.type[i] - 1; S.bag.push(t); const first = !S.album[t]; S.album[t] = (S.album[t] || 0) + 1; sfx.special(); note('find', first ? `${SPECIALS[t].n}, new in your album!` : SPECIALS[t].n, `Worth ${money(SPECIALS[t].v)}`); }
  else { S.carry++; S.stats.balls++; fillDirty = true; }
  B.grab(i);
}
function collect(dt) {
  pickT -= dt; const T = G.mode === 'cart' ? G.ext.tool : TOOLS[K.tool], full = !canTake(), c = Math.cos(P.yaw), s = Math.sin(P.yaw), st = B.st; let missed = false;
  if (T?.w) {
    let n = 0; const back = Math.max(0, P.sp * dt); if (P.sp < .25) return;
    for (let i = 0; i < st.length; i++) if (st[i] === REST || st[i] === ROLL) { const dx = px[i * 3] - P.x, dz = px[i * 3 + 2] - P.z, f = -dx * s - dz * c, r = dx * c - dz * s; if (f > T.z0 - back && f < T.z1 && Math.abs(r) < T.w / 2) { if (!B.type[i] && S.carry >= G.cap()) { missed = true; continue; } take(i); n++; } }
    if (n) sfx.pick();
  } else if (T && pickT <= 0) {
    const best = [];
    for (let i = 0; i < st.length; i++) if (st[i] === REST || st[i] === ROLL) { const dx = px[i * 3] - P.x, dz = px[i * 3 + 2] - P.z, d = Math.hypot(dx, dz); if (d > T.reach) continue; const f = (-dx * s - dz * c) / (d + .01); if (f < -.2 && d > .7) continue; if (!B.type[i] && full) { missed = true; continue; } best.push([d - f * .3, i]); }
    if (best.length) { best.sort((a, b) => a[0] - b[0]); for (let k = 0; k < Math.min(T.n, best.length); k++) { if (!B.type[best[k][1]] && !canTake()) break; take(best[k][1]); } pickT = T.gap; V.kick(); sfx.pick(); }
  }
  if (missed && fullT <= 0) { fullT = 4; toast(G.mode === 'cart' ? 'The baskets are full. Unload them.' : 'Full. Take these to the dispenser.', 'alert'); sfx.no(); }
}
function near(o, r) { return Math.hypot(P.x - o.x, P.z - o.z) < r; }
function deposit(dt) {
  if (S.carry > 0 && near(DROP, G.mode === 'cart' ? 4.6 : 2.3)) {
    if (S.stock >= K.dispCap) { if (fullT <= 0) { fullT = 4; toast('The dispenser is full right now.', 'alert'); } }
    else { const n = Math.min(S.carry, K.dispCap - S.stock); S.carry -= n; S.stock += n; fillDirty = true; W.setStock(S.stock / K.dispCap); G.pour(n, [DISP.x, 1.35, DISP.z - .85]); if (n > 4) note('info', S.stock >= K.dispCap ? 'Into the dispenser, now full' : 'Into the dispenser', `${n.toLocaleString('en-US')} balls`); if (S.tut === 1) S.tut = 2; }
  }
  if (S.bag.length && near(BIN, G.mode === 'cart' ? 5 : 2.8)) { // every used ball at once
    const n = S.bag.length, by = G.ext.sell || 1; let sum = 0; for (const t of S.bag) sum += SPECIALS[t].v * by; S.bag.length = 0; earn(sum, false, 'used'); G.pour(n, [BIN.x, 1.05, BIN.z]); note('sale', n > 1 ? `${n} used balls sold` : 'Used ball sold', money(sum), 4200);
  }
}
// everything lands within half a second, however much it is
G.pour = (n, to) => { const m = Math.min(26, n); for (let i = 0; i < m; i++) setTimeout(() => { B.toss(V.hand, to); if (i % 3 === 0) sfx.drop(); }, i * 14); };
B.onPlayer = sp => {
  if (G.mode === 'cart') { sfx.clank(); P.shake = .25; if (Math.random() < .5) { earn(1, true); toast('Clank! The golfers cheer. $1 tip.', 'sale'); } return; }
  sfx.bonk(); P.shake = 1; $('flash').animate([{ opacity: .55 }, { opacity: 0 }], 350); const n = Math.min(S.carry, 4); S.carry -= n; fillDirty = true; for (let i = 0; i < n; i++) B.place(P.x + rand(-1.6, 1.6), P.z + rand(-1.6, 1.6)); toast(n ? `Ouch! You dropped ${n} balls.` : 'Ouch! Watch for flying balls.', 'alert');
};
function strays(dt) {
  strayT -= dt; if (strayT > 0) return; strayT = rand(20, 34) / (1 + .45 * K.course); let n = 0; for (let i = 0; i < B.st.length; i++) if (B.st[i] && B.type[i]) n++; if (n > 11) return;
  B.stray(K.course, 40 + K.skill * 160); toast('“Fore!” A shank from the course next door.'); if (!S.seenStray) { S.seenStray = 1; hint('Strays sparkle near the right fence. Sell them at the USED BALLS box by the shop.', 8); }
}

// ---------- hints
function hint(t, s = 6) { if (t) note('tip', t, '', s * 1000); else $('notes').replaceChildren(); }
G.hint = hint;
const TUT = ['Walk over balls to pick them up. Most gather in the painted circles.', 'Follow the marker and drop them at the dispenser.', 'Golfers pay for what you stock. Open the shop and buy a Bucket.'];
let tutT = 0, tutN = -1;
function hints(dt) { // the first steps: shown for a while, and again now and then until done
  if (S.tut === 0 && S.carry >= 8) S.tut = 1; if (S.tut === 2 && Object.keys(S.up).length) S.tut = 3; if (S.tut > 2) return;
  if (tutN !== S.tut) { tutN = S.tut; tutT = 0; } if ((tutT -= dt) <= 0 && (S.tut < 2 || S.cash >= 20)) { tutT = 26; hint(TUT[S.tut], 9); }
}

// ---------- on-screen display
const old = {}; const set = (id, v) => { if (old[id] !== v) { old[id] = v; $(id).textContent = v; } };
const mv = new THREE.Vector3();
function hud(force) {
  set('cash', money(S.cash)); set('snum', S.stock.toLocaleString('en-US')); $('sbar').style.width = Math.min(100, S.stock / K.dispCap * 100) + '%'; $('stock').classList.toggle('low', S.stock < 20);
  const cp = G.cap(); set('cnum', `${S.carry.toLocaleString('en-US')} / ${cp.toLocaleString('en-US')}`); $('cbar').style.width = S.carry / cp * 100 + '%'; $('load').classList.toggle('full', S.carry >= cp);
  $('dot').hidden = !SHOP.some(can);
  if (fillDirty) { fillDirty = false; V.setFill(S.carry / K.cap); G.ext.fill?.(S.carry / cp); }
}
function marker() {
  const m = $('mark'); let T = null, label = ''; if (S.tut === 1 || S.carry >= G.cap() * .7) T = G.ext.nearestDrop?.() || DROP; else if (S.bag.length && S.tut > 2 && near(BIN, 26)) { T = BIN; }
  if (!T || near(T, 3)) { m.style.display = 'none'; return; }
  mv.set(T.x, (T.z > -4.6 ? 0 : groundY(T.x, T.z)) + 3, T.z); const d = Math.hypot(T.x - P.x, T.z - P.z); cam.updateWorldMatrix(true, false); mv.applyMatrix4(cam.matrixWorldInverse.copy(cam.matrixWorld).invert());
  const behind = mv.z > -.1; let x = mv.x, y = mv.y; const f = 1 / Math.tan(cam.fov * Math.PI / 360); let sx = x / Math.max(.1, Math.abs(mv.z)) * f / cam.aspect, sy = y / Math.max(.1, Math.abs(mv.z)) * f; let rot = 180;
  const ed = tall ? .74 : .86; if (behind || Math.abs(sx) > ed) { const a = Math.sign(x) || 1; sx = a * ed; sy = .05; rot = a > 0 ? 90 : -90; } sy = clamp(sy, -.3, tall ? .5 : .62);
  m.style.display = 'flex'; m.style.transform = `translate(${(sx * .5 + .5) * vw}px,${(-sy * .5 + .5) * vh}px)`; m.lastElementChild.style.transform = `rotate(${rot}deg)`; m.firstElementChild.textContent = (T === BIN ? 'Sell strays, ' : '') + Math.round(d / .9144) + ' yd';
}

// ---------- shop
let tab = 'Gear'; const need = i => i.need && !i.need(S.up, S), can = i => { const l = i.lv[S.up[i.id] || 0]; return l && l.c <= S.cash && !need(i); };
function openShop(t) { if (typeof t === 'string') tab = t; $('panel').hidden = false; keys.clear(); joy.id = null; joy.x = joy.y = 0; drawShop(); $('list').scrollLeft = 0; }
const nextCost = i => (need(i) ? 1e6 : 0) + (i.lv[S.up[i.id] || 0]?.c ?? 1e9), pic = (id, l) => new URL(`../assets/shop/${id}${l}.webp`, import.meta.url).href;
function drawShop() {
  const tabs = [...new Set(SHOP.map(i => i.tab)), 'Album'], T = $('tabs'), Ls = $('list'), el = (t, x, c) => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; }; $('pcash').textContent = money(S.cash);
  T.replaceChildren(...tabs.map(t => { const b = el('button', t, t === tab ? 'on' : ''); if (SHOP.some(i => i.tab === t && can(i))) b.append(el('i')); b.onclick = () => { tab = t; drawShop(); Ls.scrollTop = Ls.scrollLeft = 0; }; return b; })); Ls.classList.toggle('album', tab === 'Album');
  if (tab === 'Album') { const u = `url(${new URL('../assets/shop/ball.webp', import.meta.url).href})`; Ls.replaceChildren(...SPECIALS.map((s, i) => { const n = S.album[i], c = el('div', '', 'ball' + (n ? '' : ' no')), b = el('i'), d = el('div'); b.style.backgroundImage = u + (s.s && n ? `,linear-gradient(115deg,${s.c} 40%,${s.s} 40% 60%,${s.c} 60%)` : ''); b.style.backgroundColor = n ? s.c : '#8a9298'; d.append(el('h2', n ? s.n : 'Not found yet'), el('small', n ? `Found ${n}. Sells for ${money(s.v)}` : s.v > 40 ? 'Very rare' : s.v > 12 ? 'Rare' : 'Stray')); c.append(b, d); return c; })); return; }
  Ls.replaceChildren(...(tab === 'Business' ? G.biz.cards(drawShop) : []), ...SHOP.filter(i => i.tab === tab).sort((a, b) => nextCost(a) - nextCost(b)).map(i => {
    const l = S.up[i.id] || 0, x = i.lv[l], o = x || i.lv[l - 1], c = el('div', '', 'card' + (x ? '' : ' done')), p = el('div', '', 'pic'), t = el('div', '', 'tx'), b = el('button', '', 'btn'); p.style.backgroundImage = `url(${pic(i.id, x ? l + 1 : l)})`;
    if (i.lv.length > 1) { const k = el('div', '', 'pips'); k.setAttribute('aria-label', `${l} of ${i.lv.length} owned`); i.lv.forEach((_, n) => k.append(el('i', '', n < l ? 'y' : ''))); p.append(k); } t.append(el('h2', o.n), el('p', o.d)); c.append(p, t, b);
    if (!x) { b.textContent = 'Owned'; b.disabled = true; return c; } const nd = need(i), ok = !nd && x.c <= S.cash; b.className += ok ? ' go' : ' poor'; b.append(el('span', nd ? i.needText : ok ? `Buy for ${money(x.c)}` : `${money(Math.ceil(x.c - S.cash))} more to buy`)); if (!nd && !ok) { const f = el('i'); f.style.width = S.cash / x.c * 100 + '%'; b.append(f); } b.onclick = () => buy(i); return c;
  }));
}
function buy(i) {
  const l = S.up[i.id] || 0, x = i.lv[l]; if (!x || need(i)) return; if (x.c > S.cash) { sfx.no(); return; } const was = K.dispCap; S.cash -= x.c; S.up[i.id] = l + 1; K = calc(S.up); sfx.buy();
  if (i.id === 'disp') S.stock = Math.min(K.dispCap, S.stock + [120, 200, 300, 450, 600][l]);
  if (['disp', 'bays', 'mats', 'greens', 'land', 'roof', 'lights', 'tracer', 'drop', 'washer', 'bar', 'pro', 'pro2', 'floor', 'putt', 'ads'].includes(i.id)) { W.build(K); W.setStock(S.stock / K.dispCap); for (const g of G.golfers) if (g.bay >= 0 && !g.free && !K.list.includes(g.bay)) { const used = G.golfers.map(o => o.bay), b = K.list.find(b => !used.includes(b)); g.bay = b ?? K.list[0]; if (g.st === 'golf') tee(g); } else if (g.st === 'golf') g.bay < 0 ? tee(g) : g.y = bayY(g.bay); }
  if (i.id === 'land') B.scatter(l ? 500 : 400); if (i.id === 'greens') { B.gather = K.greens; B.wake(); }
  if (['tool', 'carry'].includes(i.id)) gear(); for (const f of G.hooks.build) f(i.id); const sl = $('list').scrollLeft, st = $('list').scrollTop; drawShop(); $('list').scrollLeft = sl; $('list').scrollTop = st; hud(); save(snapshot());
}
G.buy = id => buy(SHOP.find(i => i.id === id));
G.shopIds = () => SHOP.map(i => i.id); G.price = id => { const i = SHOP.find(i => i.id === id), x = i.lv[S.up[id] || 0]; return x && !need(i) ? x.c : 0; };

// ---------- controls
let vw = 400, vh = 800, vl = 0, tall = true; const joy = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, look = { id: null, x: 0, y: 0 }, keys = new Set(); G.joy = joy;
const loc = e => [e.clientX - vl, e.clientY], coarse = matchMedia('(pointer:coarse)');
function resize() {
  // upright on phones and as a tall window on computers; a phone held sideways gets the wide layout
  const w = innerWidth, h = innerHeight; vh = h; vw = w > h && !coarse.matches ? Math.min(w, Math.round(h * .6)) : w; vl = (w - vw) >> 1; tall = vh > vw * 1.05; G.tall = tall; stage.style.left = vl + 'px'; stage.style.width = vw + 'px'; stage.style.height = vh + 'px';
  renderer.setPixelRatio(Q.pr); renderer.setSize(vw, vh, false); cam.aspect = vw / vh; P.fov = tall ? { close: 82, wide: 98, max: 110 }[opt.view] || 98 : vw / vh > 1.3 ? { close: 56, wide: 64, max: 72 }[opt.view] || 64 : 76; cam.fov = P.fov + (G.mode === 'cart' ? tall ? 2 : 6 : K.tool >= 3 ? tall ? 3 : 7 : 0); cam.updateProjectionMatrix(); joyHome(); const ld = $('load'), at = $(tall ? 'hud' : 'tl'); if (ld.parentNode !== at) tall ? at.append(ld) : at.insertBefore(ld, $('clock'));
}
const Q = { pr: Math.min(devicePixelRatio || 1, 2), t: 0, n: 0, lvl: 0 };
const J = $('joy'), jh = J.firstElementChild; function joyHome() { J.style.left = tall ? '26px' : 'calc(var(--sl) + 16px)'; J.style.top = vh - (tall ? 176 : 146) + 'px'; J.style.bottom = 'auto'; J.style.opacity = .55; jh.style.transform = ''; }
stage.addEventListener('pointerdown', e => {
  unlock(); if (!playing || G.busy || !$('panel').hidden || !$('sheet').hidden || e.target.closest('button')) return; const [x, y] = loc(e); try { stage.setPointerCapture(e.pointerId); } catch { }
  if (x < vw * (tall ? .6 : .42) && (!tall || y > vh * .42) && joy.id === null && e.pointerType !== 'mouse') { joy.id = e.pointerId; joy.ox = clamp(x, 60, vw * (tall ? .56 : .4)); joy.oy = clamp(y, 60, vh - 60); joy.x = joy.y = 0; J.style.left = joy.ox - 58 + 'px'; J.style.top = joy.oy - 58 + 'px'; J.style.opacity = .9; }
  else if (look.id === null) { look.id = e.pointerId; look.x = x; look.y = y; }
});
stage.addEventListener('pointermove', e => {
  const [x, y] = loc(e);
  if (e.pointerId === joy.id) { let dx = x - joy.ox, dy = y - joy.oy; const d = Math.hypot(dx, dy), m = 48; if (d > m) { dx *= m / d; dy *= m / d; } joy.x = dx / m; joy.y = dy / m; jh.style.transform = `translate(${dx}px,${dy}px)`; }
  else if (e.pointerId === look.id) { const k = (tall ? 2.35 / vw : 2.9 / vh) * .62 * opt.sens; P.yaw -= (x - look.x) * k * (G.mode === 'cart' ? 0 : 1); if (G.mode === 'cart') P.lookX = clamp((P.lookX || 0) - (x - look.x) * k, -2.4, 2.4); P.pitch = clamp(P.pitch - (y - look.y) * k, -1.25, .9); look.x = x; look.y = y; P.lookT = 0; }
});
const end = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; joyHome(); } if (e.pointerId === look.id) look.id = null; };
stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end); addEventListener('touchend', unlock); document.addEventListener('gesturestart', e => e.preventDefault()); stage.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (!playing) return; const k = e.key.toLowerCase(); if (k === 'escape' && !$('panel').hidden) return closePanel(); if (k === 'b') return $('panel').hidden ? openShop() : closePanel(); if ($('panel').hidden) { keys.add(k); if (k.startsWith('arrow') || k === ' ') e.preventDefault(); G.ext.key?.(k); if (k === 'shift') G.run = true; } });
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys.delete(k); if (k === 'shift') G.run = false; }); addEventListener('blur', () => keys.clear());
function input() {
  let x = joy.x, y = joy.y; const h = k => keys.has(k); if (h('a')) x -= 1; if (h('d')) x += 1; if (h('w') || h('arrowup')) y -= 1; if (h('s') || h('arrowdown')) y += 1; if (h('arrowleft')) G.mode === 'cart' ? x -= 1 : P.turn = 1; if (h('arrowright')) G.mode === 'cart' ? x += 1 : P.turn = -1;
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return [x, y];
}
function closePanel() { $('panel').hidden = true; }
// Buttons act on touch-down. A phone sends no click while another finger (the walking thumb) is on the glass.
const tap = G.tap = (el, f) => { el.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); unlock(); f(); }); el.addEventListener('click', e => { if (!e.detail) f(); }); };
tap($('bShop'), () => openShop()); tap($('run'), () => { if (G.mode === 'walk') setRun(!G.run); }); function setRun(v) { G.run = v && !winded; idleRun = 0; } $('bClose').onclick = closePanel;
tap($('bMenu'), () => showMenu(true));

function collide(r) {
  P.x = clamp(P.x, LEFT + r + .15, W.right - r - .15); P.z = clamp(P.z, -W.len + r + .3, 7.9);
  for (const [a, b, c, d] of W.rects) { const x0 = a - r, x1 = c + r, z0 = b - r, z1 = d + r; if (P.x > x0 && P.x < x1 && P.z > z0 && P.z < z1) { const l = P.x - x0, rr = x1 - P.x, t = P.z - z0, bb = z1 - P.z, m = Math.min(l, rr, t, bb); if (m === l) P.x = x0; else if (m === rr) P.x = x1; else if (m === t) P.z = z0; else P.z = z1; G.hitWall = true; } }
  const far = G.mode === 'walk' && K.tool >= 3 ? 1.25 : 0; for (const [a, b, q] of W.rounds) { const dx = P.x - a, dz = P.z - b, d = Math.hypot(dx, dz), m = q + r + (far && dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw) > 0 ? far : 0); if (d < m && d > .01) { P.x = a + dx / d * m; P.z = b + dz / d * m; G.hitWall = true; } } // a roller needs room in front
}
G.collide = collide;
let stepT = 0, yaw0 = 0, winded = false, idleRun = 0, breath = 0, ring = -1;
function walk(dt) {
  P.turn = 0; const [ix, iy] = input(), push = Math.hypot(ix, iy), fwd = push > .55 && iy < .25; P.yaw += P.turn * dt * 2;
  // running drains stamina, everything else brings it back
  if (G.run && push < .3) { if ((idleRun += dt) > 2 && !keys.has('shift')) G.run = false; } else idleRun = 0;
  const run = G.run && fwd && !winded; G.stam = clamp(G.stam + (run ? -dt / K.stam : dt / (push > .3 ? 8 : 5)), 0, 1); if (G.stam <= 0) { winded = true; G.run = false; } if (winded && G.stam > .3) { winded = false; if (keys.has('shift')) G.run = true; }
  breath -= dt; if ((winded || (run && G.stam < .35)) && breath <= 0) { breath = winded ? .8 : .55; puff(winded ? 1 : .6); }
  if (tall && joy.id !== null) { const k = look.id === null ? Math.sign(ix) * Math.max(0, Math.abs(ix) - .18) * 1.9 : 0; P.jt = lerp(P.jt || 0, k, Math.min(1, dt * 8)); P.yaw -= P.jt * dt; } else P.jt = 0;
  const c = Math.cos(P.yaw), s = Math.sin(P.yaw), heavy = K.tool >= 3, sp = K.speed * (heavy ? .94 : 1) * (run ? heavy ? 1.72 : 1.78 : winded ? .85 : 1);
  const sx = P.jt ? ix * .45 : ix, tx = (sx * c + iy * s) * sp, tz = (-sx * s + iy * c) * sp, a = Math.min(1, dt * (run ? 5 : 9)); P.vx += (tx - P.vx) * a; P.vz += (tz - P.vz) * a; P.x += P.vx * dt; P.z += P.vz * dt; collide(P.r);
  P.sp = Math.hypot(P.vx, P.vz); stepT += P.sp * dt; if (stepT > (run ? 2.1 : 1.5)) { stepT = 0; sfx.step(run); }
  P.y = P.z > -4.6 ? 0 : groundY(P.x, P.z); const yr = (P.yaw - yaw0) / Math.max(dt, .001); yaw0 = P.yaw; P.rf = lerp(P.rf || 0, run && P.sp > K.speed ? 1 : 0, Math.min(1, dt * 5)); setWind(P.rf);
  rig.position.set(P.x, P.y, P.z); rig.rotation.y = P.yaw; V.update(dt, P.sp, P.pitch, yr, tall && P.fov); const f = P.fov + (heavy ? tall ? 3 : 7 : 0) + P.rf * (tall ? 8 : heavy ? 9 : 10); if (Math.abs(f - cam.fov) > .05) { cam.fov = f; cam.updateProjectionMatrix(); }
  const st = Math.min(1, P.sp / 4); neck.position.set(Math.sin(V.bob) * .012 * st, 1.66 + Math.sin(V.bob * 2) * (.02 + .026 * P.rf) * st - .02 * P.rf, 0); neck.rotation.set(0, 0, 0); cam.rotation.set(P.pitch, 0, 0); P.roll = Math.sin(V.bob) * .006 * P.rf;
}
G.hud = () => { hud(); runHud(); marker(); };
function runHud() { const b = $('run'), on = G.mode === 'walk'; b.hidden = !on; $('acts').classList.toggle('solo', !on); if (!on) return; const v = Math.round(G.stam * 100); if (v !== ring) { ring = v; $('stam').style.strokeDasharray = `${v} 100`; $('stam').style.opacity = v ? 1 : 0; } b.classList.toggle('on', G.run && !winded); b.classList.toggle('out', winded); $('vig').classList.toggle('tired', winded); }
G.input = input;

// ---------- frame
const vs = new THREE.Vector3(), buf = new THREE.Vector2(); let lastT = 0, saveT = 0, hudT = 0, shN = 1; const shP = new THREE.Vector3(0, -99, 0);
function tick(dt) {
  if (G.mode === 'cart') G.ext.drive(dt); else walk(dt);
  fullT -= dt; golfers(dt); B.update(dt, V.hand); collect(dt); deposit(dt); strays(dt); for (const f of G.hooks.update) f(dt); hints(dt);
  if (gainAcc > 0 && (gainT -= dt) <= 0) { const g = $('gain'); g.textContent = '+' + money(gainAcc); g.classList.remove('on'); void g.offsetWidth; g.classList.add('on'); gainAcc = 0; }
  saveT += dt; if (saveT > 8) { saveT = 0; save(snapshot()); }
}
G.tick = tick; G.info = renderer.info;
function render(dt) {
  if (P.shake > 0) { P.shake = Math.max(0, P.shake - dt * 2.4); cam.rotation.z = Math.sin(P.shake * 40) * .05 * P.shake; } else cam.rotation.z = playing && G.mode === 'walk' ? P.roll || 0 : 0;
  streaks.update(dt, playing && G.mode === 'walk' ? P.rf || 0 : 0, cam.aspect); W.update(dt, rig.position); cam.updateWorldMatrix(true, false); drawPeople(cam, Q.lvl > 1 ? .5 : 1); renderer.getDrawingBufferSize(buf); const U = B.U;
  U.uF.value = buf.y / 2 / Math.tan(cam.fov * Math.PI / 360); U.uMin.value = 2.7 * buf.y / vh; U.uSun.value.copy(W.sunDir).transformDirection(cam.matrixWorldInverse.copy(cam.matrixWorld).invert()); U.uSC.value.copy(W.sun.color).multiplyScalar(W.sun.intensity * .3); U.uAmb.value.copy(W.hemi.color).multiplyScalar(W.hemi.intensity * .33); U.fogColor.value.copy(scene.fog.color); U.fogNear.value = scene.fog.near; U.fogFar.value = scene.fog.far;
  // shadows are redrawn every second frame; every frame in the cart, after a jump, and when the detail changes
  if (shN++ & 1 || G.mode === 'cart' || !W.sun.shadow.map || shP.distanceToSquared(rig.position) > .25) { renderer.shadowMap.needsUpdate = true; shP.copy(rig.position); shN = 0; }
  renderer.render(scene, cam);
}
G.render = render;
// the speed display: how smoothly the last five seconds ran, for a screenshot
const spd = [], PIC = ['Full', 'High', 'Medium', 'Low', 'Lowest']; let spdT = 0, spdOn = false;
function speed(ms, live) {
  if (!live) { spdOn = false; return; } if (!spdOn) { spdOn = true; return; } // the first frame after a pause counts the pause too
  spd.push(ms); let sum = 0; for (let i = spd.length - 1; i >= 0; i--) { sum += spd[i]; if (sum > 5000) { spd.splice(0, i); break; } }
  if (!opt.fps || (spdT += ms) < 500) return; spdT = 0; const s = speed.now(); $('fpsN').textContent = s.avg; $('fpsL').textContent = `Slowest moments ${s.low}`; $('fpsP').textContent = `Picture ${PIC[Q.lvl].toLowerCase()}, ${renderer.domElement.width} × ${renderer.domElement.height}`;
}
speed.now = () => { const a = [...spd].sort((x, y) => y - x), k = Math.max(1, Math.round(a.length * .05)), m = l => l.reduce((x, y) => x + y, 0) / l.length; return { avg: Math.round(1000 / m(a)), low: Math.round(1000 / m(a.slice(0, k))) }; };
G.speed = speed;
function quality(ms) { // step detail down on slower phones
  Q.t += ms; if (++Q.n < 90 || opt.gfx !== 'auto') return; const a = Q.t / Q.n; Q.t = Q.n = 0; if (a < 23 || Q.lvl > 3 || G.noQ) return; Q.lvl++;
  if (Q.lvl === 1) Q.pr = Math.min(Q.pr, 1.5); else if (Q.lvl === 2) W.setQuality(0); else if (Q.lvl === 3) Q.pr = 1; else { W.sun.castShadow = false; } resize();
}
function frame(t) {
  requestAnimationFrame(frame); const raw = t - lastT, ms = Math.min(100, raw), dt = Math.min(.05, ms / 1000); lastT = t; if (G.hold || !ready) return;
  const over = !$('panel').hidden || !$('sheet').hidden, paused = over || (playing && G.busy);
  speed(raw, playing && !paused);
  if (playing && !paused) { tick(dt); marker(); quality(ms); if ((hudT += dt) > .08) { hudT = 0; hud(); runHud(); } }
  else if (!playing) { idle(dt); }
  if (!paused) render(dt);
}
// the start screen drifts through a few views of the range
let idleT = 0, shot = -1, seen = null; const SHOTS = [
  k => tall ? [[lerp(-8, -7.3, k), 1.75, 5.4], [lerp(-7.4, -8.2, k), -1.5, -30], 60] : [[lerp(-11, -6.5, k), 1.85, lerp(7, 6.6, k)], [lerp(4, 1, k), -1.5, -40], 54],
  k => [[lerp(-4, -8, k), groundY(-6, -18) + 1.5, lerp(-21, -17, k)], [lerp(-20, -14, k), 2, 3], 46],
  k => [[lerp(-16, -6, k), 11, lerp(-3, -14, k)], [-46, -9, -96], 54]];
function idle(dt) {
  idleT += dt; golfers(dt); B.update(dt, V.hand); const D = 15, n = Math.floor(idleT / D) % SHOTS.length, u = idleT % D; if (n !== shot) shot = n; $('fade').classList.toggle('on', u > D - .65);
  const [p, t, f] = SHOTS[n](u / D), dx = t[0] - p[0], dy = t[1] - p[1], dz = t[2] - p[2]; rig.position.set(...p); rig.rotation.y = Math.atan2(-dx, -dz); neck.position.set(0, 0, 0); neck.rotation.set(0, 0, 0); cam.rotation.set(Math.atan2(dy, Math.hypot(dx, dz)), 0, 0); if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); }
}
G.idle = (t) => { idleT = t; idle(0); };
function hideSelf(on) { if (on && !seen) { seen = new Map(); for (const o of [V.vm, ...rig.children]) if (o !== neck) { seen.set(o, o.visible); o.visible = false; } } else if (!on && seen) { for (const [o, v] of seen) o.visible = v; seen = null; resize(); } }

G.gearFill = () => { fillDirty = true; }; G.persist = () => save(snapshot(), true); install(G);

// ---------- menu and start
const setPlay = t => { $('bPlay').lastElementChild.textContent = t; }, line = () => `Day ${S.day}. ${money(S.cash)} in the till, ${S.stats.balls.toLocaleString('en-US')} balls picked up.`;
function away() { const ms = Date.now() - (S.t || Date.now()), r = ms > 0 && !G.busy && S.stats.golfers ? G.biz.away(ms) : null; if (r) { S.t = Date.now(); G.biz.awayCard(r); save(snapshot(), true); } } // what the manager earned while the game was closed
G.away = away;
function showMenu(on) { playing = !on; if (!on) away(); $('menu').hidden = !on; $('hud').hidden = on; hideSelf(on); if (on) { save(snapshot(), true); setPlay('Continue'); $('mtext').textContent = line(); setMotor(-1); } else { $('sheet').hidden = true; keep(); if (!S.told4) { S.told3 = S.told4 = 1; if (S.stats.balls > 30) hint('New in the shop: a Business tab with marketing, members, sponsors and more.', 8); } } if (on) setWind(0); }
const top = (() => { try { return window.self === window.top; } catch { return false; } })(), app = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone, ios = /iP(hone|ad|od)/.test(navigator.userAgent), touch = matchMedia('(pointer:coarse)').matches;
$('bPlay').onclick = () => { unlock(); if (!ready) return; if (top && touch && !app && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('portrait')).catch(() => { }); showMenu(false); };
$('mnav').onclick = e => { const g = e.target.dataset.go; if (!g) return; unlock(); if (g === 'set') settings(); else openShop(g === 'album' ? 'Album' : tab === 'Album' ? 'Gear' : tab); };
function applyOpt() { $('fps').hidden = !opt.fps; setSound(!!opt.sound); if (opt.gfx === 'high') { Q.pr = Math.min(devicePixelRatio || 1, 2.5); Q.lvl = 0; W.setQuality(1); } else if (opt.gfx === 'low') { Q.pr = 1; Q.lvl = 3; W.setQuality(0); } else if (Q.lvl > 2) { Q.pr = 1.5; Q.lvl = 1; W.setQuality(1); } resize(); }
function settings(msg) {
  const el = (t, x, c) => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; }, sh = $('sheet'), row = (t, d, ...r) => { const o = el('div', '', 'row'), k = el('div'); k.append(el('h2', t)); if (d) k.append(el('p', d)); o.append(k, ...r); return o; };
  const last = opt.fps && spd.length > 30 ? speed.now() : null, seg = (key, l) => { const o = el('div', '', 'seg'); for (const [v, t] of l) { const b = el('button', t, opt[key] === v ? 'on' : ''); b.onclick = () => { opt[key] = v; keepOpt(); applyOpt(); for (const c of o.children) c.className = c === b ? 'on' : ''; }; o.append(b); } return o; }, bt = (t, f, c = '') => { const b = el('button', t, 'btn ' + c); b.onclick = () => f(b); return b; };
  const hd = el('header'), x = $('bClose').cloneNode(true); x.id = 'sClose'; x.onclick = () => { sh.hidden = true; }; hd.append(el('h1', 'Settings'), x); const tx = el('textarea'); tx.placeholder = 'Paste a save code here'; tx.hidden = true; tx.setAttribute('aria-label', 'Save code'); let sure = false;
  sh.replaceChildren(hd, row('Sound', '', seg('sound', [[1, 'On'], [0, 'Off']])), row('Look speed', 'How fast the view turns with your thumb', seg('sens', [[.7, 'Slow'], [1, 'Normal'], [1.45, 'Fast']])), row('View', 'How much of the range you see at once', seg('view', [['close', 'Close'], ['wide', 'Wide'], ['max', 'Widest']])), row('Graphics', 'Auto lowers detail if your phone slows down', seg('gfx', [['auto', 'Auto'], ['high', 'High'], ['low', 'Low']])), row('Speed display', last ? `Last 5 seconds: ${last.avg} frames a second, slowest moments ${last.low}` : 'Shows how smoothly the game runs while you play. 60 is very smooth.', seg('fps', [[0, 'Off'], [1, 'On']])),
    row('Move your progress', msg || 'Copy a code here, then paste it on another phone or browser', bt('Copy code', async b => { const c = code(snapshot()); try { await navigator.clipboard.writeText(c); b.textContent = 'Copied'; } catch { tx.hidden = false; tx.value = c; tx.select(); b.textContent = 'Copy the text below'; } }), bt('Paste code', b => { if (tx.hidden || !tx.value.trim()) { tx.hidden = false; tx.value = ''; tx.focus(); b.textContent = 'Load it'; b.classList.add('on'); return; } const d = decode(tx.value); if (!d) { settings('That code did not work. Copy the whole code and try again.'); return; } if (G.mode === 'cart') G.ext.leave(); hideSelf(false); setup(d); save(snapshot(), true); hideSelf(true); $('mtext').textContent = line(); setPlay('Continue'); settings('Progress loaded.'); })), tx,
    row('Start over', 'Erases everything you have earned', bt('Erase progress', b => { if (!sure) { sure = true; b.textContent = 'Tap again to erase'; return; } if (G.mode === 'cart') G.ext.leave(); hideSelf(false); setup(null); save(snapshot(), true); showMenu(false); })));
  sh.hidden = false;
}
G.settings = settings;
document.addEventListener('visibilitychange', () => { pause(document.hidden); if (document.hidden && ready && playing) save(snapshot(), true); else if (!document.hidden && ready && playing) away(); }); addEventListener('pagehide', () => { if (ready && playing) save(snapshot(), true); });
addEventListener('resize', resize); new ResizeObserver(resize).observe(document.documentElement);

async function boot() {
  resize(); prog.cb = f => { $('lbar').style.transform = `scaleX(${f})`; }; await Promise.all([W.ready, crowd.ready]); W.relight();
  await Promise.race([document.fonts?.load('700 40px Geist') || 0, new Promise(r => setTimeout(r, 1500))]).catch(() => { });
  const local = loadLocal(), hot = window.claude?.hot; let data = local; const cloud = loadCloud();
  if (!local) data = await Promise.race([cloud, new Promise(r => setTimeout(() => r(null), 4000))]);
  setup(data); applyOpt(); hideSelf(true); idle(.01); ready = true; requestAnimationFrame(() => requestAnimationFrame(() => { $('cover').classList.add('off'); setTimeout(() => $('cover').remove(), 1600); })); const b = $('bPlay'); b.disabled = false; setPlay(data ? 'Continue' : 'Play'); $('mnav').hidden = false; if (data) $('mtext').textContent = line(); else if (top && ios && !app) $('mtext').textContent = 'For full screen, tap Share, then Add to Home Screen, and open it from there.';
  try { hot?.snapshot(() => (ready && playing && save(snapshot(), true), {})); } catch { }
  const c = await cloud; if (c && (!data || c.t > (data.t || 0) + 1000)) { if (!playing || S.stats.earned < 60) { const m = !playing; if (m) hideSelf(false); setup(c); if (m) { hideSelf(true); $('mtext').textContent = line(); setPlay('Continue'); } } else holdCloud(); }
}
if (top && 'serviceWorker' in navigator && location.protocol === 'https:' || location.search === '?sw') { const w = navigator.serviceWorker, had = w?.controller; w?.addEventListener('controllerchange', () => { if (had && !playing) location.reload(); }); w?.register(new URL('../sw.js', import.meta.url)).then(r => r.update()).catch(() => { }); } // a new version shows at once if the menu is still open
boot().catch(e => { console.error(e); setPlay('This device could not start the 3D view'); });
requestAnimationFrame(frame);
