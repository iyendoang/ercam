(async () => {
    console.log("🚀 Memulai proses Approval Massal Cerdas (V2)...");
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    // Fungsi utilitas untuk mengklik tombol berdasarkan teks (Disetujui / OK)
    async function clickTextButton(text) {
        const btns = [...document.querySelectorAll("button")]
            .filter(b => b.innerText.trim().toLowerCase() === text.toLowerCase() && b.offsetParent !== null);

        if (btns.length === 0) return false;

        // Selalu klik yang terakhir karena pop-up modal biasanya berada di tumpukan DOM paling akhir
        btns[btns.length - 1].click();
        return true;
    }

    // --- LOOP UTAMA EKSEKUSI MASSAL ---
    while (true) {
        // 1. Cari SEMUA tombol Approval yang ada di layar
        const approvalBtns = [...document.querySelectorAll('button[tooltips="Approval"]')]
            .filter(b => b.offsetParent !== null);

        let targetButton = null;

        // 2. Filter cerdas: Cek baris dari setiap tombol tersebut
        for (const btn of approvalBtns) {
            const row = btn.closest("tr");
            if (row) {
                // Ubah semua teks di baris itu jadi huruf kecil agar tidak ada miss karena huruf kapital
                const rowText = (row.innerText || row.textContent).toLowerCase();

                // Cari kata kunci "menunggu disetujui"
                if (rowText.includes("menunggu disetujui")) {
                    targetButton = btn;
                    break; // Berhenti mencari, kita ambil tombol pertama yang barisnya cocok!
                }
            }
        }

        // Jika tidak ada tombol yang barisnya berstatus "menunggu disetujui", hentikan program
        if (!targetButton) {
            console.log("✅ Tidak ada lagi antrean dengan status 'Menunggu disetujui'. Semua selesai!");
            break;
        }

        console.log("⏳ Memproses satu antrean teratas yang belum disetujui...");

        // 3. Klik tombol Approval pada baris yang valid tersebut
        targetButton.click();

        // Tunggu modal persetujuan terbuka
        await sleep(1500);

        // 4. Klik "Disetujui" di dalam modal
        const clickedDisetujui = await clickTextButton("Disetujui");

        if (clickedDisetujui) {
            console.log("✅ Tombol 'Disetujui' berhasil diklik.");

            // Tunggu modal konfirmasi akhir ("OK") muncul
            await sleep(1500);

            // 5. Klik "OK"
            const clickedOK = await clickTextButton("OK");
            if (clickedOK) {
                console.log("✅ Tombol 'OK' berhasil diklik.");
            } else {
                console.warn("⚠️ Tombol 'OK' tidak ditemukan. Melanjutkan ke baris berikutnya...");
            }
        } else {
            console.warn("⚠️ Tombol 'Disetujui' tidak ditemukan! Menghentikan skrip agar tidak error berulang.");
            break;
        }

        // 6. Jeda sebelum mencari baris berikutnya
        console.log("Menunggu respon server dan pembaruan status tabel...");
        await sleep(3500);
    }
})();