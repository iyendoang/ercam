(async () => {
    console.log("🚀 Memulai proses Realisasi & Approval Massal (Fixed Version)...");

   const storageData = sessionStorage.getItem('auth') || localStorage.getItem('auth');
    if (!storageData) return console.error("❌ Token tidak ada. Login dulu.");
    const BEARER_TOKEN = JSON.parse(storageData).token;
    if (!BEARER_TOKEN) return console.error("❌ Token tidak valid.");
    const commonHeaders = {
        "Authorization": `Bearer ${BEARER_TOKEN}`,
        "Content-Type": "application/json",
        "X-Erkam-Year": "2026"
    };

    const sleep = ms => new Promise(r => setTimeout(r, ms));

    // 1. Ambil data list biaya terbaru
    const res = await fetch("https://api-gateway.erkam-v2.kemenag.go.id/api/v2/realization-services/realizations/biaya?tahun=2026", {
        method: "GET",
        headers: commonHeaders
    });

    if (!res.ok) {
        console.error("Gagal mengambil data, status:", res.status);
        return;
    }

    const data = await res.json();

    for (const item of data.return) {
        // --- PROSES REALISASI ---
        if (item.status === "MENUNGGU_REALISASI") {
            console.log(`📝 Realisasi: ${item.keterangan}...`);

            const tglNota = new Date(item.tanggalNota);
            const tglRealisasi = new Date(tglNota.getTime() + 60000); // +1 menit dari tanggal nota
            const formatTanggal = tglRealisasi.toISOString().replace('T', ' ').substring(0, 19);

            const payload = {
                id: item.id,
                tanggalRealisasi: formatTanggal,
                realisasiNoReferensi: "BOS-" + (item.noNota || "1"),
                penerimaRekeningId: null,
                biayaSumberDanas: item.biayaSumberDanas
            };

            await fetch("https://api-gateway.erkam-v2.kemenag.go.id/api/v2/realization-services/realizations/biaya/realisasi", {
                method: "POST",
                headers: commonHeaders,
                body: JSON.stringify(payload)
            });
            await sleep(800);
        }

        // --- PROSES APPROVAL ---
        if (item.status === "MENUNGGU_DISETUJUI") {
            console.log(`✅ Approval: ${item.keterangan}...`);

            await fetch(`https://api-gateway.erkam-v2.kemenag.go.id/api/v2/realization-services/realizations/biaya/approval/${item.id}`, {
                method: "PUT",
                headers: commonHeaders,
                body: JSON.stringify({
                    "id": item.id,
                    "approveStatus": "MENUNGGU_REALISASI",
                    "keterangan": ""
                })
            });
            await sleep(800);
        }
    }
    console.log("🎉 Semua proses Realisasi & Approval selesai!");
})();
