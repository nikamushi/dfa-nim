# Demo Seed Workflow

**Lokasi:** `docs/n8n/demo-seed-workflow.md`  
**Workflow:** WF-06 — Demo Seed  
**Status:** Diimplementasikan (manual trigger)

---

## 1. Tujuan

WF-06 digunakan untuk menghasilkan data sintetis yang diperlukan dalam demonstrasi dan pengujian DFA-NIM.

Data seed membantu menampilkan:
- Statistik pada dashboard mahasiswa.
- Statistik keseluruhan pada dashboard dosen.
- Riwayat validasi dengan status Accepted dan Rejected.
- Grafik aktivitas validasi selama 30 hari.
- Data monitoring workflow untuk demonstrasi.

Workflow ini hanya digunakan untuk persiapan demo dan tidak menjadi bagian dari proses validasi normal.

## 2. Batasan

WF-06 hanya boleh membuat data sintetis pada:
- `validation_history`
- `workflow_monitoring`

WF-06 tidak boleh membuat atau mengubah:
- `anonymous_sessions`
- `lecturer_accounts`
- Data validasi asli.
- Token autentikasi.
- Kredensial dosen.

Workflow dijalankan secara manual oleh pengelola melalui n8n. Tidak disediakan endpoint publik untuk menjalankan seed.

## 3. Prasyarat

Sebelum WF-06 dijalankan:

1. Data Tables sudah tersedia.
2. WF-03 DFA Engine sudah selesai dan berhasil diuji.
3. WF-06 memiliki akses ke Data Tables yang diperlukan.
4. Tersedia satu sesi anonim khusus demo yang dibuat melalui proses normal `POST /api/session/init`.
5. Native row ID sesi demo tersebut tersedia sebagai input WF-06.

### Ketentuan session_id

Setiap record `validation_history` harus memiliki `session_id` yang merujuk pada native row ID di `anonymous_sessions`.

WF-06 tidak membuat sesi anonim baru secara langsung. Sesi demo harus dibuat melalui mekanisme normal aplikasi.

Jika `session_id` tidak tersedia atau tidak ditemukan, workflow harus berhenti sebelum membuat data validasi dan menampilkan pesan kesalahan yang jelas.

## 4. Strategi Idempotensi

WF-06 harus aman dijalankan berulang kali.

Gunakan field:

`record_source = "demo_seed"`

pada setiap record sintetis.

Urutan proses:

1. Cari seluruh record `validation_history` dengan `record_source = "demo_seed"`.
2. Hapus hanya record yang ditemukan.
3. Cari record `workflow_monitoring` yang ditandai sebagai data seed.
4. Hapus hanya record monitoring seed.
5. Buat kembali data sintetis.
6. Tampilkan ringkasan hasil proses.

**Larangan:** Jangan menjalankan penghapusan tanpa filter `record_source`. Jangan menghapus data validasi asli maupun data monitoring asli.

### Penyesuaian schema monitoring

Agar penghapusan seed monitoring dapat dilakukan dengan aman, tambahkan field opsional berikut pada `workflow_monitoring`:

| Field | Tipe | Keterangan |
|---|---|---|
| `record_source` | String | `demo_seed` atau `real` |

Record monitoring asli menggunakan `record_source = "real"`.

Perubahan ini harus diselaraskan dengan `docs/n8n/data-tables.md` dan `docs/ERD.md`.

## 5. Data Sintetis

Data yang dibuat harus realistis untuk demonstrasi, tetapi tidak boleh menggunakan NIM atau informasi pribadi mahasiswa sebenarnya.

Contoh variasi input:

| Kategori | Contoh | Hasil |
|---|---|---|
| Valid | `2411102441317` | Accepted |
| Valid | `2511102441110` | Accepted |
| Valid | `2611102441111` | Accepted |
| Leading zero | `0011102441317` | Accepted |
| Terlalu pendek | `241110244131` | Rejected |
| Terlalu panjang | `24111024413177` | Rejected |
| Karakter non-digit | `24111024A1317` | Rejected |
| Kosong | `""` | Rejected |

NIM valid harus terdiri dari tepat 13 karakter ASCII digit. Tidak ada pemeriksaan khusus terhadap dua digit pertama.

### Komposisi data

Jumlah data seed ditentukan untuk kebutuhan demonstrasi, bukan sebagai representasi statistik populasi mahasiswa.

Komposisi yang disarankan:
- Mayoritas record Accepted.
- Sebagian record Rejected.
- Beberapa record dengan alasan penolakan berbeda.
- Distribusi waktu selama 30 hari terakhir.
- Variasi waktu agar grafik aktivitas tidak terlihat seragam.

Jumlah record harus dapat diatur melalui konfigurasi WF-06 tanpa mengubah logika DFA.

## 6. Pembuatan Trace DFA

WF-06 tidak boleh membuat implementasi DFA kedua.

Untuk setiap NIM sintetis:

1. WF-06 mengirim input ke WF-03.
2. WF-03 menjalankan DFA.
3. WF-03 mengembalikan status, final state, jumlah karakter yang dibaca, rejection reason, dan transition trace.
4. WF-06 menyimpan hasil tersebut ke `validation_history`.

Dengan demikian, trace yang tersimpan berasal dari mesin DFA yang sama dengan proses validasi normal.

Jika pemanggilan WF-03 gagal, record untuk input tersebut tidak boleh disimpan sebagai hasil validasi yang berhasil diproses.

## 7. Distribusi Timestamp

Timestamp data seed dibuat bervariasi dalam rentang 30 hari terakhir.

Ketentuan:
- Timestamp disimpan dalam UTC.
- Dashboard menampilkan waktu dalam zona `Asia/Makassar` (WITA).
- Data dibuat dengan distribusi yang tidak seragam.
- Timestamp tidak boleh berada di masa depan.
- Record tetap ditandai sebagai data sintetis.

Timestamp sintetis hanya digunakan untuk keperluan visualisasi dan pengujian dashboard.

## 8. Struktur Proses WF-06

Urutan logis workflow:

1. Manual Trigger.
2. Validasi konfigurasi input.
3. Validasi `session_id`.
4. Pastikan sesi demo tersedia.
5. Cari record seed sebelumnya.
6. Hapus record seed sebelumnya secara terfilter.
7. Siapkan daftar input sintetis.
8. Kirim setiap input ke WF-03.
9. Bentuk record validasi dari hasil WF-03.
10. Simpan record ke `validation_history`.
11. Buat record monitoring sintetis.
12. Tampilkan ringkasan proses.

Jika prasyarat utama gagal, workflow harus berhenti dengan pesan yang dapat dipahami pengelola.

## 9. Struktur Data

### 9.1 validation_history

Setiap record seed mengikuti schema utama `validation_history`, termasuk:

- NIM sintetis.
- Status hasil DFA.
- Timestamp UTC.
- `session_id` sesi demo yang valid.
- Rejection reason jika ditolak.
- `trace_json`.
- DFA runtime.
- Workflow duration.
- `request_id`.
- `record_source = "demo_seed"`.

`request_id` harus unik untuk setiap record seed. Jangan menggunakan satu nilai yang sama untuk seluruh record.

### 9.2 workflow_monitoring

Record monitoring seed mengikuti schema utama dengan tambahan:

- Workflow name/key.
- Execution ID sintetis yang jelas ditandai sebagai data demo.
- Status.
- Started time.
- Finished time.
- Duration.
- Failure details jika diperlukan.
- `record_source = "demo_seed"`.

Data monitoring sintetis tidak boleh disalahartikan sebagai riwayat eksekusi n8n yang benar-benar terjadi.

Jika UI menampilkan data ini, berikan penanda bahwa data tersebut merupakan data demo.

## 10. Keamanan dan Integritas

WF-06 harus memenuhi ketentuan berikut:

- Tidak tersedia melalui webhook publik.
- Hanya dijalankan oleh pengelola.
- Tidak mengakses atau menampilkan password dan token.
- Tidak menghapus record tanpa filter sumber data.
- Tidak menggunakan data mahasiswa sebenarnya.
- Tidak membuat akun dosen.
- Tidak membuat sesi anonim secara langsung.
- Tidak menyimpan data validasi dengan `session_id` yang tidak valid.
- Tidak menandai data sintetis sebagai data asli.

Penghapusan dan pembuatan ulang seed bukan transaksi atomik. Jika workflow gagal di tengah proses, data seed dapat berada dalam kondisi tidak lengkap.

Pengelola harus dapat menjalankan ulang WF-06 untuk membangun kembali kumpulan data seed.

## 11. Penanganan Kesalahan

| Kondisi | Penanganan |
|---|---|
| Session ID tidak diberikan | Hentikan workflow |
| Sesi demo tidak ditemukan | Hentikan workflow |
| Data Tables tidak tersedia | Hentikan workflow dan tampilkan kesalahan |
| Penghapusan seed gagal | Hentikan proses sebelum membuat seed baru |
| WF-03 gagal | Jangan simpan hasil input tersebut |
| Penyimpanan record gagal | Catat kegagalan dan tampilkan jumlah record yang berhasil dibuat |
| Workflow terhenti di tengah proses | Jalankan ulang setelah memastikan operasi penghapusan seed aman |

Jangan menghapus data asli sebagai bagian dari pemulihan kegagalan.

## 12. Skenario Pengujian

| ID | Skenario | Hasil yang Diharapkan |
|---|---|---|
| SEED-01 | Menjalankan seed pertama kali | Data sintetis berhasil dibuat |
| SEED-02 | Menjalankan seed untuk kedua kali | Seed lama diganti, tidak terjadi duplikasi |
| SEED-03 | Terdapat data validasi asli | Data asli tetap tersimpan |
| SEED-04 | Session ID tidak diberikan | Workflow berhenti |
| SEED-05 | Session ID tidak valid | Workflow berhenti |
| SEED-06 | Menggunakan NIM valid | WF-03 menghasilkan Accepted |
| SEED-07 | Menggunakan NIM tidak valid | WF-03 menghasilkan Rejected |
| SEED-08 | Memeriksa trace | Trace sesuai hasil WF-03 |
| SEED-09 | Memeriksa distribusi waktu | Data berada dalam rentang 30 hari |
| SEED-10 | Menghapus dan membuat ulang seed | Hanya data seed yang berubah |
| SEED-11 | WF-03 mengalami kegagalan | Hasil gagal tidak disimpan sebagai validasi normal |
| SEED-12 | Memeriksa monitoring seed | Data demo dapat dibedakan dari monitoring asli |

## 13. Kriteria Penerimaan

WF-06 dinyatakan selesai apabila:

- Dapat dijalankan secara manual.
- Tidak memiliki endpoint publik.
- Memvalidasi sesi demo sebelum membuat data validasi.
- Menggunakan WF-03 untuk menghasilkan hasil dan trace DFA.
- Menyimpan data sintetis dengan penanda sumber.
- Dapat dijalankan ulang tanpa menggandakan seed.
- Tidak menghapus data asli.
- Menghasilkan data dashboard dan riwayat yang konsisten.
- Menandai monitoring sintetis sebagai data demo.
- Memiliki skenario pengujian yang berhasil.

## 14. Batasan

WF-06 ditujukan untuk demonstrasi akademik, bukan sistem migrasi atau generator data produksi.

Data seed:
- Tidak mewakili mahasiswa sebenarnya.
- Tidak digunakan untuk evaluasi statistik populasi.
- Tidak boleh dianggap sebagai eksekusi workflow nyata.
- Tidak boleh digunakan untuk mengukur performa DFA secara resmi.

Pengujian performa harus menggunakan prosedur pengukuran tersendiri tanpa mencampurkan data seed.

## 15. Keputusan Teknis

| Keputusan | Ketentuan |
|---|---|
| Trigger | Manual |
| Akses | Pengelola n8n |
| Penyimpanan | Data Tables |
| Sumber hasil DFA | WF-03 |
| Penanda seed | `record_source = "demo_seed"` |
| Sesi validasi seed | Sesi demo yang dibuat melalui proses normal |
| Penghapusan | Hanya record seed |
| Pengulangan | Idempotent secara operasional, bukan transaksi atomik |
| Data akun | Tidak dibuat |
| Data sesi | Tidak dibuat |
| Monitoring | Diberi penanda data demo |

---

**Catatan implementasi:** Sebelum WF-06 dibuat, selaraskan penambahan `record_source` pada `workflow_monitoring` di dokumen schema dan ERD. Verifikasi juga operasi filter dan delete Data Tables di n8n Cloud yang digunakan.

## 16. Status Implementasi (2026-12-08)

WF-06 dibuat sebagai `DFA-NIM | WF-06 | Demo Seed` (ID `cOa6oRhwnoSm4Ofw`). Workflow hanya memiliki Manual Trigger, tidak punya webhook, dan dijalankan pengelola dari n8n. Error Workflow WF-05 dipasang pada WF-06.

Alur node: `Start Demo Seed` → `Seed Configuration` → `Validate Seed Configuration` → (`Stop Missing Session Configuration` | `Find Demo Session` → `Check Demo Session` → (`Stop Missing Demo Session` | `Delete Previous Seed Validation` → `Delete Previous Seed Monitoring`)) → `Prepare Seed Inputs` → `Call WF-03 For Each Seed Input` → `Build Seed Validation Records` → `Insert Seed Validation Records` → `Build Seed Monitoring Records` → `Insert Seed Monitoring Records` → `Build Seed Summary` → `Show Seed Summary`.

Konfigurasi: isi `SESSION_ID` pada node `Seed Configuration` dengan native row ID sesi demo yang dibuat lewat `POST /api/session/init`. Setelah pengujian nilai dikembalikan ke string kosong.

Hasil uji:

| Uji | Hasil |
|---|---|
| SEED-01 seed pertama | 16 record validasi (11 Accepted, 5 Rejected) + 7 monitoring `demo_seed` |
| SEED-02 seed kedua | Tetap 16 record; `request_id` unik; tidak ada duplikasi |
| SEED-03 data asli | Record `record_source=user` tetap ada |
| SEED-04 session ID kosong | Workflow berhenti dengan pesan konfigurasi |
| SEED-05 session ID tidak ada | Workflow berhenti dengan pesan sesi tidak ditemukan |
| SEED-06/07 NIM valid dan tidak valid | Status sesuai WF-03 |
| SEED-08 trace | 13 langkah berakhir `q13` untuk NIM valid |
| SEED-09 waktu | Seluruh timestamp dalam 30 hari terakhir |
| SEED-10 hapus dan buat ulang | Hanya baris `demo_seed` yang berubah |
| SEED-12 monitoring | Baris demo memakai `record_source=demo_seed` dan `execution_id` sintetis |

Keterbatasan: WF-06 bukan transaksi atomik; jika gagal di tengah, jalankan ulang untuk membangun kumpulan seed. WF-06 juga tidak diaktifkan sebagai workflow produksi karena hanya Manual Trigger; eksekusi dilakukan melalui tombol test n8n.