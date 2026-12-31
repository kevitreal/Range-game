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
  { id: 'cart', tab: 'Gear', name: 'Golf cart', lv: [{ n: 'Caged golf cart', c: 750, d: 'Twice walking speed and holds 500 balls. Grab balls from the seat as you pass. The cage stops stray shots.' }] },
  { id: 'motor', tab: 'Gear', name: 'Cart motor', need: (u) => u.cart, needText: 'Needs the golf cart', lv: [
    { n: 'Tuned motor', c: 550, d: 'Top speed goes from 19 to 24 mph, and it pulls away faster.' }, { n: 'Sport motor', c: 1700, d: '29 mph. Crosses the whole range in seconds.' }, { n: 'Lithium race motor', c: 4200, d: '34 mph with instant pull. Hold on.' }] },
  { id: 'att', tab: 'Gear', name: 'Cart picker', need: (u) => u.cart, needText: 'Needs the golf cart', lv: [
    { n: 'Single picker', c: 450, d: 'A roller on the front of the cart. Holds 800 balls.' }, { n: 'Three-gang picker', c: 1900, d: 'Three rollers side by side. Holds 1,500 balls.' }, { n: 'Five-gang picker', c: 6000, d: 'The full rig. Holds 2,600 balls.' }] },
  { id: 'drop', tab: 'Range', name: 'Drop-off', need: (u) => { const d = u.drop || 0, l = u.land || 0; return d < 4 || (d < 6 ? l > 0 : l > 1); }, needText: 'Needs a bigger range', lv: [
    { n: 'Drop-off at 55 yards', c: 80, d: 'Tip your balls in by the first big target. A buried pipe sends them back to the dispenser.' }, { n: 'Middle drop-off, 85 yards', c: 240, d: 'Right in the middle of the range, next to the 85 yard target.' },
    { n: 'Drop-off at 110 yards', c: 560, d: 'On the lake side, by the 110 yard target.' }, { n: 'Middle drop-off, 140 yards', c: 1200, d: 'Covers the far middle of the range.' },
    { n: 'Drop-off at 165 yards', c: 2400, d: 'For the new land on the right.' }, { n: 'Drop-off at 190 yards', c: 3400, d: 'For the far end of the new field.' }, { n: 'Drop-off at 225 yards', c: 5200, d: 'For the longest drives.' }] },
  { id: 'greens', tab: 'Range', name: 'Targets', lv: [
    { n: 'Target flags', c: 260, d: 'A green and a flag on every target. More shots gather there, and golfers pay 30% more.' }, { n: 'Ring targets', c: 1000, d: 'Taller flags and painted rings. Even more balls gather. Golfers pay 10% more.' }, { n: 'Points game', c: 3400, d: 'Rings that glow after dark. Golfers play for points, most shots go at a target, and they pay 20% more.' }] },
  { id: 'land', tab: 'Range', name: 'Range size', lv: [{ n: 'Buy the next field', c: 2800, d: 'A longer, wider range with two more targets and 400 more balls. Room for more bays.' }, { n: 'Buy the back field', c: 9500, d: 'Full tour length, one more target and 500 more balls.' }] },
  { id: 'disp', tab: 'Range', name: 'Ball dispenser', lv: [
    { n: 'Medium dispenser', c: 60, d: 'Holds 600 balls. Comes with 120 new ones.' }, { n: 'Large dispenser', c: 280, d: 'Holds 850 balls. Comes with 200 new ones.' },
    { n: 'Twin-tank dispenser', c: 1100, d: 'Holds 1,200 balls. Comes with 300 new ones.' },
    { n: 'Ball silo', c: 3200, d: 'Holds 1,800 balls. Comes with 450 new ones.' }, { n: 'Double silo', c: 8000, d: 'Holds 2,600 balls. Comes with 600 new ones.' }] },
  { id: 'washer', tab: 'Range', name: 'Ball washer', lv: [{ n: 'Ball washer', c: 500, d: 'Clean, bright balls. Golfers pay 30% more.' }] },
  { id: 'lights', tab: 'Range', name: 'Floodlights', lv: [{ n: 'Floodlights', c: 1700, d: 'Stay open until 10:30 PM instead of 7 PM.' }] },
  { id: 'course', tab: 'Range', name: 'Deal with the course', lv: [
    { n: 'Handshake deal', c: 120, d: 'The course next door shanks more balls your way.' }, { n: 'Signed partnership', c: 550, d: 'Even more strays, and better ones.' }, { n: 'Tournament host', c: 2800, d: 'The rarest balls start to come over the net.' }] },
  { id: 'hand', tab: 'Crew', name: 'Range hand', lv: [{ n: 'Hire a range hand', c: 1600, d: 'Walks the grass all day picking up balls, and keeps going overnight.' }, { n: 'Hire a second hand', c: 4200, d: 'Two sets of hands are better than one.' }, { n: 'Hire a third hand', c: 9000, d: 'A full crew.' }] },
  { id: 'robot', tab: 'Crew', name: 'Robot picker', lv: [
    { n: 'Robot picker', c: 1250, d: 'Drives itself, drags a picker basket behind it, and empties it at the nearest drop-off.' }, { n: 'Three picker baskets', c: 2900, d: 'Drags three baskets at once. Holds three times as many balls.' },
    { n: 'Faster robot motor', c: 4900, d: 'Drives 60% faster and empties quicker.' }, { n: 'Second robot', c: 8800, d: 'Another robot with its own three baskets.' }] },
  { id: 'pro', tab: 'Crew', name: 'Golf lessons', lv: [
    { n: 'Lesson bay and golf pro', c: 700, d: 'Builds a lesson bay and hires a coach. $60 a lesson. Salary: $90 a day.' }, { n: 'Head pro', c: 2800, d: 'Adds a launch monitor. $140 a lesson. Salary: $200 a day.' }, { n: 'Tour coach', c: 7500, d: 'A famous name. $300 a lesson. Salary: $420 a day.' }] },
  { id: 'pro2', tab: 'Crew', name: 'Second coach', need: (u) => u.pro, needText: 'Needs the first lesson bay', lv: [{ n: 'Second coach bay', c: 2600, d: 'Another lesson bay next to the first, with its own coach. Same price per lesson and same salary as your first coach.' }] },
  { id: 'bays', tab: 'Bays', name: 'Hitting bays', need: (u) => (u.bays || 0) < 2 || u.land, needText: 'Needs the next field', lv: [
    { n: 'Bays 9 and 10', c: 160, d: 'Two more golfers at a time, each with a sofa behind.' }, { n: 'Bays 11 and 12', c: 480, d: 'Two more golfers at a time.' }, { n: 'Bays 13 and 14', c: 1100, d: 'Two more golfers at a time. Needs the next field.' }, { n: 'Bays 15 and 16', c: 2100, d: 'Two more golfers at a time. The ground floor is full after this.' }] },
  { id: 'floor', tab: 'Bays', name: 'Second floor', need: (u) => u.floor ? u.land : u.roof, needText: 'Needs covered bays', lv: [
    { n: 'Second floor', c: 4800, d: 'Eight more bays upstairs, with sofas and the best view of the lake. Needs covered bays.' }, { n: 'Full second floor', c: 9800, d: 'A bay upstairs above every bay on the ground floor, up to 32 in all.' }] },
  { id: 'bar', tab: 'Bays', name: 'Food and drink', lv: [
    { n: 'Vending machine', c: 130, d: 'Water, chips and candy behind the bays. Some golfers buy a snack while they play.' }, { n: 'Hot food vending', c: 420, d: 'Pizza slices and pretzels from a machine.' }, { n: 'Soda fountain', c: 950, d: 'Fountain sodas and slushies.' },
    { n: 'Beer taps', c: 2000, d: 'Draft beer and pitchers. Popular after work.' }, { n: 'Snack bar', c: 4400, d: 'A staffed counter with hot dogs and nachos.' }, { n: 'Grill menu', c: 8000, d: 'Adds cheeseburgers and wings.' }, { n: 'Full kitchen', c: 14000, d: 'Adds sliders, loaded fries and party platters.' }] },
  { id: 'roof', tab: 'Bays', name: 'Covered bays', lv: [{ n: 'Covered bays', c: 1400, d: 'A roof over the lounge and the golfers, with heaters and warm lights. Golfers pay 15% more and still come when it rains.' }] },
  { id: 'mats', tab: 'Bays', name: 'Fresh hitting mats', lv: [{ n: 'Fresh hitting mats', c: 90, d: 'Golfers pay 20% more per bucket.' }] },
  { id: 'tracer', tab: 'Bays', name: 'Shot tracing', lv: [{ n: 'Tracer screens and cameras', c: 2400, d: 'A camera and a screen in every bay. The screen shows the flight and distance of each shot. Golfers pay 50% more.' },
    { n: 'Stray finder', c: 3200, d: 'The cameras also follow every stray ball from the course and mark where it lies, with the distance.' }] },
  // money that comes in without picking up balls
  { id: 'club', tab: 'Business', name: 'Memberships', lv: [
    { n: 'Membership desk', c: 380, d: 'Up to 40 members, who each pay $4 a day. A better rating fills the list faster.' }, { n: 'Gold membership', c: 2200, d: 'Up to 100 members at $6 a day each.' }, { n: 'Country club', c: 8000, d: 'Up to 220 members at $9 a day each.' }] },
  { id: 'merch', tab: 'Business', name: 'Pro shop', lv: [
    { n: 'Gloves and caps', c: 260, d: 'Some golfers buy something from the pro shop on their way out.' }, { n: 'Club rental and demos', c: 1500, d: 'Golfers rent clubs and try new ones. $18 to $60 a sale.' }, { n: 'Full pro shop', c: 5200, d: 'Shoes, bags and drivers. $35 to $110 a sale.' }, { n: 'Club fitting studio', c: 11500, d: 'Custom fitted clubs. $60 to $260 a sale.' }] },
  { id: 'putt', tab: 'Business', name: 'Putting course', lv: [
    { n: 'Putting green by the lake', c: 1400, d: 'Nine holes beside the water. People pay to play all day, and you never pick up a ball.' }, { n: '18-hole putting course', c: 5200, d: 'Bigger groups, lights and more players at once. Earns three times as much.' }] },
  { id: 'ads', tab: 'Business', name: 'Sponsors', lv: [
    { n: 'Sponsor banners', c: 700, d: 'Local companies pay $90 a day to hang banners on your nets.' }, { n: 'Season sponsors', c: 2600, d: 'More banners and better deals. $260 a day.' }, { n: 'Naming rights', c: 9000, d: 'A big name over the bays. $800 a day.' }] },
  { id: 'boss', tab: 'Business', name: 'Manager', lv: [
    { n: 'Assistant manager', c: 900, d: 'Keeps the range earning for up to 3 hours after you close the game. Salary: $50 a day.' }, { n: 'General manager', c: 3800, d: 'Up to 8 hours while you are away, and earns more. Salary: $140 a day.' }, { n: 'Management team', c: 10000, d: 'Up to 24 hours while you are away, at the best rate. Salary: $300 a day.' }] }
];
// members allowed and what each pays a day; pro shop chance and prices; putting income a minute; sponsors a day; manager hours, share of a normal day earned per hour away, and salary
export const CLUB = [[0, 0], [40, 4], [100, 6], [220, 9]], MERCH = [[0, 0, 0], [.38, 12, 28], [.5, 18, 60], [.58, 35, 110], [.62, 60, 260]], PUTT = [0, 34, 105], ADS = [0, 90, 260, 800], BOSS = [[0, 0, 0], [3, .2, 50], [8, .27, 140], [24, .3, 300]];
// marketing: name, cost a day, time between events, golfer arrivals, size of the event bonus
export const MARKET = [['Off', 0, 1, 1, 1, 'Word of mouth only. About one event a day.'], ['Flyers', 60, .6, .9, 1.1, 'One or two events a day, and members join faster.'], ['Radio', 180, .38, .8, 1.3, 'About two events a day, with bigger bonuses. Weddings start to call.'], ['Online', 450, .22, .7, 1.6, 'About three events a day and a steady stream of golfers.'], ['TV', 1000, .12, .6, 2.2, 'One event after another, with the biggest bonuses.']];
// What the bar sells: name, price, the food level it needs
export const MENU = [['Water', 2, 1], ['Chips', 3, 1], ['Candy bar', 3, 1], ['Pizza slice', 6, 2], ['Hot pretzel', 5, 2], ['Fountain soda', 4, 3], ['Slushie', 5, 3], ['Draft beer', 8, 4], ['Pitcher of beer', 19, 4], ['Hot dog', 9, 5], ['Nachos', 12, 5], ['Cheeseburger', 15, 6], ['Wings', 14, 6], ['Sliders', 16, 7], ['Loaded fries', 11, 7], ['Party platter', 48, 7]];
export const LESSON = [0, 60, 140, 300], SALARY = [0, 90, 200, 420];
export function calc(u) {
  const s = {
    tool: u.tool || 0, cap: L([25, 60, 120, 220, 380], u, 'carry'), speed: 4.4 * (1 + .15 * (u.shoes || 0)), stam: 9 + 2 * (u.shoes || 0),
    dispCap: L([400, 600, 850, 1200, 1800, 2600], u, 'disp'), dispLevel: u.disp || 0,
    perDeck: 16, ground: L([8, 10, 12, 14, 16], u, 'bays'), motor: u.motor || 0, mats: !!u.mats, greens: u.greens || 0, course: u.course || 0,
    land: u.land || 0, right: L([44, 60, 78], u, 'land'), len: L([150, 200, 240], u, 'land'),
    drops: u.drop || 0, tracer: u.tracer || 0, roof: !!u.roof, lights: !!u.lights, washer: !!u.washer, bar: u.bar || 0, pro: u.pro || 0, pros: u.pro ? 1 + (u.pro2 || 0) : 0, robot: u.robot || 0
  };
  // bays 0 to 15 are on the ground, 16 to 31 upstairs above them; the stairs are at the right-hand end, so the upper floor starts there
  s.upper = Math.min(s.ground, [0, 8, 16][u.floor || 0]); s.list = []; for (let i = 0; i < s.ground; i++) s.list.push(i); for (let i = s.ground - s.upper; i < s.ground; i++) s.list.push(s.perDeck + i); s.bays = s.list.length;
  s.club = u.club || 0; s.merch = u.merch || 0; s.putt = u.putt || 0; s.ads = u.ads || 0; s.boss = u.boss || 0;
  // guest rating out of 5 before any bad days
  s.rate = Math.min(5, 2.6 + (u.mats ? .2 : 0) + .12 * s.greens + (u.washer ? .2 : 0) + (u.roof ? .3 : 0) + .15 * s.tracer + .09 * s.bar + .1 * s.pro + (u.floor ? .15 : 0) + (u.lights ? .15 : 0) + .1 * s.putt + .06 * s.merch);
  s.wages = SALARY[s.pro] * s.pros + BOSS[s.boss][2];
  s.ball = .9 + (u.mats ? .2 : 0) + [0, .3, .4, .6][s.greens] + (u.washer ? .3 : 0) + (u.roof ? .15 : 0) + (u.tracer ? .5 : 0);
  s.aim = [.42, .60, .74, .86][s.greens]; // share of shots played at a target
  s.skill = Math.min(1, .05 + .02 * Object.values(u).reduce((a, b) => a + b, 0) + .04 * s.pro);
  return s;
}
export const TOOLS = [
  { reach: 1.7, gap: .28, n: 1 }, { reach: 1.9, gap: .15, n: 1 }, { reach: 2.2, gap: .38, n: 6 }, { w: 1.5, z0: .2, z1: 2.25 }, { w: 3, z0: .2, z1: 2.25 }];
