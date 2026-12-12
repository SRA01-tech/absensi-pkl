// Pengambilan data dashboard. Semua pemeriksaan hak akses tetap dilakukan di server.
const DashData = (() => {
  const hariCache = {}, fotoCache = {}, TTL = 60000;
  const panggil = (fn, args) => api(fn, args).catch(e => { if (/Sesi habis/.test(e.message)) sesiHabis(e.message); throw e; });

  function hari(tgl, paksa) {
    const k = tgl || 'hari-ini', c = hariCache[k];
    if (!paksa && c && Date.now() - c.t < TTL) return Promise.resolve(c.d);
    return panggil('dasbor', [tok, k]).then(d => { hariCache[k] = hariCache[d.tgl] = { t: Date.now(), d: d }; return d; });
  }
  function foto(ref) {
    if (fotoCache[ref]) return Promise.resolve(fotoCache[ref]);
    return panggil('fotoData', [tok, ref]).then(u => (fotoCache[ref] = u));
  }
  function segarkan() { [hariCache, fotoCache].forEach(o => Object.keys(o).forEach(k => delete o[k])); }
  function setTitik(ref) { return panggil('setTitikGuru', [tok, ref]).then(r => { segarkan(); return r; }); }
  return { hari, foto, setTitik, segarkan };
})();
