# Test Plan — DFA-NIM

**Lokasi:** `docs/testing/test-plan.md`  
**Status:** Spesifikasi pengujian

## 1. Tujuan Pengujian

Pengujian dilakukan untuk memastikan DFA-NIM memenuhi kebutuhan fungsional, teknis, dan akademik yang telah ditetapkan dalam PRD.

Tujuan utama:

1. Memastikan implementasi DFA menerima dan menolak input sesuai bahasa formal yang didefinisikan.
2. Memastikan WF-01 sampai WF-06 berjalan sesuai tanggung jawab masing-masing.
3. Memastikan data validasi tersimpan dan dapat diakses sesuai kepemilikan sesi.
4. Memastikan autentikasi mahasiswa anonim dan dosen bekerja sesuai aturan.
5. Memastikan simulasi DFA pada frontend menampilkan trace dari backend secara benar.
6. Memastikan dashboard, riwayat, dan monitoring menampilkan data yang konsisten.
7. Memastikan sistem menangani kesalahan tanpa membocorkan informasi sensitif.

## 2. Ruang Lingkup

### 2.1 Termasuk

- DFA Engine.
- Validasi NIM.
- Simulasi manual dan otomatis.
- Anonymous session.
- Login dan logout dosen.
- Dashboard mahasiswa dan dosen.
- Riwayat validasi.
- Penghapusan riwayat.
- Workflow n8n.
- Data Tables.
- API dan Vite proxy.
- Monitoring workflow.
- Demo seed.
- Integrasi frontend dan backend.
- Responsivitas antarmuka pada browser target.

### 2.2 Tidak Termasuk

- Pengujian keamanan profesional atau penetration testing menyeluruh.
- Pengujian beban skala produksi.
- Pengujian multi-instance backend.
- Pengujian pemulihan bencana tingkat produksi.
- Integrasi sistem akademik kampus.
- Pengujian kompatibilitas semua browser dan perangkat.

## 3. Strategi Pengujian

Pengujian dibagi menjadi lima tingkat.

| Tingkat | Fokus | Metode |
|---|---|---|
| Unit | Logika DFA dan fungsi frontend | Automated test |
| Workflow | Setiap workflow n8n | Manual dan integration test |
| API | Request, response, autentikasi, dan error | HTTP integration test |
| End-to-End | Alur mahasiswa dan dosen | Playwright |
| Acceptance | Kesesuaian kebutuhan proyek | Manual checklist |

### 3.1 Unit Test

Fokus utama:
- Transisi DFA.
- Status Accepted dan Rejected.
- Penanganan input kosong.
- Penanganan karakter non-digit.
- Penanganan input lebih dari 13 karakter.
- Pembentukan transition trace.
- Perhitungan jumlah karakter yang dibaca.

### 3.2 Workflow Test

Setiap workflow n8n diuji secara terpisah sebelum integrasi.

| Workflow | Fokus |
|---|---|
| WF-01 Student API | Sesi anonim, validasi, dashboard, riwayat |
| WF-02 Lecturer API | Login, dashboard, riwayat, penghapusan, settings |
| WF-03 DFA Engine | Transisi, trace, hasil akhir |
| WF-04 Shared Authentication | Verifikasi token dan sesi |
| WF-05 Error Monitoring | Pencatatan kegagalan |
| WF-06 Demo Seed | Pembuatan dan penggantian data sintetis |

### 3.3 API Integration Test

Pengujian dilakukan terhadap endpoint yang tercantum dalam `docs/api/API-SPECIFICATION.md`.

Hal yang diperiksa:
- HTTP method dan path.
- Header Authorization.
- Format request JSON.
- Format response JSON.
- HTTP status code.
- Penanganan input tidak valid.
- Penanganan token kedaluwarsa.
- Penanganan akses tanpa izin.
- Integritas data.

### 3.4 End-to-End Test

Playwright digunakan untuk menguji alur aplikasi dari browser.

Alur mahasiswa:
1. Membuka aplikasi.
2. Mendapatkan sesi anonim.
3. Membuka validator.
4. Memilih mode simulasi.
5. Memasukkan NIM.
6. Menjalankan simulasi.
7. Melihat hasil.
8. Membuka riwayat.
9. Menghapus riwayat milik sendiri.

Alur dosen:
1. Membuka halaman login.
2. Login dengan kredensial yang benar.
3. Membuka dashboard.
4. Membuka riwayat seluruh mahasiswa.
5. Mencari dan memfilter data.
6. Membuka detail validasi.
7. Menghapus record tertentu.
8. Membuka monitoring.
9. Mengubah password jika diperlukan.
10. Logout.

## 4. Lingkungan Pengujian

| Komponen | Lingkungan |
|---|---|
| Sistem operasi | Windows |
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | n8n Cloud |
| Penyimpanan | n8n Data Tables |
| Browser utama | Google Chrome |
| Browser pembanding | Microsoft Edge |
| E2E testing | Playwright |
| API testing | HTTP client atau Playwright API |
| Dokumentasi hasil | Markdown dan screenshot |

Frontend dijalankan secara lokal. Backend tetap menggunakan n8n Cloud.

Pengujian harus dilakukan menggunakan workflow dan Data Tables yang telah disiapkan untuk lingkungan pengujian. Data produksi atau data pribadi mahasiswa tidak digunakan.

## 5. DFA Test Cases

### 5.1 Pengujian Input

| ID | Input | Ekspektasi | Alasan |
|---|---|---|---|
| DFA-01 | `2411102441317` | Accepted | 13 digit |
| DFA-02 | `2511102441110` | Accepted | 13 digit |
| DFA-03 | `2611102441111` | Accepted | 13 digit |
| DFA-04 | `0011102441317` | Accepted | Leading zero diperbolehkan |
| DFA-05 | `241110244131` | Rejected | 12 digit |
| DFA-06 | `24111024413177` | Rejected | 14 digit |
| DFA-07 | `24111024A1317` | Rejected | Karakter non-digit |
| DFA-08 | `""` | Rejected | Input kosong |
| DFA-09 | ` 2411102441317` | Rejected | Spasi di awal |
| DFA-10 | `2411102441317 ` | Rejected | Spasi di akhir |
| DFA-11 | `24111024413 7` | Rejected | Spasi di tengah |
| DFA-12 | `１２１１１０２４４１３１７` | Rejected | Digit Unicode bukan ASCII |

### 5.2 Pengujian Transisi

| ID | Kondisi | Ekspektasi |
|---|---|---|
| DFA-13 | Input satu digit | q0 → q1 |
| DFA-14 | Input lima digit | Berakhir pada q5 |
| DFA-15 | Input tepat 13 digit | Berakhir pada q13 |
| DFA-16 | Input non-digit | Masuk qE |
| DFA-17 | Input digit ke-14 | Masuk qE |
| DFA-18 | Input setelah qE | Tetap qE |
| DFA-19 | Input 12 digit lalu Finish | Rejected dari q12 |
| DFA-20 | Input 13 digit lalu Finish | Accepted dari q13 |

### 5.3 Ketentuan DFA

- Hanya ASCII digit `0–9` yang melanjutkan transisi normal.
- Input tidak boleh di-trim atau dinormalisasi.
- Input kosong tetap diproses oleh DFA dan menghasilkan Rejected.
- q13 adalah accepting state, tetapi hanya menghasilkan Accepted apabila input telah berakhir.
- Jika karakter tambahan ditemukan setelah q13, DFA masuk qE.
- qE adalah dead state.
- Frontend tidak boleh menghitung ulang hasil DFA.
- Frontend hanya menampilkan trace yang diterima dari WF-03.

## 6. Simulation UI Test Cases

| ID | Skenario | Ekspektasi |
|---|---|---|
| SIM-01 | Memilih mode manual | Simulasi berjalan satu langkah setiap Next |
| SIM-02 | Memilih mode otomatis | Transisi dijalankan otomatis |
| SIM-03 | Simulasi mencapai q13 | State akhir ditampilkan |
| SIM-04 | Simulasi mencapai qE | Simulasi berhenti |
| SIM-05 | Menekan Next setelah qE | Tombol dinonaktifkan |
| SIM-06 | Menekan Reset | Kembali ke q0 dengan input yang sama |
| SIM-07 | Input kurang dari 13 digit | Finish menghasilkan Rejected |
| SIM-08 | Input tepat 13 digit | Finish menampilkan Accepted |
| SIM-09 | Input lebih dari 13 digit | Karakter ke-14 membawa DFA ke qE |
| SIM-10 | Input mengandung non-digit | Karakter penyebab penolakan terlihat pada trace |

Finish hanya mengontrol penyelesaian dan tampilan hasil pada UI. Tombol tersebut tidak mengubah aturan penerimaan formal DFA.

## 7. Authentication Test Cases

### 7.1 Anonymous Session

| ID | Skenario | Ekspektasi |
|---|---|---|
| AUTH-01 | Membuka aplikasi pertama kali | Sesi anonim dibuat |
| AUTH-02 | Membuka aplikasi kembali dengan token aktif | Sesi yang sama digunakan |
| AUTH-03 | Token tidak tersedia | Inisialisasi sesi dilakukan |
| AUTH-04 | Token tidak valid | Akses ditolak dan sesi baru dapat diinisialisasi |
| AUTH-05 | Token kedaluwarsa | Aplikasi menampilkan pemberitahuan dan membuat sesi baru |
| AUTH-06 | Mengakses riwayat dengan token lain | Data sesi lain tidak dapat dibaca |
| AUTH-07 | Menghapus data browser | Akses ke riwayat sesi lama hilang dari browser tersebut |

### 7.2 Lecturer Authentication

| ID | Skenario | Ekspektasi |
|---|---|---|
| AUTH-08 | Login dengan kredensial benar | Login berhasil |
| AUTH-09 | Password salah | Login ditolak |
| AUTH-10 | Username tidak ditemukan | Login ditolak dengan pesan umum |
| AUTH-11 | Mengakses halaman dosen tanpa token | Akses ditolak |
| AUTH-12 | Token dosen kedaluwarsa | Akses ditolak |
| AUTH-13 | Login dari sesi browser lain | Token sebelumnya tidak lagi berlaku |
| AUTH-14 | Logout | Token aktif dibatalkan |
| AUTH-15 | Mengubah password | Password baru dapat digunakan |
| AUTH-16 | Mengakses dengan password lama setelah perubahan | Login ditolak |

Pengujian hash password harus dilakukan setelah ketersediaan `scrypt` di n8n Cloud berhasil diverifikasi.

## 8. API Test Cases

### 8.1 Student API

| ID | Endpoint | Skenario | Ekspektasi |
|---|---|---|---|
| API-S01 | POST `/api/session/init` | Inisialisasi sesi | Sesi dibuat |
| API-S02 | POST `/api/validation` | NIM valid | HTTP 200, Accepted |
| API-S03 | POST `/api/validation` | NIM tidak valid | HTTP 200, Rejected |
| API-S04 | POST `/api/validation` | NIM kosong sebagai string | HTTP 200, Rejected |
| API-S05 | POST `/api/validation` | Field NIM tidak tersedia | HTTP 400 |
| API-S06 | POST `/api/validation` | Request ID tidak tersedia | HTTP 400 |
| API-S07 | POST `/api/validation` | Token tidak valid | HTTP 401 |
| API-S08 | GET `/api/student/dashboard` | Token valid | Statistik sesi sendiri |
| API-S09 | GET `/api/student/history` | Token valid | Riwayat sesi sendiri |
| API-S10 | GET `/api/student/history?id={record_id}` | Record milik sesi sendiri | Detail ditampilkan |
| API-S11 | GET `/api/student/history?id={record_id}` | Record milik sesi lain | Akses ditolak |
| API-S12 | DELETE `/api/student/history?id={record_id}` | Menghapus record sendiri | Record dihapus |
| API-S13 | DELETE `/api/student/history?id={record_id}` | Menghapus record sesi lain | Akses ditolak |
| API-S14 | DELETE `/api/student/history` | Menghapus beberapa record sendiri | Record terpilih dihapus |

### 8.2 Lecturer API

| ID | Endpoint | Skenario | Ekspektasi |
|---|---|---|---|
| API-L01 | POST `/api/lecturer/login` | Kredensial benar | Login berhasil |
| API-L02 | POST `/api/lecturer/login` | Kredensial salah | HTTP 401 |
| API-L03 | POST `/api/lecturer/logout` | Token valid | Logout berhasil |
| API-L04 | GET `/api/lecturer/dashboard` | Token valid | Statistik seluruh data |
| API-L05 | GET `/api/lecturer/history` | Token valid | Seluruh riwayat tersedia |
| API-L06 | GET `/api/lecturer/history?id={record_id}` | Record tersedia | Detail ditampilkan |
| API-L07 | DELETE `/api/lecturer/history?id={record_id}` | Menghapus satu record | Record dihapus |
| API-L08 | DELETE `/api/lecturer/history` | Konfirmasi eksplisit | Seluruh riwayat dihapus |
| API-L09 | GET `/api/lecturer/monitoring` | Token valid | Monitoring ditampilkan |
| API-L10 | GET `/api/lecturer/settings` | Token valid | Informasi pengaturan ditampilkan |
| API-L11 | PATCH `/api/lecturer/settings/password` | Password valid | Password berubah |

### 8.3 Error Handling

| ID | Kondisi | Ekspektasi |
|---|---|---|
| API-E01 | JSON malformed | HTTP 400 |
| API-E02 | Authorization tidak tersedia | HTTP 401 |
| API-E03 | Token tidak valid | HTTP 401 |
| API-E04 | Tidak memiliki izin | HTTP 403 atau respons yang ditetapkan kontrak akses |
| API-E05 | Record tidak ditemukan | HTTP 404 |
| API-E06 | Melebihi rate limit | HTTP 429 |
| API-E07 | Workflow mengalami kegagalan internal | HTTP 500 atau 503 sesuai jenis kegagalan |
| API-E08 | Data Tables tidak tersedia | Pesan kesalahan yang aman |

Status dan format respons harus konsisten dengan `docs/api/error-codes.md`.

## 9. Data Integrity Test Cases

| ID | Skenario | Ekspektasi |
|---|---|---|
| DATA-01 | Validasi NIM yang sama dua kali | Dua record berbeda |
| DATA-02 | Retry request dengan request ID sama | Tidak sengaja membuat duplikasi jika mekanisme best-effort berhasil |
| DATA-03 | Request baru dengan request ID baru | Record baru dibuat |
| DATA-04 | Menghapus satu record | Statistik diperbarui |
| DATA-05 | Menghapus seluruh riwayat | Statistik menjadi nol |
| DATA-06 | Seed dijalankan dua kali | Tidak menggandakan seed |
| DATA-07 | Seed dihapus dan dibuat ulang | Data asli tetap tersedia |
| DATA-08 | Memeriksa session ID | Record terhubung ke sesi yang benar |
| DATA-09 | Memeriksa trace JSON | JSON dapat dibaca dan sesuai hasil DFA |
| DATA-10 | Memeriksa timestamp | Penyimpanan UTC dan tampilan WITA konsisten |

Idempotensi `request_id` bersifat best-effort karena Data Tables tidak menjamin unique constraint atau transaksi atomik. Pengujian tidak boleh menganggap exactly-once processing telah terjamin.

Untuk operasi penghapusan massal, sistem harus memeriksa kepemilikan seluruh record sebelum memulai penghapusan. Karena tidak tersedia jaminan transaksi atomik, kegagalan di tengah proses harus dilaporkan secara jelas.

## 10. Vite Proxy dan Integration Test

| ID | Skenario | Ekspektasi |
|---|---|---|
| INT-01 | Frontend memanggil `/api/session/init` | Request diteruskan ke n8n |
| INT-02 | Mengirim Authorization header | Header diteruskan dengan benar |
| INT-03 | Mengirim JSON body | Body diteruskan tanpa perubahan |
| INT-04 | Menerima HTTP 200 | Status dan body diteruskan |
| INT-05 | Menerima HTTP 401 | Error diteruskan ke frontend |
| INT-06 | Workflow lambat | Loading state tetap terlihat |
| INT-07 | Koneksi n8n gagal | Error ditampilkan dan input tetap tersedia |
| INT-08 | Mengirim ulang validasi | Request baru atau retry mengikuti aturan request ID |

Vite proxy harus diverifikasi secara langsung pada lingkungan pengembangan. Pengujian ini juga harus memastikan path rewrite tidak mengubah endpoint secara keliru.

## 11. Dashboard dan History Test Cases

| ID | Skenario | Ekspektasi |
|---|---|---|
| UI-01 | Dashboard tanpa data | Empty state ditampilkan |
| UI-02 | Dashboard dengan data | Statistik sesuai record |
| UI-03 | Filter Accepted | Hanya Accepted ditampilkan |
| UI-04 | Filter Rejected | Hanya Rejected ditampilkan |
| UI-05 | Pencarian NIM | Hasil sesuai kata kunci |
| UI-06 | Filter tanggal | Data sesuai rentang |
| UI-07 | Pagination | Tidak ada record terduplikasi antarhalaman |
| UI-08 | Membuka detail | Trace dan informasi lengkap terlihat |
| UI-09 | Menghapus record | Tampilan dan statistik diperbarui |
| UI-10 | Monitoring tanpa riwayat | Empty state ditampilkan |
| UI-11 | Monitoring dengan data seed | Data diberi penanda demo |
| UI-12 | Tampilan mobile | Konten tetap dapat digunakan |

## 12. Security Test Cases

Pengujian keamanan dasar dilakukan untuk memeriksa:

- Token tidak dikirim melalui URL.
- Token tidak muncul pada log workflow.
- Password tidak disimpan dalam bentuk plaintext.
- Password tidak dikirim kembali dalam response.
- Token mentah tidak disimpan di Data Tables.
- Session ID tidak dipercaya hanya karena dikirim oleh browser.
- Mahasiswa tidak dapat mengakses data sesi lain.
- Mahasiswa tidak dapat mengakses endpoint dosen.
- Dosen tidak dapat mengakses fitur tanpa token aktif.
- Penghapusan data memerlukan otorisasi yang benar.
- Pesan kesalahan tidak mengungkap detail internal workflow.
- Secret tidak dimasukkan ke bundle frontend.

Pengujian ini merupakan pemeriksaan keamanan dasar untuk demonstrator akademik, bukan sertifikasi keamanan.

## 13. Browser dan Responsivitas

Pengujian dilakukan pada:

- Google Chrome desktop.
- Microsoft Edge desktop.
- Ukuran tablet.
- Ukuran smartphone.

Aspek yang diperiksa:
- Navigasi.
- Sidebar dan header.
- Form input NIM.
- Simulasi DFA.
- Tabel riwayat.
- Dialog konfirmasi.
- Dashboard.
- Loading state.
- Error state.
- Empty state.

Tidak ada kewajiban mendukung semua versi browser lama.

## 14. Evidence dan Dokumentasi

Setiap pengujian yang relevan harus memiliki bukti.

Jenis bukti:
- Screenshot hasil validasi.
- Screenshot trace DFA.
- Screenshot dashboard.
- Screenshot riwayat.
- Screenshot login dosen.
- Screenshot monitoring.
- Hasil automated test.
- Log eksekusi workflow yang relevan.
- Catatan kegagalan dan perbaikannya.

Format dokumentasi yang disarankan:

`docs/testing/evidence/`

Gunakan nama file yang konsisten, misalnya:

- `DFA-01-valid-input.png`
- `DFA-07-non-digit.png`
- `AUTH-08-lecturer-login.png`
- `API-S02-validation-success.png`
- `UI-02-dashboard-data.png`

Jangan memasukkan token, password, atau data pribadi ke screenshot maupun log yang disimpan.

## 15. Test Execution Report

Hasil pengujian dicatat dalam tabel berikut:

| ID | Tanggal | Hasil Aktual | Status | Evidence | Catatan |
|---|---|---|---|---|---|
| DFA-01 | 2026-12-09 | HTTP 200, `Accepted`, `q13`, 13 langkah | Pass | `tests/api/dfa.spec.ts` | — |
| DFA-02 | 2026-12-09 | HTTP 200, `Accepted`, `q13`, 13 langkah | Pass | `tests/api/dfa.spec.ts` | — |
| AUTH-08 | 2026-12-09 | Login 200, dashboard/riwayat/monitoring/settings terbuka | Pass | `tests/e2e/lecturer.spec.ts` | — |
| API-S02 | 2026-12-09 | HTTP 200, `Accepted`, trace 13 langkah | Pass | `tests/api/dfa.spec.ts` | — |
| INT-01 | 2026-12-09 | `/api/session/init` via Vite proxy → n8n, 200 | Pass | `tests/e2e/student.spec.ts` | — |

Hasil lengkap seluruh 79 test otomatis, termasuk kasus DFA, autentikasi, integrasi, UI, browser, dan error handling, dicatat di `docs/testing/test-report.md`. Performa dicatat di `docs/testing/performance-report.md`.

Status pengujian:
- `Not Run`: Belum diuji.
- `Pass`: Hasil sesuai ekspektasi.
- `Fail`: Hasil tidak sesuai ekspektasi.
- `Blocked`: Tidak dapat diuji karena dependensi.
- `Retest`: Sudah diperbaiki dan perlu diuji ulang.

### Ringkasan hasil

Laporan akhir harus menyertakan:
- Total test case.
- Jumlah Pass.
- Jumlah Fail.
- Jumlah Blocked.
- Persentase keberhasilan.
- Daftar bug yang ditemukan.
- Perbaikan yang dilakukan.
- Hasil pengujian ulang.

Persentase keberhasilan dihitung dari:

`Pass / (Pass + Fail) × 100%`

Laporkan jumlah Blocked dan Not Run secara terpisah agar persentase tidak menyesatkan.

**Hasil aktual 2026-12-09:** 79 test otomatis, 79 Pass, 0 Fail, 0 Blocked; keberhasilan 100%. Empat cacat skrip uji diperbaiki (bukan cacat produk). Rincian dan keterbatasan ada di `docs/testing/test-report.md`.

## 16. Exit Criteria

Pengujian dinyatakan siap ditutup apabila:

1. Seluruh test case kritis DFA berhasil.
2. Seluruh alur utama mahasiswa berhasil.
3. Seluruh alur utama dosen berhasil.
4. Akses lintas sesi berhasil ditolak.
5. Vite proxy berhasil berkomunikasi dengan n8n Cloud.
6. Data validasi dan trace tersimpan dengan benar.
7. Dashboard dan riwayat konsisten dengan Data Tables.
8. Error handling utama berfungsi.
9. Tidak ada bug kritis yang belum diselesaikan.
10. Bukti pengujian tersedia untuk laporan akhir.

Test case nonkritis yang belum berhasil harus dicatat beserta dampaknya. Jangan menyatakan seluruh sistem lulus jika masih ada pengujian kritis berstatus Fail atau Blocked.

## 17. Referensi Dokumen

- `docs/prd.md`
- `docs/architecture.md`
- `docs/ERD.md`
- `docs/technical-audit.md`
- `docs/api/API-SPECIFICATION.md`
- `docs/api/authentication.md`
- `docs/api/error-codes.md`
- `docs/n8n/dfa-engine.md`
- `docs/n8n/data-tables.md`
- `docs/n8n/workflow-implementation.md`
- `docs/n8n/student-api-workflow.md`
- `docs/n8n/lecturer-api-workflow.md`
- `docs/n8n/error-monitoring-workflow.md`
- `docs/n8n/demo-seed-workflow.md`

---

**Catatan:** Test case di atas adalah spesifikasi pengujian, bukan klaim bahwa pengujian telah dijalankan. Status baru boleh diubah menjadi Pass setelah ada hasil dan bukti aktual.