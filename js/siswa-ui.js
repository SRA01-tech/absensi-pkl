// Dashboard siswa: TAMPILAN saja (kerangka, navigasi, Beranda, Profil). Tidak memuat logika absensi.
const SiswaUI = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const IK = {
    rumah: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>', pengguna: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    masuk: '<path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/>',
    keluar: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
    kamera: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="4"/>', ganti: '<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>',
    gedung: '<rect x="4" y="3" width="12" height="18" rx="1"/><path d="M16 9h4v12h-4M8 7h4M8 11h4M8 15h4"/>',
    peta: '<path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    centang: '<path d="M5 12l5 5 9-10"/>', kiri: '<path d="M15 6l-6 6 6 6"/>', kanan: '<path d="M9 6l6 6-6 6"/>',
    kalender: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    gambar: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>'
  };
  function ikon(n, u) {
    const s = document.createElementNS(NS, 'svg');
    const a = { viewBox: '0 0 24 24', width: u || 20, height: u || 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' };
    for (const k in a) s.setAttribute(k, a[k]);
    s.innerHTML = IK[n] || '';   // markup statis di atas
    return s;
  }
  document.querySelectorAll('[data-ik]').forEach(e => { e.textContent = ''; e.append(ikon(e.dataset.ik, +e.dataset.ukuran || 20)); });

  const sapaan = ms => { const j = new Date(ms + 7 * 3600e3).getUTCHours(); return j < 4 ? 'Selamat malam' : j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; };
  const inisial = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();

  // Pesan galat teknis diganti kalimat yang mudah dipahami; pesan validasi dari server dibiarkan apa adanya.
  function ramah(x) {
    const m = (x && x.message) || '';
    return !m || /Failed to fetch|NetworkError|Load failed|Unexpected token|not valid JSON/i.test(m)
      ? new Error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda, lalu coba lagi.') : x;
  }
  function pesanKamera(e) {
    console.warn('kamera:', e && e.name);   // nama galat tetap tercatat di konsol untuk pemeriksaan
    const n = e && e.name;
    return n === 'NotAllowedError' ? 'Akses kamera ditolak. Izinkan kamera pada pengaturan browser, lalu coba lagi.'
      : n === 'NotFoundError' ? 'Kamera tidak ditemukan pada perangkat ini.'
      : n === 'NotReadableError' ? 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut, lalu coba lagi.'
      : 'Kamera tidak bisa dibuka. Buka tautan lewat Chrome atau Safari.';
  }

  const HAL = ['beranda', 'rekap', 'profil'];
  function pilih() {
    const h = HAL.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'beranda';
    HAL.forEach(x => $('sw-' + x).hidden = x !== h);
    document.querySelectorAll('#v-home .d-nav a').forEach(a => { if (a.dataset.hal === h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (h === 'rekap' && typeof SiswaRekap !== 'undefined') SiswaRekap.buka();
  }
  window.addEventListener('hashchange', () => { if (!$('v-home').hidden) { pilih(); window.scrollTo(0, 0); } });
  $('b-keluar').addEventListener('click', () => {
    seqR++; SiswaData.bersih(); ringkasData = null; sTerakhir = null;   // data siswa ini tidak boleh terlihat oleh pengguna berikutnya
    ['sw-ringkas-isi', 'sw-aktif-isi', 'sw-rekap', 'd-sheet-badan'].forEach(i => $(i).textContent = '');
    try { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
  });
  $('sw-ulang').onclick = () => load();

  function blok(id, ada) { const b = $(id); b.className = 'd-blok ' + (ada ? 'ada' : 'kosong'); b.querySelector('strong').textContent = ada ? 'Tercatat' : 'Belum absen'; }

  // Dipanggil setelah load() menerima status. Hanya membaca data dan keadaan tombol; tidak menentukan aturan apa pun.
  function render(s) {
    $('sw-konten').hidden = false; $('sw-ulang').hidden = true;
    $('sw-sapa').textContent = sapaan(s.now) + ','; $('sw-nama').textContent = s.nama; $('sw-avatar').textContent = inisial(s.nama);
    $('sw-tgl').textContent = new Date(s.now).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
    const k = s.masuk && s.pulang ? ['Absensi lengkap', 'st-lengkap'] : s.masuk ? ['Baru absen masuk', 'st-masuk'] : ['Belum absen', 'st-tunggu'];
    $('sw-kartu').className = 'd-kartu sw-status ' + k[1]; $('sw-lencana').className = 'd-lencana ' + k[1]; $('sw-lencana').textContent = k[0];
    blok('sw-b-masuk', s.masuk); blok('sw-b-pulang', s.pulang);
    $('sw-ins').textContent = s.instansi; $('sw-lok-nama').textContent = s.instansi;
    $('sw-lok-titik').textContent = s.titik ? 'Titik lokasi sudah ditetapkan' : 'Titik lokasi belum ditetapkan';
    $('b-masuk').hidden = $('b-masuk').disabled; $('b-pulang').hidden = $('b-pulang').disabled;   // yang tampil selalu yang aktif
    $('sw-lengkap').hidden = !(s.masuk && s.pulang);
    $('sw-p-avatar').textContent = inisial(s.nama); $('sw-p-nama').textContent = s.nama;
    sTerakhir = s; muatRingkas(); isiProfil();
    pilih();
  }

  // ---- data tambahan dari server (hanya tampilan; status hari dihitung server)
  let seqR = 0, ringkasData = null, sTerakhir = null;
  const hitung = h => { const c = { H: 0, M: 0, T: 0, I: 0, S: 0, A: 0, W: 0, L: 0, X: 0 }; h.forEach(x => c[x[0]]++); return c; };
  const persen = (a, b) => b ? Math.round(a * 100 / b) + '%' : '-';
  function statBlok(d) {
    const c = hitung(d.h), ef = c.H + c.M + c.T + c.A, w = el('div');
    const grid = (arr, cls) => { const g = el('div', 'd-stat-grid ' + (cls || '')); arr.forEach(([a, b]) => { const e = el('div', 'd-stat'); e.append(el('strong', '', String(a)), el('span', '', b)); g.append(e); }); return g; };
    w.append(grid([[ef, 'Hari efektif'], [c.H, 'Lengkap'], [c.M, 'Masuk saja'], [c.T, 'Tidak ada'], [c.I + c.S, 'Izin/Sakit']]),
             grid([[persen(c.H + c.M, ef), 'Absen masuk'], [persen(c.H + c.A, ef), 'Absen pulang'], [persen(c.H, ef), 'Absen lengkap']], 'tiga'));
    return w;
  }
  const fmtTgl = (t, o) => Dash.fmt(t, o);
  function isiProfil() {
    if (!sTerakhir) return;
    const p = (ringkasData && ringkasData.profil) || {}, o = { day: 'numeric', month: 'long', year: 'numeric' };
    const periode = p.mulai && p.selesai ? fmtTgl(p.mulai, o) + ' – ' + fmtTgl(p.selesai, o) : p.mulai ? 'Mulai ' + fmtTgl(p.mulai, o) : '';
    const box = $('sw-p-info'); box.textContent = '';
    [['NIS', $('nis').value.trim()], ['Kelas', p.kelas], ['Instansi PKL', sTerakhir.instansi], ['Guru pembimbing', p.pembimbing], ['Periode PKL', periode], ['Tahun pelajaran', p.tahun || Dash.config.tahun]]
      .filter(r => r[1]).forEach(([a, b]) => { const r = el('div', 'd-baris'); r.append(el('span', '', a), el('strong', '', b)); box.append(r); });
  }
  function muatRingkas() {
    const my = ++seqR; ringkasData = null;
    $('sw-sub').textContent = 'Siswa PKL'; $('sw-bulan').textContent = '';
    ['sw-ringkas-isi', 'sw-aktif-isi'].forEach(i => { $(i).textContent = ''; $(i).append(Dash.skeleton(1)); }); $('sw-rekap').textContent = '';
    SiswaData.ringkas('', true).then(d => { if (my === seqR) isiRingkas(d); }).catch(e => { if (my === seqR) ringkasGagal(e); });
  }
  function ringkasGagal(e) {
    $('sw-aktif-isi').textContent = '';
    const r = $('sw-ringkas-isi'); r.textContent = ''; r.append(Dash.galat(ramah(e), muatRingkas));
  }
  function isiRingkas(d) {
    ringkasData = d; const p = d.profil, s = sTerakhir;
    $('sw-sub').textContent = p.kelas ? p.kelas + ' · Siswa PKL' : 'Siswa PKL';
    $('sw-bulan').textContent = Dash.fmt(d.bulan + '-01', { month: 'long', year: 'numeric' });
    const r = $('sw-ringkas-isi'); r.textContent = ''; r.append(statBlok(d));
    const [k, jm, jp] = d.hariIniCell;                                   // jam tercatat hari ini
    if ($('sw-b-masuk').classList.contains('ada') && jm) $('sw-b-masuk').querySelector('strong').textContent = jm;
    if ($('sw-b-pulang').classList.contains('ada') && jp) $('sw-b-pulang').querySelector('strong').textContent = jp;
    if (s && !s.masuk && !s.pulang && (k === 'L' || k === 'I' || k === 'S')) {   // libur atau izin hari ini
      const x = k === 'L' ? ['Libur', 'st-libur'] : [k === 'I' ? 'Izin' : 'Sakit', 'st-izin'];
      $('sw-kartu').className = 'd-kartu sw-status ' + x[1]; $('sw-lencana').className = 'd-lencana ' + x[1]; $('sw-lencana').textContent = x[0];
    }
    const a = $('sw-aktif-isi'); a.textContent = '';
    if (!d.terakhir.length) a.append(el('p', 'd-info', 'Belum ada aktivitas absensi.'));
    d.terakhir.forEach(x => {
      const row = el('div', 'd-baris'), kiri = el('span'), kanan = el('strong', '', x.jam);
      kiri.append(el('strong', '', 'Absen ' + x.jenis.toLowerCase()), el('span', 'd-meta', Dash.fmt(x.tgl, { weekday: 'short', day: 'numeric', month: 'short' })));
      if (x.ket) kanan.append(' ', el('span', 'd-lencana st-masuk', x.ket));
      kiri.className = 'sw-akt'; row.append(kiri, kanan); a.append(row);
    });
    isiProfil();
  }
  function gagalMuat(x) {
    busy(false); const m = ramah(x).message;
    if (/Sesi habis/.test(m)) return sesiHabis(m);
    $('sw-konten').hidden = true; $('sw-ulang').hidden = false; note('home', m); show('home'); pilih();
  }
  return { render, ramah, gagalMuat, pesanKamera, ikon, statBlok };
})();
