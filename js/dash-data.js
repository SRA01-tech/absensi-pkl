// Pengambilan data dashboard. Semua pemeriksaan hak akses tetap dilakukan di server.
const DashData = (() => {
  const hariCache = {}, fotoCache = {}, lapCache = {}, TTL = 60000;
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
  function laporan(fn, param, paksa) {
    const k = fn + ':' + param, c = lapCache[k];
    if (!paksa && c && Date.now() - c.t < TTL) return Promise.resolve(c.d);
    return panggil(fn, [tok, param]).then(d => { lapCache[k] = { t: Date.now(), d: d }; return d; });
  }
  function segarkan() { [hariCache, fotoCache, lapCache].forEach(o => Object.keys(o).forEach(k => delete o[k])); }
  function setTitik(ref) { return panggil('setTitikGuru', [tok, ref]).then(r => { segarkan(); return r; }); }
  return { hari, foto, setTitik, segarkan, mingguan: (s, p) => laporan('laporanMingguan', s, p), bulanan: (b, p) => laporan('laporanBulanan', b, p) };
})();
