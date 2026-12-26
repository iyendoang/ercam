(async () => {
    console.log("🚀 Realisasi & Approval Massal...");

    const DOMAIN = "https://api-gateway-erkam-v2.kemenag.go.id";

    // Ambil token otomatis dari storage (tanpa input manual)
    const raw = sessionStorage.getItem('auth') || localStorage.getItem('auth');
    if (!raw) { console.error("❌ Belum login / token tidak ada."); return; }
    const BEARER_TOKEN = (JSON.parse(raw).token || '').replace(/^Bearer\s+/i, '');
    if (!BEARER_TOKEN) { console.error("❌ Token kosong."); return; }

    const headers = {
        "Authorization": `Bearer ${BEARER_TOKEN}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
        "X-Erkam-Year": "2026"
    };
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    const res = await fetch(`${DOMAIN}/api/v2/realization-services/realizations/biaya?tahun=2026`, { headers });
    if (!res.ok) { console.error("Gagal list:", res.status); return; }

    const data = await res.json();
    const list = data.return ?? data.data ?? data.result ?? [];
    console.log(`📊 Total: ${list.length}`);
    console.log(`📌 Status unik:`, [...new Set(list.map(i => i.status))]);

    let rCount = 0, aCount = 0;

    for (const item of list) {
        if (item.status === "MENUNGGU_REALISASI") {
            console.log(`📝 Realisasi: ${item.keterangan}`);
            const tglNota = new Date(item.tanggalNota);
            const formatTanggal = new Date(tglNota.getTime() + 60000)
                .toISOString().replace('T', ' ').substring(0, 19);
            const r = await fetch(`${DOMAIN}/api/v2/realization-services/realizations/biaya/realisasi`, {
                method: "POST", headers,
                body: JSON.stringify({
                    id: item.id,
                    tanggalRealisasi: formatTanggal,
                    realisasiNoReferensi: "BOS-" + (item.noNota || "1"),
                    penerimaRekeningId: null,
                    biayaSumberDanas: item.biayaSumberDanas
                })
            });
            console.log(r.ok ? "   ✅ OK" : `   ❌ ${r.status}`);
            if (r.ok) rCount++;
            await sleep(800);
        }

        if (item.status === "MENUNGGU_DISETUJUI") {
            console.log(`✅ Approval: ${item.keterangan}`);
            const r = await fetch(`${DOMAIN}/api/v2/realization-services/realizations/biaya/approval/${item.id}`, {
                method: "PUT", headers,
                body: JSON.stringify({ id: item.id, approveStatus: "MENUNGGU_REALISASI", keterangan: "" })
            });
            console.log(r.ok ? "   ✅ OK" : `   ❌ ${r.status}`);
            if (r.ok) aCount++;
            await sleep(800);
        }
    }
    console.log(`🎉 Selesai. Realisasi=${rCount}, Approval=${aCount}`);
})();
