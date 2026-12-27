// Pengambilan data dashboard siswa. Semua data dibatasi server pada NIS dari sesi login.
const SiswaData = (() => {
  const rc = {}, fc = {};
  let pemilik = null;
  const bersih = () => { [rc, fc].forEach(o => Object.keys(o).forEach(k => delete o[k])); };
  // Data pengguna sebelumnya tidak boleh terbawa ketika sesi berganti pada perangkat yang sama.
  const cek = () => { if (tok !== pemilik) { bersih(); pemilik = tok; } };
  const panggil = (fn, args) => api(fn, args).catch(e => { if (/Sesi habis/.test(e.message)) sesiHabis(e.message); throw e; });

  function ringkas(bulan, paksa) {
    cek(); const k = bulan || 'ini', c = rc[k];
    if (!paksa && c && Date.now() - c.t < 60000) return Promise.resolve(c.d);
    return panggil('siswaRingkas', [tok, bulan || '']).then(d => { rc[k] = rc[d.bulan] = { t: Date.now(), d: d }; return d; });
  }
  function foto(tgl, jenis) {
    cek(); const k = tgl + '|' + jenis;
    return fc[k] ? Promise.resolve(fc[k]) : panggil('fotoSaya', [tok, tgl, jenis]).then(r => (fc[k] = r));
  }
  return { ringkas, foto, bersih };
})();
