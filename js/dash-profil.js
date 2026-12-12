// Halaman Profil pembimbing.
(() => {
  function profil(wadah) {
    const { nama, id } = Dash.pengguna(), kepala = el('div', 'd-hal-kepala'), box = el('div', 'd-profil');
    kepala.append(el('h2', '', 'Profil')); wadah.append(kepala, box);
    const muat = () => {
      box.textContent = ''; box.append(Dash.skeleton(1));
      DashData.hari().then(d => {
        box.textContent = '';
        const ident = el('section', 'd-panel d-identitas'), teks = el('div');
        teks.append(el('h3', '', nama), el('p', 'd-meta', 'ID Guru ' + id));
        ident.append(el('span', 'd-avatar', Dash.inisial(nama)), teks);
        const ins = {}; d.siswa.forEach(s => ins[s.instansi] = (ins[s.instansi] || 0) + 1);
        const nm = Object.keys(ins).sort((a, b) => a.localeCompare(b, 'id'));
        const info = el('section', 'd-panel');
        [['Peran', d.koord ? 'Koordinator PKL' : 'Pembimbing PKL'], ['Tahun pelajaran', Dash.config.tahun], ['Jumlah siswa', String(d.siswa.length)], ['Jumlah instansi', String(nm.length)]]
          .forEach(([k, v]) => { const r = el('div', 'd-baris'); r.append(el('span', '', k), el('strong', '', v)); info.append(r); });
        const daf = el('section', 'd-panel'); daf.append(el('h3', '', 'Instansi yang dibimbing'));
        if (!nm.length) daf.append(el('p', 'd-info', 'Belum ada instansi.'));
        nm.forEach(n => { const r = el('div', 'd-baris'); r.append(el('span', '', n), el('strong', '', ins[n] + ' siswa')); daf.append(r); });
        const out = el('button', 'd-btn d-btn-bahaya'); out.type = 'button'; out.append(Dash.ikon('keluar', 18), document.createTextNode('Keluar'));
        out.onclick = () => Dash.keluar();
        box.append(ident, info, daf, out);
      }).catch(e => { box.textContent = ''; box.append(Dash.galat(e, muat)); });
    };
    muat();
  }
  Dash.daftar({ id: 'profil', judul: 'Profil', ikon: 'pengguna', siap: true, render: profil });
})();
