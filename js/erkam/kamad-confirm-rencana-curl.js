// ============================================================
// Approval Massal RRK 2026 — Level Kepala Madrasah (Fixed)
// Endpoint: PUT /api/v2/planning-services/rencana-rincian-kegiatan-definitif/status/{id}?id=...&status=DISETUJUI&komentar=
// Terverifikasi: mengisi kepalaMadrasahApproved = "1"
// ============================================================
(async () => {
  console.log("🚀 Approval Massal RRK 2026 — Kepala Madrasah");

  const DOMAIN = 'https://api-gateway-erkam-v2.kemenag.go.id';
  const TAHUN = 2026;
  const STATUS_TARGET = 'DISETUJUI';
  const DRY_RUN = false;      // 🔴 true = preview; set false untuk eksekusi
  const MAX_ITEMS = 100;     // batasi jumlah yang diproses
  const DELAY_MS = 800;      // jeda antar request (ms)

  // 1) Ambil token otomatis dari storage (tanpa input manual)
  const raw = sessionStorage.getItem('auth') || localStorage.getItem('auth');
  if (!raw) {
    console.error("❌ Token tidak ada. Pastikan sudah login di aplikasi.");
    return;
  }
  const token = (JSON.parse(raw).token || '').replace(/^Bearer\s+/i, '');
  if (!token) {
    console.error("❌ Token kosong / format tidak sesuai.");
    return;
  }

  // Cek payload token (opsional, untuk memastikan role)
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    console.log(`👤 ${payload.nama_user} | Role: ${payload.kode_role}`);
    if (payload.kode_role !== 'kepala_madrasah') {
      console.warn(`⚠️ Role bukan kepala_madrasah (${payload.kode_role}). Hati-hati!`);
    }
  } catch (e) {
    console.warn("⚠️ Gagal decode token payload:", e.message);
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

  if (res.status === 401 || res.status === 403) {
    console.error("❌ Token expired / forbidden.");
    return;
  }
  if (!res.ok) {
    console.error("❌ List gagal:", res.status);
    return;
  }

  const data = await res.json();
  const list = data.return ?? data.data ?? data.result ?? [];
  console.log(`📊 Total item: ${list.length}`);

  // 3) Filter: belum di-approve kepala madrasah DAN status bukan DISETUJUI
  const targets = list.filter(it =>
    it.status !== STATUS_TARGET &&
    (it.kepalaMadrasahApproved === null ||
     it.kepalaMadrasahApproved === '' ||
     it.kepalaMadrasahApproved === undefined)
  );
  console.log(`🎯 Target (kepalaMadrasahApproved null, status≠DISETUJUI): ${targets.length}`);

  if (!targets.length) {
    console.log("✅ Tidak ada antrean.");
    return;
  }

  const toProcess = targets.slice(0, MAX_ITEMS);

  console.log("📋 Preview 5 pertama:");
  console.table(toProcess.slice(0, 5).map((it, i) => ({
    no: i + 1,
    id: it.id,
    komponen: it.komponenBiayaNama,
    jumlah: it.jumlahTotal,
    status: it.status,
    kmApproved: it.kepalaMadrasahApproved,
  })));

  if (DRY_RUN) {
    console.warn(`⏸️ DRY_RUN=true. Set DRY_RUN=false untuk kirim ${toProcess.length} PUT.`);
    return;
  }

  if (!confirm(`Approve ${toProcess.length} RRK sebagai kepala madrasah?`)) return;

  // 4) Eksekusi
  let sukses = 0, gagal = 0;
  const gagalList = [];

  for (let i = 0; i < toProcess.length; i++) {
    const item = toProcess[i];
    const id = item.id;
    const label = `[${i+1}/${toProcess.length}] ${item.komponenBiayaNama ?? id} (Rp${(item.jumlahTotal || 0).toLocaleString('id-ID')})`;
    console.log(`▶️ ${label}`);

    const url = `${DOMAIN}/api/v2/planning-services/rencana-rincian-kegiatan-definitif/status/${id}`
              + `?id=${id}&status=${encodeURIComponent(STATUS_TARGET)}&komentar=`;

    let ok = false;
    for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
      try {
        const r = await fetch(url, {
          method: 'PUT',
          headers,
          credentials: 'include',
          body: JSON.stringify(item), // body objek item lengkap
        });

        if (r.status === 401 || r.status === 403) {
          console.error("❌ Token expired/forbidden di tengah proses. Berhenti.");
          console.log(`Ringkasan: sukses=${sukses}, gagal=${gagal}`);
          window.__approvalResult = { sukses, gagal, gagalList };
          return;
        }

        if (r.ok) {
          sukses++; ok = true;
          console.log(`   ✅ Sukses (attempt ${attempt})`);
        } else {
          const errText = await r.text().catch(() => '');
          console.warn(`   ⚠️ Attempt ${attempt}: ${r.status} ${errText.slice(0,150)}`);
          if (attempt < 3) await sleep(1500 * attempt);
        }
      } catch (e) {
        console.warn(`   ⚠️ Attempt ${attempt} net error:`, e.message);
        if (attempt < 3) await sleep(1500 * attempt);
      }
    }

    if (!ok) {
      gagal++;
      gagalList.push(item);
      console.error(`   ❌ Gagal final: ${label}`);
    }

    await sleep(DELAY_MS);
  }

  console.log("🎉 Selesai!");
  console.log(`📈 Sukses=${sukses}, Gagal=${gagal}`);
  if (gagalList.length) {
    console.warn("Daftar gagal:");
    console.table(gagalList.map(it => ({ id: it.id, komponen: it.komponenBiayaNama })));
  }
  window.__approvalResult = { sukses, gagal, gagalList };
  console.log("💾 Tersimpan di window.__approvalResult");
})();
