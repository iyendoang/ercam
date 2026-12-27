// ============================================================
// HAPUS Massal RRK 2026 — Tahap 2 & Status DITOLAK
// Endpoint: DELETE /api/v2/planning-services/rencana-rincian-kegiatan-definitif/{id}
// Akun: Bendahara Madrasah
// ============================================================
(async () => {
  console.log("🚀 HAPUS Massal RRK 2026 — Tahap 2 & DITOLAK (Bendahara)");

  const DOMAIN = 'https://api-gateway-erkam-v2.kemenag.go.id';
  const TAHUN = 2026;
  const KODE_SUMBER_DANA = 'apbn_bos_semester_2'; // 🔴 tahap 2
  const STATUS_TARGET = 'DITOLAK';                // 🔴 hanya yang ditolak
  const DRY_RUN = false;                           // true = preview; false = eksekusi
  const MAX_ITEMS = 200;
  const DELAY_MS = 800;

  // 1) Token otomatis dari storage
  const raw = sessionStorage.getItem('auth') || localStorage.getItem('auth');
  if (!raw) { console.error("❌ Token tidak ada. Login dulu sebagai bendahara."); return; }
  const token = (JSON.parse(raw).token || '').replace(/^Bearer\s+/i, '');
  if (!token) { console.error("❌ Token kosong."); return; }

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    console.log(`👤 ${payload.nama_user} | Role: ${payload.kode_role}`);
    if (payload.kode_role !== 'bendahara_madrasah') {
      console.warn(`⚠️ Role bukan bendahara_madrasah (${payload.kode_role}). Hati-hati!`);
    }
  } catch (e) { console.warn("⚠️ Gagal decode token:", e.message); }

  const headers = {
    "Authorization": `Bearer ${token}`,
    "Content-Type": "application/json",
    "Accept": "application/json",
    "X-Erkam-Year": String(TAHUN),
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // 2) Ambil list RRK
  console.log("📥 Mengambil daftar RRK...");
  const res = await fetch(
    `${DOMAIN}/api/v2/planning-services/rencana-rincian-kegiatan-definitif?tahun=${TAHUN}`,
    { headers, credentials: 'include' }
  );
  if (res.status === 401 || res.status === 403) { console.error("❌ Token expired/forbidden."); return; }
  if (!res.ok) { console.error("❌ List gagal:", res.status); return; }

  const data = await res.json();
  const list = data.return ?? data.data ?? data.result ?? [];
  console.log(`📊 Total item: ${list.length}`);

  // 3) Filter diperketat: tahap 2 DAN status DITOLAK
  const targets = list.filter(it => {
    // cek sumber dana tahap 2
    const alokasi = it.alokasiPendapatan || it.alokasi_pendapatan || [];
    const isTahap2 = alokasi.some(a => {
      const rp = a.rencana_pendapatan || a.rencanaPendapatan || {};
      return rp.kode_sumber_dana === KODE_SUMBER_DANA;
    });
    // cek status DITOLAK (case-insensitive)
    const isDitolak = (it.status || '').toUpperCase() === STATUS_TARGET;
    return isTahap2 && isDitolak;
  });

  console.log(`🎯 Target tahap 2 (${KODE_SUMBER_DANA}) & status ${STATUS_TARGET}: ${targets.length}`);
  if (!targets.length) { console.log("✅ Tidak ada item tahap 2 berstatus DITOLAK."); return; }

  const toProcess = targets.slice(0, MAX_ITEMS);

  console.log("📋 Preview 5 pertama:");
  console.table(toProcess.slice(0, 5).map((it, i) => ({
    no: i + 1,
    id: it.id,
    komponen: it.komponenBiayaNama,
    jumlah: it.jumlahTotal,
    status: it.status,
    sumber: (it.alokasiPendapatan || []).map(a => a.rencana_pendapatan?.kode_sumber_dana).join(','),
  })));

  if (DRY_RUN) {
    console.warn(`⏸️ DRY_RUN=true. Set false untuk DELETE ${toProcess.length} item.`);
    return;
  }

  if (!confirm(`HAPUS ${toProcess.length} item RRK tahap 2 berstatus DITOLAK? Tidak bisa dibatalkan!`)) return;

  // 4) Eksekusi DELETE
  let sukses = 0, gagal = 0;
  const gagalList = [];

  for (let i = 0; i < toProcess.length; i++) {
    const item = toProcess[i];
    const id = item.id;
    console.log(`[${i+1}/${toProcess.length}] DELETE ${item.komponenBiayaNama ?? id} (Rp${(item.jumlahTotal||0).toLocaleString('id-ID')})`);

    let ok = false;
    for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
      try {
        const r = await fetch(
          `${DOMAIN}/api/v2/planning-services/rencana-rincian-kegiatan-definitif/${id}`,
          { method: 'DELETE', headers, credentials: 'include' }
        );
        if (r.status === 401 || r.status === 403) {
          console.error("❌ Token expired/forbidden. Berhenti.");
          window.__hapusResult = { sukses, gagal, gagalList };
          return;
        }
        if (r.ok) {
          sukses++; ok = true;
          console.log(`   ✅ Terhapus (attempt ${attempt})`);
        } else {
          const t = await r.text().catch(() => '');
          console.warn(`   ⚠️ Attempt ${attempt}: ${r.status} ${t.slice(0,150)}`);
          if (attempt < 3) await sleep(1500 * attempt);
        }
      } catch (e) {
        console.warn(`   ⚠️ Attempt ${attempt} error:`, e.message);
        if (attempt < 3) await sleep(1500 * attempt);
      }
    }
    if (!ok) { gagal++; gagalList.push(item); console.error(`   ❌ Gagal hapus: ${id}`); }
    await sleep(DELAY_MS);
  }

  console.log("🎉 Selesai!");
  console.log(`📈 Sukses=${sukses}, Gagal=${gagal}`);
  window.__hapusResult = { sukses, gagal, gagalList };
})();
