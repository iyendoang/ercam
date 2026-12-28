// ============================================================
// TOLAK/BATAL Realisasi 2026 — Tahap 2 (Bypass SW + Fallback) UNREGIST SW dulu
// ============================================================
(async () => {
  // 1) Coba unregister SW dulu, tunggu sebentar
  if (navigator.serviceWorker) {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const r of regs) await r.unregister();
      console.log("🧹 SW di-unregister:", regs.length);
    } catch(e) { console.warn("SW unregister err:", e.message); }
    await new Promise(r => setTimeout(r, 1000)); // beri waktu
  }

  console.log("🚀 TOLAK/BATAL Realisasi 2026 — Tahap 2");

  const DOMAIN = 'https://api-gateway-erkam-v2.kemenag.go.id';
  const TAHUN = 2026;
  const APPROVE_STATUS = 'DITOLAK';
  const KETERANGAN = '';
  const KODE_SUMBER_DANA = 'apbn_bos_semester_2';
  const STATUS_TARGETS = ['SELESAI', 'MENUNGGU_REALISASI'];
  const DRY_RUN = true;                  // 🔴 true = preview; false = eksekusi
  const MAX_ITEMS = 200;
  const DELAY_MS = 800;

  const raw = sessionStorage.getItem('auth') || localStorage.getItem('auth');
  if (!raw) { console.error("❌ Token tidak ada."); return; }
  const token = (JSON.parse(raw).token || '').replace(/^Bearer\s+/i, '');
  if (!token) { console.error("❌ Token kosong."); return; }

  const headers = {
    "Authorization": `Bearer ${token}`,
    "Content-Type": "application/json",
    "Accept": "application/json",
    "X-Erkam-Year": String(TAHUN),
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // Fetch dengan cache no-store + fallback
  async function safeFetch(url, opts) {
    const base = { headers, cache: 'no-store', mode: 'cors' };
    try {
      return await fetch(url, { ...base, ...opts });
    } catch (e) {
      console.warn("⚠️ fetch error, retry tanpa cache:", e.message);
      // Coba lagi dengan cache reload / no-store
      return await fetch(url, { ...base, ...opts, cache: 'reload' });
    }
  }

  console.log("📥 Mengambil daftar realisasi...");
  let res;
  try {
    res = await safeFetch(`${DOMAIN}/api/v2/realization-services/realizations/biaya?tahun=${TAHUN}`, {});
  } catch(e) {
    console.error("❌ Gagal fetch list:", e.message);
    return;
  }
  if (!res.ok) { console.error("❌ List gagal:", res.status); return; }

  const data = await res.json();
  const list = data.return ?? data.data ?? data.result ?? [];
  console.log(`📊 Total: ${list.length}`);
  console.log(`📌 Status unik:`, [...new Set(list.map(i => i.status))]);

  const targets = list.filter(it => {
    const sumber = (it.biayaSumberDanas || []).some(
      b => (b.kodeSumberDana || '').toLowerCase() === KODE_SUMBER_DANA
    );
    const statusOk = STATUS_TARGETS.includes((it.status || '').toUpperCase());
    return sumber && statusOk;
  });

  console.log(`🎯 Target tahap 2 & status [${STATUS_TARGETS.join(', ')}]: ${targets.length}`);
  if (!targets.length) return console.log("✅ Tidak ada antrean.");

  const toProcess = targets.slice(0, MAX_ITEMS);
  console.table(toProcess.slice(0, 5).map((it, i) => ({
    no: i + 1, id: it.id, ket: it.keterangan,
    total: it.grandTotal, status: it.status,
    sumber: (it.biayaSumberDanas || []).map(b => b.kodeSumberDana).join(',')
  })));

  if (DRY_RUN) {
    console.warn(`⏸️ DRY_RUN=true. Set false untuk ${toProcess.length} PUT.`);
    return;
  }
  if (!confirm(`TOLAK ${toProcess.length} realisasi tahap 2?`)) return;

  let sukses = 0, gagal = 0; const gagalList = [];
  for (let i = 0; i < toProcess.length; i++) {
    const item = toProcess[i], id = item.id;
    console.log(`[${i+1}/${toProcess.length}] ${item.keterangan ?? id} (Rp${(item.grandTotal||0).toLocaleString('id-ID')}) [${item.status}]`);
    let ok = false;
    for (let a = 1; a <= 3 && !ok; a++) {
      try {
        const r = await safeFetch(
          `${DOMAIN}/api/v2/realization-services/realizations/biaya/approval/${id}`,
          {
            method: 'PUT',
            body: JSON.stringify({ id, approveStatus: APPROVE_STATUS, keterangan: KETERANGAN })
          }
        );
        if (r.status === 401 || r.status === 403) {
          console.error("❌ Token expired/forbidden.");
          window.__tolakRealisasi = { sukses, gagal, gagalList };
          return;
        }
        if (r.ok) { sukses++; ok = true; console.log("   ✅ OK"); }
        else {
          const t = await r.text().catch(() => '');
          console.warn(`   ⚠️ Attempt ${a}: ${r.status} ${t.slice(0,120)}`);
          if (a < 3) await sleep(1500 * a);
        }
      } catch (e) {
        console.warn(`   ⚠️ Attempt ${a} error:`, e.message);
        if (a < 3) await sleep(1500 * a);
      }
    }
    if (!ok) { gagal++; gagalList.push(item); }
    await sleep(DELAY_MS);
  }

  console.log(`🎉 Selesai. Sukses=${sukses}, Gagal=${gagal}`);
  window.__tolakRealisasi = { sukses, gagal, gagalList };
})();
