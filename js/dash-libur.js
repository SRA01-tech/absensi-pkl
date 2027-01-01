// Halaman Libur: daftar hari libur per bulan dan pengaturannya (menulis ke tab Libur lewat server).
// Koordinator: semua cakupan. Pembimbing: hanya libur khusus instansi bimbingannya (hak akses dicek di server).
(() => {
  const tombol = (cls, teks, ik) => { const b = el('button', 'd-btn ' + cls); b.type = 'button'; if (ik) b.append(Dash.ikon(ik, 18)); if (teks) b.append(document.createTextNode(teks)); return b; };
  const panjang = t => Dash.fmt(t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const pendek = t => Dash.fmt(t, { weekday: 'short', day: 'numeric', month: 'short' });

  function formulir(data, sesudah) {
    const { badan, aksi } = Dash.sheet.buka('Tambah hari libur', data.bisaSemua ? 'Libur berlaku untuk semua siswa pada cakupan yang dipilih.' : 'Libur berlaku untuk semua siswa di instansi yang dipilih, termasuk siswa pembimbing lain.');
    const f = el('div', 'd-form'), lab = (t, ...isi) => { const l = el('label', '', t); l.append(...isi); return l; };
    const cakupan = el('select', 'd-select'); cakupan.setAttribute('aria-label', 'Cakupan');
    if (data.bisaSemua) cakupan.append(new Option('Semua instansi', ''));
    data.instansi.forEach(n => cakupan.append(new Option(n, n)));
    const mulai = el('input', 'd-input'), sampai = el('input', 'd-input'), ket = el('input', 'd-input');
    mulai.type = sampai.type = 'date'; mulai.value = sampai.value = data.hariIni;
    mulai.onchange = () => { if (!sampai.value || sampai.value < mulai.value) sampai.value = mulai.value; };
    ket.maxLength = 150; ket.placeholder = 'Contoh: Hari Natal, instansi tutup'; ket.setAttribute('aria-label', 'Keterangan');
    const baris = el('div', 'd-form-baris'); baris.append(lab('Tanggal mulai', mulai), lab('Tanggal selesai', sampai));
    const pesan = el('p', 'd-izin-pesan'); pesan.hidden = true; pesan.setAttribute('role', 'alert');
    f.append(lab('Cakupan', cakupan), baris, lab('Keterangan (wajib)', ket), pesan); badan.append(f);
    const simpan = tombol('d-btn-utama', '', 'centang'), teks = document.createTextNode('Simpan'); simpan.append(teks); aksi.append(simpan);
    const gagal = m => { pesan.textContent = m; pesan.hidden = false; };
    simpan.onclick = () => {
      pesan.hidden = true;
      if (!mulai.value || !sampai.value) return gagal('Isi tanggal mulai dan tanggal selesai.');
      if (!ket.value.trim()) return gagal('Keterangan wajib diisi.');
      simpan.disabled = true; teks.data = 'Menyimpan...';
      DashData.tambahLibur({ dari: mulai.value, sampai: sampai.value, ket: ket.value, instansi: cakupan.value }).then(r => {
        simpan.disabled = false; teks.data = 'Simpan'; sesudah();
        const n = r.tersimpan.length, alasan = r.dilewati.map(x => pendek(x.tgl) + ': ' + x.alasan);
        if (!n) return gagal('Tidak ada tanggal yang disimpan. ' + alasan.slice(0, 5).join('; ') + (alasan.length > 5 ? '; dan ' + (alasan.length - 5) + ' lainnya.' : ''));
        if (!alasan.length && !r.adaAbsen) { Dash.sheet.tutup(); return Dash.toast('Libur ditambahkan untuk ' + n + ' hari.', 'baik'); }
        badan.textContent = ''; aksi.textContent = '';   // ada yang dilewati atau perlu diperhatikan: tampilkan rincian
        const h = el('div', 'd-hasil'); h.append(el('p', '', 'Tersimpan ' + n + ' hari.'));
        if (r.adaAbsen) h.append(el('p', 'd-meta', 'Perhatian: ada ' + r.adaAbsen + ' catatan absensi pada tanggal tersebut. Absen yang sudah tercatat tetap ditampilkan sebagai absen, bukan libur.'));
        if (alasan.length) { const ul = el('ul'); alasan.forEach(a => ul.append(el('li', '', a))); h.append(el('p', 'd-meta', 'Dilewati ' + alasan.length + ' hari:'), ul); }
        badan.append(h); const ok = tombol('d-btn-utama', 'Selesai'); ok.onclick = () => Dash.sheet.tutup(); aksi.append(ok);
      }).catch(e => { simpan.disabled = false; teks.data = 'Simpan'; gagal(Dash.pesan(e)); });
    };
  }

  function libur(wadah) {
    const S = { bulan: '', data: null, seq: 0 };
    const kepala = el('div', 'd-hal-kepala'), tambah = tombol('d-btn-utama', 'Tambah libur', 'tambah'); tambah.disabled = true; kepala.append(el('h2', '', 'Hari libur'), tambah);
    const alat = el('section', 'd-alat'), nav = el('div', 'd-nav-periode'), label = el('div', 'd-nav-label'), l1 = el('strong'), l2 = el('span', 'd-tgl-teks');
    const prev = tombol('d-btn-garis d-ikon', '', 'kiri'), next = tombol('d-btn-garis d-ikon', '', 'kanan'), kini = tombol('d-btn-garis', 'Bulan ini');
    prev.setAttribute('aria-label', 'Bulan sebelumnya'); next.setAttribute('aria-label', 'Bulan berikutnya');
    label.append(l1, l2); nav.append(prev, label, next); alat.append(nav, kini);
    const info = el('p', 'd-info'), daftar = el('div', 'd-grid'); wadah.append(kepala, alat, info, daftar);

    function muat() {
      const my = ++S.seq; info.textContent = ''; daftar.textContent = ''; daftar.append(Dash.skeleton(2));
      DashData.daftarLibur(S.bulan).then(d => {
        if (my !== S.seq) return;
        S.data = d; S.bulan = d.bulan; tambah.disabled = !d.instansi.length && !d.bisaSemua; gambar();
      }).catch(e => { if (my !== S.seq) return; daftar.textContent = ''; daftar.append(Dash.galat(e, muat)); });
    }
    function kartu(x) {
      const k = el('article', 'd-kartu st-libur'), kep = el('div', 'd-kartu-kepala'), kiri = el('div');
      kiri.append(el('h3', 'd-nama', panjang(x.tgl)), el('p', 'd-meta', x.ket || 'Libur'));
      kep.append(kiri, el('span', 'd-lencana st-libur', x.instansi || 'Semua instansi')); k.append(kep);
      if (x.bisaHapus) {
        const b = tombol('d-btn-bahaya', 'Hapus', 'tutup'), a = el('div', 'd-aksi'); a.append(b); k.append(a);
        b.onclick = () => {
          if (!confirm('Hapus libur ' + (x.ket || '') + ' pada ' + panjang(x.tgl) + ' (' + (x.instansi || 'semua instansi') + ')?')) return;
          b.disabled = true;
          DashData.hapusLibur(x.tgl, x.instansi).then(() => { Dash.toast('Libur dihapus.', 'baik'); muat(); }).catch(e => { b.disabled = false; Dash.toast(Dash.pesan(e), 'buruk'); });
        };
      }
      return k;
    }
    function gambar() {
      const d = S.data;
      l1.textContent = Dash.fmt(d.bulan + '-01', { month: 'long', year: 'numeric' }); l2.textContent = d.bisaSemua ? 'Semua cakupan' : 'Libur umum dan instansi bimbingan Anda';
      info.textContent = d.libur.length ? d.libur.length + ' hari libur pada bulan ini' : '';
      daftar.textContent = '';
      if (!d.libur.length) daftar.append(Dash.kosong('Belum ada hari libur pada bulan ini.', 'Gunakan tombol Tambah libur untuk menambahkan.'));
      d.libur.forEach(x => daftar.append(kartu(x)));
    }
    tambah.onclick = () => { if (S.data) formulir(S.data, muat); };
    prev.onclick = () => { S.bulan = Dash.geserBulan(S.bulan, -1); muat(); };
    next.onclick = () => { S.bulan = Dash.geserBulan(S.bulan, 1); muat(); };
    kini.onclick = () => { S.bulan = ''; muat(); };
    muat();
  }
  Dash.daftar({ id: 'libur', judul: 'Libur', ikon: 'libur', siap: true, render: libur });
})();
