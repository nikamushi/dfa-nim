# API Specification — DFA-NIM

## 1. Overview

Dokumen ini mendefinisikan kontrak komunikasi antara frontend React dan backend n8n Cloud.

API menggunakan:

- HTTP untuk komunikasi melalui Vite development proxy.
- HTTPS untuk komunikasi dari proxy ke n8n Cloud.
- JSON sebagai format request dan response.
- Bearer token untuk autentikasi sesi.
- HTTP status code standar.

## 2. Base URL

Frontend menggunakan path relatif:

```text
/api
```

Contoh:

```text
POST /api/validation
GET  /api/student/history
POST /api/lecturer/login
```

Vite proxy meneruskan request ke webhook n8n Cloud.

URL aktual webhook ditentukan ketika workflow dibuat.

## 3. General API Rules

### 3.1 Content Type

Request dan response menggunakan:

```http
Content-Type: application/json
```

### 3.2 Authentication Header

Endpoint yang membutuhkan autentikasi menggunakan:

```http
Authorization: Bearer <token>
```

Jenis token:

| Actor | Token |
|---|---|
| Mahasiswa | Anonymous session token |
| Dosen | Lecturer access token |

### 3.3 Standard Response

Response berhasil:

```json
{
  "success": true,
  "data": {},
  "error": null
}
```

Response gagal:

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "INVALID_REQUEST",
    "message": "Permintaan tidak dapat diproses."
  }
}
```

Field `data` dapat berupa object, array, atau `null`.

### 3.4 Timestamp

Semua timestamp API menggunakan ISO 8601 dalam UTC.

Contoh:

```text
2026-11-30T06:30:00.000Z
```

Frontend menampilkan waktu menggunakan zona waktu:

```text
Asia/Makassar
```

## 4. API Endpoint Summary

### 4.1 Student API

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| POST | `/api/session/init` | Tidak | Membuat sesi anonim |
| GET | `/api/student/dashboard` | Student | Statistik mahasiswa |
| POST | `/api/validation` | Student | Validasi NIM |
| GET | `/api/student/history` | Student | Riwayat mahasiswa |
| GET | `/api/student/history?id={record_id}` | Student | Detail riwayat sendiri |
| DELETE | `/api/student/history?id={record_id}` | Student | Menghapus satu record |
| DELETE | `/api/student/history` | Student | Menghapus beberapa record terpilih |

### 4.2 Lecturer API

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| POST | `/api/lecturer/login` | Tidak | Login dosen |
| POST | `/api/lecturer/logout` | Lecturer | Logout dosen |
| GET | `/api/lecturer/dashboard` | Lecturer | Statistik keseluruhan |
| GET | `/api/lecturer/history` | Lecturer | Seluruh riwayat |
| GET | `/api/lecturer/history?id={record_id}` | Lecturer | Detail validasi |
| DELETE | `/api/lecturer/history?id={record_id}` | Lecturer | Menghapus satu record |
| DELETE | `/api/lecturer/history` | Lecturer | Menghapus seluruh riwayat |
| GET | `/api/lecturer/monitoring` | Lecturer | Monitoring workflow |
| GET | `/api/lecturer/settings` | Lecturer | Informasi akun dan pengaturan |
| PATCH | `/api/lecturer/settings/password` | Lecturer | Mengubah password |

**Selector untuk satu record:** Detail dan penghapusan satu record menggunakan query parameter `id` pada route history statis, misalnya `GET /api/student/history?id=42`. Ini menjaga path API tetap konsisten; backend tetap wajib memverifikasi ownership sebelum membaca atau menghapus record mahasiswa.

## 5. Student API

### 5.1 Initialize Anonymous Session

Membuat sesi anonim untuk mahasiswa.

**Endpoint**

```http
POST /api/session/init
```

**Authentication:** Tidak diperlukan.

**Request body:** Tidak diperlukan.

**Success response — 200**

```json
{
  "success": true,
  "data": {
    "session_token": "generated-random-token",
    "expires_at": "2026-12-30T06:30:00.000Z"
  },
  "error": null
}
```

Ketentuan:

- Token dibuat oleh backend.
- Token mentah dikirim satu kali kepada browser.
- Browser menyimpan token di `localStorage`.
- Backend menyimpan hash token.
- Masa berlaku sesi adalah 30 hari.
- Jika browser sudah memiliki sesi valid, frontend tidak perlu membuat sesi baru.

### 5.2 Student Dashboard

Mengambil statistik validasi milik sesi mahasiswa yang sedang aktif.

**Endpoint**

```http
GET /api/student/dashboard
```

**Authentication:** Student Bearer Token.

**Success response — 200**

```json
{
  "success": true,
  "data": {
    "total_validations": 12,
    "accepted": 8,
    "rejected": 4,
    "recent_activity": []
  },
  "error": null
}
```

Statistik dihitung berdasarkan record milik sesi yang telah diverifikasi.

### 5.3 Validate NIM

Memproses input NIM melalui DFA Engine.

**Endpoint**

```http
POST /api/validation
```

**Authentication:** Student Bearer Token.

**Request body**

```json
{
  "nim": "2411102441317",
  "request_id": "client-generated-unique-id"
}
```

Ketentuan:

- `nim` merupakan string mentah dari input pengguna.
- Input tidak boleh di-trim.
- Input tidak boleh dinormalisasi.
- Tidak ada pembatasan panjang input di frontend.
- `request_id` dibuat untuk setiap tindakan validasi baru.
- Retry untuk tindakan yang sama menggunakan `request_id` sebelumnya.
- Mode simulasi manual atau otomatis tidak perlu dikirim ke backend karena hanya mengatur visualisasi frontend.

**Success response — 200**

```json
{
  "success": true,
  "data": {
    "record_id": "native-data-table-row-id",
    "request_id": "client-generated-unique-id",
    "nim": "2411102441317",
    "status": "Accepted",
    "final_state": "q13",
    "characters_read": 13,
    "rejection_reason": null,
    "trace": [
      {
        "position": 1,
        "character": "2",
        "from_state": "q0",
        "to_state": "q1"
      }
    ],
    "dfa_runtime_ms": 0.15,
    "workflow_duration_ms": 12.5,
    "validated_at": "2026-11-30T06:30:00.000Z"
  },
  "error": null
}
```

Nilai runtime di atas hanya contoh format, bukan target atau hasil benchmark.

**Rejected response — 200**

```json
{
  "success": true,
  "data": {
    "record_id": "native-data-table-row-id",
    "request_id": "client-generated-unique-id",
    "nim": "241110244131",
    "status": "Rejected",
    "final_state": "q12",
    "characters_read": 12,
    "rejection_reason": "INSUFFICIENT_LENGTH",
    "trace": [],
    "dfa_runtime_ms": 0.12,
    "workflow_duration_ms": 10.5,
    "validated_at": "2026-11-30T06:30:00.000Z"
  },
  "error": null
}
```

Array trace pada contoh hanya disingkat. Implementasi harus mengembalikan seluruh langkah yang diperlukan untuk visualisasi.

Ketentuan hasil:

| Condition | Status | Final State |
|---|---|---|
| Tepat 13 ASCII digit | Accepted | q13 |
| Kurang dari 13 digit | Rejected | State sesuai jumlah digit |
| Lebih dari 13 karakter digit | Rejected | qE |
| Mengandung non-digit | Rejected | qE |
| Input kosong | Rejected | q0 |

`characters_read` menunjukkan jumlah karakter yang benar-benar diproses DFA, bukan selalu panjang seluruh input.

### 5.4 Get Student History

Mengambil riwayat milik sesi aktif.

**Endpoint**

```http
GET /api/student/history
```

**Authentication:** Student Bearer Token.

**Query parameters**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `status` | String | No | `Accepted` atau `Rejected` |
| `nim` | String | No | Pencarian NIM |
| `date_from` | ISO 8601 | No | Batas tanggal awal |
| `date_to` | ISO 8601 | No | Batas tanggal akhir |
| `limit` | Integer | No | Jumlah record, default 10 |
| `cursor` | String | No | Cursor halaman berikutnya |
| `id` | Native row ID | No | Jika ada, mengambil detail satu record milik sesi aktif |

Tanpa parameter `id`, endpoint mengembalikan halaman riwayat. Dengan `id`, endpoint mengembalikan detail satu record.

**Success response — 200**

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
  },
  "error": null
}
```

Ketentuan:

- Default limit adalah 10.
- Backend membatasi nilai maksimum limit.
- Record hanya diambil dari sesi yang sudah diverifikasi.
- Cursor harus mengikuti strategi pagination yang telah diuji pada Data Tables.
- `next_cursor` bernilai `null` jika tidak ada halaman berikutnya.

### 5.5 Get Student History Detail

Mengambil satu record milik sesi mahasiswa.

**Endpoint**

```http
GET /api/student/history?id={record_id}
```

**Authentication:** Student Bearer Token.

Query parameter `id` berisi native row ID record yang diminta.

**Success response — 200**

Mengembalikan struktur detail validasi yang sama dengan response `POST /api/validation`.

Jika record tidak ditemukan atau bukan milik sesi aktif, backend mengembalikan `404` agar keberadaan record pengguna lain tidak terungkap.

### 5.6 Delete One Student Record

Menghapus satu record milik mahasiswa.

**Endpoint**

```http
DELETE /api/student/history?id={record_id}
```

**Authentication:** Student Bearer Token.

Query parameter `id` berisi native row ID record yang akan dihapus.

**Success response — 200**

```json
{
  "success": true,
  "data": {
    "deleted": true
  },
  "error": null
}
```

Backend wajib memverifikasi kepemilikan record sebelum menghapusnya.

### 5.7 Delete Selected Student Records

Menghapus beberapa record yang dipilih mahasiswa.

**Endpoint**

```http
DELETE /api/student/history
```

**Authentication:** Student Bearer Token.

**Request body**

```json
{
  "record_ids": [
    "record-id-1",
    "record-id-2"
  ]
}
```

**Success response — 200**

```json
{
  "success": true,
  "data": {
    "deleted_count": 2
  },
  "error": null
}
```

Backend hanya boleh menghapus record yang dimiliki sesi aktif.

Jika ada ID yang bukan milik sesi tersebut, jangan menghapusnya. Kebijakan penanganan ID tidak valid harus konsisten dan tidak boleh membocorkan kepemilikan record lain.

## 6. Lecturer API

### 6.1 Lecturer Login

**Endpoint**

```http
POST /api/lecturer/login
```

**Authentication:** Tidak diperlukan.

**Request body**

```json
{
  "username": "lecturer",
  "password": "user-entered-password"
}
```

**Success response — 200**

```json
{
  "success": true,
  "data": {
    "access_token": "generated-random-token",
    "expires_at": "2026-11-30T07:30:00.000Z",
    "lecturer": {
      "username": "lecturer",
      "display_name": "Dosen"
    }
  },
  "error": null
}
```

Ketentuan:

- Backend memverifikasi password menggunakan mekanisme hash yang telah diuji.
- Token baru menggantikan token aktif sebelumnya.
- Browser menyimpan token di `sessionStorage`.
- Masa berlaku token adalah satu jam.
- Password tidak boleh dimasukkan ke log.

### 6.2 Lecturer Logout

**Endpoint**

```http
POST /api/lecturer/logout
```

**Authentication:** Lecturer Bearer Token.

**Success response — 200**

```json
{
  "success": true,
  "data": {
    "logged_out": true
  },
  "error": null
}
```

Backend menghapus token aktif. Frontend menghapus token dari `sessionStorage`.

### 6.3 Lecturer Dashboard

**Endpoint**

```http
GET /api/lecturer/dashboard
```

**Authentication:** Lecturer Bearer Token.

**Success response — 200**

```json
{
  "success": true,
  "data": {
    "total_validations": 100,
    "accepted": 75,
    "rejected": 25,
    "acceptance_rate": 75,
    "activity": []
  },
  "error": null
}
```

Statistik dihitung dari `validation_history`.

Grafik aktivitas menggunakan rentang 30 hari.

Jika tidak ada record, nilai statistik adalah nol dan grafik menampilkan empty state.

### 6.4 Lecturer History

**Endpoint**

```http
GET /api/lecturer/history
```

**Authentication:** Lecturer Bearer Token.

**Query parameters**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `nim` | String | No | Pencarian NIM |
| `status` | String | No | Accepted atau Rejected |
| `date_from` | ISO 8601 | No | Batas tanggal awal |
| `date_to` | ISO 8601 | No | Batas tanggal akhir |
| `session_id` | String | No | Filter sesi mahasiswa |
| `limit` | Integer | No | Jumlah record, default 10 |
| `cursor` | String | No | Cursor halaman berikutnya |
| `id` | Native row ID | No | Jika ada, mengambil detail satu record |

Tanpa parameter `id`, endpoint mengembalikan halaman riwayat. Dengan `id`, endpoint mengembalikan detail satu record.

**Success response — 200**

Menggunakan struktur pagination yang sama dengan Student History, tetapi data dapat berasal dari seluruh sesi.

### 6.5 Lecturer History Detail

**Endpoint**

```http
GET /api/lecturer/history?id={record_id}
```

**Authentication:** Lecturer Bearer Token.

Query parameter `id` berisi native row ID record yang diminta.

**Success response — 200**

Mengembalikan detail validasi, termasuk:

- NIM.
- Status.
- Waktu validasi.
- Alasan penolakan.
- Final state.
- Trace DFA.
- DFA runtime.
- Workflow duration.
- Identitas sesi internal yang diperlukan untuk administrasi.

Jangan mengembalikan token sesi atau hash token kepada frontend.

### 6.6 Delete One Lecturer Record

**Endpoint**

```http
DELETE /api/lecturer/history?id={record_id}
```

**Authentication:** Lecturer Bearer Token.

Query parameter `id` berisi native row ID record yang akan dihapus.

**Success response — 200**

```json
{
  "success": true,
  "data": {
    "deleted": true
  },
  "error": null
}
```

Dosen dapat menghapus record validasi apa pun.

### 6.7 Delete All Lecturer History

**Endpoint**

```http
DELETE /api/lecturer/history
```

**Authentication:** Lecturer Bearer Token.

**Request body**

```json
{
  "confirmation": "DELETE_ALL"
}
```

**Success response — 200**

```json
{
  "success": true,
  "data": {
    "deleted_count": 100
  },
  "error": null
}
```

Ketentuan:

- Frontend wajib meminta konfirmasi sebelum mengirim request.
- Backend hanya menerima operasi jika confirmation bernilai `DELETE_ALL`.
- Operasi menghapus seluruh record validasi, termasuk data seed.
- Operasi ini tidak menghapus akun dosen, sesi anonim, atau workflow monitoring.

### 6.8 Workflow Monitoring

**Endpoint**

```http
GET /api/lecturer/monitoring
```

**Authentication:** Lecturer Bearer Token.

**Success response — 200**

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "workflow_key": "student_api",
        "status": "active",
        "last_execution_at": "2026-11-30T06:30:00.000Z",
        "last_execution_status": "success",
        "duration_ms": 120
      }
    ]
  },
  "error": null
}
```

Status `active` dan `inactive` merupakan informasi yang dikelola secara manual, bukan hasil pemeriksaan real-time n8n API.

### 6.9 Lecturer Settings

**Endpoint**

```http
GET /api/lecturer/settings
```

**Authentication:** Lecturer Bearer Token.

**Success response — 200**

```json
{
  "success": true,
  "data": {
    "username": "lecturer",
    "display_name": "Dosen"
  },
  "error": null
}
```

Password hash, salt, dan token tidak boleh dikirim ke frontend.

### 6.10 Change Lecturer Password

**Endpoint**

```http
PATCH /api/lecturer/settings/password
```

**Authentication:** Lecturer Bearer Token.

**Request body**

```json
{
  "current_password": "current-password",
  "new_password": "new-password"
}
```

**Success response — 200**

```json
{
  "success": true,
  "data": {
    "password_changed": true,
    "requires_login": true
  },
  "error": null
}
```

Ketentuan:

- Backend memverifikasi password lama.
- Backend membuat salt baru.
- Backend menyimpan hash password baru.
- Token aktif diinvalidasi setelah perubahan password.
- Frontend menghapus token lokal dan meminta dosen login kembali.

## 7. Pagination Contract

Semua endpoint riwayat menggunakan kontrak pagination yang sama.

Contoh:

```json
{
  "items": [],
  "pagination": {
    "limit": 10,
    "next_cursor": "opaque-cursor",
    "has_more": true
  }
}
```

Ketentuan:

1. Default limit adalah 10.
2. Cursor dibuat dan diperiksa backend.
3. Frontend tidak menginterpretasikan isi cursor.
4. Urutan record harus stabil.
5. Backend memakai native row `id` sebagai keyset cursor: `id > last_id`, urut `id ASC`, limit default 10. Untuk menentukan `has_more`, backend membaca hingga 11 row dan mengembalikan maksimal 10. Cursor harus divalidasi sebagai ID yang valid; filter kepemilikan tetap diterapkan pada setiap halaman. `next_cursor` membawa ID row terakhir yang dikembalikan sebagai string opaque; frontend tidak menginterpretasikannya. Data Tables tidak memberi snapshot konsisten lintas halaman.

## 8. Idempotency Contract

Endpoint validasi menggunakan `request_id`.

Aturan:

- Satu tindakan baru menggunakan ID baru.
- Retry menggunakan ID yang sama.
- Backend memeriksa apakah ID sudah pernah diproses.
- Jika ditemukan, hasil sebelumnya dikembalikan.
- Jika belum ditemukan, backend memproses permintaan.

Implementasi awal merupakan best-effort idempotency karena Data Tables tidak dijamin memiliki unique constraint atau transaksi atomik.

## 9. API Security Rules

1. Token dikirim melalui header Authorization.
2. Token tidak boleh dikirim melalui URL.
3. Token mentah tidak disimpan di Data Tables.
4. Password tidak boleh disimpan dalam plaintext.
5. Backend memverifikasi sesi pada setiap request yang membutuhkan autentikasi.
6. Backend memverifikasi kepemilikan record mahasiswa.
7. Dosen harus memiliki token aktif yang belum kedaluwarsa.
8. Credential tidak boleh ditampilkan dalam error response.
9. Input NIM diproses sebagai string mentah.
10. Semua operasi penghapusan harus memeriksa otorisasi.

## 10. API Completion Criteria

- [ ] Semua endpoint mahasiswa didefinisikan.
- [ ] Semua endpoint dosen didefinisikan.
- [ ] Format request dan response konsisten.
- [ ] HTTP status code ditentukan.
- [ ] Mekanisme autentikasi ditentukan.
- [ ] Pagination contract ditentukan.
- [ ] Idempotency contract ditentukan.
- [ ] Operasi penghapusan memiliki aturan otorisasi.
- [ ] Token dan password tidak bocor ke response.
- [ ] Seluruh endpoint dapat diuji melalui webhook n8n.