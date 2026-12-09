# Performance Analysis — DFA-NIM

**Tanggal pengukuran:** 2026-12-09T06:18Z
**Lingkungan:** Windows 11 (`win32`), Node.js v24.5.0, Chromium 159.0.8154.6 (Playwright 1.65.2), Vite dev server `http://localhost:5173`, n8n Cloud `whispersbas.app.n8n.cloud` (paket trial).
**Metode:** 10 request per panjang input, sesi anonim baru per panjang input (menghindari 429), pengukuran `performance.now()` di browser untuk client response time, `workflow_duration_ms` dan `dfa_runtime_ms` dari response API.
**Data mentah:** `docs/testing/evidence/performance-raw.json`, `docs/testing/evidence/performance-concurrent-2.json`.

## 1. DFA Runtime

| Panjang | Run 1 | Run 2 | Run 3 | Run 4 | Run 5 | Run 6 | Run 7 | Run 8 | Run 9 | Run 10 | Mean | Min | Max |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0,10 | 0 | 1 |
| 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0,00 | 0 | 0 |
| 13 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0,20 | 0 | 1 |
| 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0,00 | 0 | 0 |
| 50 | 0 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0,20 | 0 | 1 |

Satuan: milidetik. `dfa_runtime_ms` memakai `Date.now()` dengan resolusi 1 ms, sehingga nilai 0 berarti pemrosesan DFA di bawah 1 ms, bukan nol absolut. Panjang input tidak menambah waktu DFA yang terukur (maksimum 1 ms pada semua panjang).

## 2. Workflow Duration dan Client Response Time

| Panjang | Mean Workflow | Min Workflow | Max Workflow | Mean Client | Min Client | Max Client |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 729,90 | 690 | 815 | 1354,11 | 1307,3 | 1482,5 |
| 5 | 899,40 | 694 | 1176 | 1608,62 | 1346,4 | 1970,7 |
| 13 | 811,00 | 652 | 1120 | 1507,12 | 1210,4 | 2083,2 |
| 20 | 836,60 | 759 | 1073 | 1459,80 | 1359,1 | 1675,8 |
| 50 | 709,30 | 659 | 775 | 1344,04 | 1261,0 | 1473,3 |

Satuan: milidetik. Selisih client response time terhadap workflow duration (±0,6–0,7 detik) berasal dari latensi jaringan, TLS, dan overhead Vite proxy. Variasi workflow duration pada panjang input berbeda tidak mengikuti panjang input; nilainya didominasi latensi Data Tables dan penjadwalan eksekusi n8n Cloud.

## 3. Concurrent Test

| Skenario | Jumlah Pengguna | Berhasil | Gagal | Mean Response | Catatan |
|---|---:|---:|---:|---:|---|
| Baseline (1 pengguna, panjang 13) | 1 | 10/10 | 0 | 1507,12 | Data dari 10 run panjang 13 |
| Dua pengguna | 2 | 2/2 | 0 | 2048,36 | Wall 2345 ms; response 1760,29 dan 2336,43 ms |
| Lima pengguna | 5 | 5/5 | 0 | 4701,24 | Wall 4789,30 ms; response 4619,9–4788,5 ms |

Success rate 100% (nilai Rejected tetap dihitung berhasil secara teknis). Workflow duration pada uji lima pengguna 2878–3038 ms per request, jauh di atas baseline 652–1120 ms.

### 3.1 Indikasi antrean n8n Cloud

- Baseline satu request selesai sekitar 1,3–2,1 detik.
- Dua request bersamaan selesai dalam wall 2,35 detik, dengan request kedua 2,34 detik — pola berurutan, bukan paralel penuh.
- Lima request bersamaan memakan wall 4,79 detik dan setiap request 4,62–4,79 detik, mendekati lima kali waktu layanan satu request.

Artinya permintaan validasi **diproses berurutan oleh batas concurrency paket n8n Cloud**, bukan paralel. Wall time tumbuh hampir linear terhadap jumlah pengguna. Ini bukan kegagalan fungsi, tetapi karakteristik paket dan perlu dicatat pada laporan akademik.

## 4. Interpretasi

1. **DFA bukan bottleneck.** Runtime maksimum 1 ms untuk seluruh panjang input 1–50 karakter, konsisten dengan kompleksitas O(n) atas maksimal 14 karakter efektif.
2. **Bottleneck ada di I/O n8n.** Workflow duration 0,65–1,18 detik berasal dari orkestrasi node, autentikasi sesi, dan operasi Data Tables, bukan komputasi DFA.
3. **Client response time ±1,2–2,1 detik** pada satu pengguna, memburuk menjadi ±4,7 detik pada lima pengguna bersamaan karena antrean eksekusi.
4. Hasil ini tidak dapat dipakai untuk menyimpulkan kapasitas produksi; ini demonstrator akademik pada paket trial.

## 5. Faktor yang Mempengaruhi

- Latensi internet dan TLS ke n8n Cloud (wilayah Eropa).
- Batas concurrency paket trial n8n Cloud (antrean serial).
- Operasi Data Tables pada setiap validasi (insert + update counter sesi).
- Kondisi mesin uji dan beban Vite dev server (bukan build produksi).
- Jumlah baris Data Tables saat pengukuran.

## 6. Kriteria Evaluasi

| Kriteria | Status |
|---|---|
| DFA runtime terukur | Terpenuhi |
| Workflow duration terukur | Terpenuhi |
| Client response time terukur | Terpenuhi |
| Setiap variasi input memiliki 10 pengukuran | Terpenuhi (1, 5, 13, 20, 50) |
| Concurrency lima pengguna diuji | Terpenuhi |
| Efek antrean n8n Cloud dicatat | Terpenuhi (§3.1) |
