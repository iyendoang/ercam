(async () => {
    console.log("🚀 Memulai Approval Massal...");

    const storageData = sessionStorage.getItem('auth') || localStorage.getItem('auth');
    if (!storageData) return console.error("❌ Token tidak ada. Login dulu.");
    const BEARER_TOKEN = JSON.parse(storageData).token;
    if (!BEARER_TOKEN) return console.error("❌ Token tidak valid.");

    const BASE = "https://api-gateway-erkam-v2.kemenag.go.id/api/v2";
    const headers = {
        "Authorization": `Bearer ${BEARER_TOKEN}`,
        "Content-Type": "application/json",
        "X-Erkam-Year": "2026"
    };
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    const res = await fetch(`${BASE}/realization-services/realizations/biaya?tahun=2026`, { headers });
    const data = await res.json();

    const targets = (data.return || []).filter(item =>
        item.kepalaMadrasahApproved !== "True" &&
        item.kepalaMadrasahApproved !== true
    );

    if (!targets.length) return console.log("✅ Tidak ada yang perlu di-approve.");

    console.log(`🔎 ${targets.length} antrean ditemukan.`);

    for (let i = 0; i < targets.length; i++) {
        const item = targets[i];
        console.log(`[${i+1}/${targets.length}] ${item.keterangan || item.noNotaFormat}`);
        const r = await fetch(`${BASE}/realization-services/realizations/biaya/approval/${item.id}`, {
            method: "PUT",
            headers,
            body: JSON.stringify({
                id: item.id,
                approveStatus: "MENUNGGU_REALISASI",
                keterangan: ""
            })
        });
        console.log(r.ok ? "✅ OK" : `❌ Gagal ${r.status}`);
        await sleep(800);
    }
    console.log("🎉 Selesai.");
})();
