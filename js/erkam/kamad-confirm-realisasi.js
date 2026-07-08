(async () => {
    console.log("🚀 Memulai proses Approval Massal...");
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    // Fungsi utilitas untuk mengklik tombol berdasarkan teks (Disetujui / OK)
    async function clickTextButton(text) {
        const btns = [...document.querySelectorAll("button")]
            .filter(b => b.innerText.trim() === text && b.offsetParent !== null);

        if (btns.length === 0) return false;

        // Selalu klik yang terakhir karena pop-up modal biasanya berada di tumpukan DOM paling akhir
        btns[btns.length - 1].click();
        return true;
    }

    // --- LOOP UTAMA EKSEKUSI MASSAL ---
    // Loop ini akan terus berjalan selama masih ada tombol "Approval" di layar
    while (true) {
        // 1. Cari semua tombol Approval (Centang Hijau) yang sedang terlihat di layar
        const approvalBtns = [...document.querySelectorAll('button[tooltips="Approval"]')]
            .filter(b => b.offsetParent !== null);

        // Jika tidak ada lagi tombol Approval, hentikan perulangan
        if (approvalBtns.length === 0) {
            console.log("✅ Tidak ada lagi tombol Approval yang ditemukan. Semua data berhasil disetujui!");
            break;
        }

        console.log(`⏳ Tersisa ${approvalBtns.length} antrean persetujuan. Memproses baris teratas...`);

        // 2. Klik tombol Approval urutan pertama yang ada di tabel
        approvalBtns[0].click();

        // Tunggu sebentar agar modal persetujuan terbuka sepenuhnya
        await sleep(1500);

        // 3. Klik "Disetujui" di dalam modal
        const clickedDisetujui = await clickTextButton("Disetujui");

        if (clickedDisetujui) {
            console.log("✅ Tombol 'Disetujui' berhasil diklik.");

            // Tunggu sebentar agar modal konfirmasi akhir ("OK") muncul
            await sleep(1500);

            // 4. Klik "OK" pada modal konfirmasi keberhasilan
            const clickedOK = await clickTextButton("OK");

            if (clickedOK) {
                console.log("✅ Tombol 'OK' berhasil diklik.");
            } else {
                console.warn("⚠️ Tombol 'OK' tidak ditemukan. Melanjutkan ke baris berikutnya...");
            }
        } else {
            console.warn("⚠️ Tombol 'Disetujui' tidak ditemukan! Menghentikan skrip agar tidak terjadi error berulang.");
            // Hentikan perulangan jika ada perubahan antarmuka atau error modal tidak terbuka
            break;
        }

        // 5. Jeda yang cukup lama sebelum mengeksekusi baris berikutnya
        // Ini sangat penting agar server sempat menyimpan data dan tabel di layar selesai me-refresh baris yang hilang
        console.log("Menunggu respon server dan refresh tabel...");
        await sleep(3000);
    }
})();