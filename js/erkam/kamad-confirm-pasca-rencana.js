(async () => {
  const token = JSON.parse(localStorage.getItem('auth') || sessionStorage.getItem('auth')).token;
  const res = await fetch('https://api-gateway-erkam-v2.kemenag.go.id/api/v2/planning-services/rencana-rincian-kegiatan-definitif?tahun=2026', {
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json', 'X-Erkam-Year': '2026' },
    credentials: 'include'
  });
  const data = await res.json();
  const list = data.return ?? data.data ?? data.result ?? data;

  const belum = list.filter(it => it.status !== 'DISETUJUI');
  const sudahKM = list.filter(it => it.kepalaMadrasahApproved === '1');
  const sudahStatus = list.filter(it => it.status === 'DISETUJUI');

  console.log('Total item        :', list.length);
  console.log('Status DISETUJUI  :', sudahStatus.length);
  console.log('KM approved = "1" :', sudahKM.length);
  console.log('Belum DISETUJUI   :', belum.length);

  if (belum.length) {
    console.log('Sisa belum approve:');
    console.table(belum.map(it => ({
      id: it.id,
      komponen: it.komponenBiayaNama,
      status: it.status,
      km: it.kepalaMadrasahApproved,
      jumlah: it.jumlahTotal
    })));
  }

  // Cek konsistensi: status DISETUJUI tapi KM masih null?
  const aneh = list.filter(it => it.status === 'DISETUJUI' && it.kepalaMadrasahApproved !== '1');
  if (aneh.length) {
    console.warn('⚠️ Tidak konsisten (DISETUJUI tapi KM≠"1"):', aneh.length);
    console.table(aneh.map(it => ({ id: it.id, status: it.status, km: it.kepalaMadrasahApproved })));
  } else {
    console.log('✅ Konsisten: semua DISETUJUI punya KM="1"');
  }
})();
