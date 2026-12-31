// Halaman Izin: daftar izin/sakit per bulan dan pencatatan oleh pembimbing (menulis ke tab Izin lewat server).
(() => {
  const tombol = (cls, teks, ik) => { const b = el('button', 'd-btn ' + cls); b.type = 'button'; if (ik) b.append(Dash.ikon(ik, 18)); if (teks) b.append(document.createTextNode(teks)); return b; };
  const panjang = t => Dash.fmt(t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const pendek = t => Dash.fmt(t, { weekday: 'short', day: 'numeric', month: 'short' });

  function formulir(data, sesudah) {
    const { badan, aksi } = Dash.sheet.buka('Catat izin atau sakit', 'Langsung dipakai Rekap, Laporan, dan dashboard siswa.');
    const f = el('div', 'd-form'), lab = (t, ...isi) => { const l = el('label', '', t); l.append(...isi); return l; };
    const cari = el('input', 'd-input'), sel = el('select', 'd-select');
    cari.type = 'search'; cari.placeholder = 'Cari nama siswa'; cari.setAttribute('aria-label', 'Cari siswa'); sel.setAttribute('aria-label', 'Siswa');
    const isiOpsi = () => {
      const q = cari.value.trim().toLowerCase(), lama = sel.value; sel.textContent = '';
      const hit = data.siswa.filter(s => !q || (s.nama + ' ' + s.nis + ' ' + s.instansi).toLowerCase().includes(q));
      if (!hit.length) sel.append(new Option('Tidak ada siswa yang cocok', ''));
      hit.forEach(s => sel.append(new Option(s.nama + (s.kelas ? ' (' + s.kelas + ')' : '') + ', ' + s.instansi, s.nis)));
      if (hit.some(s => s.nis === lama)) sel.value = lama;
    };
    cari.oninput = isiOpsi; isiOpsi();
    let jenis = 'Izin'; const seg = el('div', 'd-tab'); seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', 'Jenis');
    ['Izin', 'Sakit'].forEach(j => {
      const b = el('button', 'd-tab-b', j); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', j === jenis); b.setAttribute('aria-selected', j === jenis);
      b.onclick = () => { jenis = j; [...seg.children].forEach(x => { const on = x.textContent === j; x.setAttribute('aria-checked', on); x.setAttribute('aria-selected', on); }); };
      seg.append(b);
    });
    let awal = data.hariIni; if (data.mulai && awal < data.mulai) awal = data.mulai; if (data.selesai && awal > data.selesai) awal = data.selesai;
    const mulai = el('input', 'd-input'), sampai = el('input', 'd-input'), ket = el('input', 'd-input');
    mulai.type = sampai.type = 'date'; mulai.value = sampai.value = awal;
    if (data.mulai) mulai.min = sampai.min = data.mulai; if (data.selesai) mulai.max = sampai.max = data.selesai;
    mulai.onchange = () => { if (!sampai.value || sampai.value < mulai.value) sampai.value = mulai.value; };
    ket.maxLength = 150; ket.placeholder = 'Contoh: demam, istirahat di rumah'; ket.setAttribute('aria-label', 'Keterangan');
    const baris = el('div', 'd-form-baris'); baris.append(lab('Tanggal mulai', mulai), lab('Tanggal selesai', sampai));
    const pesan = el('p', 'd-izin-pesan'); pesan.hidden = true; pesan.setAttribute('role', 'alert');
    f.append(lab('Siswa', cari, sel), lab('Jenis', seg), baris, lab('Keterangan (wajib)', ket), pesan); badan.append(f);

    const simpan = tombol('d-btn-utama', '', 'centang'), teks = document.createTextNode('Simpan'); simpan.append(teks); aksi.append(simpan);
    const gagal = m => { pesan.textContent = m; pesan.hidden = false; };
    simpan.onclick = () => {
      pesan.hidden = true;
      if (!sel.value) return gagal('Pilih siswa terlebih dahulu.');
      if (!mulai.value || !sampai.value) return gagal('Isi tanggal mulai dan tanggal selesai.');
      if (!ket.value.trim()) return gagal('Keterangan wajib diisi.');
      simpan.disabled = true; teks.data = 'Menyimpan...';
      DashData.catatIzin({ nis: sel.value, jenis: jenis, dari: mulai.value, sampai: sampai.value, ket: ket.value }).then(r => {
        simpan.disabled = false; teks.data = 'Simpan'; sesudah();
        const n = r.tersimpan.length, alasan = r.dilewati.map(x => pendek(x.tgl) + ': ' + x.alasan);
        if (!n) return gagal('Tidak ada tanggal yang disimpan. ' + alasan.slice(0, 5).join('; ') + (alasan.length > 5 ? '; dan ' + (alasan.length - 5) + ' lainnya.' : ''));
        if (!alasan.length) { Dash.sheet.tutup(); return Dash.toast(jenis + ' dicatat untuk ' + n + ' hari.', 'baik'); }
        badan.textContent = ''; aksi.textContent = '';   // sebagian tersimpan: tampilkan rinciannya
        const h = el('div', 'd-hasil'), ul = el('ul'); h.append(el('p', '', 'Tersimpan ' + n + ' hari. Dilewati ' + alasan.length + ' hari:'));
        alasan.forEach(a => ul.append(el('li', '', a))); h.append(ul); badan.append(h);
        const ok = tombol('d-btn-utama', 'Selesai'); ok.onclick = () => Dash.sheet.tutup(); aksi.append(ok);
      }).catch(e => { simpan.disabled = false; teks.data = 'Simpan'; gagal(Dash.pesan(e)); });
    };
  }

  function izin(wadah) {
    const S = { bulan: '', data: null, cari: '', seq: 0 };
    const kepala = el('div', 'd-hal-kepala'), catat = tombol('d-btn-utama', 'Catat izin', 'tambah'); catat.disabled = true; kepala.append(el('h2', '', 'Izin dan sakit'), catat);
    const alat = el('section', 'd-alat'), nav = el('div', 'd-nav-periode'), label = el('div', 'd-nav-label'), l1 = el('strong'), l2 = el('span', 'd-tgl-teks');
    const prev = tombol('d-btn-garis d-ikon', '', 'kiri'), next = tombol('d-btn-garis d-ikon', '', 'kanan'), kini = tombol('d-btn-garis', 'Bulan ini');
    prev.setAttribute('aria-label', 'Bulan sebelumnya'); next.setAttribute('aria-label', 'Bulan berikutnya');
    const cariW = el('div', 'd-cari'), cari = el('input', 'd-input'); cari.type = 'search'; cari.placeholder = 'Cari nama siswa atau keterangan'; cari.setAttribute('aria-label', 'Cari');
    cariW.append(Dash.ikon('cari', 18), cari); label.append(l1, l2); nav.append(prev, label, next); alat.append(nav, kini, cariW);
    const info = el('p', 'd-info'), daftar = el('div', 'd-grid'); wadah.append(kepala, alat, info, daftar);

    function muat() {
      const my = ++S.seq; info.textContent = ''; daftar.textContent = ''; daftar.append(Dash.skeleton(2));
      DashData.daftarIzin(S.bulan).then(d => {
        if (my !== S.seq) return;
        S.data = d; S.bulan = d.bulan; catat.disabled = !d.siswa.length; gambar();
      }).catch(e => { if (my !== S.seq) return; daftar.textContent = ''; daftar.append(Dash.galat(e, muat)); });
    }
    function kartu(x) {
      const nm = x.jenis === 'S' ? 'Sakit' : 'Izin', k = el('article', 'd-kartu st-izin'), kep = el('div', 'd-kartu-kepala'), kiri = el('div'), meta = el('p', 'd-meta');
      if (x.kelas) meta.append(el('span', '', x.kelas)); meta.append(el('span', '', x.instansi));
      kiri.append(el('h3', 'd-nama', x.nama), meta); kep.append(kiri, el('span', 'd-lencana st-izin', nm));
      const b = tombol('d-btn-bahaya', 'Batalkan', 'tutup'), a = el('div', 'd-aksi'); a.append(b);
      b.onclick = () => {
        if (!confirm('Batalkan ' + nm.toLowerCase() + ' ' + x.nama + ' pada ' + panjang(x.tgl) + '?')) return;
        b.disabled = true;
        DashData.batalIzin(x.nis, x.tgl).then(() => { Dash.toast(nm + ' dibatalkan.', 'baik'); muat(); }).catch(e => { b.disabled = false; Dash.toast(Dash.pesan(e), 'buruk'); });
      };
      k.append(kep, el('p', 'd-meta', panjang(x.tgl)), el('p', 'd-izin-ket', nm + (x.ket ? ': ' + x.ket : '')), a);
      return k;
    }
    function gambar() {
      const d = S.data, q = S.cari.trim().toLowerCase();
      l1.textContent = Dash.fmt(d.bulan + '-01', { month: 'long', year: 'numeric' }); l2.textContent = 'Catatan izin dan sakit';
      const hit = d.izin.filter(x => !q || (x.nama + ' ' + x.ket + ' ' + x.instansi).toLowerCase().includes(q));
      info.textContent = hit.length ? hit.length + ' catatan' + (q ? ' cocok' : ' pada bulan ini') : '';
      daftar.textContent = '';
      if (!d.siswa.length) daftar.append(Dash.kosong('Belum ada siswa yang ditugaskan kepada Anda.', 'Hubungi koordinator PKL bila ini tidak sesuai.'));
      else if (!hit.length) daftar.append(Dash.kosong(q ? 'Tidak ditemukan catatan.' : 'Belum ada izin atau sakit pada bulan ini.', q ? 'Ubah kata kunci pencarian.' : 'Gunakan tombol Catat izin untuk menambahkan.'));
      hit.forEach(x => daftar.append(kartu(x)));
    }
    catat.onclick = () => { if (S.data) formulir(S.data, muat); };
    prev.onclick = () => { S.bulan = Dash.geserBulan(S.bulan, -1); muat(); };
    next.onclick = () => { S.bulan = Dash.geserBulan(S.bulan, 1); muat(); };
    kini.onclick = () => { S.bulan = ''; muat(); };
    cari.oninput = () => { S.cari = cari.value; if (S.data) gambar(); };
    muat();
  }
  Dash.daftar({ id: 'izin', judul: 'Izin', ikon: 'izin', siap: true, render: izin });
})();
