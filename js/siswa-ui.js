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
    centang: '<path d="M5 12l5 5 9-10"/>', kiri: '<path d="M15 6l-6 6 6 6"/>'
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

  const HAL = ['beranda', 'profil'];
  function pilih() {
    const h = HAL.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'beranda';
    HAL.forEach(x => $('sw-' + x).hidden = x !== h);
    document.querySelectorAll('#v-home .d-nav a').forEach(a => { if (a.dataset.hal === h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }
  window.addEventListener('hashchange', () => { if (!$('v-home').hidden) { pilih(); window.scrollTo(0, 0); } });
  $('b-keluar').addEventListener('click', () => { try { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; } });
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
    const box = $('sw-p-info'); box.textContent = '';
    [['NIS', $('nis').value.trim()], ['Instansi PKL', s.instansi], ['Tahun pelajaran', Dash.config.tahun]].filter(r => r[1]).forEach(([a, b]) => {
      const r = el('div', 'd-baris'); r.append(el('span', '', a), el('strong', '', b)); box.append(r);
    });
    pilih();
  }
  function gagalMuat(x) {
    busy(false); const m = ramah(x).message;
    if (/Sesi habis/.test(m)) return sesiHabis(m);
    $('sw-konten').hidden = true; $('sw-ulang').hidden = false; note('home', m); show('home'); pilih();
  }
  return { render, ramah, gagalMuat, pesanKamera };
})();
