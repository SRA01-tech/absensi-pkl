// Halaman Rekap Kehadiran siswa. Status setiap hari dihitung server; di sini hanya ditampilkan.
const SiswaRekap = (() => {
  const KODE = {
    H: { label: 'Lengkap', cls: 'st-lengkap' }, M: { label: 'Masuk saja', cls: 'st-masuk' }, T: { label: 'Tidak ada absensi', cls: 'st-tidak' },
    I: { label: 'Izin', cls: 'st-izin' }, S: { label: 'Sakit', cls: 'st-izin' }, A: { label: 'Perlu diperiksa', cls: 'st-anomali' },
    W: { label: 'Menunggu', cls: 'st-tunggu' }, L: { label: 'Libur', cls: 'st-libur' }, X: { label: 'Di luar periode PKL', cls: 'st-luar' }
  };
  const HARI3 = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  let fotoSeq = 0;
  const tombol = (cls, teks, ik) => { const b = el('button', 'd-btn ' + cls); b.type = 'button'; if (ik) b.append(SiswaUI.ikon(ik, 18)); if (teks) b.append(document.createTextNode(teks)); return b; };

  function foto(tgl, jenis, area, btn) {
    const my = ++fotoSeq; area.textContent = ''; area.append(el('p', 'd-info', 'Memuat foto…')); btn.disabled = true;
    SiswaData.foto(tgl, jenis).then(r => {
      if (my !== fotoSeq) return;
      area.textContent = ''; btn.disabled = false;
      const i = el('img'); i.alt = 'Foto absen ' + jenis.toLowerCase(); i.src = r.foto;
      const l = el('a', 'd-btn d-btn-garis'); l.href = 'https://www.google.com/maps?q=' + Number(r.lat) + ',' + Number(r.lng); l.target = '_blank'; l.rel = 'noopener';
      l.append(SiswaUI.ikon('peta', 18), document.createTextNode('Buka lokasi di Google Maps')); area.append(i, l);
    }).catch(e => { if (my !== fotoSeq) return; btn.disabled = false; area.textContent = ''; area.append(el('p', 'd-info', SiswaUI.ramah(e).message)); });
  }
  function detail(d, i) {
    const [k, jm, jp, info] = d.h[i], tgl = d.hari[i]; fotoSeq++;
    const { badan, aksi } = Dash.sheet.buka('Detail kehadiran', Dash.fmt(tgl, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    const baris = (a, b) => { const r = el('div', 'd-baris'); r.append(el('span', '', a), typeof b === 'string' ? el('strong', '', b) : b); badan.append(r); };
    baris('Status', el('span', 'd-lencana ' + KODE[k].cls, KODE[k].label)); baris('Instansi', d.profil.instansi);
    if (jm || jp || k === 'H' || k === 'M' || k === 'A') { baris('Absen masuk', jm || 'Tidak ada'); baris('Absen pulang', jp || 'Tidak ada'); }
    const ket = info || (k === 'L' && d.libur[tgl]) || (k === 'W' ? 'Hari ini belum berakhir, belum dihitung sebagai tidak hadir.' : '');
    if (ket) baris('Keterangan', ket);
    const area = el('div'); badan.append(area);
    [['Masuk', jm], ['Pulang', jp]].forEach(([j, jam]) => { if (!jam) return; const b = tombol('d-btn-garis', 'Lihat foto ' + j.toLowerCase(), 'gambar'); b.onclick = () => foto(tgl, j, area, b); aksi.append(b); });
  }

  function buka() {
    const w = $('sw-rekap'); w.textContent = '';
    const S = { bulan: '', d: null, seq: 0 };
    const kepala = el('div', 'd-hal-kepala'), alat = el('section', 'd-alat'), nav = el('div', 'd-nav-periode'), label = el('div', 'd-nav-label'), l1 = el('strong'), l2 = el('span', 'd-tgl-teks');
    const prev = tombol('d-btn-garis d-ikon', '', 'kiri'), next = tombol('d-btn-garis d-ikon', '', 'kanan'), kini = tombol('d-btn-garis', 'Bulan ini'), isi = el('div', 'sw-rekap-isi');
    prev.setAttribute('aria-label', 'Bulan sebelumnya'); next.setAttribute('aria-label', 'Bulan berikutnya');
    kepala.append(el('h2', '', 'Rekap kehadiran')); label.append(l1, l2); nav.append(prev, label, next); alat.append(nav, kini); w.append(kepala, alat, isi);

    function muat(paksa) {
      const my = ++S.seq; isi.textContent = ''; isi.append(Dash.skeleton(2)); prev.disabled = next.disabled = true;
      SiswaData.ringkas(S.bulan, paksa).then(d => { if (my === S.seq) { S.d = d; S.bulan = d.bulan; gambar(d); } })
        .catch(e => { if (my !== S.seq) return; prev.disabled = next.disabled = false; isi.textContent = ''; isi.append(Dash.galat(SiswaUI.ramah(e), () => muat(true))); });
    }
    function gambar(d) {
      l1.textContent = Dash.fmt(d.bulan + '-01', { month: 'long', year: 'numeric' }); l2.textContent = 'Kalender kehadiran saya';
      const awal = d.profil.mulai ? d.profil.mulai.slice(0, 7) : '';
      prev.disabled = !!awal && d.bulan <= awal; next.disabled = d.bulan >= d.hariIni.slice(0, 7);
      isi.textContent = '';
      const st = el('article', 'd-kartu'); st.append(el('h3', 'sw-judul', 'Ringkasan bulan ini'), SiswaUI.statBlok(d));
      const kal = el('div', 'd-kal'), kk = el('article', 'd-kartu'), ada = {};
      HARI3.forEach(h => kal.append(el('span', 'd-kal-h', h)));
      for (let i = 0; i < Dash.hariKe(d.hari[0]); i++) kal.append(el('span', 'd-sel kosong'));
      d.h.forEach((x, i) => {
        ada[x[0]] = 1; const b = el('button', 'd-sel ' + KODE[x[0]].cls); b.type = 'button';
        b.setAttribute('aria-label', Dash.fmt(d.hari[i], { day: 'numeric', month: 'long' }) + ': ' + KODE[x[0]].label);
        b.append(el('span', 'd-sel-tgl', String(i + 1)), el('span', 'd-sel-kode', 'WX'.includes(x[0]) ? '' : x[0])); b.onclick = () => detail(d, i); kal.append(b);
      });
      const leg = el('div', 'd-leg'); ['H', 'M', 'T', 'I', 'S', 'A', 'L'].filter(x => ada[x]).forEach(x => { const l = el('span', KODE[x].cls); l.append(el('i', 'd-titik'), document.createTextNode(x + ' ' + KODE[x].label)); leg.append(l); });
      kk.append(el('h3', 'sw-judul', 'Kalender kehadiran'), kal, leg); isi.append(st, kk);
    }
    prev.onclick = () => { S.bulan = Dash.geserBulan(S.bulan, -1); muat(); };
    next.onclick = () => { S.bulan = Dash.geserBulan(S.bulan, 1); muat(); };
    kini.onclick = () => { S.bulan = ''; muat(); };
    muat();
  }
  return { buka };
})();
