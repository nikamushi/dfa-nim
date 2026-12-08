# Data Tables Specification — DFA-NIM

## 1. Overview

DFA-NIM menggunakan n8n Data Tables sebagai penyimpanan utama.

Data Tables menyimpan:

1. Riwayat validasi NIM.
2. Sesi anonim mahasiswa.
3. Akun dosen.
4. Monitoring workflow.

Tidak ada database eksternal dalam arsitektur awal.

## 2. Storage Principles

- Gunakan Data Tables native n8n.
- Gunakan satu tabel untuk satu kelompok data.
- Gunakan native row ID sebagai identitas record.
- Jangan membuat UUID tambahan untuk menggantikan native row ID.
- Jangan menyimpan password atau token mentah.
- Simpan trace sebagai JSON string.
- Gunakan timestamp UTC.
- Periksa hasil operasi sebelum mengembalikan response sukses.
- Jangan mengasumsikan Data Tables memiliki transaksi atomik atau unique constraint.

## 3. Table Inventory

| Table | Purpose |
|---|---|
| `validation_history` | Menyimpan hasil validasi |
| `anonymous_sessions` | Menyimpan sesi mahasiswa |
| `lecturer_accounts` | Menyimpan akun dosen |
| `workflow_monitoring` | Menyimpan aktivitas workflow |

## 4. Table: validation_history

### 4.1 Purpose

Menyimpan seluruh hasil validasi mahasiswa.

Setiap tindakan validasi yang berhasil diproses menghasilkan record baru, termasuk NIM duplikat.

### 4.2 Schema

| Field | Type | Required | Description |
|---|---|---:|---|
| Native row ID | Native ID | Yes | Identitas record dari Data Tables |
| `nim` | String | Yes | Input NIM mentah |
| `status` | String | Yes | Accepted atau Rejected |
| `timestamp` | Date/Time | Yes | Waktu validasi UTC |
| `session_id` | String | Yes | Native row ID sesi anonim |
| `rejection_reason` | String | No | Alasan penolakan |
| `trace_json` | String | Yes | Trace DFA dalam JSON |
| `dfa_runtime_ms` | Number | Yes | Runtime DFA |
| `workflow_duration_ms` | Number | Yes | Durasi workflow |
| `request_id` | String | Yes | Identitas tindakan validasi |
| `record_source` | String | Yes | User atau demo_seed |

### 4.3 Example Record

```json
{
  "nim": "2411102441317",
  "status": "Accepted",
  "timestamp": "2026-11-30T06:30:00.000Z",
  "session_id": "anonymous-session-row-id",
  "rejection_reason": null,
  "trace_json": "[{\"position\":1,\"character\":\"2\",\"from_state\":\"q0\",\"to_state\":\"q1\"}]",
  "dfa_runtime_ms": 0.15,
  "workflow_duration_ms": 12.5,
  "request_id": "request-unique-id",
  "record_source": "user"
}
```

Nilai pada contoh hanya ilustrasi format.

### 4.4 Rules

- `nim` disimpan persis seperti input.
- Jangan mengubah leading zero.
- Jangan melakukan trim.
- `status` hanya boleh Accepted atau Rejected.
- `session_id` berasal dari sesi yang telah diverifikasi.
- `trace_json` harus berisi JSON yang valid.
- `rejection_reason` bernilai null untuk Accepted.
- `record_source` bernilai `user` atau `demo_seed`.
- Setiap validasi baru mendapatkan `request_id` baru.

### 4.5 Relationship

```text
anonymous_sessions
       |
       | one-to-many
       |
validation_history
```

Relasi ini bersifat logis. Data Tables tidak dijadikan pengganti foreign key database relasional.

## 5. Table: anonymous_sessions

### 5.1 Purpose

Menyimpan identitas sesi anonim mahasiswa.

### 5.2 Schema

| Field | Type | Required | Description |
|---|---|---:|---|
| Native row ID | Native ID | Yes | Identitas internal sesi |
| `token_hash` | String | Yes | Hash token mahasiswa |
| `created_at` | Date/Time | Yes | Waktu pembuatan |
| `expires_at` | Date/Time | Yes | Waktu kedaluwarsa |
| `rate_limit_count` | Number | Yes | Jumlah request dalam window |
| `rate_limit_window_start` | Date/Time | Yes | Awal window rate limit |

### 5.3 Example Record

```json
{
  "token_hash": "sha256-hash-value",
  "created_at": "2026-11-30T06:30:00.000Z",
  "expires_at": "2026-12-30T06:30:00.000Z",
  "rate_limit_count": 3,
  "rate_limit_window_start": "2026-11-30T06:30:00.000Z"
}
```

### 5.4 Rules

- Token mentah hanya dikirim ke browser.
- Backend menyimpan hash token.
- Token memiliki entropi minimal 256 bit.
- Masa berlaku sesi 30 hari.
- Expiry diperiksa menggunakan waktu server.
- Session ID internal tidak dikirim sebagai bukti autentikasi.
- Session ID internal digunakan untuk menghubungkan riwayat validasi.

### 5.5 Rate Limit

Batas awal:

```text
30 validation requests per session per minute
```

Aturan:

1. Backend memeriksa window rate limit.
2. Backend memeriksa jumlah request.
3. Backend menolak request jika batas tercapai.
4. Backend memperbarui counter.
5. Window baru dimulai setelah window sebelumnya berakhir.

**Limitasi:** pembaruan counter menggunakan pola read-increment-write dapat mengalami race condition. Mekanisme ini merupakan best-effort untuk demonstrator, bukan rate limiter production-grade.

## 6. Table: lecturer_accounts

### 6.1 Purpose

Menyimpan kredensial dan informasi akun dosen.

### 6.2 Schema

| Field | Type | Required | Description |
|---|---|---:|---|
| Native row ID | Native ID | Yes | Identitas akun |
| `username` | String | Yes | Username dosen |
| `password_hash` | String | Yes | Hash password scrypt |
| `password_salt` | String | Yes | Salt password |
| `active_token_hash` | String | No | Hash token aktif |
| `token_expires_at` | Date/Time | No | Expiry token aktif |
| `display_name` | String | Yes | Nama tampilan |

### 6.3 Example Record

```json
{
  "username": "lecturer",
  "password_hash": "scrypt-hash-value",
  "password_salt": "random-salt-value",
  "active_token_hash": "sha256-token-hash",
  "token_expires_at": "2026-11-30T07:30:00.000Z",
  "display_name": "Dosen"
}
```

Nilai hash dan salt pada contoh bukan credential sungguhan.

### 6.4 Rules

- Akun dibuat melalui proses setup satu kali.
- Tidak ada registrasi publik.
- Password tidak disimpan dalam plaintext.
- Password menggunakan scrypt setelah kompatibilitasnya terbukti.
- Salt dibuat secara acak.
- Token aktif disimpan dalam bentuk hash.
- Login baru mengganti token aktif sebelumnya.
- Logout menghapus hash token aktif dan expiry.
- Perubahan password membuat salt dan hash baru.
- Perubahan password menginvalidasi sesi aktif.

### 6.5 Security Constraint

Jangan menggunakan SHA-256 biasa untuk password hashing.

Jika scrypt tidak tersedia atau tidak dapat digunakan secara aman di n8n Cloud Code node, hentikan implementasi autentikasi dosen dan evaluasi alternatif yang layak. Jangan menggantinya dengan hash cepat tanpa perlindungan yang sesuai.

## 7. Table: workflow_monitoring

### 7.1 Purpose

Menyimpan catatan eksekusi workflow untuk halaman monitoring dosen.

### 7.2 Schema

| Field | Type | Required | Description |
|---|---|---:|---|
| Native row ID | Native ID | Yes | Identitas catatan |
| `workflow_key` | String | Yes | Identitas workflow, misalnya `WF-01` |
| `workflow_name` | String | No | Nama tampilan workflow |
| `execution_id` | String | No | ID eksekusi n8n |
| `status` | String | Yes | Status eksekusi: `SUCCESS` atau `ERROR` |
| `started_at` | Date/Time | Yes | Waktu mulai |
| `finished_at` | Date/Time | No | Waktu selesai |
| `duration_ms` | Number | No | Durasi eksekusi |
| `error_message` | String | No | Ringkasan kegagalan yang aman |
| `recorded_at` | Date/Time | Yes | Waktu pencatatan record |
| `record_source` | String | Yes | `real` atau `demo_seed` |

### 7.3 Example Record

```json
{
  "workflow_key": "WF-01",
  "workflow_name": "Student API",
  "execution_id": "execution-id",
  "status": "SUCCESS",
  "started_at": "2026-11-30T06:30:00.000Z",
  "finished_at": "2026-11-30T06:30:00.120Z",
  "duration_ms": 120,
  "error_message": null,
  "recorded_at": "2026-11-30T06:30:00.121Z",
  "record_source": "real"
}
```

### 7.4 Status Values

| Status | Description |
|---|---|
| `running` | Eksekusi dimulai |
| `success` | Eksekusi selesai |
| `error` | Eksekusi gagal |

Status workflow `active` atau `inactive` pada dashboard merupakan informasi konfigurasi manual. Status tersebut berbeda dari status eksekusi.

### 7.5 Rules

- Workflow mencatat awal eksekusi jika mekanisme pencatatan tersedia.
- Workflow mencatat hasil sukses.
- Error Trigger mencatat kegagalan yang berhasil ditangkap.
- `error_message` hanya berisi ringkasan aman.
- Jangan menyimpan token, password, atau credential.
- Field yang tidak tersedia boleh bernilai null.

## 8. Data Operations

### 8.1 Create

Digunakan untuk:

- Menyimpan hasil validasi.
- Membuat sesi anonim.
- Membuat catatan monitoring.

Setiap operasi harus memeriksa hasil node Data Tables sebelum mengembalikan response sukses.

### 8.2 Read

Digunakan untuk:

- Mencari sesi berdasarkan token hash.
- Mengambil akun dosen.
- Mengambil riwayat validasi.
- Menghitung statistik.
- Mengambil catatan monitoring.

Query mahasiswa wajib membatasi data berdasarkan session ID hasil autentikasi.

Jika lookup tanpa hasil tetap harus melanjutkan ke cabang response (misalnya pemeriksaan `request_id`), aktifkan `alwaysOutputData` pada node Data Table dan anggap row ditemukan hanya jika output memiliki native `id`. Tanpa itu, output kosong menghentikan cabang downstream; dengan itu, n8n meneruskan item sintetis `{}`.

### 8.3 Update

Digunakan untuk:

- Memperbarui counter rate limit.
- Mengganti token aktif dosen.
- Memperbarui password dosen.
- Memperbarui status monitoring jika desain workflow membutuhkannya.

Jangan melakukan update record mahasiswa hanya karena NIM sama.

### 8.4 Delete

Digunakan untuk:

- Menghapus satu riwayat mahasiswa.
- Menghapus beberapa riwayat mahasiswa.
- Menghapus satu riwayat dosen.
- Menghapus seluruh riwayat melalui dosen.
- Membersihkan seed sebelum memasukkan seed baru.

Setiap operasi delete harus memeriksa otorisasi dan hasil penghapusan.

## 9. Query and Ownership Rules

### Student Query

Semua query riwayat mahasiswa menggunakan:

```text
session_id = verified_internal_session_id
```

Jangan menggunakan `record_id` sebagai satu-satunya pemeriksaan kepemilikan.

### Lecturer Query

Dosen dapat mengambil seluruh record validasi.

### Delete Rules

Mahasiswa:

- Boleh menghapus record miliknya.
- Boleh menghapus beberapa record miliknya.
- Tidak boleh menghapus record sesi lain.

Dosen:

- Boleh menghapus satu record.
- Boleh menghapus seluruh riwayat.
- Tidak boleh menghapus akun atau sesi melalui operasi penghapusan riwayat.

## 10. Pagination Strategy

Target:

```text
Default page size: 10 records
```

### Final Strategy (Phase 0, disetujui 2026-12-05)

Gunakan keyset pagination berdasarkan native row `id`:

1. Urutkan `id` secara ascending.
2. Halaman pertama memakai filter kepemilikan (misalnya `session_id`) tanpa filter cursor.
3. Halaman berikutnya menggabungkan filter kepemilikan dengan `id > last_id` menggunakan kondisi AND.
4. Query 11 record (ukuran halaman + 1), lalu kembalikan maksimal 10 record.
5. Jika record ke-11 ada, set `has_more: true` dan kirim `next_cursor` berisi ID record ke-10 sebagai string; jika tidak, set `has_more: false` dan `next_cursor: null`.
6. Backend memvalidasi cursor sebagai ID row yang valid dan frontend meneruskannya tanpa membaca atau mengubah isinya. Filter kepemilikan tetap dijalankan untuk setiap halaman.

n8n Data Table `get` tidak menyediakan offset/skip. Spike membuktikan filter `id > last_id`, sort `id ASC`, dan limit bekerja; cursor ID stabil ketika satu record yang sudah dibaca dihapus sebelum halaman berikutnya diminta. `createdAt` tidak dipakai sebagai cursor karena beberapa row dapat memiliki timestamp yang sama.

**Batasan:** Data Tables tidak memberi snapshot/transaksi untuk seluruh sesi pagination. Record yang dihapus setelah halaman sebelumnya dikirim tidak dapat dikembalikan; insert baru dengan ID lebih tinggi dapat muncul pada halaman berikutnya. Uji perubahan saat baca hanya mencakup penghapusan row, bukan insert paralel.

Jangan menggunakan cursor sebagai otorisasi. Filter kepemilikan harus selalu digabungkan di backend, termasuk pada request dengan cursor yang dimanipulasi.

## 11. Idempotency Strategy

Tabel `validation_history` menyimpan `request_id`.

Alur:

1. Frontend membuat ID untuk tindakan validasi baru.
2. Frontend mengirim ID bersama NIM.
3. Backend memeriksa apakah ID sudah ada.
4. Jika hasil sebelumnya tersedia dan payload cocok, kembalikan hasil sebelumnya.
5. Jika ID sama digunakan dengan payload berbeda, kembalikan conflict.
6. Jika belum ada, jalankan DFA dan simpan hasil.

Batasan:

Data Tables tidak menjamin unique constraint atau transaksi atomik. Dua request bersamaan dapat lolos pemeriksaan sebelum salah satunya tersimpan.

Karena itu:

- Idempotency bersifat best-effort.
- Jangan menjanjikan exactly-once processing.
- Jangan menganggap pemeriksaan awal sebagai jaminan tidak ada duplikasi.
- Catat keterbatasan ini dalam laporan pengujian.

## 12. Statistics Strategy

Dashboard menghitung statistik langsung dari `validation_history`.

Mahasiswa:

- Total validasi milik sesi.
- Jumlah Accepted.
- Jumlah Rejected.
- Aktivitas terbaru.

Dosen:

- Total validasi.
- Jumlah Accepted.
- Jumlah Rejected.
- Acceptance rate.
- Aktivitas selama 30 hari.

Tidak ada tabel statistik tambahan.

Keuntungan:

- Tidak ada data statistik duplikat.
- Penghapusan record langsung tercermin dalam statistik.
- Tidak perlu sinkronisasi tabel agregasi.

Keterbatasan:

Perhitungan dapat semakin lambat jika jumlah record meningkat. Pendekatan ini sesuai untuk demonstrator dengan volume data terbatas.

## 13. Seed Data Rules

Seed hanya digunakan untuk demonstrasi.

Tabel yang boleh menerima seed:

- `validation_history`
- `workflow_monitoring`

Setiap record seed menggunakan:

```text
record_source = demo_seed
```

Aturan:

1. Cari record dengan `record_source = demo_seed`.
2. Hapus hanya record tersebut.
3. Masukkan data seed terbaru.
4. Jangan menghapus record dengan `record_source = user`.
5. Jangan mengubah akun dosen.
6. Jangan mengubah sesi anonim.

Seed harus aman dijalankan berulang kali.

## 14. Data Capacity and Retention

Data Tables memiliki batas kapasitas per instance. Batas yang berlaku harus diperiksa pada paket n8n Cloud yang digunakan.

Implikasi:

- Trace JSON meningkatkan ukuran penyimpanan.
- Riwayat validasi dapat terus bertambah.
- Monitoring juga menambah record.
- Penyimpanan bukan arsip jangka panjang tanpa batas.

Kebijakan awal:

- Tidak ada penghapusan otomatis berdasarkan usia.
- Mahasiswa dapat menghapus riwayat miliknya.
- Dosen dapat menghapus seluruh riwayat.
- Backup dilakukan manual secara berkala.
- Backup dilakukan sebelum perubahan besar.

## 15. Backup and Recovery

Prosedur backup:

1. Ekspor seluruh Data Tables yang diperlukan.
2. Ekspor workflow n8n dalam format JSON.
3. Simpan file backup di lokasi aman.
4. Catat tanggal backup.
5. Uji pemulihan sebelum presentasi jika waktu memungkinkan.

Jangan menyimpan backup yang berisi data sensitif di repository publik.

Implementasi backup (2026-12-08): `scripts/backup.mjs` menjalankan langkah 1–4 secara otomatis.

```bash
N8N_MCP_TOKEN=... node scripts/backup.mjs            # .backup/<timestamp>/
N8N_MCP_TOKEN=... node scripts/backup.mjs --out .backup/manual
```

Hasil: `tables/<nama>.json` (pagination 100 baris), `workflows/<nama>-<id>.json`, dan `manifest.json` berisi jumlah baris serta sha256 tiap file. Folder `.backup/` gitignored karena dapat memuat hash password dosen. Ekspor CSV lewat UI n8n tetap bisa dipakai untuk pemeriksaan manual.

Prosedur pemulihan:

1. Periksa kondisi Data Tables.
2. Identifikasi backup yang sesuai.
3. Pulihkan data melalui mekanisme yang didukung n8n.
4. Periksa jumlah record.
5. Uji autentikasi.
6. Uji validasi NIM.
7. Uji riwayat dan dashboard.

## 16. Technical Spike Checklist

Hasil Phase 0 (2026-12-04):

- [x] Membuat empat Data Tables; skema kolom diperiksa.
- [x] Menambahkan record.
- [x] Membaca record berdasarkan field.
- [x] Memperbarui record.
- [x] Menghapus satu record.
- [x] Menghapus beberapa record.
- [x] Menghapus data berdasarkan `record_source`; row `demo_seed` terhapus sementara row `user` tetap terbaca sebelum tabel uji dihapus.
- [x] Mengambil native row ID.
- [x] Mengurutkan record.
- [x] Memfilter record berdasarkan timestamp.
- [x] Menentukan strategi cursor pagination (`id > last_id`, `id ASC`, 10 record).
- [x] Menyimpan trace JSON string.
- [x] Mengukur dampak ukuran trace.
- [x] Memastikan hasil operasi dapat diperiksa.
- [x] Menguji perilaku dua request bersamaan; dua insert dengan request ID sama sama-sama berhasil, membuktikan race idempotency.

## 17. Completion Criteria

- [ ] Empat tabel memiliki struktur final.
- [ ] Setiap field memiliki tipe dan tujuan.
- [ ] Kepemilikan riwayat mahasiswa diverifikasi.
- [ ] Token mentah tidak disimpan.
- [ ] Password plaintext tidak disimpan.
- [ ] Trace disimpan sebagai JSON string.
- [ ] Seed dapat dijalankan ulang dengan aman.
- [ ] Operasi delete memiliki pemeriksaan otorisasi.
- [ ] Pagination telah diuji.
- [ ] Idempotency limitation terdokumentasi.
- [ ] Backup dan recovery memiliki prosedur.