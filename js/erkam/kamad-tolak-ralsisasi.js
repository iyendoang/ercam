// ============================================================
// TOLAK/BATAL Realisasi 2026 — Tahap 2 (BOS Semester 2)
// Target: status SELESAI atau MENUNGGU_REALISASI
// Endpoint: PUT /api/v2/realization-services/realizations/biaya/approval/{id}
// Body: {"id":..., "approveStatus":"DITOLAK", "keterangan":"..."}
// Terverifikasi: item SELESAI bisa ditolak → "Data Berhasil di simpan"
// ============================================================
(async () => {
  console.log("🚀 TOLAK/BATAL Realisasi 2026 — Tahap 2");

  const DOMAIN = 'https://api-gateway-erkam-v2.kemenag.go.id';
  const TAHUN = 2026;
  const APPROVE_STATUS = 'DITOLAK';
  const KETERANGAN = '';                   // isi catatan jika perlu, mis. 'revisi'
  const KODE_SUMBER_DANA = 'apbn_bos_semester_2'; // 🔴 tahap 2
  const STATUS_TARGETS = ['SELESAI', 'MENUNGGU_REALISASI']; // 🔴 yang ditolak
  const DRY_RUN = true;                    // true = preview; false = eksekusi
  const MAX_ITEMS = 200;
  const DELAY_MS = 800;

  // 1) Token otomatis dari storage
  const raw = sessionStorage.getItem('auth') || localStorage.getItem('auth');
  if (!raw) { console.error("❌ Token tidak ada. Login dulu sebagai kepala madrasah."); return; }
  const token = (JSON.parse(raw).token || '').replace(/^Bearer\s+/i, '');
  if (!token) { console.error("❌ Token kosong."); return; }

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    console.log(`👤 ${payload.nama_user} | Role: ${payload.kode_role}`);
    if (payload.kode_role !== 'kepala_madrasah') {
      console.warn(`⚠️ Role bukan kepala_madrasah (${payload.kode_role}). Hati-hati!`);
    }
  } catch (e) { console.warn("⚠️ Gagal decode token:", e.message); }

  const headers = {
    "Authorization": `Bearer ${token}`,
    "Content-Type": "application/json",
    "Accept": "application/json",
    "X-Erkam-Year": String(TAHUN),
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // 2) Ambil list realisasi
  console.log("📥 Mengambil daftar realisasi...");
  const res = await fetch(
    `${DOMAIN}/api/v2/realization-services/realizations/biaya?tahun=${TAHUN}`,
    { headers }
  );
  if (res.status === 401 || res.status === 403) { console.error("❌ Token expired/forbidden."); return; }
  if (!res.ok) { console.error("❌ List gagal:", res.status); return; }

  const data = await res.json();
  const list = data.return ?? data.data ?? data.result ?? [];
  console.log(`📊 Total item: ${list.length}`);
  console.log(`📌 Status unik:`, [...new Set(list.map(i => i.status))]);

  // 3) Filter: tahap 2 (apbn_bos_semester_2) DAN status SELESAI / MENUNGGU_REALISASI
  const targets = list.filter(it => {
    const sumber = (it.biayaSumberDanas || []).some(
      b => (b.kodeSumberDana || '').toLowerCase() === KODE_SUMBER_DANA
    );
    const statusOk = STATUS_TARGETS.includes((it.status || '').toUpperCase());
    return sumber && statusOk;
  });

  console.log(`🎯 Target tahap 2 & status [${STATUS_TARGETS.join(', ')}]: ${targets.length}`);
  if (!targets.length) { console.log("✅ Tidak ada antrean."); return; }

  const toProcess = targets.slice(0, MAX_ITEMS);

  console.log("📋 Preview 5 pertama:");
  console.table(toProcess.slice(0, 5).map((it, i) => ({
    no: i + 1,
    id: it.id,
    ket: it.keterangan,
    total: it.grandTotal,
    status: it.status,
    sumber: (it.biayaSumberDanas || []).map(b => b.kodeSumberDana).join(','),
  })));

  if (DRY_RUN) {
    console.warn(`⏸️ DRY_RUN=true. Set false untuk kirim ${toProcess.length} PUT.`);
    return;
  }

  if (!confirm(`TOLAK/BATAL ${toProcess.length} realisasi tahap 2?`)) return;

  // 4) Eksekusi
  let sukses = 0, gagal = 0;
  const gagalList = [];

  for (let i = 0; i < toProcess.length; i++) {
    const item = toProcess[i];
    const id = item.id;
    console.log(`[${i+1}/${toProcess.length}] ${item.keterangan ?? id} (Rp${(item.grandTotal||0).toLocaleString('id-ID')}) [${item.status}]`);

    let ok = false;
    for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
      try {
        const r = await fetch(
          `${DOMAIN}/api/v2/realization-services/realizations/biaya/approval/${id}`,
          {
            method: 'PUT',
            headers,
            body: JSON.stringify({
              id: id,
              approveStatus: APPROVE_STATUS,
              keterangan: KETERANGAN
            })
          }
        );
        if (r.status === 401 || r.status === 403) {
          console.error("❌ Token expired/forbidden. Berhenti.");
          window.__tolakRealisasi = { sukses, gagal, gagalList };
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
  if (gagalList.length) {
    console.warn("Daftar gagal:");
    console.table(gagalList.map(it => ({ id: it.id, ket: it.keterangan, status: it.status })));
  }
  window.__tolakRealisasi = { sukses, gagal, gagalList };
})();
