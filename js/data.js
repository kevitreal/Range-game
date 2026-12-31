// Everything you can buy, and what it does.
const L = (a, u, k) => a[Math.min(u[k] || 0, a.length - 1)];
export const SHOP = [
  { id: 'tool', tab: 'Gear', name: 'Picking tool', lv: [
    { n: 'Shag tube', c: 30, d: 'Press it over a ball and it pops up the tube. Twice as fast as bending down.' },
    { n: 'Scoop shovel', c: 90, d: 'Lifts up to six balls in one scoop, with more reach.' },
    { n: 'Push roller', c: 240, d: 'Walk or run behind it. Picks up every ball in a wide path.' },
    { n: 'Wide sweeper', c: 500, d: 'Two rollers side by side. Clears a path twice as wide.' }] },
  { id: 'carry', tab: 'Gear', name: 'Ball carrier', lv: [
    { n: 'Bucket', c: 20, d: 'Carry 60 balls instead of 25 in your pockets.' },
    { n: 'Bigger bucket', c: 90, d: 'Carry 120 balls.' },
    { n: 'Wire basket', c: 300, d: 'Carry 220 balls.' },
    { n: 'Double hopper', c: 600, d: 'Carry 380 balls.' }] },
  { id: 'shoes', tab: 'Gear', name: 'Work shoes', lv: [
    { n: 'Turf shoes', c: 45, d: 'Walk and run 15% faster, and run for longer.' }, { n: 'Trail runners', c: 160, d: 'Walk and run 30% faster, with more stamina.' }, { n: 'Pro caddie shoes', c: 350, d: '45% faster, and run almost twice as long.' }] },
  { id: 'cart', tab: 'Cart', name: 'Golf cart', lv: [{ n: 'Caged golf cart', c: 750, d: 'Twice walking speed and holds 500 balls. Grab balls from the seat as you pass. The cage stops stray shots.' }] },
  { id: 'att', tab: 'Cart', name: 'Cart picker', need: (u) => u.cart, needText: 'Needs the golf cart', lv: [
    { n: 'Single picker', c: 450, d: 'A roller on the front of the cart. Holds 800 balls.' }, { n: 'Three-gang picker', c: 1900, d: 'Three rollers side by side. Holds 1,500 balls.' }, { n: 'Five-gang picker', c: 6000, d: 'The full rig. Holds 2,600 balls.' }] },
  { id: 'drop', tab: 'Range', name: 'Drop-off', need: (u) => { const d = u.drop || 0, l = u.land || 0; return d < 4 || (d < 6 ? l > 0 : l > 1); }, needText: 'Needs a bigger range', lv: [
    { n: 'Drop-off at 55 yards', c: 80, d: 'Tip your balls in by the first big target. A buried pipe sends them back to the dispenser.' }, { n: 'Middle drop-off, 85 yards', c: 240, d: 'Right in the middle of the range, next to the 85 yard target.' },
    { n: 'Drop-off at 110 yards', c: 560, d: 'On the lake side, by the 110 yard target.' }, { n: 'Middle drop-off, 140 yards', c: 1200, d: 'Covers the far middle of the range.' },
    { n: 'Drop-off at 165 yards', c: 2400, d: 'For the new land on the right.' }, { n: 'Drop-off at 190 yards', c: 3400, d: 'For the far end of the new field.' }, { n: 'Drop-off at 225 yards', c: 5200, d: 'For the longest drives.' }] },
  { id: 'greens', tab: 'Range', name: 'Targets', lv: [
    { n: 'Target flags', c: 260, d: 'A green and a flag on every target. More shots gather there, and golfers pay 30% more.' }, { n: 'Ring targets', c: 1000, d: 'Taller flags and painted rings. Even more balls gather. Golfers pay 10% more.' }, { n: 'Points game', c: 3400, d: 'Rings that glow after dark. Golfers play for points, most shots go at a target, and they pay 20% more.' }] },
  { id: 'land', tab: 'Range', name: 'Range size', lv: [{ n: 'Buy the next field', c: 2800, d: 'A longer, wider range with two more targets and 600 more balls. Room for more bays.' }, { n: 'Buy the back field', c: 9500, d: 'Full tour length, one more target and 800 more balls.' }] },
  { id: 'disp', tab: 'Range', name: 'Ball dispenser', lv: [
    { n: 'Medium dispenser', c: 60, d: 'Holds 600 balls. Comes with 200 new ones.' }, { n: 'Large dispenser', c: 280, d: 'Holds 850 balls. Comes with 300 new ones.' },
    { n: 'Twin-tank dispenser', c: 1100, d: 'Holds 1,200 balls. Comes with 400 new ones.' },
    { n: 'Ball silo', c: 3200, d: 'Holds 1,800 balls. Comes with 600 new ones.' }, { n: 'Double silo', c: 8000, d: 'Holds 2,600 balls. Comes with 800 new ones.' }] },
  { id: 'washer', tab: 'Range', name: 'Ball washer', lv: [{ n: 'Ball washer', c: 500, d: 'Clean, bright balls. Golfers pay 30% more.' }] },
  { id: 'lights', tab: 'Range', name: 'Floodlights', lv: [{ n: 'Floodlights', c: 1700, d: 'Stay open until 10:30 PM instead of 7 PM.' }] },
  { id: 'course', tab: 'Range', name: 'Deal with the course', lv: [
    { n: 'Handshake deal', c: 120, d: 'The course next door shanks more balls your way.' }, { n: 'Signed partnership', c: 550, d: 'Even more strays, and better ones.' }, { n: 'Tournament host', c: 2800, d: 'The rarest balls start to come over the net.' }] },
  { id: 'hand', tab: 'Crew', name: 'Range hand', lv: [{ n: 'Hire a range hand', c: 1600, d: 'Walks the grass all day picking up balls, and keeps going overnight.' }, { n: 'Hire a second hand', c: 4200, d: 'Two sets of hands are better than one.' }, { n: 'Hire a third hand', c: 9000, d: 'A full crew.' }] },
  { id: 'robot', tab: 'Crew', name: 'Robot picker', lv: [
    { n: 'Robot picker', c: 950, d: 'Drives itself, drags a picker basket behind it, and empties it at the nearest drop-off.' }, { n: 'Three picker baskets', c: 2400, d: 'Drags three baskets at once. Holds three times as many balls.' },
    { n: 'Faster motor', c: 4200, d: 'Drives 60% faster and empties quicker.' }, { n: 'Second robot', c: 7500, d: 'Another robot with its own three baskets.' }] },
  { id: 'pro', tab: 'Crew', name: 'Golf lessons', lv: [
    { n: 'Lesson bay and golf pro', c: 700, d: 'Builds a lesson bay and hires a coach. $60 a lesson. Salary: $90 a day.' }, { n: 'Head pro', c: 2800, d: 'Adds a launch monitor. $140 a lesson. Salary: $200 a day.' }, { n: 'Tour coach', c: 7500, d: 'A famous name. $300 a lesson. Salary: $420 a day.' }] },
  { id: 'bays', tab: 'Bays', name: 'Hitting bays', need: (u) => { const b = u.bays || 0; return b < 2 || (b < 4 ? u.land : u.land && u.roof); }, needText: 'Needs more land or a roof first', lv: [
    { n: 'Bays 9 and 10', c: 160, d: 'Two more golfers at a time, each with a sofa behind.' }, { n: 'Bays 11 and 12', c: 480, d: 'Two more golfers at a time.' }, { n: 'Bays 13 and 14', c: 1100, d: 'Two more golfers at a time. Needs the next field.' }, { n: 'Bays 15 and 16', c: 2100, d: 'Two more golfers at a time.' },
    { n: 'Second deck', c: 5500, d: 'Eight more bays upstairs. Needs covered bays.' }, { n: 'Full second deck', c: 12000, d: 'Eight more bays upstairs, 32 in all.' }] },
  { id: 'bar', tab: 'Bays', name: 'Food and drink', lv: [
    { n: 'Vending machine', c: 130, d: 'Water, chips and candy behind the bays. Some golfers buy a snack while they play.' }, { n: 'Hot food vending', c: 420, d: 'Pizza slices and pretzels from a machine.' }, { n: 'Soda fountain', c: 950, d: 'Fountain sodas and slushies.' },
    { n: 'Beer taps', c: 2000, d: 'Draft beer and pitchers. Popular after work.' }, { n: 'Snack bar', c: 4400, d: 'A staffed counter with hot dogs and nachos.' }, { n: 'Grill menu', c: 8000, d: 'Adds cheeseburgers and wings.' }, { n: 'Full kitchen', c: 14000, d: 'Adds sliders, loaded fries and party platters.' }] },
  { id: 'roof', tab: 'Bays', name: 'Covered bays', lv: [{ n: 'Covered bays', c: 1400, d: 'A full roof with heaters and warm lights. Golfers pay 15% more and still come when it rains.' }] },
  { id: 'mats', tab: 'Bays', name: 'Fresh hitting mats', lv: [{ n: 'Fresh hitting mats', c: 90, d: 'Golfers pay 20% more per bucket.' }] },
  { id: 'tracer', tab: 'Bays', name: 'Ball tracers', lv: [{ n: 'Ball tracers', c: 2400, d: 'Every shot draws a bright line in the sky, with a screen in each bay. Golfers pay 50% more.' }] }
];
// What the bar sells: name, price, the food level it needs
export const MENU = [['Water', 2, 1], ['Chips', 3, 1], ['Candy bar', 3, 1], ['Pizza slice', 6, 2], ['Hot pretzel', 5, 2], ['Fountain soda', 4, 3], ['Slushie', 5, 3], ['Draft beer', 8, 4], ['Pitcher of beer', 19, 4], ['Hot dog', 9, 5], ['Nachos', 12, 5], ['Cheeseburger', 15, 6], ['Wings', 14, 6], ['Sliders', 16, 7], ['Loaded fries', 11, 7], ['Party platter', 48, 7]];
export const LESSON = [0, 60, 140, 300], SALARY = [0, 90, 200, 420];
export function calc(u) {
  const s = {
    tool: u.tool || 0, cap: L([25, 60, 120, 220, 380], u, 'carry'), speed: 4.4 * (1 + .15 * (u.shoes || 0)), stam: 9 + 2 * (u.shoes || 0),
    dispCap: L([400, 600, 850, 1200, 1800, 2600], u, 'disp'), dispLevel: u.disp || 0,
    bays: L([8, 10, 12, 14, 16, 24, 32], u, 'bays'), perDeck: 16, mats: !!u.mats, greens: u.greens || 0, course: u.course || 0,
    land: u.land || 0, right: L([44, 60, 78], u, 'land'), len: L([150, 200, 240], u, 'land'),
    drops: u.drop || 0, tracer: !!u.tracer, roof: !!u.roof, lights: !!u.lights, washer: !!u.washer, bar: u.bar || 0, pro: u.pro || 0, robot: u.robot || 0
  };
  s.ball = 1 + (u.mats ? .2 : 0) + [0, .3, .4, .6][s.greens] + (u.washer ? .3 : 0) + (u.roof ? .15 : 0) + (u.tracer ? .5 : 0);
  s.aim = [.42, .60, .74, .86][s.greens]; // share of shots played at a target
  s.skill = Math.min(1, .05 + .02 * Object.values(u).reduce((a, b) => a + b, 0) + .04 * s.pro);
  return s;
}
export const TOOLS = [
  { reach: 1.7, gap: .28, n: 1 }, { reach: 1.9, gap: .15, n: 1 }, { reach: 2.2, gap: .38, n: 6 }, { w: 1.5, z0: .2, z1: 2.25 }, { w: 3, z0: .2, z1: 2.25 }];
