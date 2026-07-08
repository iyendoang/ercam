(async () => {
    console.log("🚀 Memulai proses Realisasi & Approval Massal (Fixed Version)...");

    // Token Bearer utuh (langsung dari cURL Anda)
    const BEARER_TOKEN = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIzMTczMDE2ODEyODUwMDE0IiwiZ3JvdXBfcm9sZSI6Im1hZHJhc2FoIiwia2FudG9yX3B1c2F0X2lkIjoiNGFlOTkxNDYtYjcxMS00YzJmLWFmMDYtOWJiYmQzN2NjZjg0IiwibmFtYV9rYW50b3JfcHVzYXQiOiJLYW50b3IgUHVzYXQiLCJrYW50b3JfcHJvdmluc2lfaWQiOiIwNjAzNGNlMS05MmRkLThmYjMtOTI4YS0xODJkMjhiZDAyYzEiLCJrb2RlX3Byb3ZpbnNpIjoiMzEiLCJuYW1hX2thbnRvcl9wcm92aW5zaSI6IkthbnRvciBXaWxheWFoIEtlbWVudGVyaWFuIEFnYW1hIFByb3ZpbnNpIERLSSBKYWthcnRhIiwia2FudG9yX2thYmtvdGFfaWQiOiJiMWNmOWE3Yy1mYzA5LTQ0ZDMtYmFhMi03ZmJiMWQyZWVhNWQiLCJrb2RlX2thYmtvdGEiOiIzMS43MyIsIm5hbWFfa2FudG9yX2thYmtvdGEiOiJLT1RBIEpBS0FSVEEgQkFSQVQiLCJtYWRyYXNhaF9pZCI6IjFlYzFkY2RlLWE0MmEtNDA0MS1iYjgzLTEzMDY1ZWNkYjgwMSIsIm5hbWFfbWFkcmFzYWgiOiJNVFNTIEFMIFdBSEFCIiwibnNtX21hZHJhc2FoIjoiMTIxMjMxNzMwMDA4Iiwic3RhdHVzX21hZHJhc2FoIjoicyIsImplbmphbmdfbWFkcmFzYWgiOiJtdHMiLCJrb2RlX3JvbGUiOiJiZW5kYWhhcmFfbWFkcmFzYWgiLCJyb2xlX3VzZXJfaWQiOiI3Yjk4M2I1Mi00YWM4LTRhOTctYjVmMy03MzRlYjVkMGE3YjgiLCJ1c2VyX2lkIjoiZTljZjg2NmUtNWMzNi00NTI5LWJjYTYtMzVmM2IxYTg1ODk2IiwibmFtYV91c2VyIjoiTUFSRElBSCBIQVlBVEkiLCJpYXQiOjE3ODM0ODMzMDksImV4cCI6MTc4NTY0MzMwOX0.LWTI262Iu3vrUImzqG5eKxNpR4ljOuT0vV-6HfISX1A";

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