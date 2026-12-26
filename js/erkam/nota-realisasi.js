(async () => {
    const valueQty = "15";
    const valueDate = "2026-10-31 10:25:24";
    const ketDefault = "SBUN LANTAI";
    const rpDefault = "15000";
    function ambilHargaSatuan() {
        const label = [...document.querySelectorAll(".ant-descriptions-item-label")]
            .find(el => el.innerText.trim() === "Harga Satuan");

        if (!label) {
            console.warn("Harga Satuan tidak ditemukan");
            return rpDefault; // Nilai fallback
        }

        const value = label.parentElement
            .querySelector(".ant-descriptions-item-content")
            .innerText;

        return value.replace(/[^\d]/g, ""); // Mengambil hanya angka
    }
    // Logika khusus untuk Keterangan karena HTML-nya terpisah beda baris (tr)
    function ambilNamaKomponen() {
        const label = [...document.querySelectorAll(".ant-descriptions-item-label")]
            .find(el => el.innerText.trim().toLowerCase() === "nama komponen biaya");

        if (!label) {
            console.warn("Nama Komponen Biaya tidak ditemukan");
            return ketDefault; // Nilai fallback
        }

        // Naik ke elemen baris tabel (tr) tempat label berada
        const barisAtas = label.closest("tr");

        // Lompat ke baris tabel (tr) tepat di bawahnya
        if (barisAtas && barisAtas.nextElementSibling) {
            const barisBawah = barisAtas.nextElementSibling;
            const contentSpan = barisBawah.querySelector(".ant-descriptions-item-content");

            if (contentSpan) {
                return contentSpan.innerText.trim();
            }
        }

        return ketDefault; // Fallback jika gagal mengekstrak
    }
    const dynamicHarga = ambilHargaSatuan();
    const dynamicKeterangan = ambilNamaKomponen();
    console.log("💰 Harga terdeteksi:", dynamicHarga);
    console.log("📝 Keterangan terdeteksi:", dynamicKeterangan);
    // --- 2. DATA LANGKAH (STEPS) ---
    const steps = [
        {"type": "button", "text": "Tambah"},
        {"type": "select", "id": "modalRealisasiPengeluaranKegiatan_metodePembayaran", "value": "Tunai"},
        {"type": "select", "id": "modalRealisasiPengeluaranKegiatan_penerima", "value": "Toko"},
        {"type": "date", "id": "modalRealisasiPengeluaranKegiatan_tanggalNota", "value": valueDate},
        {"type": "input", "id": "modalRealisasiPengeluaranKegiatan_keterangan", "value": dynamicKeterangan},
        {"type": "input", "id": "modalRealisasiPengeluaranKegiatan_hargaSatuan", "value": dynamicHarga},
        {"type": "select", "id": "modalRealisasiPengeluaranKegiatan_pajak", "value": "Tidak ada PPN"},
        {"type": "button", "text": "Tambah"},
        {
            "type": "select",
            "id": "modalRealisasiPengeluaranKegiatan_sumberDanaList_0_sumberDana",
            "value": "APBN - BOS Tahap 2 | Tunai"
        },
        {"type": "input", "id": "modalRealisasiPengeluaranKegiatan_sumberDanaList_0_kuantitas", "value": valueQty},
        {"type": "upload", "id": "modalUpload", "files": [{"name": "Rekening Koran Jul-Des 2026.pdf"}]}
    ];


    // --- 3. FUNGSI UTILITY AUTOMATION ---
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    async function clickButton(text) {
        const btns = [...document.querySelectorAll("button")]
            .filter(b => b.innerText.trim() === text && b.offsetParent !== null);

        if (btns.length === 0) {
            console.warn("Button tidak ditemukan atau tidak terlihat:", text);
            return;
        }

        const btn = btns[btns.length - 1];
        btn.click();
        await sleep(600);
    }

    async function setReactInput(id, value) {
        const input = document.getElementById(id);

        if (!input) {
            console.warn("Input tidak ditemukan :", id);
            return;
        }

        const prototype = input.tagName === "TEXTAREA"
            ? HTMLTextAreaElement.prototype
            : HTMLInputElement.prototype;

        const setter = Object.getOwnPropertyDescriptor(
            prototype,
            "value"
        ).set;

        setter.call(input, value);

        input.dispatchEvent(new Event("input", {bubbles: true}));
        input.dispatchEvent(new Event("change", {bubbles: true}));
        input.dispatchEvent(new KeyboardEvent("keyup", {bubbles: true}));

        await sleep(300);
    }

    async function setSelect(id, text) {
        const input = document.getElementById(id);
        if (!input) {
            console.warn("Select input tidak ditemukan :", id);
            return;
        }

        input.dispatchEvent(new MouseEvent('mousedown', {bubbles: true}));
        input.click();
        await sleep(600);

        const option = [...document.querySelectorAll(".ant-select-item-option")]
            .find(x => x.innerText.trim() === text);

        if (!option) {
            console.warn("Option Select tidak ditemukan :", text);
            document.body.click();
            return;
        }

        option.dispatchEvent(new MouseEvent('mousedown', {bubbles: true}));
        option.click();
        await sleep(500);
    }

    async function setDate(id, value) {
        const input = document.getElementById(id);
        if (!input) {
            console.warn("Date input tidak ditemukan :", id);
            return;
        }

        input.focus();
        input.click();
        await sleep(400);

        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        setter.call(input, value);
        input.dispatchEvent(new Event("input", {bubbles: true}));

        input.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key: 'Enter', keyCode: 13, which: 13}));
        await sleep(300);

        const okBtn = document.querySelector('.ant-picker-ok button');
        if (okBtn && okBtn.offsetParent !== null) {
            okBtn.click();
        }

        input.blur();
        await sleep(400);
    }

    async function upload(step) {
        console.log("Upload tidak bisa direplay otomatis oleh browser:", step.files[0].name);
        await sleep(500);
    }


    // --- 4. EKSEKUSI REPLAY ---
    for (const step of steps) {
        console.log("Replay :", step);

        switch (step.type) {
            case "button":
                await clickButton(step.text);
                break;
            case "input":
                await setReactInput(step.id, step.value);
                break;
            case "select":
                await setSelect(step.id, step.value);
                break;
            case "date":
                await setDate(step.id, step.value);
                break;
            case "upload":
                await upload(step);
                break;
        }
        await sleep(400);
    }

    console.log("✅ Replay selesai.");
})();
