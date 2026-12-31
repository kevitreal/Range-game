// The business side: income that comes in by itself, marketing, the guest rating, the daily books and what happens while you are away.
import { CLUB, MERCH, PUTT, ADS, BOSS, MARKET } from './data.js';
import { clamp, rand } from './gfx.js';
import { sfx } from './sound.js';

const $ = id => document.getElementById(id), n0 = v => Math.round(v).toLocaleString('en-US'), usd = v => (v < 0 ? '−$' : '$') + n0(Math.abs(v));
const el = (t, x, c) => { const e = document.createElement(t); if (x !== undefined && x !== '') e.textContent = x; if (c) e.className = c; return e; };
export const IN = [['balls', 'Buckets of balls'], ['food', 'Food and drinks'], ['lesson', 'Lessons'], ['event', 'Event bonuses'], ['used', 'Used balls'], ['club', 'Members'], ['merch', 'Pro shop'], ['putt', 'Putting course'], ['ads', 'Sponsors'], ['early', 'Early birds'], ['tips', 'Tips']], OUT = [['mkt', 'Marketing'], ['pay', 'Salaries']];
export function business(G) {
  const S = () => G.S(), K = () => G.K(), Z = {}; G.biz = Z;
  const biz = () => { const s = S(); return s.biz || (s.biz = { mk: 0, paid: 0, members: 0, rate: K().rate, avg: 0, book: {} }); };
  Z.get = biz; Z.book = (c, v) => { const b = biz().book; b[c] = (b[c] || 0) + v; };
  Z.market = () => MARKET[biz().mk] || MARKET[0];
  // what comes in on a normal day without anyone lifting a finger
  const hours = () => G.ext.closeAt() - 8;
  Z.daily = () => { const k = K(), b = biz(), w = b.wetDay ? .8 : 1; return { club: Math.round(b.members) * CLUB[k.club][1], ads: ADS[k.ads], putt: Math.round(PUTT[k.putt] * hours() * 40 / 60 * w) }; };
  Z.perDay = () => Object.values(Z.daily()).reduce((a, b) => a + b, 0);
  let acc = {}, t = 0;
  Z.update = dt => {
    const k = K(); if (G.ext.closed()) return; if ((t += dt) < 8) return; const d = Z.daily(), f = t / (hours() * 40); t = 0; let sum = 0;
    for (const c in d) { acc[c] = (acc[c] || 0) + d[c] * f * (c === 'putt' && G.ext.wet() > .4 ? .35 : 1); const v = Math.floor(acc[c]); if (v > 0) { acc[c] -= v; sum += v; Z.book(c, v); } } if (sum) G.earn(sum, true, null);
  };
  // the pro shop sells to golfers on their way out
  Z.leaving = () => { const m = MERCH[K().merch]; if (Math.random() > m[0]) return; const v = Math.round(m[1] + (m[2] - m[1]) * Math.random() ** 1.7); G.earn(v, true, 'merch'); if (!S().sold) { S().sold = 1; G.hint(`First sale in the pro shop: $${v}. It keeps selling by itself.`, 6); } };
  Z.start = () => { acc = {}; t = 0; biz(); };
  Z.bought = id => { const b = biz(); if (id === 'club') { b.members = Math.max(b.members, [0, 9, 24, 55][K().club]); G.note('sale', `${n0(b.members)} members signed up today`, usd(b.members * CLUB[K().club][1]) + ' a day'); } };
  // marketing is paid each morning; a bigger plan during the day costs the difference
  Z.setMarket = l => { const b = biz(), s = S(), c = Math.max(0, MARKET[l][1] - b.paid); if (c > s.cash) { sfx.no(); return false; } if (c) { s.cash -= c; b.paid += c; Z.book('mkt', c); sfx.buy(); } b.mk = l; G.ext.replan(); return true; };
  // the end of the day: ratings, members, early birds, bills. Returns the lines for the day sheet
  Z.close = lost => {
    const s = S(), k = K(), b = biz(), day = { ...b.book }, pay = Math.min(k.wages, Math.max(0, Math.floor(s.cash))); s.cash -= pay; if (pay) day.pay = pay;
    b.rate = clamp(b.rate + (clamp(k.rate - Math.min(1.6, lost * .16), 1, 5) - b.rate) * .5, 1, 5);
    const cap = CLUB[k.club][0], was = b.members; if (cap) { const goal = cap * clamp((b.rate - 1.6) / 2.9, .2, 1); b.members = Math.round(b.members + (goal - b.members) * (goal > b.members ? .3 + .07 * b.mk : .25)); }
    const inc = IN.reduce((a, [c]) => a + (day[c] || 0), 0), out = OUT.reduce((a, [c]) => a + (day[c] || 0), 0); b.avg = b.avg ? b.avg * .5 + inc * .5 : inc; b.last = day; b.book = {}; b.paid = 0;
    let note = ''; while (b.mk && MARKET[b.mk][1] > s.cash) { b.mk--; note = b.mk ? `Marketing cut back to ${MARKET[b.mk][0].toLowerCase()}. Not enough cash.` : 'Marketing stopped. Not enough cash.'; } if (b.mk) { b.paid = MARKET[b.mk][1]; s.cash -= b.paid; Z.book('mkt', b.paid); }
    return { day, inc, out, rate: b.rate, joined: b.members - was, members: b.members, note };
  };
  // while the game is closed the manager keeps the place going
  Z.away = ms => {
    const k = K(), b = biz(), [cap, rate, wage] = BOSS[k.boss], h = Math.min(cap, ms / 3.6e6); if (!cap || h < .05) return null; const own = Z.perDay(), other = Math.max(0, (b.avg || S().stats.earned / S().day) - own), days = h * rate, a = Math.round(own * days), c = Math.round(other * days), cost = Math.min(a + c, Math.round(wage * days)); if (a + c - cost < 1) return null;
    return { h, full: ms / 3.6e6 > cap, own: a, range: c, cost, total: a + c - cost };
  };
  Z.awayCard = r => {
    G.earn(r.total, true, null); const m = Math.round(r.h * 60), d = $('day'), c = el('div', '', 'score'), dl = el('dl'); for (const [a, b] of [['Golfers and lessons', usd(r.range)], ...(r.own ? [['Members, sponsors, putting', usd(r.own)]] : []), ['Manager’s pay', usd(-r.cost)], ['Total', usd(r.total)]]) { const q = el('div', '', a === 'Total' ? 'sum' : ''); q.append(el('dt', a), el('dd', b)); dl.append(q); }
    c.append(el('h1', 'While you were away'), el('p', `Your manager ran the range for ${m >= 60 ? Math.floor(m / 60) + ' h ' : ''}${m % 60 ? m % 60 + ' min' : ''}${r.full ? ', the longest they can manage alone' : ''}.`.replace(' .', '.')), dl); const b = el('button', 'Back to the range', 'btn big'); b.onclick = () => { d.hidden = true; G.busy = false; }; d.replaceChildren(c, b); d.hidden = false; G.busy = true;
  };
  // the two cards at the top of the Business tab
  Z.cards = redraw => {
    const k = K(), b = biz(), s = S(), bk = b.book, d = Z.daily(), out = [];
    { const c = el('div', '', 'card books'), h = el('div', '', 'bh'), st = el('div', '', 'stars'), dl = el('dl'); st.style.setProperty('--p', b.rate / 5 * 100 + '%'); st.setAttribute('role', 'img'); st.setAttribute('aria-label', `Guest rating ${b.rate.toFixed(1)} out of 5`); h.append(el('h2', `Day ${s.day} so far`), st, el('b', b.rate.toFixed(1))); let inc = 0, cost = 0;
      const row = (a, v, q) => { const r = el('div', '', q); r.append(el('dt', a), el('dd', v)); dl.append(r); }; for (const [q, name] of IN) if (bk[q]) { inc += bk[q]; row(name, usd(bk[q])); } if (bk.mkt) { cost += bk.mkt; row('Marketing', usd(-bk.mkt)); } if (k.wages) { cost += k.wages; row('Salaries, paid tonight', usd(-k.wages)); } if (!dl.children.length) row('No sales yet today', ''); else row('Profit', usd(inc - cost), 'sum');
      const p = Z.perDay(); c.append(h, dl, el('p', p ? `${usd(p)} a day comes in by itself${k.club ? `, from ${n0(b.members)} members${d.ads || d.putt ? ' and more' : ''}` : ''}.` : 'Memberships, sponsors and a putting course bring in money by themselves.')); out.push(c); }
    { const c = el('div', '', 'card mkt'), sg = el('div', '', 'seg'); MARKET.forEach(([name, cost], i) => { const o = el('button', name, i === b.mk ? 'on' : ''); if (Math.max(0, cost - b.paid) > s.cash) o.classList.add('no'); o.append(el('small', cost ? '$' + n0(cost) : 'Free')); o.setAttribute('aria-pressed', i === b.mk); o.onclick = () => { if (i !== b.mk && Z.setMarket(i)) redraw(); }; sg.append(o); }); c.append(el('h2', 'Marketing'), el('p', MARKET[b.mk][5] + (b.mk ? ` Paid every morning.` : '')), sg); out.push(c); }
    return out;
  };
  return Z;
}
