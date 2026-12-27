// ============================================================
// Tolak / Beri Catatan Revisi RRK 2026 — Tahap 2 (BOS Semester 2)
// Endpoint: PUT /api/v2/planning-services/rencana-rincian-kegiatan-definitif/status/{id}
// Query: ?id={id}&status=DITOLAK&komentar={catatan}
// Body: objek item lengkap
// ============================================================
(async () => {
  console.log("🚀 Tolak / Catatan Revisi RRK 2026 — Tahap 2");

  const DOMAIN = 'https://api-gateway-erkam-v2.kemenag.go.id';
  const TAHUN = 2026;
  const STATUS_TARGET = 'DITOLAK';       // atau sesuai status yang diizinkan
  const KOMENTAR = 'revisi';             // ganti sesuai catatan bendahara
  const KODE_SUMBER_DANA = 'apbn_bos_semester_2'; // 🔴 filter tahap 2
  const DRY_RUN = false;                  // true = preview; false = eksekusi
  const MAX_ITEMS = 100;
  const DELAY_MS = 800;

  // 1) Token otomatis dari storage
  const raw = sessionStorage.getItem('auth') || localStorage.getItem('auth');
  if (!raw) { console.error("❌ Token tidak ada. Login dulu."); return; }
  const token = (JSON.parse(raw).token || '').replace(/^Bearer\s+/i, '');
  if (!token) { console.error("❌ Token kosong."); return; }

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    console.log(`👤 ${payload.nama_user} | Role: ${payload.kode_role}`);
    if (payload.kode_role !== 'kepala_madrasah' && payload.kode_role !== 'bendahara_madrasah') {
      console.warn(`⚠️ Role bukan kamad/bendahara (${payload.kode_role}). Hati-hati!`);
    }
  } catch (e) {
    console.warn("⚠️ Gagal decode token:", e.message);
  }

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
  if (res.status === 401 || res.status === 403) { console.error("❌ Token expired."); return; }
  if (!res.ok) { console.error("❌ List gagal:", res.status); return; }

  const data = await res.json();
  const list = data.return ?? data.data ?? data.result ?? [];
  console.log(`📊 Total item: ${list.length}`);

  // 3) Filter: tahap 2 (sumber dana apbn_bos_semester_2) dan belum DITOLAK
  const targets = list.filter(it => {
    const sumber = (it.alokasiPendapatan || []).some(
      a => a.rencana_pendapatan?.kode_sumber_dana === KODE_SUMBER_DANA
    );
    return sumber && it.status !== STATUS_TARGET;
  });

  console.log(`🎯 Target tahap 2 (${KODE_SUMBER_DANA}) belum DITOLAK: ${targets.length}`);
  if (!targets.length) { console.log("✅ Tidak ada antrean."); return; }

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
    console.warn(`⏸️ DRY_RUN=true. Set false untuk kirim ${toProcess.length} PUT.`);
    return;
  }

  if (!confirm(`Tolak/beri catatan revisi ${toProcess.length} RRK tahap 2?`)) return;

  // 4) Eksekusi
  let sukses = 0, gagal = 0;
  const gagalList = [];

  for (let i = 0; i < toProcess.length; i++) {
    const item = toProcess[i];
    const id = item.id;
    console.log(`[${i+1}/${toProcess.length}] ${item.komponenBiayaNama ?? id} (Rp${(item.jumlahTotal||0).toLocaleString('id-ID')})`);

    const url = `${DOMAIN}/api/v2/planning-services/rencana-rincian-kegiatan-definitif/status/${id}`
              + `?id=${id}&status=${encodeURIComponent(STATUS_TARGET)}&komentar=${encodeURIComponent(KOMENTAR)}`;

    let ok = false;
    for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
      try {
        const r = await fetch(url, {
          method: 'PUT', headers, credentials: 'include',
          body: JSON.stringify(item), // body objek item lengkap
        });
        if (r.status === 401 || r.status === 403) {
          console.error("❌ Token expired. Berhenti.");
          window.__tolakResult = { sukses, gagal, gagalList };
          return;
        }
        if (r.ok) {
          sukses++; ok = true;
          console.log(`   ✅ Sukses (attempt ${attempt})`);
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
    if (!ok) { gagal++; gagalList.push(item); console.error(`   ❌ Gagal: ${id}`); }
    await sleep(DELAY_MS);
  }

  console.log("🎉 Selesai!");
  console.log(`📈 Sukses=${sukses}, Gagal=${gagal}`);
  window.__tolakResult = { sukses, gagal, gagalList };
})();
