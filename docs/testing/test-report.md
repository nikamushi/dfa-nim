# Test Report — DFA-NIM

**Tanggal eksekusi:** 2026-12-09
**Lingkungan:** Windows 11 (win32), Node.js v24.5.0, Chromium 159.0.8154.6 (Playwright 1.65.2), Microsoft Edge (channel `msedge`), dev server Vite `http://localhost:5173` dengan proxy `/api` ke n8n Cloud `whispersbas.app.n8n.cloud`.
**Sumber data:** n8n Cloud nyata, Data Tables nyata. Tidak ada mock backend.

## 1. Ringkasan

| Metrik | Nilai |
|---|---:|
| Total test otomatis | 79 |
| Pass | 79 |
| Fail | 0 |
| Blocked | 0 |
| Not Run (otomatis) | 0 |
| Persentase keberhasilan | 100% (79/79) |
| Durasi suite utama (Chromium + Edge) | 3,7 menit |
| Durasi suite tambahan (error handling + siklus sesi) | 46,4 detik |

Perintah:

```bash
npm test                    # 68 test: API, E2E Chromium, smoke Edge
npx playwright test --project=chromium tests/e2e/session.spec.ts tests/api/error-handling.spec.ts
npm run test:perf           # 6 test performa (10 run x 5 panjang + 5 pengguna)
npm run lint                # 0 error, 6 warning
npm run build               # sukses
```

## 2. Hasil per area

### 2.1 Functional — DFA dan simulator

| ID | Kasus | Hasil aktual | Status |
|---|---|---|---|
| DFA-01..04 | 13 digit dan leading zero | HTTP 200, `Accepted`, `q13`, 13 langkah | Pass |
| DFA-05 | 12 digit | `Rejected`, `q12`, `INSUFFICIENT_LENGTH` | Pass |
| DFA-06 | 14 digit | `Rejected`, `qE`, `EXCESS_LENGTH`, berhenti di posisi 14 | Pass |
| DFA-07 | Huruf di posisi 9 | `Rejected`, `qE`, `NON_DIGIT_CHARACTER`, langkah 9 | Pass |
| DFA-08 | Input kosong | `Rejected`, `q0`, trace kosong, `INSUFFICIENT_LENGTH` | Pass |
| DFA-09 | Spasi di awal | `Rejected`, `qE`, 1 langkah (tanpa trim) | Pass |
| DFA-10 | Spasi setelah 13 digit | `Rejected`, `qE`, `EXCESS_LENGTH` | Pass |
| DFA-11 | Spasi di tengah | `Rejected`, `qE`, `NON_DIGIT_CHARACTER` | Pass |
| DFA-12 | Digit Unicode full-width | `Rejected`, `qE`, 1 langkah | Pass |
| DFA-13/14 | 1 dan 5 digit | Berhenti di `q1` dan `q5` | Pass |
| DFA-16/17/18 | Non-digit, digit ke-14, input setelah `qE` | Sesuai transisi, tidak diproses setelah `qE` | Pass |
| DFA trace | Integritas rantai transisi | `from_state` langkah ke-n = `to_state` langkah ke-(n-1), berakhir `q13` | Pass |
| SIM-01/05/06/07/08 | Manual Next/Finish/Reset | Posisi awal `q0`, langkah manual maju, Finish menampilkan hasil, Reset kembali ke `q0` | Pass |
| SIM-02/05 | Otomatis Play/Pause/Reset | Pause menghentikan langkah, Play melanjutkan, hasil Rejected tampil di `qE` | Pass |
| UI-09/DATA-05 | Hapus satu, terpilih, dan semua | Dialog konfirmasi, tabel dan statistik diperbarui, empty state tampil | Pass |

### 2.2 Authentication dan otorisasi

| ID | Kasus | Hasil aktual | Status |
|---|---|---|---|
| AUTH-01 | Buka aplikasi pertama kali | Sesi anonim dibuat, token 64 hex, masa aktif 30 hari | Pass |
| AUTH-02 | Buka ulang dengan token aktif | Token `localStorage` tidak berubah | Pass |
| AUTH-04 | Token tidak valid | 401 dipulihkan otomatis, token baru dibuat, notice "Sesi sebelumnya berakhir…" tampil | Pass |
| AUTH-05 | Token lokal kedaluwarsa | Token lama dibuang, sesi baru dibuat, dashboard terbuka | Pass |
| AUTH-06 / API-S11 / API-S13 | Akses lintas sesi | Riwayat sesi lain kosong; detail dan hapus record sesi lain → 404 | Pass |
| AUTH-07 | Hapus penyimpanan browser | Riwayat lama tidak dapat diakses dari browser tersebut | Pass |
| AUTH-08 | Login dosen benar | 200, token 64 hex, dashboard/riwayat/monitoring/settings terbuka | Pass |
| AUTH-09/10 | Password salah dan username tidak dikenal | Keduanya 401 `INVALID_CREDENTIALS` dengan pesan identik | Pass |
| AUTH-11 | Halaman/endpoint dosen tanpa token | Redirect ke `/dosen/login`; endpoint 401 | Pass |
| AUTH-12 | Token dosen kedaluwarsa (lokal) | Redirect ke login, `sessionStorage` dibersihkan | Pass |
| AUTH-13 | Login baru menginvalidasi token lama | Token lama 401, sesi lokal dibersihkan | Pass |
| AUTH-14 | Logout | Token aktif 401 setelah logout, halaman dosen terkunci | Pass |
| AUTH-15 | Password lama salah saat ganti password | Ditolak 4xx, profil tetap dapat diakses, akun tidak berubah | Pass |

Catatan: penolakan token kedaluwarsa **di backend** sudah dibuktikan pada Fase 3 (`401 SESSION_EXPIRED`, lihat `docs/TASK.md` baris bukti Fase 3). Pada Fase 5 tidak ada mutasi baris sesi sintetis tambahan agar data dan kuota uji tetap bersih; yang diuji ulang adalah gerbang kedaluwarsa di frontend (AUTH-05, AUTH-12).

### 2.3 API, integrasi, dan data

| ID | Kasus | Hasil aktual | Status |
|---|---|---|---|
| API-S01 | `POST /api/session/init` | 200, token 64 hex, expiry > sekarang | Pass |
| API-S02/03/04 | Validasi Accepted, Rejected, string kosong | 200 sesuai kontrak | Pass |
| API-S05 | Field `nim` tidak tersedia | 400 `MISSING_FIELD` | Pass |
| API-S06 | Field `request_id` tidak tersedia | 400 `INVALID_REQUEST_ID` | Pass |
| API-S07 / API-E02/E03 | Token tidak valid / tanpa Authorization | 401 | Pass |
| API-S08 | Dashboard mahasiswa | Statistik hanya menghitung sesi sendiri (5 record: 3 Accepted, 2 Rejected) | Pass |
| API-S09/S10 | Riwayat dan detail | 200, trace lengkap 13 langkah | Pass |
| API-S14 | Hapus massal | `deleted_count` sesuai, dashboard menjadi 0 | Pass |
| API-E01 | JSON malformed | 400 | Pass |
| API-E05 | Record tidak ditemukan | 404 | Pass |
| API-E06 / INT-RATE | 31 validasi berturut-turut | 30 x 200 lalu 429 `RATE_LIMIT_EXCEEDED` + header `Retry-After` (43 detik) | Pass |
| API-L01..L07, L09, L10 | Login, dashboard, riwayat, detail, monitoring, settings | 200; monitoring berisi 6 workflow; settings tanpa hash/token/salt | Pass |
| DATA-02 | Retry `request_id` sama | Record yang sama dikembalikan, tanpa error | Pass |
| DATA-03 | `request_id` baru | Record baru | Pass |
| INT-03 | `request_id` sama, NIM berbeda | 409 `REQUEST_CONFLICT`; retry payload asli tetap 200 dan record sama | Pass |
| DATA-04/05 | Hapus satu dan seluruh riwayat | Statistik dan daftar konsisten | Pass |
| DATA-08/10 | Keterkaitan sesi dan timestamp | Record muncul di riwayat sesi yang sama; `validated_at` ISO UTC | Pass |
| UI-01..08 | Dashboard, filter status, cari NIM, filter tanggal WITA, pagination keyset, detail | Semua sesuai; pagination `limit=2` menghasilkan 3 halaman tanpa duplikasi | Pass |
| UI-10 | Monitoring workflow | Menampilkan WF-01 s/d WF-06 | Pass |
| UI-12 | Mobile 390 px | `document.body.scrollWidth === 390`, drawer navigasi berfungsi | Pass |

### 2.4 Browser

| Browser | Cakupan | Status |
|---|---|---|
| Chromium 159 (engine Google Chrome) | Seluruh E2E mahasiswa dan dosen | Pass |
| Microsoft Edge (`msedge`) | Landing + sesi, validasi + simulator manual, login dosen, riwayat | Pass |

Google Chrome versi branded tidak terpasang di mesin uji; cakupan Chrome diwakili Chromium 159 (engine yang sama dengan Chrome 159). Edge diuji dengan binary sistem.

## 3. Bug dan perbaikan

Tidak ditemukan cacat produk pada Fase 5. Empat cacat skrip uji ditemukan dan diperbaiki:

1. Ekspektasi kode error salah: `nim` hilang mengembalikan `MISSING_FIELD` dan `request_id` hilang mengembalikan `INVALID_REQUEST_ID` (bukan `INVALID_FIELD`).
2. `AUTH-01` membaca `localStorage` sebelum inisialisasi sesi selesai; diperbaiki dengan menunggu entri tersimpan.
3. Label dashboard ditulis `Total validasi` di DOM (uppercase hanya CSS), sehingga selector `TOTAL VALIDASI` tidak cocok.
4. Setelah menghapus record terakhir saat filter aktif, empty state yang benar adalah "Tidak ada record yang cocok", bukan "Belum ada riwayat".

Regression: suite lengkap dijalankan ulang setelah perbaikan dan seluruh 68 test lulus, lalu 11 test tambahan lulus.

## 4. Keterbatasan dan Not Run

| Item | Alasan | Dampak |
|---|---|---|
| API-L11 ganti password penuh | Akan mengubah kredensial dosen asli; jalur restore tidak dijamin | Hanya jalur password lama salah yang diuji; perubahan password sudah dibuktikan pada Fase 3/4 |
| INT-07 n8n tidak dapat dijangkau | Tidak boleh mematikan instance produksi | Error handling jaringan diuji lewat 401/400/404/409/429 dan state error UI |
| Token kedaluwarsa backend (mutasi baris) | Menghindari baris sesi sintetis permanen dan konsumsi kuota | Dibuktikan pada Fase 3; frontend diuji ulang di Fase 5 |
| Screenshot manual | Artefak trace/screenshot Playwright dapat memuat token `localStorage`/`sessionStorage` | Bukti berupa assertion otomatis, hasil JSON, dan tabel di laporan ini |
| DATA-06/07 seed | Sudah diuji pada Fase 2 | Tidak diulang |

## 5. Exit criteria

| Kriteria | Status |
|---|---|
| Test case kritis DFA berhasil | Terpenuhi (DFA-01..18, SIM) |
| Alur utama mahasiswa berhasil | Terpenuhi |
| Alur utama dosen berhasil | Terpenuhi |
| Akses lintas sesi ditolak | Terpenuhi |
| Vite proxy berkomunikasi dengan n8n Cloud | Terpenuhi (seluruh test melewati `/api`) |
| Data validasi dan trace tersimpan benar | Terpenuhi |
| Dashboard dan riwayat konsisten dengan Data Tables | Terpenuhi |
| Error handling utama berfungsi | Terpenuhi |
| Tidak ada bug kritis | Terpenuhi |
| Bukti pengujian tersedia | Terpenuhi (dokumen ini + `performance-raw.json`) |

## 6. Bukti

- `docs/testing/performance-report.md` — analisis performa.
- `docs/testing/evidence/performance-raw.json` — 50 sampel DFA + 5 pengguna bersamaan.
- `docs/testing/evidence/performance-concurrent-2.json` — 2 pengguna bersamaan.
- `tests/` — 7 file spec, 79 test.
- `playwright.config.ts` — proyek `chromium`, `edge`, `performance`.
- Laporan HTML/JSON Playwright ditulis ke `tests/.artifacts/` (gitignored karena memuat trace dengan token sesi).
