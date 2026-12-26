// ============================================================
// Approval Massal REALISASI/BIAYA 2026 — Kepala Madrasah
// Endpoint: PUT .../realization-services/realizations/biaya/approval/{id}
// Body: {"id":..., "approveStatus":"MENUNGGU_REALISASI", "keterangan":""}
// ============================================================
(async () => {
  console.log("🚀 Approval Massal REALISASI 2026 — Kepala Madrasah");

  const DOMAIN = 'https://api-gateway-erkam-v2.kemenag.go.id';
  const TAHUN = 2026;
  const APPROVE_STATUS = 'MENUNGGU_REALISASI';  // sesuai curl Anda
  const DRY_RUN = true;    // 🔴 true = preview; false = eksekusi
  const MAX_ITEMS = 100;
  const DELAY_MS = 800;

  // 1) Token
  const raw = sessionStorage.getItem('auth') || localStorage.getItem('auth');
  if (!raw) { console.error("❌ Token tidak ada."); return; }
  const token = (JSON.parse(raw).token || '').replace(/^Bearer\s+/i, '');
  if (!token) { console.error("❌ Token kosong."); return; }

  const payload = JSON.parse(atob(token.split('.')[1]));
  console.log(`👤 ${payload.nama_user} | Role: ${payload.kode_role}`);

  const headers = {
    "Authorization": `Bearer ${token}`,
    "Content-Type": "application/json",
    "Accept": "application/json",
    "X-Erkam-Year": String(TAHUN),
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // 2) Ambil list realisasi/biaya
  console.log("📥 Mengambil daftar realisasi/biaya...");
  const res = await fetch(`${DOMAIN}/api/v2/realization-services/realizations/biaya?tahun=${TAHUN}`,
    { headers });
  if (res.status === 401 || res.status === 403) { console.error("❌ Token expired."); return; }
  if (!res.ok) { console.error("❌ List gagal:", res.status); return; }

  const data = await res.json();
  const list = data.return ?? data.data ?? data.result ?? data;
  console.log(`📊 Total item: ${list.length}`);

  // 3) Filter: BELUM di-approve kepala madrasah
  // Di response Anda: kepalaMadrasahApproved = "True" atau "False"
  const targets = list.filter(it =>
    it.kepalaMadrasahApproved !== "True" &&
    it.kepalaMadrasahApproved !== true
  );
  console.log(`🎯 Target belum approve: ${targets.length}`);

  if (!targets.length) { console.log("✅ Tidak ada antrean."); return; }

  const toProcess = targets.slice(0, MAX_ITEMS);

  console.log("📋 Preview 5 pertama:");
  console.table(toProcess.slice(0, 5).map((it, i) => ({
    no: i + 1,
    id: it.id,
    ket: it.keterangan,
    noNota: it.noNotaFormat,
    total: it.grandTotal,
    status: it.status,
    kmApproved: it.kepalaMadrasahApproved,
  })));

  if (DRY_RUN) {
    console.warn(`⏸️ DRY_RUN=true. Set false untuk kirim ${toProcess.length} PUT.`);
    return;
  }

  if (!confirm(`Approve ${toProcess.length} realisasi sebagai kepala madrasah?`)) return;

  // 4) Eksekusi
  let sukses = 0, gagal = 0;
  const gagalList = [];

  for (let i = 0; i < toProcess.length; i++) {
    const item = toProcess[i];
    const id = item.id;
    console.log(`[${i+1}/${toProcess.length}] ${item.keterangan ?? id} (Rp${(item.grandTotal||0).toLocaleString('id-ID')})`);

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
              keterangan: ""
            }),
          }
        );
        if (r.status === 401 || r.status === 403) {
          console.error("❌ Token expired/forbidden. Berhenti.");
          window.__approvalResult = { sukses, gagal, gagalList };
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
    if (!ok) { gagal++; gagalList.push(item); }
    await sleep(DELAY_MS);
  }

  console.log("🎉 Selesai!");
  console.log(`📈 Sukses=${sukses}, Gagal=${gagal}`);
  window.__approvalResult = { sukses, gagal, gagalList };
})();
