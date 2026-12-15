// Halaman Laporan: Mingguan dan Bulanan (hanya-baca). PDF dibuat lewat dialog cetak browser.
(() => {
  const KODE = {
    H: { label: 'Lengkap', cls: 'st-lengkap' }, M: { label: 'Masuk saja', cls: 'st-masuk' }, T: { label: 'Tidak ada absensi', cls: 'st-tidak' },
    I: { label: 'Izin', cls: 'st-izin' }, S: { label: 'Sakit', cls: 'st-izin' }, A: { label: 'Perlu diperiksa', cls: 'st-anomali' },
    W: { label: 'Menunggu', cls: 'st-tunggu' }, L: { label: 'Libur', cls: 'st-libur' }, X: { label: 'Di luar periode PKL', cls: 'st-luar' }
  };
  const HARI3 = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const IKON_KODE = { H: 'centang2', M: 'centang', T: 'tutup', A: 'waspada' }, HURUF = { I: 'I', S: 'S', L: 'L', W: '…', X: '–' };
  const tombol = (cls, teks, ik) => { const b = el('button', 'd-btn ' + cls); b.type = 'button'; if (ik) b.append(Dash.ikon(ik, 18)); if (teks) b.append(document.createTextNode(teks)); return b; };
  const hitung = h => { const c = { H: 0, M: 0, T: 0, I: 0, S: 0, A: 0, W: 0, L: 0, X: 0 }; h.forEach(x => c[x[0]]++); return c; };
  const persen = (a, b) => b ? Math.round(a * 100 / b) + '%' : '-';
  const tglPanjang = t => Dash.fmt(t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  function detail(s, d, i) {
    const [k, jm, jp, info] = s.h[i], tgl = d.hari[i], { badan } = Dash.sheet.buka(s.nama, tglPanjang(tgl));
    const baris = (a, b) => { const r = el('div', 'd-baris'); r.append(el('span', '', a), typeof b === 'string' ? el('strong', '', b) : b); badan.append(r); };
    baris('Status', el('span', 'd-lencana ' + KODE[k].cls, KODE[k].label)); baris('Instansi', s.instansi);
    if (k === 'H' || k === 'M' || k === 'A') { baris('Absen masuk', jm || 'Tidak ada'); baris('Absen pulang', jp || 'Tidak ada'); }
    const ket = info || (k === 'L' && d.libur[tgl]) || (k === 'W' ? 'Hari ini belum berakhir, belum dihitung sebagai tidak hadir.' : '');
    if (ket) baris('Keterangan', ket);
  }

  // ---- kartu mingguan (acuan: kotak hari per siswa)
  function kartuMinggu(s, d) {
    const c = hitung(s.h), kb = c.A ? 'A' : c.T ? 'T' : c.M ? 'M' : c.H ? 'H' : (c.I + c.S) ? 'I' : c.W ? 'W' : 'L';
    const LB = { A: 'Perlu diperiksa', T: 'Ada yang tidak absen', M: 'Belum lengkap', H: 'Lengkap', I: 'Izin/Sakit', W: 'Menunggu', L: 'Libur' };
    const k = el('article', 'd-kartu ' + KODE[kb].cls), kepala = el('div', 'd-kartu-kepala'), kiri = el('div'), meta = el('p', 'd-meta');
    if (s.kelas) meta.append(el('span', '', s.kelas)); meta.append(el('span', '', s.instansi));
    kiri.append(el('h3', 'd-nama', s.nama), meta); kepala.append(kiri, el('span', 'd-lencana ' + KODE[kb].cls, LB[kb]));
    const strip = el('div', 'd-minggu');
    s.h.forEach((x, i) => {
      const b = el('button', 'd-hr ' + KODE[x[0]].cls); b.type = 'button';
      b.setAttribute('aria-label', Dash.fmt(d.hari[i], { weekday: 'long', day: 'numeric', month: 'long' }) + ': ' + KODE[x[0]].label);
      const isi = el('span', 'd-hr-isi'); if (IKON_KODE[x[0]]) isi.append(Dash.ikon(IKON_KODE[x[0]], 16)); else isi.textContent = HURUF[x[0]];
      b.append(el('span', '', HARI3[Dash.hariKe(d.hari[i])]), isi); b.onclick = () => detail(s, d, i); strip.append(b);
    });
    const bag = []; if (c.H) bag.push(c.H + ' hari absensi lengkap'); if (c.M) bag.push(c.M + ' belum pulang'); if (c.T) bag.push(c.T + ' tanpa absen');
    if (c.I + c.S) bag.push((c.I + c.S) + ' izin/sakit'); if (c.A) bag.push(c.A + ' perlu diperiksa');
    k.append(kepala, strip, el('p', 'd-ringkas-teks', bag.join(', ') || 'Belum ada hari yang dievaluasi pada minggu ini.'));
    return k;
  }

  // ---- kartu bulanan (acuan: kalender kehadiran pribadi)
  function kartuBulan(s, d) {
    const c = hitung(s.h), ef = c.H + c.M + c.T + c.A, k = el('article', 'd-kartu d-kal-kartu'), kepala = el('div', 'd-kartu-kepala'), kiri = el('div'), meta = el('p', 'd-meta');
    if (s.kelas) meta.append(el('span', '', s.kelas)); meta.append(el('span', '', s.instansi));
    kiri.append(el('h3', 'd-nama', s.nama), meta);
    kepala.append(kiri, el('span', 'd-lencana st-lengkap', ef ? persen(c.H, ef) + ' lengkap' : 'Belum ada data'));
    const kal = el('div', 'd-kal'); HARI3.forEach(h => kal.append(el('span', 'd-kal-h', h)));
    for (let i = 0; i < Dash.hariKe(d.hari[0]); i++) kal.append(el('span', 'd-sel kosong'));
    s.h.forEach((x, i) => {
      const b = el('button', 'd-sel ' + KODE[x[0]].cls); b.type = 'button';
      b.setAttribute('aria-label', Dash.fmt(d.hari[i], { day: 'numeric', month: 'long' }) + ': ' + KODE[x[0]].label);
      b.append(el('span', 'd-sel-tgl', String(i + 1)), el('span', 'd-sel-kode', 'WX'.includes(x[0]) ? '' : x[0])); b.onclick = () => detail(s, d, i); kal.append(b);
    });
    const leg = el('div', 'd-leg'); ['H', 'M', 'T', 'I', 'S', 'A', 'L'].filter(x => c[x]).forEach(x => { const l = el('span', KODE[x].cls); l.append(el('i', 'd-titik'), document.createTextNode(x + ' ' + KODE[x].label)); leg.append(l); });
    const stat = (arr, cls) => { const g = el('div', 'd-stat-grid ' + (cls || '')); arr.forEach(([a, b]) => { const e = el('div', 'd-stat'); e.append(el('strong', '', String(a)), el('span', '', b)); g.append(e); }); return g; };
    k.append(kepala, el('p', 'd-kal-judul', 'Kalender kehadiran, ' + Dash.fmt(d.hari[0], { month: 'long', year: 'numeric' })), kal, leg,
      stat([[ef, 'Hari efektif'], [c.H, 'Lengkap'], [c.M, 'Masuk saja'], [c.T, 'Tidak ada'], [c.I + c.S, 'Izin/Sakit']]),
      stat([[persen(c.H + c.M, ef), 'Absen masuk'], [persen(c.H + c.A, ef), 'Absen pulang'], [persen(c.H, ef), 'Absen lengkap']], 'tiga'));
    return k;
  }

  // ---- kerangka bersama (mingguan dan bulanan)
  function halaman(wadah, o) {
    const S = { kunci: o.awal(), data: null, cari: '', n: o.ukuran, semua: false, seq: 0 };
    const kepala = el('div', 'd-hal-kepala d-noprint'), aksi = el('div', 'd-aksi-kepala'), cetakB = tombol('d-btn-garis', 'Cetak / PDF', 'cetak'), segar = tombol('d-btn-garis', 'Muat ulang', 'segarkan');
    aksi.append(cetakB, segar); kepala.append(el('h2', '', o.judul), aksi);
    const alat = el('section', 'd-alat d-noprint'), nav = el('div', 'd-nav-periode'), label = el('div', 'd-nav-label'), l1 = el('strong'), l2 = el('span', 'd-tgl-teks');
    const prev = tombol('d-btn-garis d-ikon', '', 'kiri'), next = tombol('d-btn-garis d-ikon', '', 'kanan'), kini = tombol('d-btn-garis', o.teksKini);
    prev.setAttribute('aria-label', 'Sebelumnya'); next.setAttribute('aria-label', 'Berikutnya');
    label.append(l1, l2); nav.append(prev, label, next);
    const filter = el('div', 'd-filter'), slot = el('div'), cariW = el('div', 'd-cari'), cari = el('input', 'd-input');
    cari.type = 'search'; cari.placeholder = 'Cari nama, NIS, atau instansi'; cari.setAttribute('aria-label', 'Cari siswa'); cariW.append(Dash.ikon('cari', 18), cari); filter.append(slot, cariW);
    alat.append(nav, kini, filter);
    const kop = el('div', 'd-cetak-kop'), ubin = el('div', 'd-ubin-grid d-noprint'), info = el('p', 'd-info d-noprint'), daftar = el('div', o.grid), lagi = tombol('d-btn-garis d-lagi', ''); lagi.hidden = true;
    wadah.append(kepala, alat, kop, ubin, info, daftar, lagi);

    const judulNav = () => { const [a, b] = o.label(S.kunci); l1.textContent = a; l2.textContent = b; };
    const subset = () => {
      const q = S.cari.trim().toLowerCase();
      return S.data.siswa.filter(s => (!Dash.state.instansi || s.instansi === Dash.state.instansi) && (!q || (s.nama + ' ' + s.nis + ' ' + s.instansi).toLowerCase().includes(q)));
    };
    function muat(paksa) {
      const my = ++S.seq; judulNav(); ubin.textContent = ''; info.textContent = ''; lagi.hidden = true; daftar.textContent = ''; daftar.append(Dash.skeleton(3));
      o.ambil(S.kunci, paksa).then(d => {
        if (my !== S.seq) return;                  // jawaban lama diabaikan
        S.data = d; S.n = o.ukuran; slot.textContent = ''; slot.append(Dash.selectInstansi(d.siswa, () => { S.n = o.ukuran; gambar(); })); gambar();
      }).catch(e => { if (my !== S.seq) return; daftar.textContent = ''; daftar.append(Dash.galat(e, () => muat(true))); });
    }
    function gambar() {
      const sub = subset(), g = Dash.pengguna();
      kop.textContent = ''; const k = el('div'); kop.append(el('h2', '', 'Laporan Absensi PKL ' + o.jenis));
      [['Pembimbing', g.nama + ' (ID ' + g.id + ')'], ['Instansi', Dash.state.instansi || 'Semua instansi'], ['Periode', o.periode(S.kunci)], ['Tahun pelajaran', S.data.tahun || Dash.config.tahun],
       ['Dicetak', new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' })]].forEach(([a, b]) => { const r = el('div'); r.append(el('span', '', a), el('span', '', b)); kop.append(r); });
      ubin.textContent = ''; (o.ubin ? o.ubin(sub) : []).forEach(([n, l, cls]) => { const b = el('div', 'd-ubin ' + cls); b.append(el('span', 'd-ubin-angka', String(n)), el('span', 'd-ubin-label', l)); ubin.append(b); });
      daftar.textContent = '';
      if (!S.data.siswa.length) daftar.append(Dash.kosong('Belum ada siswa yang ditugaskan kepada Anda.', 'Hubungi koordinator PKL bila ini tidak sesuai.'));
      else if (!sub.length) daftar.append(Dash.kosong('Tidak ditemukan siswa.', 'Ubah kata kunci pencarian atau filter instansi.'));
      const maks = S.semua ? Infinity : S.n; sub.slice(0, maks).forEach(s => daftar.append(o.kartu(s, S.data)));
      info.textContent = sub.length ? 'Menampilkan ' + Math.min(maks, sub.length) + ' dari ' + sub.length + ' siswa' : '';
      lagi.hidden = sub.length <= maks; lagi.textContent = 'Tampilkan ' + Math.min(o.ukuran, sub.length - S.n) + ' siswa lagi'; lagi.onclick = () => { S.n += o.ukuran; gambar(); };
    }
    prev.onclick = () => { S.kunci = o.geser(S.kunci, -1); muat(); };
    next.onclick = () => { S.kunci = o.geser(S.kunci, 1); muat(); };
    kini.onclick = () => { S.kunci = o.awal(); muat(); };
    segar.onclick = () => { DashData.segarkan(); muat(true); };
    cari.oninput = () => { S.cari = cari.value; S.n = o.ukuran; if (S.data) gambar(); };
    cetakB.onclick = () => {
      if (!S.data) return;
      S.semua = true; gambar();   // cetak memuat seluruh siswa, bukan hanya halaman yang tampil
      const pulih = () => { S.semua = false; window.removeEventListener('afterprint', pulih); if (S.data) gambar(); };
      window.addEventListener('afterprint', pulih); setTimeout(() => window.print(), 60);
    };
    muat();
  }

  const mingguan = wadah => halaman(wadah, {
    judul: 'Rekap mingguan', jenis: 'Mingguan', ukuran: 20, grid: 'd-grid', teksKini: 'Minggu ini',
    awal: () => Dash.seninDari(Dash.hariIni()), ambil: (k, p) => DashData.mingguan(k, p), geser: (k, n) => Dash.geser(k, 7 * n),
    label: k => ['Minggu ke-' + Dash.mingguKe(k).n, Dash.rentang(k)], periode: k => Dash.rentang(k),
    ubin: sub => {
      const t = { H: 0, M: 0, T: 0, I: 0, A: 0 }; sub.forEach(s => s.h.forEach(x => { const c = x[0] === 'S' ? 'I' : x[0]; if (c in t) t[c]++; }));
      return [[t.H, 'Lengkap', 'st-lengkap'], [t.M, 'Belum pulang', 'st-masuk'], [t.T, 'Tanpa absen', 'st-tidak']]
        .concat(t.I ? [[t.I, 'Izin/Sakit', 'st-izin']] : [], t.A ? [[t.A, 'Perlu diperiksa', 'st-anomali']] : []);
    },
    kartu: kartuMinggu
  });
  const bulanan = wadah => halaman(wadah, {
    judul: 'Rekap bulanan', jenis: 'Bulanan', ukuran: 6, grid: 'd-grid d-grid-kal', teksKini: 'Bulan ini',
    awal: () => Dash.hariIni().slice(0, 7), ambil: (k, p) => DashData.bulanan(k, p), geser: (k, n) => Dash.geserBulan(k, n),
    label: k => [Dash.fmt(k + '-01', { month: 'long', year: 'numeric' }), 'Kalender kehadiran per siswa'], periode: k => Dash.fmt(k + '-01', { month: 'long', year: 'numeric' }),
    kartu: kartuBulan
  });

  let tab = 'mingguan';
  function laporan(isi) {
    const tabs = el('div', 'd-tab d-noprint'), area = el('div');
    tabs.setAttribute('role', 'tablist');
    const defs = [['mingguan', 'Mingguan', mingguan], ['bulanan', 'Bulanan', bulanan]], btn = {};
    const tampil = () => { defs.forEach(([id]) => btn[id].setAttribute('aria-selected', tab === id)); area.textContent = ''; defs.find(x => x[0] === tab)[2](area); };
    defs.forEach(([id, l]) => { const b = el('button', 'd-tab-b', l); b.type = 'button'; b.setAttribute('role', 'tab'); b.onclick = () => { if (tab !== id) { tab = id; tampil(); } }; btn[id] = b; tabs.append(b); });
    isi.append(tabs, area); tampil();
  }
  Dash.daftar({ id: 'laporan', judul: 'Laporan', ikon: 'laporan', siap: true, render: laporan });
})();
