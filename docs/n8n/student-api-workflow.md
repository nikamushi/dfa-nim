# Student API Workflow

**Lokasi:** `docs/n8n/student-api-workflow.md`  
**Workflow:** WF-01 — Student API  
**Platform:** n8n Cloud  
**Aktor:** Mahasiswa

---

## 1. Tujuan

WF-01 merupakan workflow utama yang menyediakan API untuk mahasiswa.

Mahasiswa tidak perlu membuat akun atau login. Sistem menggunakan anonymous session untuk mengidentifikasi kepemilikan data dan membatasi akses riwayat.

Tanggung jawab WF-01:

1. Membuat sesi anonim mahasiswa.
2. Menampilkan dashboard mahasiswa.
3. Memproses permintaan validasi NIM.
4. Menyimpan hasil validasi.
5. Menampilkan riwayat validasi.
6. Menampilkan detail validasi.
7. Menghapus satu atau beberapa riwayat milik mahasiswa.
8. Memastikan setiap operasi terlindungi oleh pemeriksaan sesi.

WF-01 tidak mengimplementasikan algoritma DFA secara langsung. Pemrosesan DFA dilakukan oleh WF-03.

## 2. Ketergantungan

| Komponen | Kegunaan |
|---|---|
| WF-03 — DFA Engine | Memproses NIM dan menghasilkan trace |
| WF-04 — Shared Authentication | Membuat dan memverifikasi sesi anonim |
| `anonymous_sessions` | Menyimpan data sesi anonim |
| `validation_history` | Menyimpan hasil validasi |
| `workflow_monitoring` | Mendukung pencatatan aktivitas workflow |

WF-01 menjadi penghubung antara frontend mahasiswa dan layanan backend.

## 3. Daftar Endpoint

| Method | Endpoint | Autentikasi | Fungsi |
|---|---|---|---|
| POST | `/api/session/init` | Tidak | Membuat sesi anonim |
| GET | `/api/student/dashboard` | Student Token | Mengambil statistik dashboard |
| POST | `/api/validation` | Student Token | Memvalidasi NIM |
| GET | `/api/student/history` | Student Token | Mengambil riwayat |
| GET | `/api/student/history?id={record_id}` | Student Token | Mengambil detail riwayat |
| DELETE | `/api/student/history?id={record_id}` | Student Token | Menghapus satu riwayat |
| DELETE | `/api/student/history` | Student Token | Menghapus beberapa riwayat terpilih |

Seluruh endpoint menggunakan JSON, kecuali tidak ada request body yang diperlukan.

## 4. Standar Autentikasi Mahasiswa

### 4.1 Pembuatan Sesi

Saat mahasiswa pertama kali membuka aplikasi, frontend memeriksa apakah anonymous token tersedia.

Jika belum tersedia atau sesi sebelumnya telah kedaluwarsa, frontend mengirim:

`POST /api/session/init`

WF-01 meminta WF-04 membuat sesi anonim baru.

Sesi baru memiliki:

- Session ID internal.
- Token acak dengan entropi tinggi.
- Token hash untuk penyimpanan backend.
- Waktu pembuatan.
- Waktu kedaluwarsa 30 hari.

Token mentah dikembalikan kepada frontend dan disimpan di `localStorage`.

Backend hanya menyimpan hash token.

### 4.2 Pemeriksaan Sesi

Semua endpoint mahasiswa selain `/api/session/init` harus memeriksa token.

Alur pemeriksaan:

1. Ambil Bearer token dari header `Authorization`.
2. Periksa keberadaan token.
3. Hash token menggunakan mekanisme yang disepakati.
4. Cari sesi berdasarkan token hash.
5. Periksa apakah sesi ditemukan.
6. Periksa waktu kedaluwarsa menggunakan waktu server.
7. Ambil Session ID internal.
8. Lanjutkan proses jika sesi valid.

Jika token tidak ditemukan atau kedaluwarsa, kembalikan response `401 Unauthorized`.

**Ketentuan penting:**

- Jangan menerima Session ID dari frontend sebagai dasar otorisasi.
- Jangan mempercayai kepemilikan record berdasarkan ID record saja.
- Semua operasi riwayat harus menggunakan Session ID hasil verifikasi token.

## 5. Struktur Umum WF-01

Alur umum workflow:

1. Webhook menerima request.
2. Identifikasi endpoint dan metode HTTP.
3. Periksa format request.
4. Jalankan pemeriksaan sesi jika endpoint membutuhkan autentikasi.
5. Jalankan proses sesuai endpoint.
6. Baca atau tulis Data Tables jika diperlukan.
7. Susun response JSON.
8. Kirim response kepada frontend.

Pemeriksaan autentikasi harus dilakukan sebelum mengakses data mahasiswa.

Untuk endpoint yang tidak memerlukan sesi, seperti inisialisasi sesi, alur autentikasi tidak dijalankan.

## 6. Detail Implementasi Setiap Endpoint

### 6.1 POST `/api/session/init`

**Tujuan:** Membuat sesi anonim mahasiswa.

Request body:

Tidak diperlukan.

Header:

Tidak diperlukan.

Urutan proses:

1. Webhook menerima request.
2. WF-01 meminta WF-04 membuat sesi anonim.
3. WF-04 menghasilkan token acak.
4. WF-04 menghitung hash token.
5. Data sesi disimpan ke `anonymous_sessions`.
6. WF-04 mengembalikan token mentah kepada WF-01.
7. WF-01 mengirim response kepada frontend.

Contoh response sukses:

```json
{
  "success": true,
  "data": {
    "session_token": "generated-anonymous-token",
    "expires_at": "2026-12-30T08:00:00.000Z"
  },
  "error": null
}
```

Ketentuan:

- Token harus dihasilkan menggunakan generator acak yang aman secara kriptografis.
- Token mentah hanya dikirim sekali ketika sesi dibuat.
- Jangan menyimpan token mentah ke Data Tables.
- Masa berlaku sesi adalah 30 hari.
- Waktu kedaluwarsa ditentukan oleh server.
- Jika penyimpanan sesi gagal, jangan mengirim response sukses.

#### Status implementasi autentikasi sesi

WF-01 (`DFA-NIM | WF-01 | Student API`, ID `PoH2bODjVSsIycyy`) telah dipublikasikan dengan endpoint `POST /api/session/init` dan `POST /api/validation`. WF-04 (`DFA-NIM | WF-04 | Shared Authentication`, ID `Vv7k04GKQqTG7Cs2`) membuat sesi dan memverifikasi token.

Uji HTTP 2026-12-07 membuktikan `/api/session/init` mengembalikan 200, token 32 byte (256 bit), expiry 30 hari, dan `anonymous_sessions` hanya menyimpan hash. Sesi yang di-expire secara sintetis menghasilkan 401 `SESSION_EXPIRED` saat memanggil `/api/validation`; tidak ada validation row dibuat. Payload execution sukses/gagal/manual/progres WF-01 tidak disimpan.

Batas cakupan: dashboard, history/detail/delete, dan pemeriksaan ownership pada record masih menunggu WF-01. Jangan menganggap seluruh Student API selesai hanya karena session-init dan validation tersedia.

### 6.2 GET `/api/student/dashboard`

**Tujuan:** Menampilkan statistik aktivitas mahasiswa.

Header:

`Authorization: Bearer <student_token>`

Urutan proses:

1. Webhook menerima request.
2. WF-01 memverifikasi sesi melalui WF-04.
3. Ambil Session ID internal hasil verifikasi.
4. Ambil record dari `validation_history` yang dimiliki sesi tersebut.
5. Hitung statistik.
6. Ambil beberapa aktivitas terbaru.
7. Susun response.
8. Kirim response kepada frontend.

Statistik:

| Field | Perhitungan |
|---|---|
| `total_validations` | Jumlah seluruh validasi |
| `accepted` | Jumlah validasi Accepted |
| `rejected` | Jumlah validasi Rejected |
| `recent_activity` | Aktivitas terbaru |

Contoh response:

```json
{
  "success": true,
  "data": {
    "total_validations": 10,
    "accepted": 7,
    "rejected": 3,
    "recent_activity": []
  }
}
```

Ketentuan:

- Statistik dihitung dari data `validation_history`.
- Jangan membuat tabel statistik terpisah.
- Data yang sudah dihapus tidak boleh ikut dihitung.
- Jika belum ada riwayat, seluruh nilai statistik bernilai nol.
- Gunakan batas jumlah data untuk aktivitas terbaru.

#### Status implementasi dashboard

WF-01 (`PoH2bODjVSsIycyy`) telah memublikasikan dashboard. Uji HTTP (2026-12-07): session kosong menghasilkan 0/0/0; setelah 2 Accepted + 1 Rejected hasilnya total 3, accepted 2, rejected 1; setelah penghapusan, total mengikuti 1 lalu 0. Recent activity berisi record terbaru. Semua fixture dibersihkan.

### 6.3 POST `/api/validation`

**Tujuan:** Memproses validasi NIM menggunakan DFA.

Header:

`Authorization: Bearer <student_token>`

Request body:

```json
{
  "nim": "2411102441317",
  "request_id": "unique-request-id"
}
```

Keterangan:

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `nim` | String | Ya | Input NIM mentah |
| `request_id` | String | Ya | Identitas satu tindakan validasi |

Urutan proses:

1. Webhook menerima request.
2. WF-01 memverifikasi sesi mahasiswa.
3. Periksa keberadaan field `nim`.
4. Pastikan `nim` berupa string.
5. Periksa format `request_id`.
6. Periksa batas request sesi jika mekanisme rate limiting tersedia.
7. Kirim NIM ke WF-03.
8. WF-03 menjalankan DFA.
9. WF-03 mengembalikan status, state akhir, alasan, trace, dan runtime.
10. WF-01 membangun record validasi.
11. Simpan record ke `validation_history`.
12. Susun response.
13. Kirim response kepada frontend.

Data yang disimpan:

- NIM.
- Status Accepted atau Rejected.
- Timestamp UTC.
- Session ID internal.
- Alasan penolakan jika ada.
- Trace DFA dalam bentuk JSON string.
- DFA runtime.
- Workflow duration.
- Request ID.
- Record source.

### 6.3.1 Aturan Input

WF-01 tidak boleh melakukan normalisasi yang mengubah input NIM.

Jangan:

- Menghapus spasi otomatis.
- Menghapus karakter non-digit.
- Mengubah karakter menjadi digit.
- Memotong input menjadi 13 karakter.
- Menghapus angka nol di depan.

Input mentah diteruskan kepada WF-03.

Validasi tipe data dan keberadaan field merupakan tanggung jawab WF-01. Penentuan Accepted atau Rejected merupakan tanggung jawab WF-03.

### 6.3.2 Penyimpanan Hasil

Satu tindakan validasi yang berhasil diproses menjadi satu record baru.

NIM yang sama boleh muncul berkali-kali dalam riwayat.

Jika proses DFA gagal, record validasi sukses tidak boleh dibuat.

Jika DFA selesai tetapi penyimpanan gagal, kembalikan error penyimpanan. Jangan menyatakan bahwa hasil sudah tersimpan.

### 6.3.3 Idempotensi

`request_id` digunakan untuk mengenali retry dari tindakan yang sama.

Ketentuan:

- Tindakan baru menggunakan `request_id` baru.
- Retry untuk tindakan yang sama menggunakan `request_id` yang sama.
- Pemeriksaan duplikasi dilakukan pada sisi backend.
- Jika record dengan kombinasi sesi dan request ID ditemukan, backend dapat mengembalikan hasil yang sudah tersimpan.

Karena Data Tables tidak menjamin operasi unik dan atomic, mekanisme ini bersifat best-effort.

Jangan menjanjikan exactly-once processing.

### 6.3.4 Contoh Response Accepted

```json
{
  "success": true,
  "data": {
    "record_id": "native-row-id",
    "request_id": "client-generated-unique-id",
    "nim": "2411102441317",
    "status": "Accepted",
    "final_state": "q13",
    "characters_read": 13,
    "rejection_reason": null,
    "trace": [],
    "dfa_runtime_ms": 0,
    "workflow_duration_ms": 0,
    "validated_at": "2026-11-30T08:00:00.000Z"
  },
  "error": null
}
```

### 6.3.5 Contoh Response Rejected

```json
{
  "success": true,
  "data": {
    "record_id": "native-row-id",
    "request_id": "client-generated-unique-id",
    "nim": "241110244131",
    "status": "Rejected",
    "final_state": "q12",
    "characters_read": 12,
    "rejection_reason": "INSUFFICIENT_LENGTH",
    "trace": [],
    "dfa_runtime_ms": 0,
    "workflow_duration_ms": 0,
    "validated_at": "2026-11-30T08:00:00.000Z"
  },
  "error": null
}
```

Nilai runtime dan trace di atas merupakan contoh struktur, bukan hasil pengukuran aktual.

#### Status implementasi validasi

WF-01 ID `PoH2bODjVSsIycyy` telah memublikasikan `POST /api/validation`. Uji HTTP (2026-12-07) membuktikan: Accepted `1234567890123` → `q13`; Rejected input 12 digit → `q12`; leading zero dipertahankan; karakter non-digit → `qE`; retry identik mengembalikan row yang sama; request ID sama dengan NIM berbeda → 409 `REQUEST_CONFLICT`; counter 30 → 429 dengan `Retry-After`; token hilang/invalid/expired → 401. NIM atau request ID tidak valid → 400. Fixtures dibersihkan setelah tes.

WF-01 Student API untuk session, validation, history/detail/delete, dan dashboard telah tersedia. History detail/delete satu row memakai `id` query pada route statis; ownership diuji untuk sesi sendiri, sesi lain, row tidak ada, dan batch campuran. Pencatatan monitoring WF-05 dan semua endpoint Lecturer API masih menunggu.

### 6.4 GET `/api/student/history`

**Tujuan:** Mengambil riwayat validasi milik sesi mahasiswa.

Header:

`Authorization: Bearer <student_token>`

Query parameter:

| Parameter | Tipe | Keterangan |
|---|---|---|
| `status` | String | Filter `Accepted` atau `Rejected` |
| `nim` | String | Pencarian NIM |
| `date_from` | ISO 8601 | Awal rentang tanggal |
| `date_to` | ISO 8601 | Akhir rentang tanggal |
| `cursor` | String | Penanda halaman berikutnya |
| `limit` | Number | Jumlah data, maksimal 10 |
| `id` | Native row ID | Jika ada, pilih detail satu record pada route statis yang sama |

Urutan proses:

1. Verifikasi sesi mahasiswa.
2. Ambil Session ID internal.
3. Baca data `validation_history` berdasarkan Session ID.
4. Terapkan filter yang diberikan.
5. Urutkan native row `id` ascending.
6. Terapkan cursor pagination (`id > last_id`) sesuai strategi keyset final.
7. Susun response.
8. Kirim response kepada frontend.

Contoh response:

```json
{
  "success": true,
  "data": {
    "items": [],
    "pagination": {
      "limit": 10,
      "next_cursor": null,
      "has_more": false
    }
  }
}
```

Ketentuan:

- Default limit adalah 10.
- Maksimum limit adalah 10.
- Filter bersifat opsional.
- Data hanya boleh berasal dari sesi yang sedang terautentikasi.
- Gunakan strategi cursor yang telah diverifikasi melalui technical spike.
- Jangan mengasumsikan Data Tables mendukung offset pagination seperti database SQL.

### 6.5 GET `/api/student/history?id={record_id}`

**Tujuan:** Mengambil detail satu hasil validasi.

Header:

`Authorization: Bearer <student_token>`

Query parameter: `id` (native row ID, wajib untuk detail). Jika `id` tidak ada, endpoint mengembalikan daftar riwayat.

Urutan proses:

1. Verifikasi sesi mahasiswa.
2. Ambil Session ID internal.
3. Ambil record berdasarkan native row ID.
4. Periksa apakah record ditemukan.
5. Periksa apakah `session_id` record sama dengan Session ID terautentikasi.
6. Jika cocok, kembalikan detail.
7. Jika tidak ditemukan atau bukan milik sesi tersebut, kembalikan response yang sesuai tanpa membocorkan keberadaan data milik pengguna lain.

Detail yang dikembalikan:

- NIM.
- Status.
- Timestamp.
- Alasan penolakan.
- State akhir.
- Jumlah karakter dibaca.
- Trace DFA.
- DFA runtime.
- Workflow duration.

Contoh response:

```json
{
  "success": true,
  "data": {
    "record_id": "native-row-id",
    "nim": "2411102441317",
    "status": "Accepted",
    "final_state": "q13",
    "characters_read": 13,
    "rejection_reason": null,
    "trace": [],
    "dfa_runtime_ms": 0,
    "workflow_duration_ms": 0,
    "validated_at": "2026-11-30T08:00:00.000Z"
  },
  "error": null
}
```

Uji HTTP (2026-12-07): detail milik sesi sendiri menghasilkan 200; ID milik sesi lain atau tidak ditemukan menghasilkan 404 `RECORD_NOT_FOUND`; ID malformed menghasilkan 400. Route menggunakan `GET /api/student/history?id={record_id}` pada webhook statis.

### 6.6 DELETE `/api/student/history?id={record_id}`

**Tujuan:** Menghapus satu record riwayat milik mahasiswa.

Header:

`Authorization: Bearer <student_token>`

Query parameter: `id` (native row ID record yang akan dihapus).

Urutan proses:

1. Verifikasi sesi mahasiswa.
2. Ambil Session ID internal.
3. Ambil record berdasarkan native row ID.
4. Pastikan record ditemukan.
5. Pastikan record dimiliki sesi yang terautentikasi.
6. Hapus record menggunakan operasi delete Data Tables.
7. Kirim response sukses.

Contoh response:

```json
{
  "success": true,
  "data": {
    "deleted": true
  },
  "error": null
}
```

Ketentuan:

- Hanya record milik sesi sendiri yang boleh dihapus.
- Penghapusan bersifat hard delete.
- Penghapusan record tidak boleh mengubah data sesi.
- Statistik dashboard akan mengikuti data terbaru setelah penghapusan.

Uji HTTP (2026-12-07): delete satu row milik sesi sendiri → 200; row asing → 404 `RECORD_NOT_FOUND`.

### 6.7 DELETE `/api/student/history`

**Tujuan:** Menghapus beberapa record riwayat yang dipilih mahasiswa.

Header:

`Authorization: Bearer <student_token>`

Request body:

```json
{
  "record_ids": [
    "native-row-id-1",
    "native-row-id-2"
  ]
}
```

Urutan proses:

1. Verifikasi sesi mahasiswa.
2. Validasi `record_ids`.
3. Pastikan daftar tidak kosong.
4. Ambil record yang diminta.
5. Periksa kepemilikan setiap record.
6. Hapus hanya record yang dimiliki sesi tersebut.
7. Susun hasil penghapusan.
8. Kirim response.

Contoh response:

```json
{
  "success": true,
  "data": {
    "deleted_count": 2
  },
  "error": null
}
```

Ketentuan:

- Frontend tidak dapat menghapus data sesi lain.
- Jangan menghapus record hanya berdasarkan daftar ID dari browser.
- Jika ada ID yang tidak ditemukan atau bukan milik sesi tersebut, jangan menghapus record milik sesi lain.
- Kebijakan operasi parsial atau seluruhnya gagal harus ditetapkan dan diuji sebelum implementasi final.
- Untuk demonstrator ini, rekomendasinya adalah memvalidasi seluruh kepemilikan terlebih dahulu, kemudian melakukan penghapusan. Namun, karena Data Tables tidak menjamin transaksi, kegagalan di tengah proses tetap harus ditangani.

Uji HTTP (2026-12-07): batch berisi satu row sendiri dan satu row asing menghasilkan 404 tanpa menghapus row sendiri; batch berisi row sendiri saja menghasilkan 200 `deleted_count: 1`.

## 7. Integrasi dengan WF-03

WF-01 memanggil WF-03 untuk setiap permintaan validasi yang lolos pemeriksaan sesi dan validasi request.

Input ke WF-03:

```json
{
  "nim": "2411102441317"
}
```

Output yang diharapkan:

```json
{
  "status": "ACCEPTED",
  "final_state": "q13",
  "reason": null,
  "characters_read": 13,
  "trace": [],
  "dfa_runtime_ms": 0
}
```

WF-01 bertanggung jawab untuk:

- Menghubungkan hasil DFA dengan sesi mahasiswa.
- Menambahkan timestamp.
- Menambahkan request ID.
- Menyimpan hasil.
- Menyusun response API.

WF-03 tidak bertanggung jawab untuk menyimpan riwayat mahasiswa.

## 8. Rate Limiting

Batas yang direncanakan adalah:

**30 permintaan validasi per sesi per menit.**

Pemeriksaan dilakukan di sisi backend.

Jika batas terlampaui, kembalikan:

HTTP `429 Too Many Requests`

Contoh:

```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Batas permintaan validasi telah tercapai."
  }
}
```

Catatan implementasi:

- Rate limiting bersifat best-effort.
- Operasi baca dan tulis counter Data Tables dapat mengalami race condition.
- Jangan menganggap mekanisme ini sebagai perlindungan produksi terhadap serangan berintensitas tinggi.
- Perilaku reset counter harus menggunakan waktu server.

## 9. Penanganan Sesi Kedaluwarsa

Jika token mahasiswa telah kedaluwarsa:

1. WF-01 mengembalikan HTTP 401.
2. Frontend menampilkan pemberitahuan sesi berakhir.
3. Frontend meminta sesi anonim baru.
4. Token baru disimpan di `localStorage`.
5. Mahasiswa memulai sesi baru.

Riwayat dari sesi sebelumnya tetap tersimpan di backend, tetapi tidak otomatis dapat diakses melalui sesi baru.

Akses riwayat lama hanya tersedia melalui sesi lama yang masih valid. Dosen tetap dapat melihat riwayat tersebut melalui WF-02.

## 10. Monitoring dan Logging

WF-01 perlu mendukung pencatatan aktivitas workflow.

Informasi yang dicatat jika tersedia:

- Nama workflow.
- Execution ID.
- Status eksekusi.
- Waktu mulai.
- Waktu selesai.
- Durasi.
- Ringkasan error.

Jangan mencatat:

- Token mentah.
- Password.
- Salt.
- Data autentikasi rahasia.

Pencatatan kegagalan ditangani oleh WF-05.

Kegagalan proses validasi tidak boleh disamakan dengan hasil Rejected dari DFA.

## 11. Daftar Pengujian WF-01

| ID | Skenario | Hasil yang Diharapkan |
|---|---|---|
| STU-01 | Membuat sesi baru | Token berhasil dibuat |
| STU-02 | Penyimpanan sesi gagal | Response error |
| STU-03 | Dashboard tanpa riwayat | Semua statistik nol |
| STU-04 | Dashboard dengan riwayat | Statistik sesuai data |
| STU-05 | Validasi NIM valid | Accepted tersimpan |
| STU-06 | Validasi NIM terlalu pendek | Rejected tersimpan |
| STU-07 | Validasi NIM terlalu panjang | Rejected tersimpan |
| STU-08 | Validasi mengandung huruf | Rejected tersimpan |
| STU-09 | Validasi input kosong | Rejected sesuai aturan DFA |
| STU-10 | Request tanpa token | HTTP 401 |
| STU-11 | Token kedaluwarsa | HTTP 401 |
| STU-12 | Mengambil riwayat | Hanya data sesi sendiri |
| STU-13 | Filter riwayat | Hasil sesuai filter |
| STU-14 | Detail record sendiri | Detail berhasil ditampilkan |
| STU-15 | Detail record sesi lain | Akses ditolak |
| STU-16 | Menghapus record sendiri | Record terhapus |
| STU-17 | Menghapus record sesi lain | Record tidak terhapus |
| STU-18 | Menghapus beberapa record | Hanya record milik sendiri terhapus |
| STU-19 | Rate limit terlampaui | HTTP 429 |
| STU-20 | Retry request validasi | Tidak menjanjikan exactly-once |

## 12. Definition of Done

WF-01 dianggap selesai apabila:

- [ ] Seluruh endpoint mahasiswa tersedia.
- [ ] Sesi anonim dapat dibuat.
- [ ] Token diverifikasi backend.
- [ ] Masa berlaku sesi diperiksa backend.
- [ ] Dashboard menghitung data secara benar.
- [ ] Validasi NIM menggunakan WF-03.
- [ ] Hasil validasi tersimpan di `validation_history`.
- [ ] Riwayat hanya dapat diakses pemilik sesi.
- [ ] Penghapusan memeriksa kepemilikan record.
- [ ] Pagination dan filter telah diuji.
- [ ] Error response sesuai kontrak API.
- [ ] Vite proxy berhasil meneruskan request.
- [ ] Seluruh pengujian WF-01 telah dilakukan.

## 13. Catatan Teknis yang Harus Diverifikasi

Sebelum implementasi final, verifikasi hal berikut pada n8n Cloud:

1. Apakah satu Webhook workflow dapat menangani seluruh route dengan konfigurasi yang dipilih, atau lebih sederhana menggunakan beberapa Webhook node.
2. Bagaimana memanggil WF-03 dan WF-04 sebagai sub-workflow serta meneruskan data antarworkflow.
3. Operasi filter dan delete Data Tables yang tersedia.
4. Cara memperoleh native row ID dan menggunakannya untuk cursor pagination.
5. Perilaku eksekusi ketika operasi Data Tables gagal.
6. Kemampuan melakukan penghapusan beberapa record dengan pemeriksaan kepemilikan.
7. Perilaku counter rate limiting ketika beberapa request datang bersamaan.

Jangan mengasumsikan kemampuan yang belum diuji.

---

## 14. Dokumen Terkait

- `docs/n8n/workflow-overview.md`
- `docs/n8n/workflow-implementation.md`
- `docs/n8n/dfa-engine.md`
- `docs/n8n/data-tables.md`
- `docs/api/API-SPECIFICATION.md`
- `docs/api/authentication.md`
- `docs/api/error-codes.md`
- `docs/ERD.md`
- `docs/technical-audit.md`
