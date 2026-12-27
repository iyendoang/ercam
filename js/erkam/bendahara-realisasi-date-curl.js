(async () => {
    console.log("🚀 REALISASI Massal — Bendahara");
    const DOMAIN = "https://api-gateway-erkam-v2.kemenag.go.id";
    const DRY_RUN = true;

    const raw = sessionStorage.getItem('auth') || localStorage.getItem('auth');
    if (!raw) return console.error("❌ Belum login.");
    const token = (JSON.parse(raw).token || '').replace(/^Bearer\s+/i, '');
    const headers = {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
        "X-Erkam-Year": "2026"
    };
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    const res = await fetch(`${DOMAIN}/api/v2/realization-services/realizations/biaya?tahun=2026`, { headers });
    if (!res.ok) return console.error("Gagal list:", res.status);
    const list = (await res.json()).return ?? [];
    console.log(`📊 Total: ${list.length} | Status unik:`, [...new Set(list.map(i => i.status))]);

    const targets = list.filter(i => i.status === "MENUNGGU_REALISASI");
    console.log(`🎯 Target realisasi (MENUNGGU_REALISASI): ${targets.length}`);
    if (!targets.length) return console.log("✅ Tidak ada antrean realisasi.");

    console.table(targets.slice(0,5).map(i => ({ id:i.id, ket:i.keterangan, status:i.status })));

    if (DRY_RUN) return console.warn("⏸️ DRY_RUN=true. Set false untuk eksekusi.");

    let sukses = 0, gagal = 0;
    for (let i = 0; i < targets.length; i++) {
        const item = targets[i];
        console.log(`[${i+1}/${targets.length}] ${item.keterangan}`);
        try {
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
            if (r.status === 401 || r.status === 403) { console.error("❌ Token expired. Stop."); break; }
            if (r.ok) { sukses++; console.log("   ✅ OK"); }
            else { gagal++; console.log(`   ❌ ${r.status} ${(await r.text()).slice(0,100)}`); }
        } catch(e) { gagal++; console.warn("   ⚠️", e.message); }
        await sleep(800);
    }
    console.log(`🎉 Selesai. Sukses=${sukses}, Gagal=${gagal}`);
})();
