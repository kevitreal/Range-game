// Everything you can buy, and what it does.
export const SHOP = [
  { id: 'tool', tab: 'Gear', name: 'Picking tool', lv: [
    { n: 'Shag tube', c: 30, d: 'Press it over a ball and it pops up the tube. Twice as fast as bending down.' },
    { n: 'Scoop shovel', c: 90, d: 'Lifts up to five balls in one scoop, with more reach.' },
    { n: 'Push roller', c: 240, d: 'Walk behind it. Picks up every ball in a wide path.' },
    { n: 'Wide sweeper', c: 500, d: 'Two rollers side by side. Clears a path twice as wide.' }] },
  { id: 'carry', tab: 'Gear', name: 'Ball carrier', lv: [
    { n: 'Bucket', c: 20, d: 'Carry 40 balls instead of 15 in your pockets.' },
    { n: 'Bigger bucket', c: 90, d: 'Carry 90 balls.' },
    { n: 'Wire basket', c: 300, d: 'Carry 180 balls.' },
    { n: 'Double hopper', c: 600, d: 'Carry 320 balls.' }] },
  { id: 'shoes', tab: 'Gear', name: 'Work shoes', lv: [
    { n: 'Turf shoes', c: 45, d: 'Walk and run 15% faster, and run for longer.' }, { n: 'Trail runners', c: 160, d: 'Walk and run 30% faster, with more stamina.' }, { n: 'Pro caddie shoes', c: 350, d: '45% faster, and run almost twice as long.' }] },
  { id: 'cart', tab: 'Cart', name: 'Golf cart', lv: [{ n: 'Caged golf cart', c: 750, d: 'Twice walking speed and holds 500 balls. Grab balls from the seat as you pass. The cage stops stray shots.' }] },
  { id: 'att', tab: 'Cart', name: 'Cart picker', need: (u) => u.cart, needText: 'Needs the golf cart', lv: [
    { n: 'Single picker', c: 450, d: 'A roller on the front of the cart. Holds 800 balls.' }, { n: 'Three-gang picker', c: 1900, d: 'Three rollers side by side. Holds 1,500 balls.' }, { n: 'Five-gang picker', c: 6000, d: 'The full rig. Holds 2,600 balls.' }] },
  { id: 'drop', tab: 'Range', name: 'Drop-off station', need: (u) => (u.drop || 0) < 2 || u.land, needText: 'Needs a bigger range', lv: [
    { n: 'Drop-off at 55 yards', c: 250, d: 'Tip your balls in here. A pipe sends them back to the dispenser.' }, { n: 'Drop-off at 115 yards', c: 900, d: 'A second station, further out.' }, { n: 'Drop-off at 185 yards', c: 3200, d: 'A third station for the far end.' }] },
  { id: 'land', tab: 'Range', name: 'Range size', lv: [{ n: 'Buy the next field', c: 2800, d: 'A longer, wider range. Golfers hit further and there is room for more bays.' }, { n: 'Buy the back field', c: 9500, d: 'Full tour length, with a fourth target green.' }] },
  { id: 'hand', tab: 'Range', name: 'Range hand', lv: [{ n: 'Hire a range hand', c: 1600, d: 'Walks the grass all day picking up balls, and keeps going overnight.' }, { n: 'Hire a second hand', c: 4200, d: 'Two sets of hands are better than one.' }, { n: 'Hire a third hand', c: 9000, d: 'A full crew.' }] },
  { id: 'disp', tab: 'Range', name: 'Ball dispenser', lv: [
    { n: 'Medium dispenser', c: 60, d: 'Holds 300 balls. Comes with 150 new ones.' }, { n: 'Large dispenser', c: 280, d: 'Holds 600 balls. Comes with 300 new ones.' },
    { n: 'Twin-tank dispenser', c: 1100, d: 'Holds 1,000 balls. Comes with 400 new ones.' },
    { n: 'Ball silo', c: 3200, d: 'Holds 1,600 balls. Comes with 600 new ones.' }, { n: 'Double silo', c: 8000, d: 'Holds 2,400 balls. Comes with 800 new ones.' }] },
  { id: 'bays', tab: 'Range', name: 'Hitting bays', need: (u) => { const b = u.bays || 0; return b < 4 || (b === 4 ? u.land : u.roof); }, needText: 'Needs more land or a roof first', lv: [
    { n: 'Bays 5 and 6', c: 100, d: 'Two more golfers at a time.' }, { n: 'Bays 7 and 8', c: 340, d: 'Two more golfers at a time.' }, { n: 'Bays 9 and 10', c: 900, d: 'Two more golfers at a time.' }, { n: 'Bays 11 and 12', c: 1900, d: 'Two more golfers at a time.' },
    { n: 'Bays 13 to 16', c: 4500, d: 'Four more golfers at a time. Needs the next field.' }, { n: 'Second deck', c: 12000, d: 'Eight more bays upstairs. Needs covered bays.' }] },
  { id: 'mats', tab: 'Prices', name: 'Fresh hitting mats', lv: [{ n: 'Fresh hitting mats', c: 90, d: 'Golfers pay 20% more per bucket.' }] },
  { id: 'greens', tab: 'Prices', name: 'Target greens', lv: [{ n: 'Target greens', c: 320, d: 'Flags, greens and bunkers to aim at. Golfers pay 30% more.' }] },
  { id: 'washer', tab: 'Prices', name: 'Ball washer', lv: [{ n: 'Ball washer', c: 500, d: 'Clean, bright balls. Golfers pay 30% more.' }] },
  { id: 'roof', tab: 'Prices', name: 'Covered bays', lv: [{ n: 'Covered bays', c: 1400, d: 'Golfers pay 15% more and still come when it rains.' }] },
  { id: 'lights', tab: 'Prices', name: 'Floodlights', lv: [{ n: 'Floodlights', c: 1700, d: 'Stay open until 10:30 PM instead of 7 PM.' }] },
  { id: 'tracer', tab: 'Prices', name: 'Ball tracers', lv: [{ n: 'Ball tracers', c: 2400, d: 'Every shot draws a bright line in the sky, with a screen in each bay. Golfers pay 50% more.' }] },
  { id: 'course', tab: 'Prices', name: 'Deal with the course', lv: [
    { n: 'Handshake deal', c: 120, d: 'The course next door shanks more balls your way.' }, { n: 'Signed partnership', c: 550, d: 'Even more strays, and better ones.' }, { n: 'Tournament host', c: 2800, d: 'The rarest balls start to come over the net.' }] }
];
const at = (a, i) => a[Math.min(i || 0, a.length - 1)];
export function calc(u) {
  const s = {
    tool: u.tool || 0, cap: at([15, 40, 90, 180, 320], u.carry), speed: 4.4 * (1 + .15 * (u.shoes || 0)), stam: 6.5 + 1.8 * (u.shoes || 0),
    dispCap: at([150, 300, 600, 1000, 1600, 2400], u.disp), dispLevel: u.disp || 0,
    bays: at([4, 6, 8, 10, 12, 16, 24], u.bays), perDeck: 16, mats: !!u.mats, greens: !!u.greens, course: u.course || 0,
    right: at([28, 42, 60], u.land), len: at([150, 200, 240], u.land),
    drops: u.drop || 0, tracer: !!u.tracer, roof: !!u.roof, lights: !!u.lights, washer: !!u.washer
  };
  s.ball = 1 * (1 + (u.mats ? .2 : 0) + (u.greens ? .3 : 0) + (u.washer ? .3 : 0) + (u.roof ? .15 : 0) + (u.tracer ? .5 : 0));
  s.skill = Math.min(1, .05 + .028 * Object.values(u).reduce((a, b) => a + b, 0));
  return s;
}
export const TOOLS = [
  { reach: 1.5, gap: .4, n: 1 }, { reach: 1.75, gap: .2, n: 1 }, { reach: 2.1, gap: .42, n: 5 }, { w: 1.5, z0: .2, z1: 2.25 }, { w: 3, z0: .2, z1: 2.25 }];
