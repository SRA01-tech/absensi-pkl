// Pengambilan data dashboard. Semua pemeriksaan hak akses tetap dilakukan di server.
const DashData = (() => {
  const hariCache = {}, fotoCache = {}, lapCache = {}, izinCache = {}, TTL = 60000;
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
  function izin(tgl, paksa) {
    const k = tgl || 'hari-ini', c = izinCache[k];
    if (!paksa && c && Date.now() - c.t < TTL) return Promise.resolve(c.d);
    return panggil('izinHarian', [tok, k]).then(d => { izinCache[k] = { t: Date.now(), d: d }; return d; });
  }
  function segarkan() { [hariCache, fotoCache, lapCache, izinCache].forEach(o => Object.keys(o).forEach(k => delete o[k])); }
  function setTitik(ref) { return panggil('setTitikGuru', [tok, ref]).then(r => { segarkan(); return r; }); }
  // Pencatatan izin/sakit. Setelah menulis, semua cache dibersihkan agar Rekap dan Laporan langsung memuat data baru.
  const daftarIzin = bulan => panggil('daftarIzin', [tok, bulan || '']);
  const catatIzin = o => panggil('catatIzin', [tok, o.nis, o.jenis, o.dari, o.sampai, o.ket]).then(r => { segarkan(); return r; });
  const batalIzin = (nis, tgl) => panggil('batalkanIzin', [tok, nis, tgl]).then(r => { segarkan(); return r; });
  // Pengaturan hari libur (menulis ke tab Libur lewat server); cache dibersihkan agar semua tampilan memuat data baru.
  const daftarLibur = bulan => panggil('daftarLibur', [tok, bulan || '']);
  const tambahLibur = o => panggil('tambahLibur', [tok, o.dari, o.sampai, o.ket, o.instansi || '']).then(r => { segarkan(); return r; });
  const hapusLibur = (tgl, instansi) => panggil('hapusLibur', [tok, tgl, instansi || '']).then(r => { segarkan(); return r; });
  return { hari, foto, setTitik, segarkan, izin, daftarIzin, catatIzin, batalIzin, daftarLibur, tambahLibur, hapusLibur, mingguan: (s, p) => laporan('laporanMingguan', s, p), bulanan: (b, p) => laporan('laporanBulanan', b, p) };
})();
