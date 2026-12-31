// Halaman Rekap Kehadiran. Tahap 1: sub-menu Harian (data dari dasbor yang sudah ada).
(() => {
  const SIZE = 20, TITIK = 'TITIK INSTANSI BELUM DITETAPKAN', BIASA = ['Terlambat', 'Pulang lebih awal'];
  const kets = a => a && a.ket ? a.ket.split('; ').filter(Boolean) : [];
  const rapi = k => k === TITIK ? 'Titik instansi belum ditetapkan' : k;
  // Tahap 1: tanpa data hari libur/izin, hari tanpa catatan ditampilkan netral ("Belum ada absensi"), bukan merah.
  let IZIN = {};   // izin/sakit pada tanggal yang ditampilkan: { nis: { jenis: 'I'|'S', ket } }
  const status = s => s.masuk && s.pulang ? 'lengkap' : s.masuk ? 'masuk' : s.pulang ? 'anomali' : IZIN[s.nis] ? 'izin' : 'kosong';
  const periksa = s => status(s) === 'anomali' || [s.masuk, s.pulang].some(a => kets(a).some(k => !BIASA.includes(k)));
  const UBIN = [['lengkap', 'Absensi lengkap', 'st-lengkap'], ['masuk', 'Masuk saja', 'st-masuk'], ['kosong', 'Belum ada absensi', 'st-tunggu'], ['izin', 'Izin/Sakit', 'st-izin'], ['periksa', 'Perlu diperiksa', 'st-anomali']];
  const tombol = (cls, teks, ik) => { const b = el('button', 'd-btn ' + cls); b.type = 'button'; if (ik) b.append(Dash.ikon(ik, 18)); if (teks) b.append(document.createTextNode(teks)); return b; };

  function harian(wadah) {
    const S = { tgl: '', data: null, saring: '', cari: '', n: SIZE, seq: 0 };

    const kepala = el('div', 'd-hal-kepala'), segar = tombol('d-btn-garis', 'Muat ulang', 'segarkan');
    kepala.append(el('h2', '', 'Rekap harian'), segar);
    const alat = el('section', 'd-alat'), barTgl = el('div', 'd-tgl');
    const prev = tombol('d-btn-garis d-ikon', '', 'kiri'), next = tombol('d-btn-garis d-ikon', '', 'kanan'), hari = tombol('d-btn-garis', 'Hari ini');
    prev.setAttribute('aria-label', 'Hari sebelumnya'); next.setAttribute('aria-label', 'Hari berikutnya');
    const inp = el('input', 'd-input'); inp.type = 'date'; inp.setAttribute('aria-label', 'Tanggal');
    barTgl.append(prev, inp, next, hari);
    const tglTeks = el('p', 'd-tgl-teks'), filter = el('div', 'd-filter'), slot = el('div');
    const cariW = el('div', 'd-cari'), cari = el('input', 'd-input'); cari.type = 'search'; cari.placeholder = 'Cari nama, NIS, atau instansi'; cari.setAttribute('aria-label', 'Cari siswa');
    cariW.append(Dash.ikon('cari', 18), cari); filter.append(slot, cariW);
    alat.append(barTgl, tglTeks, filter);
    const ubin = el('div', 'd-ubin-grid'), banner = el('p', 'd-banner'), info = el('p', 'd-info'), daftar = el('div', 'd-grid');
    const lagi = tombol('d-btn-garis d-lagi', ''); banner.hidden = lagi.hidden = true;
    wadah.append(kepala, alat, ubin, banner, info, daftar, lagi);

    const subset = () => {
      const q = S.cari.trim().toLowerCase();
      return S.data.siswa.filter(s => (!Dash.state.instansi || s.instansi === Dash.state.instansi) && (!q || (s.nama + ' ' + s.nis + ' ' + s.instansi).toLowerCase().includes(q)));
    };

    function muat(paksa) {
      const my = ++S.seq;                      // jawaban lama diabaikan bila filter/tanggal berubah
      ubin.textContent = ''; info.textContent = ''; banner.hidden = lagi.hidden = true;
      daftar.textContent = ''; daftar.append(Dash.skeleton(4));
      const izinDay = DashData.izin(S.tgl, paksa).catch(e => { console.warn('izin tidak termuat', e && e.message); return { izin: {} }; });   // data pendukung: gagal tidak menghentikan rekap
      Promise.all([DashData.hari(S.tgl, paksa), izinDay]).then(([d, iz]) => {
        if (my !== S.seq) return;
        IZIN = iz.izin || {}; S.data = d; S.tgl = d.tgl; S.n = SIZE; inp.value = d.tgl;
        tglTeks.textContent = Dash.fmt(d.tgl, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        slot.textContent = ''; slot.append(Dash.selectInstansi(d.siswa, () => { S.n = SIZE; gambar(); }));
        gambar();
      }).catch(e => { if (my !== S.seq) return; ubin.textContent = ''; daftar.textContent = ''; daftar.append(Dash.galat(e, () => muat(true))); });
    }

    function gambar() {
      const sub = subset(), cocok = s => !S.saring || (S.saring === 'periksa' ? periksa(s) : status(s) === S.saring);
      ubin.textContent = '';
      UBIN.forEach(([k, label, cls]) => {
        const n = sub.filter(s => k === 'periksa' ? periksa(s) : status(s) === k).length;
        if (k === 'izin' && !n && S.saring !== 'izin') return;   // ubin Izin/Sakit hanya muncul bila ada
        const b = el('button', 'd-ubin ' + cls);
        b.type = 'button'; b.setAttribute('aria-pressed', S.saring === k);
        b.append(el('span', 'd-ubin-angka', String(n)), el('span', 'd-ubin-label', label));
        b.onclick = () => { S.saring = S.saring === k ? '' : k; S.n = SIZE; gambar(); };
        ubin.append(b);
      });
      banner.textContent = 'Belum ada data absensi pada tanggal ini.';
      banner.hidden = !(S.data.siswa.length && S.data.siswa.every(s => !s.masuk && !s.pulang));
      const urut = s => periksa(s) ? 0 : { kosong: 1, masuk: 2, izin: 3, lengkap: 4 }[status(s)];
      const tampil = sub.filter(cocok).sort((a, b) => urut(a) - urut(b) || String(a.nama).localeCompare(String(b.nama), 'id'));
      info.textContent = tampil.length ? 'Menampilkan ' + Math.min(S.n, tampil.length) + ' dari ' + tampil.length + ' siswa' : '';
      daftar.textContent = '';
      if (!S.data.siswa.length) daftar.append(Dash.kosong('Belum ada siswa yang ditugaskan kepada Anda.', 'Hubungi koordinator PKL bila ini tidak sesuai.'));
      else if (!tampil.length) daftar.append(Dash.kosong('Tidak ditemukan siswa.', 'Ubah kata kunci pencarian atau filter.'));
      tampil.slice(0, S.n).forEach(s => daftar.append(kartu(s)));
      lagi.hidden = tampil.length <= S.n;
      lagi.textContent = 'Tampilkan ' + Math.min(SIZE, tampil.length - S.n) + ' siswa lagi';
      lagi.onclick = () => { S.n += SIZE; gambar(); };
    }

    function blok(a, label) {
      const b = el('div', 'd-blok ' + (a ? 'ada' : 'kosong'));
      b.append(el('span', 'd-blok-label', label), el('strong', 'd-blok-waktu', a ? a.jam : 'Belum'));
      kets(a).filter(k => BIASA.includes(k)).forEach(k => b.append(el('span', 'd-mini', k)));
      return b;
    }
    function kartu(s) {
      const st = status(s), c = el('article', 'd-kartu ' + Dash.STATUS[st].cls), kepalaK = el('div', 'd-kartu-kepala'), kiri = el('div');
      const meta = el('p', 'd-meta'); meta.append(el('span', '', 'NIS ' + s.nis)); if (s.kelas) meta.append(el('span', '', s.kelas));
      kiri.append(el('h3', 'd-nama', s.nama), meta);
      const iz = IZIN[s.nis], label = st === 'izin' ? (iz.jenis === 'S' ? 'Sakit' : 'Izin') : Dash.STATUS[st].label;
      kepalaK.append(kiri, el('span', 'd-lencana ' + Dash.STATUS[st].cls, label));
      const ins = el('p', 'd-meta d-ins'); ins.append(Dash.ikon('gedung', 16), el('span', '', s.instansi));
      c.append(kepalaK, ins);
      if (st === 'izin') {                       // izin/sakit: keterangan saja, tanpa blok jam dan tombol foto
        c.append(el('p', 'd-izin-ket', label + (iz.ket ? ': ' + iz.ket : '')));
        return c;
      }
      const tahap = el('div', 'd-tahap'); tahap.append(blok(s.masuk, 'Masuk'), blok(s.pulang, 'Pulang'));
      c.append(tahap);
      const fl = []; if (st === 'anomali') fl.push('Ada absen pulang tanpa absen masuk.');
      [['Masuk', s.masuk], ['Pulang', s.pulang]].forEach(([l, a]) => kets(a).filter(k => !BIASA.includes(k)).forEach(k => fl.push(l + ': ' + rapi(k))));
      if (fl.length) { const u = el('ul', 'd-ket'); fl.forEach(t => { const li = el('li'); li.append(Dash.ikon('waspada', 16), el('span', '', t)); u.append(li); }); c.append(u); }
      const aksi = el('div', 'd-aksi');   // tombol hanya dibuat bila datanya ada
      if (s.masuk) { const b = tombol('d-btn-garis', 'Foto masuk', 'gambar'); b.onclick = () => bukaFoto(s, 'masuk'); aksi.append(b); }
      if (s.pulang) { const b = tombol('d-btn-garis', 'Foto pulang', 'gambar'); b.onclick = () => bukaFoto(s, 'pulang'); aksi.append(b); }
      const t = s.masuk || s.pulang;
      if (t && isFinite(parseFloat(t.lat)) && isFinite(parseFloat(t.lng))) aksi.append(peta(t, 'Peta'));
      if (aksi.children.length) c.append(aksi);
      return c;
    }
    function peta(a, teks) {
      const l = el('a', 'd-btn d-btn-garis'); l.href = 'https://www.google.com/maps?q=' + Number(a.lat) + ',' + Number(a.lng);
      l.target = '_blank'; l.rel = 'noopener'; l.append(Dash.ikon('peta', 18), document.createTextNode(teks)); return l;
    }

    let fotoSeq = 0;
    function bukaFoto(s, j) {
      const a = s[j], my = ++fotoSeq;
      const { badan, aksi } = Dash.sheet.buka(s.nama, 'Absen ' + j + ' pukul ' + a.jam + ', ' + Dash.fmt(S.data.tgl, { day: 'numeric', month: 'long', year: 'numeric' }));
      const muatEl = el('p', 'd-info', 'Memuat foto…'); badan.append(muatEl, el('p', 'd-meta', s.instansi));
      DashData.foto(a.ref).then(u => {
        if (my !== fotoSeq) return;
        const i = el('img'); i.alt = 'Foto absen ' + j + ' ' + s.nama; i.src = u; muatEl.replaceWith(i);
      }).catch(e => { if (my === fotoSeq) muatEl.textContent = Dash.pesan(e); });
      aksi.append(peta(a, 'Buka lokasi di Google Maps'));
      if (!s.titik && kets(a).includes(TITIK)) {
        const t = tombol('d-btn-utama', 'Tetapkan titik ' + s.instansi + ' dari absen ini', 'peta');
        t.onclick = () => {
          if (!confirm('Tetapkan lokasi absen ini sebagai titik ' + s.instansi + '? Pastikan foto menampilkan papan nama dan lokasi di peta sudah sesuai.')) return;
          t.disabled = true;
          DashData.setTitik(a.ref).then(() => { Dash.sheet.tutup(); Dash.toast('Titik instansi berhasil ditetapkan.', 'baik'); muat(true); })
            .catch(e => { t.disabled = false; Dash.toast(Dash.pesan(e), 'buruk'); });
        };
        aksi.append(t);
      }
    }

    segar.onclick = () => { DashData.segarkan(); muat(true); };
    prev.onclick = () => { S.tgl = Dash.geser(S.tgl || Dash.hariIni(), -1); muat(); };
    next.onclick = () => { S.tgl = Dash.geser(S.tgl || Dash.hariIni(), 1); muat(); };
    hari.onclick = () => { S.tgl = ''; muat(); };
    inp.onchange = () => { if (inp.value) { S.tgl = inp.value; muat(); } };
    cari.oninput = () => { S.cari = cari.value; S.n = SIZE; if (S.data) gambar(); };
    muat();
  }

  const SUB = [{ id: 'harian', judul: 'Harian', siap: true, render: harian }];   // Mingguan dan Bulanan menyusul (Tahap 2-3)
  Dash.daftar({ id: 'rekap', judul: 'Rekap', ikon: 'kalender', siap: true, render: isi => SUB.find(x => x.siap).render(isi) });
})();
