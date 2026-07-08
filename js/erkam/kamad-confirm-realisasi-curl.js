(async () => {
    console.log("🚀 Memulai proses Approval Massal dengan Auto-Token...");

    // 1. Mengambil Token secara otomatis dari Storage
    // Ganti 'auth' dengan nama key yang sesuai di Session/Local Storage aplikasi Anda
    const storageData = sessionStorage.getItem('auth') || localStorage.getItem('auth');

    if (!storageData) {
        console.error("❌ Token tidak ditemukan di Storage. Silakan login terlebih dahulu.");
        return;
    }

    const userData = JSON.parse(storageData);
    const BEARER_TOKEN = userData.token; // Mengambil dari struktur objek yang Anda berikan

    if (!BEARER_TOKEN) {
        console.error("❌ Token ditemukan tapi formatnya tidak sesuai.");
        return;
    }

    const headers = {
        "Authorization": `Bearer ${BEARER_TOKEN}`,
        "Content-Type": "application/json",
        "X-Erkam-Year": "2026"
    };

    const sleep = ms => new Promise(r => setTimeout(r, ms));

    // 2. Ambil data list biaya dari API
    console.log("📥 Mengambil daftar data dari server...");
    const res = await fetch("https://api-gateway.erkam-v2.kemenag.go.id/api/v2/realization-services/realizations/biaya?tahun=2026", {
        method: "GET",
        headers: headers
    });

    const data = await res.json();
    const targets = data.return.filter(item => item.status === "MENUNGGU_DISETUJUI");

    if (targets.length === 0) {
        console.log("✅ Tidak ada antrean persetujuan.");
        return;
    }

    console.log(`🔎 Ditemukan ${targets.length} antrean. Memproses...`);

    // 3. Eksekusi Approval
    for (let i = 0; i < targets.length; i++) {
        const item = targets[i];
        console.log(`[${i + 1}/${targets.length}] Menyetujui: ${item.keterangan}...`);

        const approveRes = await fetch(`https://api-gateway.erkam-v2.kemenag.go.id/api/v2/realization-services/realizations/biaya/approval/${item.id}`, {
            method: "PUT",
            headers: headers,
            body: JSON.stringify({
                "id": item.id,
                "approveStatus": "MENUNGGU_REALISASI",
                "keterangan": ""
            })
        });

        if (approveRes.ok) {
            console.log(`✅ Sukses: ${item.keterangan}`);
        } else {
            console.error(`❌ Gagal: ${item.keterangan} - ${approveRes.status}`);
        }

        await sleep(800); // Jeda aman
    }

    console.log("🎉 Semua proses Approval selesai!");
})();