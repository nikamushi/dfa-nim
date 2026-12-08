# Lecturer API Workflow

**Lokasi:** `docs/n8n/lecturer-api-workflow.md`  
**Workflow:** WF-02 — Lecturer API  
**Platform:** n8n Cloud  
**Aktor:** Dosen

---

## 1. Tujuan

WF-02 menyediakan API khusus dosen untuk mengelola dan mengevaluasi aktivitas validasi NIM dalam DFA-NIM.

Tanggung jawab WF-02:

1. Melakukan autentikasi dosen.
2. Mengelola sesi autentikasi dosen.
3. Menampilkan dashboard keseluruhan.
4. Menampilkan seluruh riwayat validasi.
5. Menampilkan detail validasi.
6. Menghapus satu atau seluruh riwayat.
7. Menampilkan informasi monitoring workflow.
8. Menampilkan dan memperbarui pengaturan akun dosen.

WF-02 tidak menjalankan algoritma DFA secara langsung. Seluruh hasil validasi berasal dari `validation_history`, yang sebelumnya dibuat oleh WF-01 setelah memanggil WF-03.

## 2. Ketergantungan

| Komponen | Kegunaan |
|---|---|
| WF-04 — Shared Authentication | Verifikasi token dosen |
| WF-05 — Error Monitoring | Informasi kegagalan workflow |
| `lecturer_accounts` | Data akun dan sesi dosen |
| `validation_history` | Seluruh riwayat validasi |
| `workflow_monitoring` | Data monitoring workflow |

## 3. Daftar Endpoint

| Method | Endpoint | Autentikasi | Fungsi |
|---|---|---|---|
| POST | `/api/lecturer/login` | Tidak | Login dosen |
| POST | `/api/lecturer/logout` | Lecturer Token | Logout dosen |
| GET | `/api/lecturer/dashboard` | Lecturer Token | Dashboard keseluruhan |
| GET | `/api/lecturer/history` | Lecturer Token | Seluruh riwayat |
| GET | `/api/lecturer/history?id={record_id}` | Lecturer Token | Detail validasi |
| DELETE | `/api/lecturer/history?id={record_id}` | Lecturer Token | Hapus satu riwayat |
| DELETE | `/api/lecturer/history` | Lecturer Token | Hapus seluruh riwayat |
| GET | `/api/lecturer/monitoring` | Lecturer Token | Monitoring workflow |
| GET | `/api/lecturer/settings` | Lecturer Token | Informasi pengaturan |
| PATCH | `/api/lecturer/settings/password` | Lecturer Token | Ganti password |

Semua endpoint menggunakan JSON.

## 4. Standar Autentikasi Dosen

### 4.1 Akun Awal

Akun dosen dibuat ketika proses setup awal.

Ketentuan:

- Tidak tersedia halaman registrasi dosen.
- Akun awal dibuat melalui proses bootstrap.
- Password tidak ditanam di frontend.
- Password tidak disimpan dalam plaintext.
- Hash password dibuat menggunakan scrypt dengan salt acak.
- Salt dan hash disimpan di `lecturer_accounts`.

Kompatibilitas scrypt pada n8n Cloud Code Node telah terbukti pada 2026-12-07. WF-04 menggunakan `N=16384`, `r=8`, `p=1`, key length 64 byte, dan salt acak 16 byte. Password tetap tidak boleh ditanam di workflow JSON atau repository.

Provisioning akun awal masih memerlukan tindakan pengelola di lingkungan aman. Tidak ada akun dosen produksi yang ditinggalkan setelah tes; jangan mengisi kredensial contoh ke workflow atau repository.

Untuk mengurangi enumerasi username berbasis waktu, WF-04 tetap menjalankan scrypt dan `timingSafeEqual` dengan salt/hash dummy berukuran sama ketika akun tidak ditemukan. Ini mengurangi perbedaan jalur yang jelas, tetapi bukan jaminan constant-time pada n8n Cloud atau jaringan.

### 4.2 Login

Dosen memasukkan username dan password.

WF-02 meneruskan proses verifikasi kredensial melalui WF-04.

Urutan:

1. Terima username dan password.
2. Periksa field wajib.
3. Cari akun dosen.
4. Ambil salt dan password hash.
5. Hitung hash password menggunakan scrypt.
6. Bandingkan hasil dengan hash tersimpan menggunakan perbandingan yang aman.
7. Jika tidak cocok, kembalikan HTTP 401.
8. Jika cocok, buat token sesi acak.
9. Simpan hash token dan waktu kedaluwarsa.
10. Kembalikan token mentah kepada frontend.

Token sesi dosen berlaku selama **1 jam**.

### 4.3 Kebijakan Satu Sesi Aktif

Pada rancangan awal, satu akun dosen hanya memiliki satu sesi aktif.

Ketika login baru berhasil:

- Token lama menjadi tidak valid.
- Hash token lama digantikan hash token baru.
- Waktu kedaluwarsa diperbarui.
- Login baru menjadi sesi aktif.

Jika di masa depan terdapat beberapa akun dosen, kebijakan satu token aktif diterapkan per akun.

### 4.4 Penyimpanan Token

- Token mentah disimpan di `sessionStorage`.
- Backend hanya menyimpan hash token.
- Token dikirim melalui header Authorization.
- Token tidak boleh dikirim melalui URL.
- Token tidak boleh ditulis ke execution log.
- Expiry diperiksa di backend pada setiap endpoint terlindungi.

### 4.5 Pemeriksaan Token

Seluruh endpoint dosen selain login harus:

1. Membaca Bearer token.
2. Menghitung hash token.
3. Membandingkannya dengan token aktif di `lecturer_accounts`.
4. Memeriksa waktu kedaluwarsa.
5. Menolak request jika token tidak valid.
6. Mengizinkan operasi jika token valid.

Logout dan pergantian password juga harus melalui autentikasi.

### 4.6 Status WF-04 dan Bukti Uji

WF-04 (`DFA-NIM | WF-04 | Shared Authentication`, ID `Vv7k04GKQqTG7Cs2`) dan WF-02 (`DFA-NIM | WF-02 | Lecturer API`, ID `gtfrPHjp72iNKNxO`) telah dipublikasikan. WF-02 menyediakan login, logout, settings/profile, ganti password, dashboard, serta history list/detail/delete. Monitoring dan provisioning akun dosen awal masih menunggu.

| Uji sub-workflow | Eksekusi | Hasil |
|---|---:|---|
| `crypto` scrypt, randomBytes, hash, timingSafeEqual | 47 | Berhasil; scrypt N=16384/r=8/p=1, key 64 byte, salt 16 byte |
| Password salah pada akun yang ada | 79 | `INVALID_CREDENTIALS`; node scrypt 66 ms |
| Username tidak ditemukan | 78 | `INVALID_CREDENTIALS`; node scrypt 61 ms |
| Login benar setelah mitigasi | 80 | Token dibuat dan masa berlaku satu jam |
| Login kedua menginvalidasi token pertama | 56–57 | Token login pertama ditolak setelah login kedua |
| Ganti password | 70 | Berhasil; sesi aktif diinvalidasi |
| Login dengan password lama / baru | 72–73 | Password lama ditolak; password baru diterima |
| Logout dan pemakaian ulang token | 74–75 | Logout berhasil; token lama ditolak |

Uji HTTP WF-02 (2026-12-07) dengan akun sintetis: login salah 401 `INVALID_CREDENTIALS`, login benar 200, settings hanya mengembalikan profil publik, password lemah 400, ganti password benar 200, token lama ditolak, password lama ditolak/password baru diterima, logout 200 dan token sesudah logout ditolak. Akun sintetis dihapus; tidak ada akun dosen produksi. Payload execution sukses/gagal/manual/progres WF-02 tidak disimpan agar password/token tidak tertinggal di execution history. Endpoint Lecturer History dan Monitoring masih menunggu.

## 5. Struktur Umum WF-02

Alur umum:

1. Webhook menerima request.
2. Identifikasi endpoint dan metode HTTP.
3. Periksa request.
4. Verifikasi token dosen jika diperlukan.
5. Jalankan operasi sesuai endpoint.
6. Baca atau tulis Data Tables.
7. Susun response.
8. Kirim response.

Endpoint login mempunyai alur khusus karena tidak membutuhkan token yang sudah aktif.

## 6. Detail Implementasi Endpoint

### 6.1 POST `/api/lecturer/login`

**Tujuan:** Mengautentikasi dosen.

Request body:

```json id="9e0s3v"
{
  "username": "lecturer",
  "password": "example-password"
}
```

Urutan proses:

1. Webhook menerima request.
2. Validasi username dan password.
3. Cari akun di `lecturer_accounts`.
4. Ambil salt dan password hash.
5. Verifikasi password menggunakan scrypt.
6. Jika tidak cocok, kembalikan HTTP 401.
7. Buat token acak dengan entropi tinggi.
8. Hitung hash token.
9. Simpan hash token aktif.
10. Tentukan waktu kedaluwarsa satu jam.
11. Kembalikan token kepada frontend.

Contoh response sukses:

```json id="e6h3z1"
{
  "success": true,
  "data": {
    "token": "generated-lecturer-token",
    "expires_at": "2026-11-30T09:00:00.000Z",
    "profile": {
      "username": "lecturer"
    }
  }
}
```

Ketentuan:

- Jangan mengembalikan password hash atau salt.
- Jangan membedakan pesan kesalahan untuk username yang tidak ditemukan dan password yang salah.
- Token mentah hanya diberikan kepada frontend.
- Jika penyimpanan token gagal, jangan memberikan response login sukses.
- Login baru menggantikan sesi aktif sebelumnya.

### 6.2 POST `/api/lecturer/logout`

**Tujuan:** Mengakhiri sesi dosen.

Header:

`Authorization: Bearer <lecturer_token>`

Urutan proses:

1. Verifikasi token.
2. Hapus atau kosongkan hash token aktif.
3. Hapus waktu kedaluwarsa sesi aktif.
4. Kembalikan response sukses.

Contoh response:

```json id="b6b03p"
{
  "success": true,
  "message": "Logout berhasil."
}
```

Frontend kemudian menghapus token dari `sessionStorage`.

Jika token sudah kedaluwarsa, frontend tetap harus menghapus token lokal dan mengarahkan dosen ke halaman login.

### 6.3 GET `/api/lecturer/dashboard`

**Tujuan:** Menampilkan statistik seluruh aktivitas validasi.

Header:

`Authorization: Bearer <lecturer_token>`

Urutan proses:

1. Verifikasi token dosen.
2. Ambil seluruh data validasi yang relevan.
3. Hitung total validasi.
4. Hitung jumlah Accepted.
5. Hitung jumlah Rejected.
6. Hitung acceptance rate.
7. Kelompokkan aktivitas berdasarkan tanggal untuk 30 hari terakhir.
8. Ambil aktivitas terbaru.
9. Susun response.

Statistik:

| Field | Perhitungan |
|---|---|
| `total_validations` | Jumlah seluruh record validasi |
| `accepted` | Jumlah Accepted |
| `rejected` | Jumlah Rejected |
| `acceptance_rate` | Accepted / Total × 100 |
| `activity_30_days` | Jumlah validasi per hari selama 30 hari terakhir |
| `recent_activity` | Aktivitas terbaru |

Jika total validasi nol, acceptance rate bernilai 0.

Contoh response:

```json id="kq6b0f"
{
  "success": true,
  "data": {
    "total_validations": 100,
    "accepted": 75,
    "rejected": 25,
    "acceptance_rate": 75,
    "activity_30_days": [],
    "recent_activity": []
  }
}
```

Ketentuan:

- Statistik dihitung dari `validation_history`.
- Tidak menggunakan tabel statistik terpisah.
- Penghapusan record harus tercermin dalam statistik.
- Jika belum ada data, tampilkan nilai nol dan empty state.
- Pengelompokan aktivitas menggunakan zona waktu yang ditentukan aplikasi secara konsisten.

### 6.4 GET `/api/lecturer/history`

**Tujuan:** Menampilkan seluruh riwayat validasi.

Header:

`Authorization: Bearer <lecturer_token>`

Query parameter:

| Parameter | Tipe | Keterangan |
|---|---|---|
| `nim` | String | Pencarian NIM |
| `status` | String | `Accepted` atau `Rejected` |
| `date_from` | ISO 8601 | Awal rentang tanggal |
| `date_to` | ISO 8601 | Akhir rentang tanggal |
| `session_id` | String | Filter sesi mahasiswa |
| `cursor` | String | Penanda halaman berikutnya |
| `limit` | Number | Maksimal 10 data |
| `id` | Native row ID | Jika ada, mengambil detail satu record |

Urutan proses:

1. Verifikasi token dosen.
2. Baca record `validation_history`.
3. Terapkan filter.
4. Terapkan pengurutan terbaru.
5. Terapkan cursor pagination.
6. Susun response.
7. Kirim response.

Contoh response:

```json id="3f2f7w"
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

- Dosen dapat melihat semua sesi mahasiswa.
- Filter bersifat opsional.
- Default limit adalah 10.
- Maksimum limit adalah 10.
- Gunakan cursor pagination yang sudah diverifikasi.
- Jangan mengasumsikan dukungan offset pagination pada Data Tables.

### 6.5 GET `/api/lecturer/history?id={record_id}`

**Tujuan:** Menampilkan detail satu record validasi.

Query parameter: `id` (native row ID, wajib untuk detail). Jika `id` tidak ada, endpoint mengembalikan daftar riwayat.

Urutan proses:

1. Verifikasi token dosen.
2. Ambil record berdasarkan native row ID.
3. Jika tidak ditemukan, kembalikan HTTP 404.
4. Jika ditemukan, kembalikan detail lengkap.

Data yang ditampilkan:

- NIM.
- Status.
- Timestamp.
- Alasan penolakan.
- State akhir.
- Jumlah karakter dibaca.
- Trace DFA.
- DFA runtime.
- Workflow duration.
- Session ID internal atau informasi sesi yang aman untuk ditampilkan.

Contoh response:

```json id="r2t8qm"
{
  "success": true,
  "data": {
    "record_id": "native-row-id",
    "nim": "2411102441317",
    "status": "ACCEPTED",
    "final_state": "q13",
    "reason": null,
    "characters_read": 13,
    "trace": [],
    "dfa_runtime_ms": 0,
    "workflow_duration_ms": 0,
    "timestamp": "2026-11-30T08:00:00.000Z"
  }
}
```

Jangan menampilkan token, password, atau data autentikasi internal.

### 6.6 DELETE `/api/lecturer/history?id={record_id}`

**Tujuan:** Menghapus satu record validasi.

Query parameter: `id` (native row ID record yang akan dihapus).

Urutan proses:

1. Verifikasi token dosen.
2. Cari record berdasarkan native row ID.
3. Jika tidak ditemukan, kembalikan HTTP 404.
4. Hapus record.
5. Kembalikan response sukses.

Contoh response:

```json id="3a7w9n"
{
  "success": true,
  "data": {
    "deleted_count": 1
  },
  "message": "Riwayat berhasil dihapus."
}
```

Penghapusan bersifat hard delete.

### 6.7 DELETE `/api/lecturer/history`

**Tujuan:** Menghapus seluruh riwayat validasi.

Endpoint ini merupakan operasi destruktif dan harus melalui konfirmasi eksplisit pada frontend.

Urutan proses:

1. Verifikasi token dosen.
2. Terima request penghapusan.
3. Periksa konfirmasi eksplisit.
4. Hitung jumlah record yang akan dihapus jika tersedia.
5. Jalankan penghapusan seluruh record validasi.
6. Kembalikan jumlah record yang berhasil dihapus jika dapat dipastikan.

Request body:

```json id="s8u3y4"
{
  "confirm": true
}
```

Contoh response:

```json id="q7b4ma"
{
  "success": true,
  "data": {
    "deleted_count": 100
  },
  "message": "Seluruh riwayat berhasil dihapus."
}
```

Ketentuan:

- Jangan menghapus `anonymous_sessions`.
- Jangan menghapus `lecturer_accounts`.
- Jangan menghapus `workflow_monitoring`.
- Jangan menghapus data selain `validation_history`.
- Jika operasi tidak dapat dipastikan berhasil seluruhnya, jangan menyatakan penghapusan lengkap.
- Karena Data Tables tidak menjamin transaksi, kegagalan di tengah operasi harus ditangani dan dilaporkan secara jujur.

### 6.8 GET `/api/lecturer/monitoring`

**Tujuan:** Menampilkan informasi aktivitas dan kegagalan workflow.

Urutan proses:

1. Verifikasi token dosen.
2. Baca `workflow_monitoring`.
3. Kelompokkan data berdasarkan workflow.
4. Ambil execution terbaru.
5. Ambil riwayat kegagalan.
6. Susun response.

Data yang ditampilkan:

- Nama workflow.
- Status terakhir yang tercatat.
- Waktu eksekusi terakhir.
- Durasi terakhir jika tersedia.
- Riwayat kegagalan.
- Ringkasan pesan error.

Contoh response:

```json id="y5n9w1"
{
  "success": true,
  "data": {
    "workflows": [
      {
        "name": "Student API",
        "status": "SUCCESS",
        "last_execution": "2026-11-30T08:00:00.000Z",
        "duration_ms": 120
      }
    ],
    "failures": []
  }
}
```

Ketentuan:

- Informasi berasal dari `workflow_monitoring`.
- Status aktif atau tidak aktif dikelola secara manual.
- Jangan mengklaim bahwa dashboard mengambil status real-time dari API n8n.
- Field yang tidak tersedia dapat bernilai `null`.

### 6.9 GET `/api/lecturer/settings`

**Tujuan:** Mengambil informasi pengaturan akun dosen.

Urutan proses:

1. Verifikasi token dosen.
2. Ambil informasi profil yang boleh ditampilkan.
3. Susun response.
4. Kirim response.

Contoh response:

```json id="x6n2c8"
{
  "success": true,
  "data": {
    "username": "lecturer",
    "role": "lecturer"
  }
}
```

Jangan mengembalikan password hash, salt, atau token aktif.

### 6.10 PATCH `/api/lecturer/settings/password`

**Tujuan:** Mengubah password dosen.

Request body:

```json id="a4n6j2"
{
  "current_password": "old-password",
  "new_password": "new-password"
}
```

Urutan proses:

1. Verifikasi token dosen.
2. Validasi field wajib.
3. Ambil password hash dan salt saat ini.
4. Verifikasi `current_password`.
5. Validasi kebijakan password baru.
6. Buat salt baru.
7. Hash password baru menggunakan scrypt.
8. Simpan hash dan salt baru.
9. Invalidasi token sesi aktif.
10. Kembalikan response sukses.

Contoh response:

```json id="w6c2n9"
{
  "success": true,
  "message": "Password berhasil diperbarui. Silakan login kembali."
}
```

Ketentuan:

- Password lama harus diverifikasi.
- Password baru tidak boleh disimpan plaintext.
- Salt baru harus dihasilkan secara acak.
- Sesi aktif harus diinvalidasi setelah password berubah.
- Frontend menghapus token lokal dan mengarahkan dosen ke halaman login.
- Jangan mencatat password pada execution log.

Kebijakan panjang dan kompleksitas password harus konsisten dengan spesifikasi autentikasi.

## 7. Pengelolaan Sesi Dosen

| Kondisi | Perilaku |
|---|---|
| Login berhasil | Token baru dibuat |
| Login gagal | HTTP 401 |
| Login dari browser lain | Token sebelumnya tidak valid |
| Token kedaluwarsa | HTTP 401 |
| Logout | Token aktif dihapus |
| Password berubah | Token aktif diinvalidasi |
| Request tanpa token | HTTP 401 |

Masa berlaku token adalah satu jam berdasarkan waktu server.

## 8. Penghapusan Data dan Statistik

Seluruh statistik dosen dihitung dari `validation_history`.

Ketika dosen menghapus record:

- Total validasi berkurang.
- Jumlah Accepted atau Rejected diperbarui.
- Acceptance rate dihitung ulang.
- Grafik aktivitas diperbarui.
- Riwayat yang sudah dihapus tidak lagi muncul.

Data sesi anonim tidak ikut dihapus karena dapat memiliki hubungan dengan aktivitas lain dan masa retensinya berbeda.

## 9. Error Handling

Gunakan format response dari `docs/api/error-codes.md`.

| Kondisi | HTTP Status |
|---|---:|
| Request tidak valid | 400 |
| Kredensial salah | 401 |
| Token tidak valid | 401 |
| Token kedaluwarsa | 401 |
| Record tidak ditemukan | 404 |
| Operasi konflik | 409 |
| Rate limit jika diterapkan | 429 |
| Kesalahan internal | 500 |
| Layanan tidak tersedia | 503 |

Jangan mengirim stack trace atau informasi kredensial ke frontend.

Kegagalan operasi Data Tables tidak boleh disamarkan sebagai keberhasilan.

## 10. Monitoring dan Logging

WF-02 harus mendukung pencatatan:

- Nama workflow.
- Execution ID.
- Status eksekusi.
- Waktu mulai.
- Waktu selesai.
- Durasi.
- Ringkasan kegagalan.

Gunakan WF-05 untuk pencatatan kegagalan sesuai kemampuan n8n Cloud.

Jangan mencatat password, token mentah, salt, atau hash kredensial dalam log umum.

## 11. Daftar Pengujian WF-02

| ID | Skenario | Hasil yang Diharapkan |
|---|---|---|
| LEC-01 | Login dengan kredensial benar | Login berhasil |
| LEC-02 | Password salah | HTTP 401 |
| LEC-03 | Username tidak ditemukan | HTTP 401 |
| LEC-04 | Login baru dari browser lain | Sesi lama tidak valid |
| LEC-05 | Logout | Token aktif dihapus |
| LEC-06 | Dashboard dengan data | Statistik sesuai record |
| LEC-07 | Dashboard tanpa data | Nilai statistik nol |
| LEC-08 | Melihat seluruh riwayat | Semua record tersedia |
| LEC-09 | Filter berdasarkan NIM | Data sesuai filter |
| LEC-10 | Filter berdasarkan status | Data sesuai filter |
| LEC-11 | Filter berdasarkan tanggal | Data sesuai rentang |
| LEC-12 | Melihat detail record | Detail tampil |
| LEC-13 | Detail record tidak ditemukan | HTTP 404 |
| LEC-14 | Menghapus satu record | Record terhapus |
| LEC-15 | Menghapus seluruh riwayat | Hanya validation history terhapus |
| LEC-16 | Monitoring workflow | Data monitoring tampil |
| LEC-17 | Melihat settings | Profil tampil tanpa data rahasia |
| LEC-18 | Mengganti password benar | Password berubah |
| LEC-19 | Mengganti password dengan password lama salah | HTTP 401 |
| LEC-20 | Menggunakan token setelah password berubah | HTTP 401 |
| LEC-21 | Menggunakan token kedaluwarsa | HTTP 401 |
| LEC-22 | Request tanpa token | HTTP 401 |

**Bukti uji HTTP history/delete (2026-12-08):** LEC-08/09/10/11 lulus dengan list, filter `status`, `nim`, `date_from`/`date_to`, `session_id`, dan pagination `limit=2` + cursor. LEC-12/13 lulus (`?id=` 200; `?id=nope` 400 `INVALID_FIELD`; ID tidak ada 404). LEC-14/15 lulus: delete satu 200, pengulangan 404, tanpa konfirmasi 400, `DELETE_ALL` mengembalikan `deleted_count` dan hanya menyentuh `validation_history`. LEC-22 401 `LECTURER_TOKEN_INVALID`. Fixtures dibersihkan; dashboard mengecil sesuai jumlah record yang dihapus.

**Bukti uji monitoring (2026-12-08):** `GET /api/lecturer/monitoring` dengan token dosen → 200 berisi enam workflow dan riwayat kegagalan; token mahasiswa/tanpa token → 401 `LECTURER_TOKEN_INVALID`; tabel kosong → semua status `null`, `failures: []`. Pesan error yang mengandung password/token/Bearer tersimpan sebagai `[redacted]`.

## 12. Definition of Done

WF-02 dianggap selesai apabila:

- [x] Login dosen berfungsi.
- [x] Verifikasi password menggunakan scrypt yang telah diverifikasi kompatibilitasnya.
- [x] Token sesi dapat dibuat dan diverifikasi.
- [x] Masa berlaku satu jam diterapkan.
- [x] Kebijakan satu sesi aktif berjalan.
- [x] Logout menginvalidasi token.
- [x] Dashboard menghitung statistik dengan benar.
- [x] Dosen dapat melihat seluruh riwayat.
- [x] Filter dan pagination berjalan.
- [x] Detail validasi dapat dilihat.
- [x] Penghapusan satu dan seluruh riwayat berfungsi.
- [x] Monitoring workflow dapat ditampilkan.
- [ ] Pengaturan akun dapat dilihat.
- [ ] Pergantian password menginvalidasi sesi.
- [ ] Tidak ada data autentikasi sensitif yang terekspos.
- [ ] Seluruh pengujian WF-02 telah dilakukan.

## 13. Catatan Teknis yang Harus Diverifikasi

Sebelum implementasi final, verifikasi:

1. Ketersediaan scrypt pada n8n Cloud Code Node.
2. Kemampuan menghasilkan token acak yang aman secara kriptografis.
3. Kemampuan menyimpan dan memperbarui hash token pada Data Tables.
4. Perilaku login bersamaan dan potensi race condition.
5. Kemampuan membaca seluruh data untuk statistik dashboard.
6. Operasi penghapusan seluruh record pada Data Tables.
7. Kemampuan mengambil execution monitoring dari WF-05.
8. Dukungan cursor pagination untuk seluruh riwayat.

Jangan menganggap mekanisme satu sesi aktif sepenuhnya atomic ketika dua login terjadi bersamaan.

## 14. Dokumen Terkait

- `docs/n8n/workflow-overview.md`
- `docs/n8n/workflow-implementation.md`
- `docs/n8n/student-api-workflow.md`
- `docs/n8n/data-tables.md`
- `docs/api/API-SPECIFICATION.md`
- `docs/api/authentication.md`
- `docs/api/error-codes.md`
- `docs/ERD.md`
- `docs/technical-audit.md`
