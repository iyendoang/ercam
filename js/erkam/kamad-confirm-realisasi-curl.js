(async () => {
    console.log("🚀 Approval Massal — hanya MENUNGGU_DISETUJUI");

    const storageData = sessionStorage.getItem('auth') || localStorage.getItem('auth');
    if (!storageData) return console.error("❌ Token tidak ada. Login dulu.");
    const BEARER_TOKEN = JSON.parse(storageData).token;
    if (!BEARER_TOKEN) return console.error("❌ Token tidak valid.");

    const BASE = "https://api-gateway-erkam-v2.kemenag.go.id/api/v2";
    const headers = {
        "Authorization": `Bearer ${BEARER_TOKEN}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
        "X-Erkam-Year": "2026"
    };
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const DRY_RUN = false; // true = preview; false = eksekusi

    const res = await fetch(`${BASE}/realization-services/realizations/biaya?tahun=2026`, { headers });
    if (!res.ok) { console.error("❌ Gagal ambil list:", res.status); return; }
    const data = await res.json();
    const list = data.return || [];

    console.log(`📊 Total item: ${list.length}`);
    console.log(`📌 Status unik:`, [...new Set(list.map(i => i.status))]);

    // 🔒 Filter ketat: hanya MENUNGGU_DISETUJUI & belum di-approve
    const targets = list.filter(item =>
        (item.status || "").toUpperCase() === "MENUNGGU_DISETUJUI" &&
        item.kepalaMadrasahApproved !== "True" &&
        item.kepalaMadrasahApproved !== true
    );

    if (!targets.length) return console.log("✅ Tidak ada yang perlu di-approve.");

    console.log(`🔎 ${targets.length} antrean ditemukan.`);
    console.table(targets.slice(0, 5).map((it, i) => ({
        no: i + 1,
        id: it.id,
        ket: it.keterangan,
        status: it.status,
        km: it.kepalaMadrasahApproved
    })));

    if (DRY_RUN) {
        console.warn(`⏸️ DRY_RUN=true. Set false untuk kirim ${targets.length} PUT.`);
        return;
    }

    if (!confirm(`Approve ${targets.length} item MENUNGGU_DISETUJUI?`)) return;

    let sukses = 0, gagal = 0;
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
        if (r.ok) { sukses++; console.log("✅ OK"); }
        else { gagal++; console.log(`❌ Gagal ${r.status}`); }
        await sleep(800);
    }
    console.log(`🎉 Selesai. Sukses=${sukses}, Gagal=${gagal}`);
})();
