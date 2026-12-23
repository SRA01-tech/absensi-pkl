// Inti bersama: pemanggilan server, helper DOM, pergantian tampilan.
const $ = id => document.getElementById(id);
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
let tok = null;   // token sesi, hanya di memori

function api(fn, args) {
  return fetch(API, { method: 'POST', body: JSON.stringify({ fn: fn, args: args }) })
    .then(r => r.json())
    .then(r => { if (r.error) throw new Error(r.error); return r.data; });
}
// Meniru google.script.run agar alur siswa tidak perlu diubah.
const google = { script: { get run() {
  let ok = () => {}, bad = () => {};
  const p = new Proxy({}, { get: (_, k) => {
    if (k === 'withSuccessHandler') return f => { ok = f; return p; };
    if (k === 'withFailureHandler') return f => { bad = f; return p; };
    return (...a) => api(k, a).then(ok, bad);
  } });
  return p;
} } };

const busy = b => $('busy').hidden = !b;
function note(id, text, kind) { const e = $('m-' + id); e.textContent = text || ''; e.className = 'msg ' + (kind || ''); e.hidden = !text; }
function show(v) {
  ['login', 'home', 'cam'].forEach(x => $('v-' + x).hidden = x !== v);
  document.querySelector('main').hidden = v === 'dash' || v === 'login';
  $('v-dash').hidden = v !== 'dash';
}
function sesiHabis(m) { tok = null; if (typeof Dash !== 'undefined') Dash.reset(); show('login'); note('login', m); }
function dev() {
  try { let d = localStorage.getItem('dev'); if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random()); localStorage.setItem('dev', d); } return d; }
  catch (e) { return ''; }
}
function fail(e, where) {
  busy(false);
  const m = (e && e.message) || 'Terjadi kesalahan.';
  if (/Sesi habis/.test(m)) return sesiHabis(m);
  note(where, m);
}
