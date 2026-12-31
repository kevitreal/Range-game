// Progress: kept in this browser, and in the owner's private saved data when signed in.
const KEY = 'range-picker-save'; let db = null, doc = null, cloudOK = false, last = 0;
export function loadLocal() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
export async function loadCloud() {
  try {
    const c = window.claude; if (!c?.use) return null; const [d, u] = await Promise.all([c.use('db'), c.use('user')]); if (!d || !u) return null;
    const id = await u.id(); if (!id) return null; db = d; doc = d.doc('data/users/' + id + '/save');
    const s = await doc.get(); if (s.metadata?.fromCache) return null; cloudOK = true; const v = s.exists ? s.data() : null; return v?.json ? JSON.parse(v.json) : null;
  } catch { return null; }
}
export function save(o, force) {
  o.t = Date.now(); const j = JSON.stringify(o); try { localStorage.setItem(KEY, j); } catch { }
  if (cloudOK && (force || o.t - last > 45000)) { last = o.t; doc.set({ json: j, t: o.t }).catch(() => { }); }
}
export function holdCloud() { cloudOK = false; }
// Save codes carry progress between phones and browsers.
export const code = o => 'RP1.' + btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, '');
export function decode(t) { try { const m = /RP1\.([A-Za-z0-9+/]+)/.exec(t.replace(/\s+/g, '')), o = JSON.parse(decodeURIComponent(escape(atob(m[1])))); return o && o.v === 1 && o.up && typeof o.cash === 'number' ? o : null; } catch { return null; } }
let asked = false; export function keep() { if (asked) return; asked = true; try { navigator.storage?.persist?.().catch(() => { }); } catch { } } // ask the browser not to clear the save
