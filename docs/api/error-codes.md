# API Error Codes — DFA-NIM

## 1. Overview

Dokumen ini mendefinisikan format dan kode error yang digunakan oleh API DFA-NIM.

Tujuannya:

- Menyeragamkan respons kegagalan.
- Memudahkan frontend menangani error.
- Menghindari kebocoran informasi internal.
- Mempermudah proses debugging.

## 2. Standard Error Response

Semua error menggunakan format:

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

Field:

| Field | Type | Description |
|---|---|---|
| `success` | Boolean | Selalu `false` |
| `data` | Object/null | Selalu `null` untuk error |
| `error.code` | String | Kode error |
| `error.message` | String | Pesan untuk pengguna |

Pesan error tidak boleh mengandung:

- Password.
- Token.
- Password hash.
- Token hash.
- Stack trace.
- Credential n8n.
- Detail konfigurasi internal.

## 3. HTTP Status Mapping

| HTTP Status | Meaning |
|---|---|
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 429 | Too Many Requests |
| 500 | Internal Server Error |
| 503 | Service Unavailable |

Hasil DFA Rejected bukan API error. Hasil tersebut menggunakan HTTP 200 karena proses validasi berhasil diselesaikan.

## 4. Error Code Catalog

### 4.1 Request Errors

| Code | HTTP | Description | User Message |
|---|---:|---|---|
| `INVALID_REQUEST` | 400 | Struktur request tidak valid | Permintaan tidak dapat diproses. |
| `MISSING_FIELD` | 400 | Field wajib tidak tersedia | Lengkapi data yang diperlukan. |
| `INVALID_FIELD` | 400 | Tipe atau nilai field tidak sesuai | Periksa kembali data yang dimasukkan. |
| `INVALID_REQUEST_ID` | 400 | Request ID tidak valid | Permintaan tidak dapat diproses. |

### 4.2 Authentication Errors

| Code | HTTP | Description | User Message |
|---|---:|---|---|
| `SESSION_INVALID` | 401 | Sesi anonim tidak valid | Sesi tidak valid. Silakan buat sesi baru. |
| `SESSION_EXPIRED` | 401 | Sesi anonim kedaluwarsa | Sesi telah berakhir. Silakan mulai sesi baru. |
| `LECTURER_TOKEN_INVALID` | 401 | Token dosen tidak valid | Silakan login kembali. |
| `LECTURER_TOKEN_EXPIRED` | 401 | Token dosen kedaluwarsa | Sesi dosen telah berakhir. Silakan login kembali. |
| `INVALID_CREDENTIALS` | 401 | Username atau password salah | Username atau password tidak sesuai. |

Jangan membedakan secara terbuka apakah username dosen ditemukan atau tidak.

### 4.3 Authorization Errors

| Code | HTTP | Description | User Message |
|---|---:|---|---|
| `FORBIDDEN` | 403 | Pengguna tidak memiliki izin | Anda tidak memiliki izin untuk melakukan tindakan ini. |
| `RECORD_ACCESS_DENIED` | 403 | Akses terhadap record tidak diizinkan | Anda tidak dapat mengakses data tersebut. |

Untuk record mahasiswa yang bukan milik sesi aktif, backend dapat menggunakan HTTP 404 agar keberadaan record milik pengguna lain tidak terungkap.

### 4.4 Resource Errors

| Code | HTTP | Description | User Message |
|---|---:|---|---|
| `RECORD_NOT_FOUND` | 404 | Record tidak ditemukan | Data tidak ditemukan. |
| `RESOURCE_NOT_FOUND` | 404 | Resource tidak tersedia | Halaman atau data tidak ditemukan. |

### 4.5 Conflict Errors

| Code | HTTP | Description | User Message |
|---|---:|---|---|
| `REQUEST_CONFLICT` | 409 | Request ID digunakan dengan payload berbeda | Permintaan mengalami konflik. Silakan ulangi tindakan. |
| `DUPLICATE_REQUEST` | 409 | Request sedang atau sudah diproses dan hasil tidak dapat dikembalikan secara aman | Permintaan sedang diproses. Silakan periksa riwayat. |
| `INVALID_STATE` | 409 | Operasi tidak sesuai kondisi data saat ini | Tindakan tidak dapat dilakukan pada kondisi saat ini. |

`DUPLICATE_REQUEST` hanya digunakan jika backend belum dapat mengembalikan hasil sebelumnya secara aman.

Jika hasil sebelumnya tersedia, backend sebaiknya mengembalikan hasil tersebut dengan HTTP 200.

### 4.6 Rate Limit Errors

| Code | HTTP | Description | User Message |
|---|---:|---|---|
| `RATE_LIMIT_EXCEEDED` | 429 | Batas permintaan tercapai | Terlalu banyak permintaan. Coba lagi sebentar. |

Jika tersedia, response dapat menyertakan header:

```http
Retry-After: 30
```

Nilai tersebut merupakan contoh. Backend harus mengirim nilai sesuai waktu tunggu aktual jika dapat dihitung.

### 4.7 Server Errors

| Code | HTTP | Description | User Message |
|---|---:|---|---|
| `INTERNAL_ERROR` | 500 | Kesalahan internal workflow | Terjadi kesalahan pada server. |
| `DATA_STORAGE_ERROR` | 500 | Operasi Data Tables gagal | Data gagal diproses. Silakan coba kembali. |
| `WORKFLOW_EXECUTION_ERROR` | 500 | Workflow gagal dieksekusi | Proses gagal dijalankan. Silakan coba kembali. |
| `SERVICE_UNAVAILABLE` | 503 | Backend tidak tersedia | Layanan sementara tidak tersedia. |

## 5. DFA Validation Result vs API Error

Kedua kondisi ini harus dibedakan.

| Condition | HTTP | API Success | DFA Status |
|---|---:|---|---|
| NIM valid | 200 | true | Accepted |
| NIM terlalu pendek | 200 | true | Rejected |
| NIM terlalu panjang | 200 | true | Rejected |
| NIM mengandung huruf | 200 | true | Rejected |
| Input kosong | 200 | true | Rejected |
| Token sesi tidak valid | 401 | false | Tidak diproses |
| Rate limit tercapai | 429 | false | Tidak diproses |
| Backend gagal | 500/503 | false | Tidak diproses |

NIM yang tidak memenuhi aturan tetap merupakan input valid untuk diproses oleh DFA. Karena itu, hasil Rejected bukan error API.

## 6. Frontend Error Handling

Frontend menggunakan aturan berikut:

| Error | Frontend Action |
|---|---|
| 400 | Tampilkan pesan validasi request |
| 401 | Hapus token terkait dan minta autentikasi ulang |
| 403 | Tampilkan pesan akses ditolak |
| 404 | Tampilkan data tidak ditemukan |
| 409 | Tampilkan pesan konflik atau status request |
| 429 | Tampilkan batas permintaan dan waktu tunggu jika tersedia |
| 500 | Tampilkan error umum dan tombol coba lagi |
| 503 | Tampilkan layanan tidak tersedia dan tombol coba lagi |

Ketentuan:

- Input NIM tetap dipertahankan jika request gagal.
- Error teknis tidak ditampilkan langsung kepada pengguna.
- Jangan menganggap timeout berarti backend tidak memproses request.
- Retry validasi menggunakan `request_id` yang sama.
- Jangan membuat `request_id` baru hanya karena request sebelumnya mengalami timeout.

## 7. Backend Logging Rules

Backend dapat mencatat:

- Error code.
- Workflow key.
- Execution ID jika tersedia.
- Timestamp.
- Ringkasan error.
- Request ID jika aman.

Backend tidak boleh mencatat:

- Password mentah.
- Token mentah.
- Authorization header lengkap.
- Password hash jika tidak diperlukan untuk debugging.
- Informasi rahasia lainnya.

## 8. Completion Criteria

- [ ] Semua error memiliki format konsisten.
- [ ] HTTP status sesuai kategori error.
- [ ] Hasil Rejected dibedakan dari API error.
- [ ] Error autentikasi ditangani frontend.
- [ ] Error rate limit ditangani frontend.
- [ ] Error backend tidak membocorkan informasi internal.
- [ ] Retry mempertahankan request ID.
- [ ] Logging tidak menyimpan credential.   