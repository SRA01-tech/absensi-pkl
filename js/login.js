// Halaman login: satu pintu untuk siswa dan guru (jenis akun dikenali otomatis oleh server).
(() => {
  const form = $('f-login'), tombol = $('lg-masuk'), mata = $('lg-mata'), pin = $('pin'), nis = $('nis'), TEKS = tombol.textContent;
  if (typeof SEKOLAH === 'string' && SEKOLAH) $('lg-sekolah').textContent = ' · ' + SEKOLAH;   // opsional, diisi di js/config.js

  const sibuk = b => { tombol.disabled = b; tombol.textContent = b ? 'Memeriksa akun...' : TEKS; tombol.setAttribute('aria-busy', b); };
  function pesan(m) {
    m = m || '';
    if (/salah/i.test(m)) return 'ID atau PIN tidak sesuai. Silakan periksa kembali.';
    if (/Unexpected token|not valid JSON/i.test(m)) return 'Server membalas dengan format tidak dikenal. Periksa alamat server di js/config.js dan pengaturan deployment Apps Script.';
    if (!m || /Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda, lalu coba lagi.';
    return m;
  }
  mata.addEventListener('mousedown', e => e.preventDefault());   // kolom PIN tidak kehilangan fokus saat ikon ditekan
  mata.onclick = () => {
    const tampil = pin.type === 'password';
    pin.type = tampil ? 'text' : 'password';
    mata.setAttribute('aria-pressed', tampil); mata.setAttribute('aria-label', tampil ? 'Sembunyikan PIN' : 'Tampilkan PIN');   // pergantian ikon diatur CSS lewat aria-pressed
    pin.focus();
  };
  form.onsubmit = e => {
    e.preventDefault(); note('login', '');
    if (typeof API !== 'string' || API.indexOf('PASTE_URL') >= 0) return note('login', 'Alamat server belum diisi di js/config.js.');
    if (!nis.value.trim() || !pin.value) return note('login', 'Isi NIS atau ID Guru dan PIN terlebih dahulu.');
    sibuk(true);
    api('login', [nis.value, pin.value, dev()]).then(r => {
      sibuk(false);
      if (!r.ok) return note('login', pesan(r.msg));
      tok = r.token; pin.value = ''; if (pin.type !== 'password') mata.onclick();
      r.role === 'guru' ? Dash.mulai(r.nama, nis.value.trim()) : load();
    }).catch(x => { sibuk(false); note('login', pesan(x && x.message)); });
  };
})();
