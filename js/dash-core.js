// Dashboard pembimbing: inti (util, ikon, kerangka, navigasi, sheet, komponen status).
const Dash = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const IKON = {
    kalender: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    pengguna: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    kiri: '<path d="M15 6l-6 6 6 6"/>', kanan: '<path d="M9 6l6 6-6 6"/>',
    cari: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    gambar: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
    peta: '<path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    waspada: '<path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18h.01"/>',
    segarkan: '<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>',
    keluar: '<path d="M9 21H5V3h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
    tutup: '<path d="M6 6l12 12M18 6L6 18"/>',
    laporan: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    cetak: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="9" rx="2"/><path d="M6 14h12v7H6z"/>',
    centang: '<path d="M5 12l5 5 9-10"/>', centang2: '<path d="M2 12l5 5 8-10"/><path d="M12 15l2 2 8-10"/>',
    izin: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9z"/><path d="M9 14l2 2 4-4"/>', tambah: '<path d="M12 5v14M5 12h14"/>',
    libur: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M9.5 14.5l5 5M14.5 14.5l-5 5"/>',
    gedung: '<rect x="4" y="3" width="12" height="18" rx="1"/><path d="M16 9h4v12h-4M8 7h4M8 11h4M8 15h4"/>'
  };
  const STATUS = {
    lengkap: { label: 'Absensi lengkap', cls: 'st-lengkap' }, masuk: { label: 'Masuk saja', cls: 'st-masuk' },
    tidak: { label: 'Tidak ada absensi', cls: 'st-tidak' }, izin: { label: 'Izin/Sakit', cls: 'st-izin' },
    anomali: { label: 'Perlu diperiksa', cls: 'st-anomali' }, kosong: { label: 'Belum ada absensi', cls: 'st-tunggu' }
  };
  const config = { tahun: '2026/2027' };
  const state = { instansi: '' };   // filter instansi dipakai bersama semua halaman
  const halaman = [];
  let nama = '', idGuru = '', dibuka = false;

  function ikon(n, ukuran) {
    const s = document.createElementNS(NS, 'svg');
    const a = { viewBox: '0 0 24 24', width: ukuran || 20, height: ukuran || 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' };
    for (const k in a) s.setAttribute(k, a[k]);
    s.innerHTML = IKON[n] || '';   // hanya markup statis di atas
    return s;
  }
  // tanggal (yyyy-mm-dd) diperlakukan sebagai tanggal kalender murni, tanpa geseran zona waktu
  const parse = t => { const [y, m, d] = t.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const fmt = (t, o) => parse(t).toLocaleDateString('id-ID', Object.assign({ timeZone: 'UTC' }, o));
  const geser = (t, n) => { const x = parse(t); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);   // WIB
  const hariKe = t => parse(t).getUTCDay();   // 0 = Minggu
  const seninDari = t => geser(t, -((hariKe(t) + 6) % 7));
  const geserBulan = (b, n) => new Date(Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
  // Minggu ke-N dalam bulan: minggu (Senin-Minggu) dimiliki bulan tempat hari Kamisnya jatuh.
  function mingguKe(senin) {
    const k = parse(geser(senin, 3)), pertama = 1 + ((4 - new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), 1)).getUTCDay() + 7) % 7);
    return { n: (k.getUTCDate() - pertama) / 7 + 1 };
  }
  function rentang(senin) {   // "7–13 Desember 2026" atau "28 Desember 2026 – 3 Januari 2027"
    const b = geser(senin, 6), pa = parse(senin), pb = parse(b), o = { day: 'numeric', month: 'long', year: 'numeric' };
    return pa.getUTCMonth() === pb.getUTCMonth() && pa.getUTCFullYear() === pb.getUTCFullYear() ? pa.getUTCDate() + '–' + fmt(b, o) : fmt(senin, o) + ' – ' + fmt(b, o);
  }
  const inisial = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  const pesan = e => { const m = (e && e.message) || ''; return !m || /Failed to fetch|NetworkError|Load failed/i.test(m) ? 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda, lalu coba lagi.' : m; };

  function instansiDari(siswa) {
    const c = {}; siswa.forEach(s => c[s.instansi] = (c[s.instansi] || 0) + 1);
    return Object.keys(c).sort((a, b) => a.localeCompare(b, 'id')).map(n => ({ nama: n, n: c[n] }));
  }
  function selectInstansi(siswa, saat) {
    const s = el('select', 'd-select'), d = instansiDari(siswa);
    s.setAttribute('aria-label', 'Filter instansi');
    s.append(new Option('Semua Instansi (' + d.length + ' instansi, ' + siswa.length + ' siswa)', ''));
    d.forEach(i => s.append(new Option(i.nama + ' (' + i.n + ' siswa)', i.nama)));
    if (!d.some(i => i.nama === state.instansi)) state.instansi = '';
    s.value = state.instansi; s.onchange = () => { state.instansi = s.value; saat(); };
    return s;
  }

  // ---- komponen status
  function kosong(judul, teks) {
    const k = el('div', 'd-kosong'); k.append(ikon('cari', 28), el('strong', '', judul));
    if (teks) k.append(el('span', '', teks)); return k;
  }
  function galat(e, ulang) {
    const k = el('div', 'd-kosong'); k.setAttribute('role', 'alert');
    k.append(ikon('waspada', 28), el('strong', '', 'Data belum bisa dimuat'), el('span', '', pesan(e)));
    const b = el('button', 'd-btn d-btn-utama', 'Coba lagi'); b.type = 'button'; b.onclick = ulang; k.append(b); return k;
  }
  function skeleton(n) {
    const w = el('div', 'd-grid'); w.setAttribute('role', 'status'); w.setAttribute('aria-label', 'Memuat data');
    for (let i = 0; i < n; i++) w.append(el('div', 'd-skel')); return w;
  }
  function toast(teks, jenis) {
    const t = el('div', 'd-toast ' + (jenis || ''), teks); t.setAttribute('role', 'status');
    document.body.append(t); setTimeout(() => t.remove(), 4000);
  }

  // ---- sheet: bottom sheet di HP, modal di layar lebar
  const sheet = {
    buka(judul, info) {
      $('d-sheet-judul').textContent = judul; $('d-sheet-info').textContent = info || '';
      const badan = $('d-sheet-badan'), aksi = $('d-sheet-aksi'); badan.textContent = ''; aksi.textContent = '';
      const d = $('d-sheet'); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
      return { badan: badan, aksi: aksi };
    },
    tutup() { const d = $('d-sheet'); if (d.close) d.close(); else d.removeAttribute('open'); }
  };
  $('d-sheet-tutup').append(ikon('tutup'));
  $('d-sheet-tutup').onclick = () => sheet.tutup();
  $('d-sheet').addEventListener('click', e => { if (e.target === $('d-sheet')) sheet.tutup(); });

  // ---- halaman dan navigasi
  const daftar = h => halaman.push(h);
  const siap = () => halaman.filter(h => h.siap);

  function navigasi(cls) {
    const n = el('nav', 'd-nav ' + cls); n.setAttribute('aria-label', 'Menu utama');
    siap().forEach(h => { const a = el('a'); a.href = '#' + h.id; a.dataset.hal = h.id; a.append(ikon(h.ikon, 22), el('span', '', h.judul)); n.append(a); });
    return n;
  }
  function rakit() {
    const root = $('v-dash'); root.textContent = '';
    const app = el('div', 'd-app'), sisi = el('aside', 'd-sisi'), merek = el('div', 'd-merek');
    merek.append(el('span', 'd-logo', 'PKL'), el('span', 'd-merek-teks', 'Monitoring PKL'));
    const ciut = el('button', 'd-btn d-btn-garis d-ciut'); ciut.type = 'button'; ciut.setAttribute('aria-label', 'Ciutkan menu');
    ciut.append(ikon('kiri')); ciut.onclick = () => app.classList.toggle('ciut');
    sisi.append(merek, navigasi('d-nav-sisi'), ciut);
    const utama = el('div', 'd-utama'), atas = el('header', 'd-atas'), judul = el('div', 'd-judul');
    judul.append(el('h1', '', 'Dashboard PKL'), el('p', '', 'Tahun Pelajaran ' + config.tahun));
    const akun = el('a', 'd-akun'); akun.href = '#profil'; akun.setAttribute('aria-label', 'Profil ' + nama);
    akun.append(el('span', 'd-akun-nama', nama), el('span', 'd-avatar', inisial(nama)));
    atas.append(judul, akun);
    const isi = el('main', 'd-isi'); isi.id = 'd-isi';
    utama.append(atas, isi); app.append(sisi, utama, navigasi('d-nav-bawah')); root.append(app);
  }
  function tampil(idHal) {
    const h = siap().find(x => x.id === idHal) || siap()[0];
    document.querySelectorAll('.d-nav a').forEach(a => a.toggleAttribute('aria-current', a.dataset.hal === h.id));
    document.querySelectorAll('.d-nav a[aria-current]').forEach(a => a.setAttribute('aria-current', 'page'));
    const isi = $('d-isi'); isi.textContent = ''; window.scrollTo(0, 0); sheet.tutup(); h.render(isi);
  }
  function pergi(idHal) { if (location.hash.slice(1) === idHal) tampil(idHal); else location.hash = idHal; }
  window.addEventListener('hashchange', () => { if (dibuka) tampil(location.hash.slice(1)); });

  function mulai(n, id) {
    busy(false); nama = n; idGuru = id; dibuka = true; state.instansi = ''; DashData.segarkan(); rakit(); show('dash');
    const dari = location.hash.slice(1);
    pergi(siap().some(h => h.id === dari) ? dari : siap()[0].id);
  }
  function reset() {
    dibuka = false; DashData.segarkan(); $('v-dash').textContent = '';
    try { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
  }
  function keluar() { tok = null; reset(); show('login'); }

  return { config, state, STATUS, ikon, fmt, geser, hariIni, hariKe, seninDari, geserBulan, mingguKe, rentang, inisial, pesan, selectInstansi, kosong, galat, skeleton, toast,
           sheet, daftar, mulai, reset, keluar, pengguna: () => ({ nama: nama, id: idGuru }) };
})();
