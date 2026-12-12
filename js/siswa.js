// Alur siswa: login, beranda, kamera, GPS, watermark, kirim absen (tidak diubah).
let st, stream, watchId = null, pos = null, facing = 'user', jenis = 'Masuk', offset = 0, foto = null, snap = null;

$('f-login').onsubmit = e => {
  e.preventDefault(); busy(true); note('login', '');
  google.script.run.withSuccessHandler(r => {
    if (!r.ok) { busy(false); return note('login', r.msg); }
    tok = r.token; $('pin').value = ''; r.role === 'guru' ? Dash.mulai(r.nama, $('nis').value.trim()) : load();
  }).withFailureHandler(x => fail(x, 'login')).login($('nis').value, $('pin').value, dev());
};

function load(flash) {
  busy(true);
  google.script.run.withSuccessHandler(s => {
    busy(false); st = s; offset = s.now - Date.now();
    $('h-nama').textContent = s.nama; $('h-ins').textContent = s.instansi;
    $('s-masuk').textContent = s.masuk ? 'Sudah' : 'Belum'; $('s-masuk').className = s.masuk ? 'ok' : '';
    $('s-pulang').textContent = s.pulang ? 'Sudah' : 'Belum'; $('s-pulang').className = s.pulang ? 'ok' : '';
    $('b-masuk').disabled = s.masuk; $('b-pulang').disabled = !s.masuk || s.pulang;
    flash ? note('home', flash.t, flash.k) : s.titik ? note('home', '') : note('home', 'Titik lokasi instansi belum ditetapkan. Absen Anda akan diperiksa guru.', 'warn');
    show('home');
  }).withFailureHandler(x => fail(x, 'home')).status(tok);
}

function openCam(j) {
  jenis = j; busy(true);
  google.script.run.withSuccessHandler(s => {
    busy(false); st = s; offset = s.now - Date.now();
    $('c-judul').textContent = 'Absen ' + j.toLowerCase();
    $('c-tan').textContent = 'Tantangan: ' + s.tantangan;
    $('c-hint').textContent = 'Wajah, papan nama ' + s.instansi + ', dan tantangan di atas harus terlihat dalam foto.';
    show('cam'); startCam();
  }).withFailureHandler(x => fail(x, 'home')).status(tok);
}

async function startCam() {
  foto = null; $('prev').hidden = true; $('video').hidden = false;
  ['shot'].forEach(i => $(i).hidden = false); $('send').hidden = $('again').hidden = true; $('flip').hidden = false;
  note('cam', '');
  try {
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
    $('video').srcObject = stream; $('video').style.transform = facing === 'user' ? 'scaleX(-1)' : 'none';
  } catch (e) { stream = null; note('cam', 'Kamera tidak bisa dibuka (' + e.name + '). Izinkan akses kamera, dan buka tautan lewat Chrome atau Safari.'); }
  startGps(); upd();
}
function startGps() {
  if (watchId != null) return;
  watchId = navigator.geolocation.watchPosition(p => {
    pos = p; $('gps').textContent = 'Lokasi siap (akurasi ±' + Math.round(p.coords.accuracy) + ' m)'; upd();
  }, () => { $('gps').textContent = 'Lokasi gagal. Izinkan akses lokasi dan aktifkan GPS.'; },
  { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
}
const upd = () => $('shot').disabled = !(stream && pos);
function stopCam() {
  if (stream) stream.getTracks().forEach(t => t.stop()); stream = null;
  if (watchId != null) navigator.geolocation.clearWatch(watchId); watchId = null; pos = null;
}

$('shot').onclick = () => {
  if (Date.now() - pos.timestamp > 90000) return note('cam', 'Lokasi belum diperbarui. Tunggu sebentar lalu coba lagi.', 'warn');
  const v = $('video'), w = Math.min(v.videoWidth, 720), h = Math.round(v.videoHeight * w / v.videoWidth);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.drawImage(v, 0, 0, w, h);
  const P = pos.coords, t = new Date(Date.now() + offset);
  const lines = [st.nama + ' | ' + st.instansi,
    t.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'medium' }) + ' WIB',
    P.latitude.toFixed(6) + ', ' + P.longitude.toFixed(6) + ' (±' + Math.round(P.accuracy) + ' m)',
    'Tantangan: ' + st.tantangan];
  const fs = Math.max(13, Math.round(w / 34)), pad = Math.round(fs * .6), bh = lines.length * fs * 1.35 + pad * 2;
  x.fillStyle = 'rgba(0,0,0,.62)'; x.fillRect(0, h - bh, w, bh);
  x.fillStyle = '#fff'; x.font = '600 ' + fs + 'px system-ui,sans-serif'; x.textBaseline = 'top';
  lines.forEach((l, i) => x.fillText(l, pad, h - bh + pad + i * fs * 1.35));
  foto = c.toDataURL('image/jpeg', .72);
  snap = { lat: P.latitude, lng: P.longitude, akurasi: P.accuracy };
  $('prev').src = foto; $('prev').hidden = false; $('video').hidden = true;
  $('shot').hidden = $('flip').hidden = true; $('send').hidden = $('again').hidden = false; note('cam', '');
};
$('again').onclick = () => startCam();
$('flip').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; startCam(); };
$('cancel').onclick = () => { stopCam(); load(); };
$('send').onclick = () => {
  busy(true);
  google.script.run.withSuccessHandler(r => {
    stopCam();
    load({ t: 'Absen ' + r.jenis.toLowerCase() + ' tercatat pukul ' + r.jam + (r.telat ? ' (terlambat).' : '.'), k: r.telat ? 'warn' : 'good' });
  }).withFailureHandler(x => fail(x, 'cam'))
    .absen(tok, { jenis: jenis, lat: snap.lat, lng: snap.lng, akurasi: snap.akurasi, tantangan: st.tantangan, foto: foto });
};
$('b-masuk').onclick = () => openCam('Masuk');
$('b-pulang').onclick = () => openCam('Pulang');
$('b-keluar').onclick = () => { tok = null; show('login'); };
